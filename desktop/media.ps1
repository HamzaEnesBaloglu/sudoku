# Windows media session bridge for the desktop app.
# Reads one "<id> <command>" line at a time (command: get | toggle | next | prev | art) and writes one JSON line with the same id.
# Cover art has its own "art" command, so track information never waits for the image.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($op, [Type]$t, [int]$ms = 1500) {
  $task = $asTaskGeneric.MakeGenericMethod($t).Invoke($null, @($op))
  if (-not $task.Wait($ms)) { throw "timeout" }
  return $task.Result
}
[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime] | Out-Null
[Windows.Storage.Streams.IRandomAccessStreamWithContentType, Windows.Storage.Streams, ContentType = WindowsRuntime] | Out-Null
[Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime] | Out-Null
$mgr = Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]) 5000

function Out($o) { [Console]::Out.WriteLine(($o | ConvertTo-Json -Compress)); [Console]::Out.Flush() }

while ($null -ne ($line = [Console]::In.ReadLine())) {
  $parts = $line.Trim().Split(' ', 2)
  $id = $parts[0]
  $cmd = if ($parts.Count -gt 1) { $parts[1] } else { 'get' }
  try {
    $s = $mgr.GetCurrentSession()
    if (-not $s) { Out @{ id = $id; none = $true }; continue }
    switch ($cmd) {
      'toggle' { $null = Await ($s.TryTogglePlayPauseAsync()) ([bool]) }
      'next'   { $null = Await ($s.TrySkipNextAsync()) ([bool]) }
      'prev'   { $null = Await ($s.TrySkipPreviousAsync()) ([bool]) }
    }
    $p = Await ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
    $key = "$($s.SourceAppUserModelId)|$($p.Title)|$($p.Artist)"
    if ($cmd -eq 'art') {
      $art = ''; $err = ''
      if ($p.Thumbnail) {
        try {
          $ras = Await ($p.Thumbnail.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType]) 2500
          $bytes = $null
          try {
            $st = [System.IO.WindowsRuntimeStreamExtensions]::AsStreamForRead($ras)
            $ms = New-Object System.IO.MemoryStream
            $st.CopyTo($ms); $bytes = $ms.ToArray()
          } catch {
            $rd = [Windows.Storage.Streams.DataReader]::new($ras.GetInputStreamAt(0))
            $n = Await ($rd.LoadAsync([uint32]$ras.Size)) ([uint32]) 2500
            $bytes = [System.Runtime.InteropServices.WindowsRuntime.WindowsRuntimeBufferExtensions]::ToArray($rd.ReadBuffer($n))
          }
          if ($bytes -and $bytes.Length -gt 0 -and $bytes.Length -lt 4000000) { $art = [Convert]::ToBase64String($bytes) }
        } catch { $err = [string]$_.Exception.Message }
      } else { $err = 'no artwork' }
      Out @{ id = $id; key = $key; art = $art; artErr = $err }
      continue
    }
    $info = $s.GetPlaybackInfo()
    $tl = $s.GetTimelineProperties()
    $status = $info.PlaybackStatus.ToString()
    $pos = $tl.Position.TotalSeconds
    if ($status -eq 'Playing') { $pos += ([DateTimeOffset]::Now - $tl.LastUpdatedTime).TotalSeconds }
    $dur = ($tl.EndTime - $tl.StartTime).TotalSeconds
    if ($dur -gt 0 -and $pos -gt $dur) { $pos = $dur }
    Out @{
      id = $id; app = $s.SourceAppUserModelId; title = $p.Title; artist = $p.Artist; album = $p.AlbumTitle
      status = $status; pos = [math]::Round([math]::Max(0, $pos), 1); dur = [math]::Round([math]::Max(0, $dur), 1)
      canNext = $info.Controls.IsNextEnabled; canPrev = $info.Controls.IsPreviousEnabled; key = $key
    }
  } catch {
    Out @{ id = $id; err = [string]$_.Exception.Message }
  }
}
