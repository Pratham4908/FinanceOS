import {execFileSync} from "node:child_process";
import fs from "node:fs";
const commands=["node","npm","npx"];
const out={};
for(const c of commands){
 try{out[c]=execFileSync(c,["--version"],{encoding:"utf8"}).trim()}catch{out[c]="unavailable"}
}
out.packageManager=fs.existsSync("package-lock.json")?"npm-lock":fs.existsSync("yarn.lock")?"yarn":"unknown";
out.nodeModules=fs.existsSync("node_modules");
out.expoInstalled=fs.existsSync("node_modules/expo");
out.jestInstalled=fs.existsSync("node_modules/jest");
fs.writeFileSync("toolchain-probe.json",JSON.stringify(out,null,2));
console.log(JSON.stringify(out,null,2));
