#!/bin/sh
# Adds __TITLE__ to the application menu for the current user.
D="$(cd "$(dirname "$0")" && pwd)"
A="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
mkdir -p "$A"
cat > "$A/__APPID__.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=__TITLE__
Comment=Haneba Studio
Exec="$D/run.sh" %U
Icon=$D/icon.png
Terminal=false
Categories=Game;LogicGame;
EOF
chmod +x "$A/__APPID__.desktop"
command -v update-desktop-database >/dev/null 2>&1 && update-desktop-database "$A" >/dev/null 2>&1
echo "__TITLE__ was added to the application menu."
