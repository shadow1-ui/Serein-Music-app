#!/bin/sh
cd "$(dirname "$0")"
URL=http://localhost:8737/
(python3 -m http.server 8737 --bind 127.0.0.1 >/dev/null 2>&1 &) ; sleep 1
if command -v google-chrome >/dev/null; then google-chrome --app=$URL &
elif [ -d "/Applications/Google Chrome.app" ]; then open -na "Google Chrome" --args --app=$URL
else (xdg-open $URL || open $URL) >/dev/null 2>&1; fi
