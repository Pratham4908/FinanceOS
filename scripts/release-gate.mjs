import {spawnSync} from "node:child_process";
import fs from "node:fs";

const npmCmd = process.platform === "win32" ? "npm.cmd" : "npm";
const steps=[
 ["release audit",[npmCmd,"run","release:audit"]],
 ["manifest check",[npmCmd,"run","manifest:check"]],
 ["typecheck",[npmCmd,"run","typecheck"]],
 ["tests",[npmCmd,"test","--","--runInBand"]],
 ["lint",[npmCmd,"run","lint"]],
 ["expo doctor",[npmCmd,"run","doctor"]]
];

const results=[];
for(const [name,cmd] of steps){
 const r=spawnSync(cmd[0],cmd.slice(1),{stdio:"inherit",shell:process.platform==="win32"});
 const code=typeof r.status==="number"?r.status:1;
 results.push({name,command:cmd.join(" "),exitCode:code});
 if(code!==0){
  fs.writeFileSync("release-gate-result.json",JSON.stringify({passed:false,results},null,2));
  process.exit(code);
 }
}
fs.writeFileSync("release-gate-result.json",JSON.stringify({passed:true,results},null,2));
console.log("\nFinance OS RELEASE GATE: PASS\n");
