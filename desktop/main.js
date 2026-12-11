// Desktop shell (Electron main process) for Windows, macOS and Linux.
// The game itself is the web page in app/, copied from ../web by scripts/copy-web.mjs.
const { app, BrowserWindow, ipcMain, shell, Menu, screen, net } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn, execFile } = require('child_process');

const META = require('./package.json').desktop;
const SIZES = { s: [460, 800], m: [540, 920], l: [680, 1080] };
const stateFile = () => path.join(app.getPath('userData'), 'window.json');
let win, state = { size: 'm', fullscreen: false, onTop: false, bounds: null };

function loadState() { try { Object.assign(state, JSON.parse(fs.readFileSync(stateFile(), 'utf8'))); } catch (e) {} }
function saveState() {
  try {
    if (win && !win.isFullScreen() && !win.isMaximized()) state.bounds = win.getBounds();
    fs.writeFileSync(stateFile(), JSON.stringify(state));
  } catch (e) {}
}
function publicState() { return { fullscreen: win.isFullScreen(), onTop: win.isAlwaysOnTop(), size: state.size }; }
function notify() { if (win && !win.isDestroyed()) win.webContents.send('desk:state', publicState()); }

// The page is designed for a 520 × ~900 px viewport; scale it up proportionally in large windows and full screen.
function fitZoom() {
  if (!win || win.isDestroyed()) return;
  const [w, h] = win.getContentSize();
  // In wide windows the page switches to its own wide layout, so keep the zoom moderate
  const z = (w / Math.max(1, h / 1000)) >= 1000 ? Math.max(0.8, Math.min(1.3, h / 1000)) : Math.max(0.7, Math.min(2.2, Math.min(h / 960, w / 540)));
  win.webContents.setZoomFactor(z);
}

function boundsVisible(b) {
  return screen.getAllDisplays().some(d => {
    const a = d.workArea;
    return b.x < a.x + a.width - 50 && b.x + b.width > a.x + 50 && b.y >= a.y - 10 && b.y < a.y + a.height - 50;
  });
}

function create() {
  loadState();
  const [w, h] = SIZES[state.size] || SIZES.m;
  const b = state.bounds && boundsVisible(state.bounds) ? state.bounds : null;
  win = new BrowserWindow({
    width: b ? b.width : w, height: b ? b.height : h, x: b ? b.x : undefined, y: b ? b.y : undefined,
    minWidth: 380, minHeight: 640, title: META.title, backgroundColor: '#ffffff',
    icon: path.join(__dirname, 'build', 'icon.png'), show: false, autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, spellcheck: false }
  });
  if (process.platform === 'darwin') Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]));
  else Menu.setApplicationMenu(null);
  win.setAlwaysOnTop(!!state.onTop);
  win.loadFile(path.join(__dirname, 'app', 'index.html'));
  win.once('ready-to-show', () => { if (state.fullscreen) win.setFullScreen(true); win.show(); fitZoom(); });
  win.webContents.on('did-finish-load', () => { fitZoom(); notify(); });
  for (const ev of ['resize', 'enter-full-screen', 'leave-full-screen', 'maximize', 'unmaximize'])
    win.on(ev, () => { setTimeout(fitZoom, 30); if (ev.includes('full')) { state.fullscreen = win.isFullScreen(); notify(); } });
  win.on('close', saveState);

  // Shortcuts: F11 (or Ctrl+Cmd+F on macOS) full screen, Esc leaves full screen, Ctrl/Cmd+R reload, F12 developer tools
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11' || (process.platform === 'darwin' && input.meta && input.control && input.key.toLowerCase() === 'f')) { e.preventDefault(); setFull(!win.isFullScreen()); }
    else if (input.key === 'Escape' && win.isFullScreen()) { e.preventDefault(); setFull(false); }
    else if (input.key === 'F12') { win.webContents.toggleDevTools(); }
    else if ((input.control || input.meta) && input.key.toLowerCase() === 'r') { e.preventDefault(); win.reload(); }
  });
  // Open external links in the default browser
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); shell.openExternal(url); } });
}

function setFull(on) { win.setFullScreen(on); state.fullscreen = on; saveState(); notify(); }

