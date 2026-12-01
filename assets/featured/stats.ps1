# Refreshes the activity card: pulls your numbers from GitHub with the signed-in
# gh CLI, renders stats.html frame by frame, and packs stats.webp and its still,
# stats-still.png. Run it whenever you want the card current, then commit and push.
#
#   assets\featured\stats.ps1
$ErrorActionPreference = "Stop"
$here = $PSScriptRoot
$frames = Join-Path ([IO.Path]::GetTempPath()) ("featured-stats-" + [guid]::NewGuid())
Push-Location $here
try {
    node stats-data.mjs
    if ($LASTEXITCODE) { throw "stats-data.mjs failed" }
    node capture-anim.mjs stats.html 24 $frames
    if ($LASTEXITCODE) { throw "capture-anim.mjs failed" }
    python encode-anim.py $frames 24 stats.webp stats-still.png 90 1.9
    if ($LASTEXITCODE) { throw "encode-anim.py failed" }
} finally {
    Pop-Location
    Get-ChildItem -LiteralPath $frames -Filter *.png -ErrorAction SilentlyContinue | Remove-Item -Force
    Remove-Item -LiteralPath $frames -Force -ErrorAction SilentlyContinue
}
