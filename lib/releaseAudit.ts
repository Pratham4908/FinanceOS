import {readFileSync,readdirSync,statSync} from "fs";
import {join} from "path";

const forbidden=[
 /console\.(log|debug)\([^)]*(password|pin|otp|cvv|token)/i,
 /bankPassword\s*[:=]/i,
 /upiPin\s*[:=]/i,
 /cvv\s*[:=]/i,
 /providerAccessToken\s*[:=]/i
];
const skip=new Set(["node_modules",".git",".expo","dist","build"]);
function walk(dir:string,out:string[]=[]):string[]{for(const n of readdirSync(dir)){if(skip.has(n))continue;const p=join(dir,n);const s=statSync(p);if(s.isDirectory())walk(p,out);else if(/\.(ts|tsx|js|jsx)$/.test(n))out.push(p)}return out}
export function auditFiles(root:string){const findings:{file:string;rule:string}[]=[];for(const file of walk(root)){const text=readFileSync(file,"utf8");for(const rule of forbidden)if(rule.test(text))findings.push({file,rule:String(rule)});}return findings}
