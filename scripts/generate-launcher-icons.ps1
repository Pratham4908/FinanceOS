Add-Type -AssemblyName System.Drawing

$srcPath = 'C:\Users\VICTUS\.gemini\antigravity\brain\9894d398-a380-4dac-ab21-f50f5967f768\.user_uploaded\media_1793274702048_42a60ea7'
$src = [System.Drawing.Image]::FromFile($srcPath)

function Create-LauncherIcon($img, $size, $outPathSquare, $outPathRound) {
    # Square icon
    $destSq = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $g = [System.Drawing.Graphics]::FromImage($destSq)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    $g.DrawImage($img, 0, 0, $size, $size)
    $g.Dispose()
    $destSq.Save($outPathSquare, [System.Drawing.Imaging.ImageFormat]::Png)
    $destSq.Dispose()

    # Round icon (clip to ellipse)
    $destRd = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $gr = [System.Drawing.Graphics]::FromImage($destRd)
    $gr.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $gr.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    $gr.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
    $gr.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
    
    $path = New-Object System.Drawing.Drawing2D.GraphicsPath
    $path.AddEllipse(0, 0, $size, $size)
    $gr.SetClip($path)
    $gr.DrawImage($img, 0, 0, $size, $size)
    $path.Dispose()
    $gr.Dispose()
    $destRd.Save($outPathRound, [System.Drawing.Imaging.ImageFormat]::Png)
    $destRd.Dispose()

    Write-Host "Created Launcher Icons: $size x $size"
}

$base = "c:\FinanceOS final\FinanceOS\android\app\src\main\res"
Create-LauncherIcon $src 48  "$base\mipmap-mdpi\ic_launcher.png"    "$base\mipmap-mdpi\ic_launcher_round.png"
Create-LauncherIcon $src 72  "$base\mipmap-hdpi\ic_launcher.png"    "$base\mipmap-hdpi\ic_launcher_round.png"
Create-LauncherIcon $src 96  "$base\mipmap-xhdpi\ic_launcher.png"   "$base\mipmap-xhdpi\ic_launcher_round.png"
Create-LauncherIcon $src 144 "$base\mipmap-xxhdpi\ic_launcher.png"  "$base\mipmap-xxhdpi\ic_launcher_round.png"
Create-LauncherIcon $src 192 "$base\mipmap-xxxhdpi\ic_launcher.png" "$base\mipmap-xxxhdpi\ic_launcher_round.png"

$src.Dispose()
Write-Host "Launcher icons generated successfully!"
