# Refreshes the activity card: pulls your numbers from GitHub with the signed-in
# gh CLI and renders stats.html to stats-dark.png and stats-light.png with headless Microsoft Edge.
# Run it whenever you want the card current, then commit and push.
#
#   assets\featured\stats.ps1
$ErrorActionPreference = "Stop"
$here = $PSScriptRoot
Push-Location $here
try {
    node stats-data.mjs
    if ($LASTEXITCODE) { throw "stats-data.mjs failed" }
    & (Join-Path $here "build.ps1") stats-dark, stats-light
} finally {
    Pop-Location
}
