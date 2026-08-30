import fs from "node:fs";
const result={
 packageLock:fs.existsSync("package-lock.json"),
 nodeModules:fs.existsSync("node_modules"),
 expo:fs.existsSync("node_modules/expo"),
 jest:fs.existsSync("node_modules/jest")
};
result.readyForCi=result.packageLock&&result.nodeModules;
console.log(JSON.stringify(result,null,2));
process.exit(result.readyForCi?0:1);
