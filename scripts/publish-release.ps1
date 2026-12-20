param(
    [switch]$SkipGate,
    [string]$Version = "",
    [string]$Notes = ""
)

$ErrorActionPreference = "Stop"
$root = Resolve-Path (Join-Path $PSScriptRoot "..")
Push-Location -LiteralPath $root
try {
    Write-Host "1/5 Bumping FinanceOS version manifests..."
    $bumpArgs = @("scripts/bump-version.mjs")
    if ($Version) { $bumpArgs += @("--version", $Version) }
    if ($Notes) { $bumpArgs += @("--notes", $Notes) }
    & node @bumpArgs
    if ($LASTEXITCODE -ne 0) { throw "Version bump failed." }

    if (-not $SkipGate) {
        Write-Host "2/5 Running full release gate..."
        & npm run release:gate
        if ($LASTEXITCODE -ne 0) { throw "Release gate failed." }
    } else {
        Write-Host "2/5 Skipping release gate (-SkipGate), verifying manifest parity..."
        & npm run manifest:check
        if ($LASTEXITCODE -ne 0) { throw "Manifest parity check failed." }
    }

    Write-Host "3/5 Building and signing Android release APK..."
    & npm run package:apk
    if ($LASTEXITCODE -ne 0) { throw "APK build/signing failed." }

    $apkFile = Join-Path $root "FinanceOS-release.apk"
    Write-Host "4/5 Recording APK SHA-256 into app-version.json..."
    & node scripts/bump-version.mjs --keep-code --apk $apkFile
    if ($LASTEXITCODE -ne 0) { throw "Failed to stamp SHA-256 into manifest." }

    $manifest = Get-Content -LiteralPath (Join-Path $root "app-version.json") -Raw | ConvertFrom-Json
    $tagName = "v$($manifest.version)-b$($manifest.versionCode)"

    Write-Host "5/5 Committing version bump & publishing GitHub Release $tagName..."
    & git add app-version.json package.json app.config.js android/app/build.gradle ios/FinanceOS/Info.plist
    & git commit -m "chore(release): publish $tagName [skip ci]"
    if ($LASTEXITCODE -ne 0) { throw "Git commit failed." }

    & git -c http.postBuffer=1048576 -c http.sslBackend=openssl push -u origin main
    if ($LASTEXITCODE -ne 0) { throw "Git push to main failed." }

    $gh = Get-Command gh -ErrorAction SilentlyContinue
    if (-not $gh) {
        Write-Warning "GitHub CLI (gh) not found. Push succeeded, but upload FinanceOS-release.apk + app-version.json to GitHub Releases manually."
        exit 0
    }

    & gh auth status *> $null
    if ($LASTEXITCODE -ne 0) {
        Write-Warning "GitHub CLI is not authenticated. Run 'gh auth login' once, then run: gh release create $tagName FinanceOS-release.apk app-version.json --latest --title `"FinanceOS $tagName`""
        exit 0
    }

    & gh release create $tagName $apkFile (Join-Path $root "app-version.json") --latest --title "FinanceOS $tagName" --notes "$($manifest.releaseNotes)"
    if ($LASTEXITCODE -ne 0) { throw "gh release create failed." }

    Write-Host "Published $tagName cleanly! Installed phones will show the in-app Update popup automatically."
} finally {
    Pop-Location
}
