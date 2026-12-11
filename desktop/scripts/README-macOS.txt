__TITLE__ __VERSION__ for macOS

Requires macOS 11 (Big Sur) or later.
"AppleSilicon" is for Macs with an M-series chip, "Intel" is for Intel Macs.

1. Unzip and drag __NAME__.app into the Applications folder.
2. The app is not signed with an Apple Developer ID, so macOS blocks it on first launch.
   Open Terminal once and run:

     xattr -cr /Applications/__NAME__.app
     codesign --force --deep --sign - /Applications/__NAME__.app

   Then open the app as usual. This is only needed after installing or updating.
3. The media panel works with Spotify and Apple Music. macOS asks for permission the first time.
