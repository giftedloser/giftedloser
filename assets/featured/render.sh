#!/bin/sh
# Renders the five cards to <app>.png and the activity card to stats.png at 2400x800, and the
# link buttons (link-site, link-email, link-x, link-linkedin) at 520x128, with headless Chrome
# on macOS or Linux.
# build.ps1 does the same on Windows with Edge. CHROME names the browser; CHROME_FLAGS adds flags.
#   assets/featured/render.sh               all five
#   assets/featured/render.sh orbit stats   just these
set -eu
cd "$(dirname "$0")"
chrome=${CHROME:-}
for c in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" google-chrome chromium chromium-browser; do
  [ -n "$chrome" ] && break
  command -v "$c" >/dev/null 2>&1 && chrome=$c
  [ -x "$c" ] && chrome=$c
done
[ -n "$chrome" ] || { echo "Chrome not found; set CHROME to its path." >&2; exit 1; }
[ $# -gt 0 ] || set -- orbit moon reach kestrel canopy
for app in "$@"; do
  page="card.html?app=$app"; size=1200,400
  [ "$app" = stats ] && page="stats.html"
  case $app in kestrel|canopy) page="tools.html?app=$app" ;; esac
  case $app in link-*) page="links.html?link=${app#link-}"; size=260,64 ;; esac
  "$chrome" ${CHROME_FLAGS:-} --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=2 \
    --window-size=$size --default-background-color=00000000 --allow-file-access-from-files \
    --virtual-time-budget=4000 --screenshot="$PWD/$app.png" "file://$PWD/$page" >/dev/null 2>&1
  echo "$app.png  $(($(wc -c < "$app.png") / 1024)) KB"
done
