#!/usr/bin/env bash
# Installs the script dependencies once (bun) and checks that Chromium and ffmpeg are usable.
# Safe to re-run; it is a no-op when everything is already in place.
# Cloud mode: reuses the preinstalled Chromium (/opt/pw-browsers) and system ffmpeg, so nothing big is downloaded.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$HERE"
if ! command -v bun >/dev/null; then
  echo "bun missing, installing..."; npm install -g bun >/dev/null 2>&1 || curl -fsSL https://bun.sh/install | bash
  export PATH="$HOME/.bun/bin:$PATH"
fi
CLOUD=0; [ -x /opt/pw-browsers/chromium ] && CLOUD=1
if [ "$CLOUD" = 1 ]; then
  # skip ffmpeg-static's binary download (system ffmpeg is used); playwright's own browser download is skipped too
  export PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1 FFMPEG_BINARIES_URL= 
  [ -d node_modules/playwright ] || bun install --silent || bun install --silent --ignore-scripts
else
  if [ ! -d node_modules/playwright ] || [ ! -x node_modules/ffmpeg-static/ffmpeg ]; then bun install --silent; fi
fi
if ! bun -e 'import {chromiumOptions} from "./lib.ts"; const {chromium}=await import("playwright"); const b=await chromium.launch(chromiumOptions()); await b.close(); console.log("chromium ok")' 2>/dev/null; then
  [ "$CLOUD" = 1 ] && { echo "preinstalled Chromium failed to launch"; exit 1; }
  echo "Chromium missing for this Playwright version, installing it..."
  bunx playwright install chromium
fi
FF=$(bun -e 'import {ffmpegPath} from "./lib.ts"; console.log(ffmpegPath())')
"$FF" -hide_banner -version | head -1
echo "ready: $HERE (cloud=$CLOUD)"