// ---- Media panel, Windows: reads the system media session (Spotify, YouTube in a browser, ...) through PowerShell + WinRT ----
// Every request carries an id and answers are matched by id, so a late answer can never be taken for another request.
let ps = null, psBuf = '', psDead = false, psId = 0;
const psWait = new Map();
function psStart() {
  if (process.platform !== 'win32' || psDead) return false;
  try {
    const dst = path.join(app.getPath('userData'), 'media.ps1');
    fs.writeFileSync(dst, '\uFEFF' + fs.readFileSync(path.join(__dirname, 'media.ps1'), 'utf8'));
    ps = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', dst], { windowsHide: true });
  } catch (e) { psDead = true; return false; }
  ps.stdout.setEncoding('utf8');
  ps.stdout.on('data', d => {
    psBuf += d; let i;
    while ((i = psBuf.indexOf('\n')) >= 0) {
      const line = psBuf.slice(0, i).trim(); psBuf = psBuf.slice(i + 1);
      if (!line.startsWith('{')) continue;
      let o; try { o = JSON.parse(line); } catch (e) { continue; }
      const w = psWait.get(String(o.id));
      if (w) { psWait.delete(String(o.id)); clearTimeout(w.t); w.res(o); }
    }
  });
  ps.stderr.on('data', d => logMedia('stderr: ' + String(d).slice(0, 300)));
  ps.on('error', () => { psDead = true; });
  ps.on('exit', () => { ps = null; for (const [k, w] of psWait) { clearTimeout(w.t); w.res({ err: 'exit' }); } psWait.clear(); });
  return true;
}
// ---- Media panel, macOS: Spotify and Apple Music via JavaScript for Automation. macOS asks for permission on first use. ----
// Only apps that are already running are queried, so a missing app never triggers a "Where is ...?" dialog.
const MAC_JXA = `function run(argv){var cmd=argv[0]||"get",apps=[["com.spotify.client","Spotify"],["com.apple.Music","Apple Music"]],best=null,ids={};
ObjC.import("AppKit");var ra=$.NSWorkspace.sharedWorkspace.runningApplications;
for(var k=0;k<ra.count;k++){var b=ra.objectAtIndex(k).bundleIdentifier;if(b)ids[ObjC.unwrap(b)]=1}
for(var i=0;i<apps.length;i++){if(!ids[apps[i][0]])continue;var a;try{a=Application(apps[i][0])}catch(e){continue}
try{var s=String(a.playerState());if(s==="playing"){best={a:a,n:apps[i]};break}if(!best&&s==="paused")best={a:a,n:apps[i]}}catch(e){}}
if(!best)return JSON.stringify({none:true});var a=best.a,sp=best.n[0]==="com.spotify.client";
try{if(cmd==="toggle")a.playpause();else if(cmd==="next")a.nextTrack();else if(cmd==="prev")a.previousTrack()}catch(e){}
if(cmd!=="get")delay(0.3);var o={app:best.n[1],status:"Paused"},t=null;
try{o.status=String(a.playerState())==="playing"?"Playing":"Paused"}catch(e){}
try{t=a.currentTrack()}catch(e){}
if(t){try{o.title=t.name()}catch(e){}try{o.artist=t.artist()}catch(e){}try{o.album=t.album()}catch(e){}
try{var d=+t.duration()||0;o.dur=sp?d/1000:d}catch(e){}
if(sp){try{o.artUrl=t.artworkUrl()}catch(e){}}}
try{o.pos=+a.playerPosition()||0}catch(e){}
return JSON.stringify(o)}`;
function run(cmd, args, ms) {
  return new Promise(res => {
    try {
      execFile(cmd, args, { timeout: ms || 3000, windowsHide: true, maxBuffer: 1 << 20 }, (err, out) => {
        if (err && err.code === 'ENOENT') return res({ missing: true });
        res({ out: String(out || ''), err: err ? String(err.message || err) : '' });
      });
    } catch (e) { res({ missing: true }); }
  });
}
function finish(o) {
  if (o && o.title !== undefined) {
    o.pos = Math.round(Math.max(0, +o.pos || 0) * 10) / 10; o.dur = Math.round(Math.max(0, +o.dur || 0) * 10) / 10;
    if (o.dur && o.pos > o.dur) o.pos = o.dur;
    o.key = [o.app, o.title, o.artist].join('|');
  }
  return o;
}
async function macSend(cmd) {
  const r = await run('osascript', ['-l', 'JavaScript', '-e', MAC_JXA, cmd], 5000);
  if (r.missing) return { unsupported: true };
  try { return finish(JSON.parse(r.out.trim().split('\n').pop())); } catch (e) { return { none: true }; }
}

