# Renders the profile README images with headless Microsoft Edge, with a
# transparent background so the rounded corners sit on GitHub's light or dark page:
#   header.html            1200x440 -> header.png (2x)
#   card.html?app=<name>   1200x400 -> <name>.png (2x)
#   tools.html?app=<name>  1200x400 -> kestrel.png and canopy.png (2x)
#   stats.html             1200x640 -> stats-dark.png and stats-light.png (2x)
#   tile.html?tile=<name>  760x264  -> tile-<name>.png (the page zooms itself 2x)
#
#   assets\featured\build.ps1               all of them
#   assets\featured\build.ps1 header orbit  just these
param([string[]]$Only)
$ErrorActionPreference = "Stop"
$here = $PSScriptRoot
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { throw "Microsoft Edge was not found." }
$url = { param($file) "file:///" + ((Join-Path $here $file) -replace "\\", "/" -replace " ", "%20") }

$shots = @(@{ Name = "header"; Url = (& $url "header.html"); Size = "1200,440" }) +
    @("orbit", "moon", "reach" | ForEach-Object { @{ Name = $_; Url = (& $url "card.html") + "?app=$_"; Size = "1200,400" } }) +
    @("kestrel", "canopy" | ForEach-Object { @{ Name = $_; Url = (& $url "tools.html") + "?app=$_"; Size = "1200,400" } }) +
    @("dark", "light" | ForEach-Object { @{ Name = "stats-$_"; Url = (& $url "stats.html") + "?$_"; Size = "1200,640" } }) +
    @("site", "freelance", "hello" | ForEach-Object { @{ Name = "tile-$_"; Url = (& $url "tile.html") + "?tile=$_"; Size = "760,264"; Scale = 1 } })
if ($Only) { $shots = $shots | Where-Object { $Only -contains $_.Name } }

foreach ($shot in $shots) {
    $name = $shot.Name
    $out = Join-Path $here "$name.png"
    $scale = if ($shot.Scale) { $shot.Scale } else { 2 }
    $done = $false
    # Headless Edge occasionally never exits; give each shot 60 seconds and one retry.
    foreach ($try in 1, 2) {
        $profile = Join-Path ([IO.Path]::GetTempPath()) ("featured-card-" + [guid]::NewGuid())
        $args = @("--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=$scale",
            "--window-size=$($shot.Size)", "--default-background-color=00000000", "--user-data-dir=`"$profile`"",
            "--virtual-time-budget=3000", "--screenshot=`"$out`"", "`"$($shot.Url)`"")
        $before = if (Test-Path $out) { (Get-Item $out).LastWriteTimeUtc } else { [datetime]::MinValue }
        $p = Start-Process -FilePath $edge -ArgumentList $args -PassThru -WindowStyle Hidden
        if (-not $p.WaitForExit(60000)) {
            Get-CimInstance Win32_Process -Filter "Name = 'msedge.exe'" | Where-Object { $_.CommandLine -like "*$profile*" } |
                ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
            Write-Warning "$name timed out (try $try)"
        }
        # Edge's helper processes can hold its temporary profile for a moment after the shot.
        # Stop any left over, then remove the folder, retrying briefly; a leftover folder never fails the run.
        Get-CimInstance Win32_Process -Filter "Name = 'msedge.exe'" | Where-Object { $_.CommandLine -like "*$profile*" } |
            ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
        foreach ($wait in 1..10) {
            Start-Sleep -Milliseconds 300
            try { if (Test-Path -LiteralPath $profile) { Remove-Item -LiteralPath $profile -Recurse -Force -ErrorAction Stop }; break }
            catch { if ($wait -eq 10) { Write-Warning "Couldn't remove $profile; delete it later." } }
        }
        if ((Test-Path $out) -and (Get-Item $out).LastWriteTimeUtc -gt $before) { $done = $true; break }
    }
    if (-not $done) { throw "No image for $name" }
    "{0}  {1:N0} KB" -f $out, ((Get-Item $out).Length / 1KB)
}
