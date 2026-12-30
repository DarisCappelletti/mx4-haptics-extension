# Rigenera le icone dell'estensione (16/32/48/128) in extension/icons/
Add-Type -AssemblyName System.Drawing

function Make-Icon([int]$size, [string]$path) {
    $bmp = New-Object System.Drawing.Bitmap($size, $size)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $g.Clear([System.Drawing.Color]::FromArgb(255, 13, 17, 23))

    $scale = $size / 128.0
    $green = [System.Drawing.Color]::FromArgb(255, 26, 127, 55)
    $cx = 44 * $scale
    $cy = 64 * $scale

    # punto di emissione
    $dotR = 10 * $scale
    $brush = New-Object System.Drawing.SolidBrush($green)
    $g.FillEllipse($brush, ($cx - $dotR), ($cy - $dotR), (2 * $dotR), (2 * $dotR))
    $brush.Dispose()

    # onde aptiche
    foreach ($r in @(26, 44, 62)) {
        $rr = $r * $scale
        $pen = New-Object System.Drawing.Pen($green, (7 * $scale))
        $pen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
        $pen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
        $g.DrawArc($pen, ($cx - $rr), ($cy - $rr), (2 * $rr), (2 * $rr), -55, 110)
        $pen.Dispose()
    }

    $g.Dispose()
    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
}

New-Item -ItemType Directory -Force "$PSScriptRoot\..\extension\icons" | Out-Null
foreach ($s in @(16, 32, 48, 128)) {
    Make-Icon $s "$PSScriptRoot\..\extension\icons\icon$s.png"
}
Write-Host "icone generate"
