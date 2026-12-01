# Builds intro.svg, the animated profile intro: intro.template.svg with its fonts
# and the halftone mascot embedded, so it renders the same as an <img> on GitHub.
#
#   assets\featured\make-intro.ps1
$ErrorActionPreference = "Stop"
$here = $PSScriptRoot
$b64 = { param($file) [Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $here $file))) }
$svg = [IO.File]::ReadAllText((Join-Path $here "intro.template.svg"))
$svg = $svg.Replace("__FONT_SERIF__", (& $b64 "src/fonts/GeistSerif-Regular.ttf"))
$svg = $svg.Replace("__FONT_MONO__", (& $b64 "src/fonts/GeistMono-Regular.ttf"))
$svg = $svg.Replace("__FONT_REGULAR__", (& $b64 "src/fonts/Geist-Regular.ttf"))
$svg = $svg.Replace("__FONT_SEMIBOLD__", (& $b64 "src/fonts/Geist-SemiBold.ttf"))
$svg = $svg.Replace("__MASCOT__", (& $b64 "src/mascot-halftone.png"))
$out = Join-Path $here "intro.svg"
[IO.File]::WriteAllText($out, $svg)
"{0}  {1:N0} KB" -f $out, ((Get-Item $out).Length / 1KB)
