import fs from "node:fs";

const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
const required = [
  ["dependencies", "expo"],
  ["dependencies", "expo-router"],
  ["dependencies", "react"],
  ["dependencies", "react-native"],
  ["dependencies", "@supabase/supabase-js"],
  ["devDependencies", "typescript"],
  ["devDependencies", "jest"],
  ["devDependencies", "jest-expo"],
];
const missing = required
  .filter(([group, name]) => !pkg[group]?.[name])
  .map((x) => x.join(":"));

const appVersionJson = JSON.parse(fs.readFileSync("app-version.json", "utf8"));
const appConfigText = fs.readFileSync("app.config.js", "utf8");
const gradleText = fs.readFileSync("android/app/build.gradle", "utf8");
const manifestText = fs.readFileSync("android/app/src/main/AndroidManifest.xml", "utf8");
const infoPlistText = fs.readFileSync("ios/FinanceOS/Info.plist", "utf8");

const parityIssues = [];
const expectedVersion = String(appVersionJson.version || "").trim();
const expectedBuild = Number(appVersionJson.versionCode || 0);

if (pkg.version !== expectedVersion) {
  parityIssues.push(`package.json version (${pkg.version}) != app-version.json (${expectedVersion})`);
}
if (!appConfigText.includes(`version: "${expectedVersion}"`) || !appConfigText.includes(`versionCode: ${expectedBuild}`)) {
  parityIssues.push(`app.config.js version/versionCode out of sync with app-version.json (${expectedVersion} / ${expectedBuild})`);
}
if (!gradleText.includes(`versionName "${expectedVersion}"`) || !gradleText.includes(`versionCode ${expectedBuild}`)) {
  parityIssues.push(`android/app/build.gradle versionName/versionCode out of sync with (${expectedVersion} / ${expectedBuild})`);
}
if (!infoPlistText.includes(`<string>${expectedVersion}</string>`) || !infoPlistText.includes(`<string>${expectedBuild}</string>`)) {
  parityIssues.push(`ios/FinanceOS/Info.plist CFBundleShortVersionString/CFBundleVersion out of sync with (${expectedVersion} / ${expectedBuild})`);
}
if (!manifestText.includes("android.permission.REQUEST_INSTALL_PACKAGES")) {
  parityIssues.push("AndroidManifest.xml missing REQUEST_INSTALL_PACKAGES");
}
if (!infoPlistText.includes("NSMicrophoneUsageDescription") || !infoPlistText.includes("NSSpeechRecognitionUsageDescription")) {
  parityIssues.push("Info.plist missing microphone or speech recognition usage descriptions");
}

const result = {
  ok: missing.length === 0 && parityIssues.length === 0,
  missing,
  parityIssues,
  version: expectedVersion,
  versionCode: expectedBuild,
  packageManager: "npm",
};
console.log(JSON.stringify(result, null, 2));
process.exit(result.ok ? 0 : 1);
