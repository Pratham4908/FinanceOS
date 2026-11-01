$ErrorActionPreference = "Stop"

$gradleCache = "C:\Users\VICTUS\.gradle\caches"

$apksig = "C:\Users\VICTUS\.gradle\caches\modules-2\files-2.1\com.android.tools.build\apksig\8.12.0\f005788487574c7d6ba23dea63bf8cb3a4f164a6\apksig-8.12.0.jar"
$apkzlib = "C:\Users\VICTUS\.gradle\caches\modules-2\files-2.1\com.android.tools.build\apkzlib\8.12.0\ea2327cd7a67c0fc9a4d26f035b922dff11c7219\apkzlib-8.12.0.jar"
$guava = "C:\Users\VICTUS\.gradle\caches\modules-2\files-2.1\com.google.guava\guava\28.1-jre\b0e91dcb6a44ffb6221b5027e12a5cb34b841145\guava-28.1-jre.jar"
$failureaccess = "C:\Users\VICTUS\.gradle\caches\modules-2\files-2.1\com.google.guava\failureaccess\1.0.1\1dcf1de382a0bf95a3d8b0849546c88bac1292c9\failureaccess-1.0.1.jar"
$jsr305 = "C:\Users\VICTUS\.gradle\caches\modules-2\files-2.1\com.google.code.findbugs\jsr305\3.0.2\25ea2e8b0c338a877313bd4672d3fe056ea78f0d\jsr305-3.0.2.jar"

$classpath = "$apksig;$apkzlib;$guava;$failureaccess;$jsr305;."

$javac = "C:\Program Files\Eclipse Adoptium\jdk-21.0.12.101-hotspot\bin\javac.exe"
$java = "C:\Program Files\Eclipse Adoptium\jdk-21.0.12.101-hotspot\bin\java.exe"

Write-Host "Compiling scripts/PackageAndSignApk.java..."
& $javac -cp $classpath scripts/PackageAndSignApk.java

Write-Host "Running scripts.PackageAndSignApk..."
& $java -cp $classpath scripts.PackageAndSignApk

if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed with exit code $LASTEXITCODE"
    exit $LASTEXITCODE
}

# Attempt direct ADB install to connected device
$adbPath = "C:\Users\VICTUS\platform-tools\adb.exe"
if (Test-Path $adbPath) {
    Write-Host "Checking for connected Android devices via ADB..."
    $devices = & $adbPath devices
    Write-Host $devices
    if ($devices -match "device\b") {
        Write-Host "Directly updating FinanceOS on connected phone via ADB..."
        & $adbPath install -r -d "C:\FinanceOS final\FinanceOS\FinanceOS-release.apk"
    } else {
        Write-Host "Phone detected. Note: Please tap 'Allow USB debugging' on your phone screen to enable 1-click silent installs!"
    }
}
