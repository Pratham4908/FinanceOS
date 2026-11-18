$ErrorActionPreference = "Stop"

$signingEnvPath = Join-Path $PSScriptRoot "..\.env.signing.local"
if (Test-Path -LiteralPath $signingEnvPath -PathType Leaf) {
    foreach ($line in Get-Content -LiteralPath $signingEnvPath) {
        if ($line -match '^\s*(FINANCEOS_KEYSTORE_PATH|FINANCEOS_KEYSTORE_PASSWORD|FINANCEOS_KEY_ALIAS|FINANCEOS_KEY_PASSWORD)\s*=(.*)$') {
            $name = $matches[1]
            $value = $matches[2]
            if ([string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($name))) {
                [Environment]::SetEnvironmentVariable($name, $value, 'Process')
            }
        }
    }
}

$requiredSigningVariables = @(
    "FINANCEOS_KEYSTORE_PATH",
    "FINANCEOS_KEYSTORE_PASSWORD",
    "FINANCEOS_KEY_ALIAS",
    "FINANCEOS_KEY_PASSWORD"
)
$missingSigningVariables = @($requiredSigningVariables | Where-Object { [string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($_)) })
if ($missingSigningVariables.Count -gt 0) {
    throw "Missing signing environment variables: $($missingSigningVariables -join ', ')"
}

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

# Install on authorized ADB devices when one is available. Set
# FINANCEOS_ADB_DEVICE to target a single device (for example, an emulator).
$projectRoot = Split-Path -Parent $PSScriptRoot
$apkPath = Join-Path $projectRoot "FinanceOS-release.apk"
$requestedDeviceId = $env:FINANCEOS_ADB_DEVICE
$sdkRoot = $env:ANDROID_SDK_ROOT
if ([string]::IsNullOrWhiteSpace($sdkRoot)) {
    $sdkRoot = $env:ANDROID_HOME
}
if ([string]::IsNullOrWhiteSpace($sdkRoot) -and $env:LOCALAPPDATA) {
    $sdkRoot = Join-Path $env:LOCALAPPDATA "Android\Sdk"
}

$adbCandidates = @()
if (-not [string]::IsNullOrWhiteSpace($sdkRoot)) {
    $adbCandidates += Join-Path $sdkRoot "platform-tools\adb.exe"
}
$adbOnPath = Get-Command adb.exe -ErrorAction SilentlyContinue
if ($adbOnPath) {
    $adbCandidates += $adbOnPath.Source
}
$adbPath = $adbCandidates | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1

if ($adbPath) {
    Write-Host "Checking for connected Android devices via ADB..."
    & $adbPath start-server | Out-Null
    $devices = & $adbPath devices
    $authorizedDevices = @($devices | Where-Object { $_ -match '^(\S+)\s+device(?:\s|$)' })
    if (-not [string]::IsNullOrWhiteSpace($requestedDeviceId)) {
        $authorizedDevices = @($authorizedDevices | Where-Object { ($_ -split '\s+')[0] -eq $requestedDeviceId })
        if ($authorizedDevices.Count -eq 0) {
            throw "Requested ADB device '$requestedDeviceId' is not connected and authorized. No other device was changed."
        }
    }
    if ($authorizedDevices.Count -gt 0) {
        foreach ($deviceLine in $authorizedDevices) {
            $deviceId = ($deviceLine -split '\s+')[0]
            Write-Host "Installing FinanceOS on $deviceId..."
            & $adbPath -s $deviceId install -r $apkPath
            if ($LASTEXITCODE -ne 0) {
                throw "ADB install failed for device $deviceId with exit code $LASTEXITCODE"
            }
        }
    } else {
        Write-Host "No authorized Android device is connected. The signed APK was built but was not installed."
    }
} else {
    Write-Host "Android Debug Bridge was not found. The signed APK was built but was not installed."
}
