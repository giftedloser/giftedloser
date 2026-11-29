# Redraws the mascot as a halftone: one dot per cell of an offset grid, sized by
# the pixel's brightness and coloured from the original, on a transparent field.
# Writes src/mascot-halftone.png for the header card.
#
#   assets\featured\make-halftone.ps1
param([int]$Cell = 9, [int]$Width = 760)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing
$src = Join-Path $PSScriptRoot "src"
$orig = [Drawing.Bitmap]::new((Join-Path $src "mascot-full.png"))
$scale = $Width / $orig.Width
$height = [int]($orig.Height * $scale)
$small = [Drawing.Bitmap]::new($orig, $Width, $height)

$out = [Drawing.Bitmap]::new($Width, $height, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [Drawing.Graphics]::FromImage($out)
$g.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.Clear([Drawing.Color]::Transparent)

$row = 0
for ($y = [int]($Cell / 2); $y -lt $height; $y += $Cell) {
    $offset = if ($row % 2) { [int]($Cell / 2) } else { 0 }
    for ($x = [int]($Cell / 2) + $offset; $x -lt $Width; $x += $Cell) {
        $p = $small.GetPixel($x, $y)
        if ($p.A -lt 40) { continue }
        $lum = (0.2126 * $p.R + 0.7152 * $p.G + 0.0722 * $p.B) / 255
        $size = [math]::Min($Cell * 1.05, [math]::Max(1.2, $Cell * (0.18 + 0.95 * [math]::Pow($lum, 0.8)))) * ($p.A / 255)
        # Lift the colour so dark fur still reads on black; keep hue.
        $boost = 1.08
        $c = [Drawing.Color]::FromArgb(255, [math]::Min(255, [int]($p.R * $boost + 6)), [math]::Min(255, [int]($p.G * $boost + 6)), [math]::Min(255, [int]($p.B * $boost + 6)))
        $brush = [Drawing.SolidBrush]::new($c)
        $g.FillEllipse($brush, [float]($x - $size / 2), [float]($y - $size / 2), [float]$size, [float]$size)
        $brush.Dispose()
    }
    $row++
}
$out.Save((Join-Path $src "mascot-halftone.png"), [Drawing.Imaging.ImageFormat]::Png)
$g.Dispose(); $out.Dispose(); $small.Dispose(); $orig.Dispose()
"wrote src/mascot-halftone.png ($Width x $height)"
