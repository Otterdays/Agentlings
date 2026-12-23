#!/usr/bin/env bash
# What the desktop icon runs: build, serve on this computer only, open in its own
# window, and stop the server when that window closes.
cd "$(dirname "$(readlink -f "$0")")/.." || exit 1
PORT=5197
URL="http://localhost:$PORT/"
DATA="${XDG_DATA_HOME:-$HOME/.local/share}/agentlings"
mkdir -p "$DATA"
exec >"$DATA/launch.log" 2>&1

fail() { echo "$1"; notify-send "Agentlings" "$1. See $DATA/launch.log"; exit 1; }

BROWSER=
for b in "$HOME/.local/bin/brave-browser-nightly" brave-browser-nightly brave-browser google-chrome chromium; do
  command -v "$b" >/dev/null && { BROWSER=$b; break; }
done
open_window() {
  # A profile of its own, so this waits until the Agentlings window is closed.
  if [ -n "$BROWSER" ]; then "$BROWSER" --app="$URL" --user-data-dir="$DATA/profile" --class=Agentlings --start-maximized --no-first-run --no-default-browser-check
  else xdg-open "$URL"; fi
}

# Already running: just open another window and leave the server to its owner.
curl -sf "$URL" | grep -qi agentlings && { open_window; exit; }

npm run build || { [ -f dist/index.html ] || fail "The build failed"; notify-send "Agentlings" "The build failed, so this is the last good version"; }
node_modules/.bin/vite preview --port $PORT --strictPort &
SERVER=$!
trap 'kill $SERVER 2>/dev/null' EXIT
for _ in $(seq 50); do curl -sf "$URL" >/dev/null && break; sleep 0.1; done
kill -0 $SERVER 2>/dev/null || fail "Could not start on port $PORT"

open_window
# Without an app window we cannot tell when you are done, so the server stays up.
[ -n "$BROWSER" ] || wait $SERVER
