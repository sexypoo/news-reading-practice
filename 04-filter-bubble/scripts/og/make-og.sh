#!/bin/sh
# public/og.png(1200×630)를 다시 만든다. Google Chrome이 설치된 macOS 기준. 사용: sh scripts/og/make-og.sh
set -e
cd "$(dirname "$0")/../.."
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
"$CHROME" --headless --disable-gpu --hide-scrollbars --force-device-scale-factor=2 \
  --window-size=600,315 --screenshot="$PWD/public/og.png" "file://$PWD/scripts/og/og.html"
sips -g pixelWidth -g pixelHeight public/og.png
