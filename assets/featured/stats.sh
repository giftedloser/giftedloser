#!/bin/sh
# Refreshes the activity card on macOS or Linux: pulls your numbers from GitHub with the
# signed-in gh CLI and renders stats.html to stats-dark.png and stats-light.png with headless Chrome.
# Run it whenever you want the card current, then commit and push.
#
#   assets/featured/stats.sh
set -eu
cd "$(dirname "$0")"
node stats-data.mjs
./render.sh stats-dark stats-light
