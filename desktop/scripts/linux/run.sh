#!/bin/sh
# Starts __TITLE__. If the system cannot use the Chromium sandbox (for example Ubuntu 24.04 and later,
# which restrict unprivileged user namespaces), the app is started with --no-sandbox.
D="$(cd "$(dirname "$0")" && pwd)"
if [ -u "$D/chrome-sandbox" ] || unshare -Ur true 2>/dev/null; then exec "$D/__NAME__" "$@"; fi
exec "$D/__NAME__" --no-sandbox "$@"
