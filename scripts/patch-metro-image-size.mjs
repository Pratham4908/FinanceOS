import fs from "node:fs";
import path from "node:path";
import {createRequire} from "node:module";

const require = createRequire(import.meta.url);
function findPackageRoot(packageName) {
  let directory = path.dirname(require.resolve(packageName));
  while (true) {
    const packageJsonPath = path.join(directory, "package.json");
    if (fs.existsSync(packageJsonPath)) {
      const metadata = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));
      if (metadata.name === packageName) {
        return {directory, metadata};
      }
    }

    const parent = path.dirname(directory);
    if (parent === directory) {
      throw new Error(`Could not find package root for ${packageName}.`);
    }
    directory = parent;
  }
}

const {metadata: imageSizePackage} = findPackageRoot("image-size");
const majorVersion = Number.parseInt(imageSizePackage.version.split(".")[0], 10);

if (majorVersion < 2) {
  console.log(`Metro image-size adapter not needed for image-size ${imageSizePackage.version}.`);
  process.exit(0);
}

const {directory: metroDirectory} = findPackageRoot("metro");
const metroAssetsPath = path.join(metroDirectory, "src", "Assets.js");
const source = fs.readFileSync(metroAssetsPath, "utf8");
const legacyImport = 'const getImageSize = require("image-size");';
const oldAdapterImport = 'const getImageSize = require("image-size").imageSize;';
const compatibleImport = 'const imageSize = require("image-size").imageSize;\nconst getImageSize = (input) => imageSize(typeof input === "string" ? fs.readFileSync(input) : input);';

if (source.includes(compatibleImport)) {
  console.log("Metro image-size adapter already applied.");
  process.exit(0);
}

if (source.includes(oldAdapterImport)) {
  fs.writeFileSync(metroAssetsPath, source.replace(oldAdapterImport, compatibleImport));
  console.log(`Updated Metro image-size adapter for image-size ${imageSizePackage.version}.`);
  process.exit(0);
}

if (!source.includes(legacyImport)) {
  throw new Error(`Unsupported Metro Assets.js shape at ${metroAssetsPath}; image-size was not patched.`);
}

fs.writeFileSync(metroAssetsPath, source.replace(legacyImport, compatibleImport));
console.log(`Adapted Metro to image-size ${imageSizePackage.version}.`);