// ---- Media panel, Linux: MPRIS players (Spotify, Firefox, Chrome, VLC, ...). Uses playerctl when installed, otherwise gdbus. ----
let lnxTool = null; // 'playerctl' | 'gdbus' | 'none'
const MPRIS = '/org/mpris/MediaPlayer2';
function gv(txt, key, kind) {
  const k = "'" + key + "': <";
  const i = txt.indexOf(k); if (i < 0) return undefined;
  const rest = txt.slice(i + k.length);
  if (kind === 'num') { const m = /^(?:u?int\d+ |double )?(-?[\d.]+)/.exec(rest); return m ? +m[1] : undefined; }
  if (kind === 'bool') { const m = /^(true|false)/.exec(rest); return m ? m[1] === 'true' : undefined; }
  const m = /^\[?(['"])((?:\\.|(?!\1).)*)\1/.exec(rest);
  return m ? m[2].replace(/\\(.)/g, '$1') : undefined;
}
async function lnxPlayers() {
  const r = await run('gdbus', ['call', '--session', '--dest', 'org.freedesktop.DBus', '--object-path', '/org/freedesktop/DBus', '--method', 'org.freedesktop.DBus.ListNames']);
  if (r.missing) return null;
  return (r.out.match(/org\.mpris\.MediaPlayer2\.[^'"\s,]+/g) || []);
}
async function gdbusSend(cmd) {
  const names = await lnxPlayers();
  if (names === null) return null;
  let best = null;
  for (const n of names) {
    const r = await run('gdbus', ['call', '--session', '--dest', n, '--object-path', MPRIS, '--method', 'org.freedesktop.DBus.Properties.GetAll', 'org.mpris.MediaPlayer2.Player']);
    if (!r.out) continue;
    const st = gv(r.out, 'PlaybackStatus');
    if (st === 'Playing') { best = { n, out: r.out }; break; }
    if (!best && st === 'Paused') best = { n, out: r.out };
  }
  if (!best) return { none: true };
  const M = { toggle: 'PlayPause', next: 'Next', prev: 'Previous' }[cmd];
  if (M) {
    await run('gdbus', ['call', '--session', '--dest', best.n, '--object-path', MPRIS, '--method', 'org.mpris.MediaPlayer2.Player.' + M]);
    await new Promise(r => setTimeout(r, 300));
    const r = await run('gdbus', ['call', '--session', '--dest', best.n, '--object-path', MPRIS, '--method', 'org.freedesktop.DBus.Properties.GetAll', 'org.mpris.MediaPlayer2.Player']);
    if (r.out) best.out = r.out;
  }
  const t = best.out;
  return finish({
    app: best.n.replace('org.mpris.MediaPlayer2.', '').replace(/\.instance.*$/, ''),
    title: gv(t, 'xesam:title') || '', artist: gv(t, 'xesam:artist') || '', album: gv(t, 'xesam:album') || '',
    status: gv(t, 'PlaybackStatus') === 'Playing' ? 'Playing' : 'Paused',
    pos: (gv(t, 'Position', 'num') || 0) / 1e6, dur: (gv(t, 'mpris:length', 'num') || 0) / 1e6,
    canNext: gv(t, 'CanGoNext', 'bool'), canPrev: gv(t, 'CanGoPrevious', 'bool'), artUrl: gv(t, 'mpris:artUrl') || ''
  });
}
async function playerctlSend(cmd) {
  const C = { toggle: 'play-pause', next: 'next', prev: 'previous' }[cmd];
  if (C) { const r = await run('playerctl', [C]); if (r.missing) return null; await new Promise(r => setTimeout(r, 300)); }
  const F = '{{status}}\u001f{{playerName}}\u001f{{xesam:title}}\u001f{{xesam:artist}}\u001f{{xesam:album}}\u001f{{position}}\u001f{{mpris:length}}\u001f{{mpris:artUrl}}';
  const r = await run('playerctl', ['metadata', '--format', F]);
  if (r.missing) return null;
  const p = r.out.replace(/\n+$/, '').split('\u001f');
  if (p.length < 8 || !/^(Playing|Paused)$/.test(p[0])) return { none: true };
  return finish({ app: p[1].replace(/\.instance.*$/, ''), status: p[0], title: p[2], artist: p[3], album: p[4], pos: (+p[5] || 0) / 1e6, dur: (+p[6] || 0) / 1e6, artUrl: p[7] });
}
async function lnxSend(cmd) {
  if (lnxTool !== 'gdbus' && lnxTool !== 'none') {
    const r = await playerctlSend(cmd);
    if (r) { lnxTool = 'playerctl'; return r; }
    lnxTool = 'gdbus';
  }
  if (lnxTool === 'gdbus') {
    const r = await gdbusSend(cmd);
    if (r) return r;
    lnxTool = 'none';
  }
  return { none: true };
}
// Downloads cover art from an https:// or file:// URL and returns it as base64
async function urlArt(u) {
  try {
    let b = null;
    if (/^file:/.test(u)) b = fs.readFileSync(decodeURIComponent(new URL(u).pathname));
    else if (/^https?:/.test(u)) { const r = await net.fetch(u); if (r.ok) b = Buffer.from(await r.arrayBuffer()); }
    return b && b.length > 0 && b.length < 4000000 ? b.toString('base64') : '';
  } catch (e) { return ''; }
}
// On macOS and Linux every request starts a new process, so answer repeated polls from a short cache
let cacheSt = null, cacheAt = 0;
async function mediaSend(cmd, ms) {
  if (process.platform === 'win32') return psSend(cmd, ms);
  if (cmd === 'get' && cacheSt && Date.now() - cacheAt < 1500) return Object.assign({}, cacheSt);
  const r = process.platform === 'darwin' ? await macSend(cmd) : process.platform === 'linux' ? await lnxSend(cmd) : { unsupported: true };
  cacheSt = r; cacheAt = Date.now();
  return Object.assign({}, r);
}

function psSend(cmd, ms = 4000) {
  return new Promise(res => {
    if (!ps && !psStart()) return res({ unsupported: true });
    const id = String(++psId);
    const t = setTimeout(() => { psWait.delete(id); res({ err: 'timeout' }); }, ms);
    psWait.set(id, { res, t });
    try { ps.stdin.write(id + ' ' + cmd + '\n'); } catch (e) { clearTimeout(t); psWait.delete(id); res({ err: 'write' }); }
  });
}

// Cover art: from the system (a separate request on Windows) and, for music apps, also from an iTunes search
const artCache = new Map(), artBusy = new Set(), artTries = new Map();
const MUSIC_APPS = /spotify|music|deezer|tidal|amazon|itunes|apple|zune|winamp|foobar|aimp|musicbee/i;
function logMedia(msg) { try { fs.appendFileSync(path.join(app.getPath('userData'), 'media-log.txt'), new Date().toISOString() + ' ' + msg + '\n'); } catch (e) {} }
async function itunesArt(key, title, artist) {
  try {
    const q = encodeURIComponent([artist, title].filter(Boolean).join(' ').slice(0, 120));
    const r = await net.fetch(`https://itunes.apple.com/search?term=${q}&entity=song&limit=3`);
    const j = await r.json();
    const hit = (j.results || []).find(x => x.artworkUrl100);
    if (!hit) return '';
    const img = await net.fetch(hit.artworkUrl100.replace(/100x100bb/, '600x600bb'));
    return Buffer.from(await img.arrayBuffer()).toString('base64');
  } catch (e) { return ''; }
}
async function fetchArt(st) {
  const key = st.key;
  if (artBusy.has(key) || artCache.get(key)) return;
  const n = (artTries.get(key) || 0) + 1; if (n > 4) return; artTries.set(key, n);
  artBusy.add(key);
  try {
    const music = MUSIC_APPS.test(st.app || '');
    const [win, itn] = await Promise.all([
      process.platform === 'win32' ? psSend('art', 6000) : urlArt(st.artUrl || '').then(a => ({ key, art: a })),
      music && n === 1 ? itunesArt(key, st.title, st.artist) : Promise.resolve('')
    ]);
    const art = (win && win.key === key && win.art) || itn || '';
    if (art) artCache.set(key, art);
    else if (win && win.artErr) logMedia('art: ' + win.artErr);
  } finally { artBusy.delete(key); }
  if (!artCache.get(key)) setTimeout(() => { if (lastSt && lastSt.key === key) fetchArt(lastSt); }, 2500);
}

// Only one "get" at a time: while a request is pending, new polls share its answer.
let getting = null, lastSt = null;
function decorate(st) {
  if (st && st.key) {
    lastSt = st;
    st.art = artCache.get(st.key) || '';
    if (!st.art) fetchArt(st);
  }
  return st;
}
function mediaGet() {
  if (!getting) getting = mediaSend('get').then(decorate).finally(() => { getting = null; });
  return getting;
}
ipcMain.handle('media:get', () => mediaGet());
ipcMain.handle('media:cmd', async (_e, c) => {
  if (!['toggle', 'next', 'prev'].includes(c)) return mediaGet();
  const r = await mediaSend(c);
  return decorate(r);
});
app.on('will-quit', () => { try { if (ps) ps.kill(); } catch (e) {} });

ipcMain.handle('desk:get', () => publicState());
ipcMain.handle('desk:set', (_e, o) => {
  if ('fullscreen' in o) setFull(!!o.fullscreen);
  if ('onTop' in o) { win.setAlwaysOnTop(!!o.onTop); state.onTop = !!o.onTop; }
  if (o.size && SIZES[o.size]) {
    state.size = o.size;
    if (win.isFullScreen()) setFull(false);
    if (win.isMaximized()) win.unmaximize();
    const [w, h] = SIZES[o.size];
    const a = screen.getDisplayMatching(win.getBounds()).workArea;
    win.setSize(Math.min(w, a.width), Math.min(h, a.height));
    win.center();
  }
  saveState(); notify(); return publicState();
});

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(create);
  app.on('window-all-closed', () => app.quit());
}
