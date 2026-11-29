# Renders the six featured-work cards for the profile README with headless
# Microsoft Edge: card.html?app=<name> at 1200x400, twice the pixels, with a
# transparent background so the rounded corners sit on GitHub's light or dark page.
#
#   assets\featured\build.ps1
$ErrorActionPreference = "Stop"
$here = $PSScriptRoot
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { throw "Microsoft Edge was not found." }
$url = { param($file) "file:///" + ((Join-Path $here $file) -replace "\\", "/" -replace " ", "%20") }

# The header (header.html, 1200x440) and the six cards (card.html?app=<name>, 1200x400).
$shots = @(@{ Name = "header"; Url = (& $url "header.html"); Size = "1200,440" }) +
    @("orbit", "moon", "reach", "kestrel", "canopy", "skills" | ForEach-Object { @{ Name = $_; Url = (& $url "card.html") + "?app=$_"; Size = "1200,400" } })

foreach ($shot in $shots) {
    $app = $shot.Name
    $out = Join-Path $here "$app.png"
    $profile = Join-Path ([IO.Path]::GetTempPath()) ("featured-card-" + [guid]::NewGuid())
    & $edge --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=2 --window-size=$($shot.Size) `
        --default-background-color=00000000 --user-data-dir="$profile" --virtual-time-budget=3000 `
        --screenshot="$out" $shot.Url 2>$null | Out-Null
    Remove-Item -LiteralPath $profile -Recurse -Force -ErrorAction SilentlyContinue
    if (-not (Test-Path $out)) { throw "No image for $app" }
    "{0}  {1:N0} KB" -f $out, ((Get-Item $out).Length / 1KB)
}
