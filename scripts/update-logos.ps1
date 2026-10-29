Add-Type -AssemblyName System.Drawing

$srcPath = 'C:\Users\VICTUS\.gemini\antigravity\brain\9894d398-a380-4dac-ab21-f50f5967f768\.user_uploaded\media_1793274702048_42a60ea7'
$src = [System.Drawing.Image]::FromFile($srcPath)

function Resize-Image($img, $width, $height, $outPath) {
    $dest = New-Object System.Drawing.Bitmap($width, $height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($dest)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $g.DrawImage($img, 0, 0, $width, $height)
    $g.Dispose()

    $parent = Split-Path $outPath -Parent
    if (!(Test-Path $parent)) { New-Item -ItemType Directory -Path $parent -Force | Out-Null }
    $dest.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $dest.Dispose()
    Write-Host "Created: $outPath ($width x $height)"
}

# 1. Assets
Copy-Item $srcPath "c:\FinanceOS final\FinanceOS\assets\financeos-logo.png" -Force
Write-Host "Copied financeos-logo.png (1254x1254)"

Resize-Image $src 1024 1024 "c:\FinanceOS final\FinanceOS\assets\financeos-icon.png"
Resize-Image $src 1024 1024 "c:\FinanceOS final\FinanceOS\assets\financeos-adaptive.png"
Copy-Item $srcPath "c:\FinanceOS final\FinanceOS\assets\financeos-splash.png" -Force
Write-Host "Copied financeos-splash.png"

# 2. Android drawable splashscreens
Resize-Image $src 288 288 "c:\FinanceOS final\FinanceOS\android\app\src\main\res\drawable-mdpi\splashscreen_logo.png"
Resize-Image $src 432 432 "c:\FinanceOS final\FinanceOS\android\app\src\main\res\drawable-hdpi\splashscreen_logo.png"
Resize-Image $src 576 576 "c:\FinanceOS final\FinanceOS\android\app\src\main\res\drawable-xhdpi\splashscreen_logo.png"
Resize-Image $src 864 864 "c:\FinanceOS final\FinanceOS\android\app\src\main\res\drawable-xxhdpi\splashscreen_logo.png"
Resize-Image $src 1152 1152 "c:\FinanceOS final\FinanceOS\android\app\src\main\res\drawable-xxxhdpi\splashscreen_logo.png"

$src.Dispose()
Write-Host "All logo assets updated successfully!"
