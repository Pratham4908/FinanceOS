import crypto from "node:crypto";
import fs from "node:fs";

const args = process.argv.slice(2);
function getFlag(name) {
  const idx = args.indexOf(name);
  return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : null;
}
const hasFlag = (name) => args.includes(name);

const appVersionJson = JSON.parse(fs.readFileSync("app-version.json", "utf8"));
const currentVersion = String(appVersionJson.version || "2.0.0").trim();
const currentCode = Number(appVersionJson.versionCode || 2040);

const nextCodeArg = getFlag("--code");
const nextVersionArg = getFlag("--version");
const apkPath = getFlag("--apk");
const shaArg = getFlag("--sha256");
const notesArg = getFlag("--notes");
const keepCode = hasFlag("--keep-code");

const nextCode = nextCodeArg ? Number(nextCodeArg) : keepCode ? currentCode : currentCode + 1;
const nextVersion = nextVersionArg ? nextVersionArg.trim() : currentVersion;

if (!Number.isInteger(nextCode) || nextCode <= 0) {
  throw new Error(`Invalid versionCode: ${nextCode}`);
}

let sha256 = shaArg ? shaArg.trim().toLowerCase() : appVersionJson.sha256;
if (apkPath && fs.existsSync(apkPath)) {
  const fileBuffer = fs.readFileSync(apkPath);
  sha256 = crypto.createHash("sha256").update(fileBuffer).digest("hex");
}

// 1. Update app-version.json
const releaseUrl = "https://github.com/Pratham4908/FinanceOS/releases/latest/download/FinanceOS-release.apk";
const updatedManifest = {
  ...appVersionJson,
  version: nextVersion,
  versionCode: nextCode,
  releaseDate: new Date().toISOString().slice(0, 10),
  apkUrl: releaseUrl,
  directDownloadUrl: releaseUrl,
  ...(sha256 ? { sha256 } : {}),
  ...(notesArg ? { releaseNotes: notesArg } : {}),
};
fs.writeFileSync("app-version.json", JSON.stringify(updatedManifest, null, 2) + "\n");

// 2. Update package.json
const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
pkg.version = nextVersion;
fs.writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\n");

// 3. Update app.config.js
let appConfig = fs.readFileSync("app.config.js", "utf8");
appConfig = appConfig.replace(/version:\s*"[^"]+"/, `version: "${nextVersion}"`);
appConfig = appConfig.replace(/versionCode:\s*\d+/, `versionCode: ${nextCode}`);
appConfig = appConfig.replace(/buildNumber:\s*"\d+"/, `buildNumber: "${nextCode}"`);
fs.writeFileSync("app.config.js", appConfig);

// 4. Update android/app/build.gradle
let gradle = fs.readFileSync("android/app/build.gradle", "utf8");
gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${nextCode}`);
gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "${nextVersion}"`);
fs.writeFileSync("android/app/build.gradle", gradle);

// 5. Update ios/FinanceOS/Info.plist
let plist = fs.readFileSync("ios/FinanceOS/Info.plist", "utf8");
plist = plist.replace(
  /(<key>CFBundleShortVersionString<\/key>\s*<string>)[^<]+(<\/string>)/,
  `$1${nextVersion}$2`
);
plist = plist.replace(
  /(<key>CFBundleVersion<\/key>\s*<string>)[^<]+(<\/string>)/,
  `$1${nextCode}$2`
);
fs.writeFileSync("ios/FinanceOS/Info.plist", plist);

console.log(
  JSON.stringify(
    {
      version: nextVersion,
      versionCode: nextCode,
      sha256: updatedManifest.sha256 || null,
      releaseDate: updatedManifest.releaseDate,
    },
    null,
    2
  )
);
