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

$gradleCache = Join-Path $env:USERPROFILE ".gradle\caches\modules-2\files-2.1"

function Resolve-CachedJar([string]$group, [string]$artifact) {
    $artifactDir = Join-Path (Join-Path $gradleCache $group) $artifact
    if (-not (Test-Path -LiteralPath $artifactDir -PathType Container)) {
        throw "Missing Gradle cached artifact directory: $artifactDir"
    }
    $jar = Get-ChildItem -LiteralPath $artifactDir -Recurse -Filter "*.jar" |
        Where-Object { $_.Name -notmatch '-sources\.jar$|-javadoc\.jar$' } |
        Sort-Object FullName -Descending |
        Select-Object -First 1
    if (-not $jar) {
        throw "Could not find JAR for $group/$artifact in $artifactDir"
    }
    return $jar.FullName
}

$apksig = Resolve-CachedJar "com.android.tools.build" "apksig"
$apkzlib = Resolve-CachedJar "com.android.tools.build" "apkzlib"
$guava = Resolve-CachedJar "com.google.guava" "guava"
$failureaccess = Resolve-CachedJar "com.google.guava" "failureaccess"
$jsr305 = Resolve-CachedJar "com.google.code.findbugs" "jsr305"
$listenablefuture = Resolve-CachedJar "com.google.guava" "listenablefuture"

$classpath = "$apksig;$apkzlib;$guava;$failureaccess;$jsr305;$listenablefuture;."

$gradleJdkDirs = Get-ChildItem -Path (Join-Path $env:USERPROFILE ".gradle\jdks") -Directory -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -match '-(17|21)-' -and (Test-Path -LiteralPath (Join-Path $_.FullName "bin\javac.exe") -PathType Leaf) } |
    Select-Object -ExpandProperty FullName

$jdkCandidates = @(
    $env:JAVA_HOME
) + @($gradleJdkDirs) + @(
    "C:\Program Files\Eclipse Adoptium\jdk-21.0.12.101-hotspot",
    "C:\Program Files\Eclipse Adoptium\jdk-17",
    "C:\Program Files\Android\Android Studio\jbr"
)
$jdkHome = $jdkCandidates | Where-Object {
    $_ -and (Test-Path -LiteralPath (Join-Path $_ "bin\javac.exe") -PathType Leaf)
} | Select-Object -First 1

if ($jdkHome) {
    $env:JAVA_HOME = $jdkHome
    $javac = Join-Path $jdkHome "bin\javac.exe"
    $java = Join-Path $jdkHome "bin\java.exe"
} else {
    $javaCmd = Get-Command java -ErrorAction SilentlyContinue
    $javacCmd = Get-Command javac -ErrorAction SilentlyContinue
    if (-not $javaCmd -or -not $javacCmd) {
        throw "No usable JDK found (checked JAVA_HOME, Gradle JDK 17/21 cache, Eclipse Adoptium, and PATH)."
    }
    $java = $javaCmd.Source
    $javac = $javacCmd.Source
}
$projectRoot = Split-Path -Parent $PSScriptRoot
$androidProject = Join-Path $projectRoot "android"
$apkPath = $env:FINANCEOS_OUTPUT_APK
if ([string]::IsNullOrWhiteSpace($apkPath)) {
    $apkPath = Join-Path $projectRoot "FinanceOS-release.apk"
} elseif (-not [System.IO.Path]::IsPathRooted($apkPath)) {
    $apkPath = Join-Path $projectRoot $apkPath
}
$env:FINANCEOS_OUTPUT_APK = $apkPath

Write-Host "Building the current Android release APK..."
Push-Location -LiteralPath $androidProject
try {
    & .\gradlew.bat :app:assembleRelease -PnewArchEnabled=false
    if ($LASTEXITCODE -ne 0) {
        throw "Gradle release build failed with exit code $LASTEXITCODE"
    }
} finally {
    Pop-Location
}

Write-Host "Compiling the current Gradle APK signer..."
& $javac -cp $classpath scripts/SignGradleApk.java
if ($LASTEXITCODE -ne 0) {
    throw "Could not compile the current Gradle APK signer."
}

Write-Host "Signing android/app/build/outputs/apk/release/app-release-unsigned.apk..."
& $java -cp $classpath scripts.SignGradleApk

if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed with exit code $LASTEXITCODE"
    exit $LASTEXITCODE
}

# Install on authorized ADB devices when one is available. Set
# FINANCEOS_ADB_DEVICE to target a single device (for example, an emulator).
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
