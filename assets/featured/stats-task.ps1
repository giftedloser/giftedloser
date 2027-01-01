# Keeps the profile's activity card current from this PC: pulls main, refreshes
# the card with stats.ps1, and commits and pushes it when the numbers changed.
#
#   assets\featured\stats-task.ps1              refresh and push now
#   assets\featured\stats-task.ps1 -Register    do that every night at 11 pm
#
# Needs: git with push access, the gh CLI signed in, Node 22+, and Microsoft Edge.
param([switch]$Register, [string]$At = "11:00pm")
$ErrorActionPreference = "Stop"
$repo = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path

if ($Register) {
    $shell = Get-Command pwsh -ErrorAction SilentlyContinue
    $exe = if ($shell) { $shell.Source } else { "powershell.exe" }
    $action = New-ScheduledTaskAction -Execute $exe -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$PSCommandPath`""
    $trigger = New-ScheduledTaskTrigger -Daily -At $At
    $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 30)
    Register-ScheduledTask -TaskName "Profile activity card" -Action $action -Trigger $trigger -Settings $settings -Force | Out-Null
    "Registered 'Profile activity card': every day at $At, or at the next chance if the PC was off."
    return
}

Set-Location $repo
if (git status --porcelain) { throw "The profile repo has uncommitted changes, so the refresh was skipped." }
git checkout -q main
git pull -q --ff-only
& (Join-Path $PSScriptRoot "stats.ps1")
git add assets/featured/stats-data.js assets/featured/stats-dark.png assets/featured/stats-light.png
git diff --cached --quiet
if ($LASTEXITCODE) {
    # Not under your GitHub email: a commit in your name would count as a contribution and keep your streak alive by itself.
    git -c user.name="Activity card" -c user.email="activity-card@loserlabs.dev" commit -q -m "Refresh activity card"
    git push -q origin main
    if ($LASTEXITCODE) { throw "The push failed." }
    "Pushed the refreshed card."
} else {
    "Nothing changed."
}
