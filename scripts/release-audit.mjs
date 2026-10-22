import fs from "node:fs";
import path from "node:path";

const root=process.cwd();
const skip=new Set(["node_modules",".git",".expo","dist","build"]);
const exts=new Set([".ts",".tsx",".js",".jsx",".sql",".json"]);
const forbidden=[
  {name:"bank password literal",re:/bankPassword\s*[:=]/i},
  {name:"UPI PIN literal",re:/upiPin\s*[:=]/i},
  {name:"CVV literal",re:/cvv\s*[:=]/i},
  {name:"OTP literal",re:/\botp\s*[:=]/i},
  {name:"provider access token literal",re:/providerAccessToken\s*[:=]/i}
];
function walk(dir,out=[]){
 for(const name of fs.readdirSync(dir)){
  if(skip.has(name))continue;
  const p=path.join(dir,name),st=fs.statSync(p);
  if(st.isDirectory())walk(p,out);
  else if(exts.has(path.extname(name)))out.push(p);
 }
 return out;
}
const findings=[];
for(const file of walk(root)){
 const text=fs.readFileSync(file,"utf8");
 for(const rule of forbidden)if(rule.re.test(text))findings.push({file:path.relative(root,file),rule:rule.name});
}
const required=[
 "app.config.js","eas.json",".env.example","supabase/verification.sql",
 "supabase/schema-contract.md","docs/SMOKE_TEST.md","docs/SECURITY_REVIEW.md"
];
const missing=required.filter(x=>!fs.existsSync(path.join(root,x)));
const result={ok:findings.length===0&&missing.length===0,findings,missing,scannedAt:new Date().toISOString()};
fs.writeFileSync(path.join(root,"release-audit.json"),JSON.stringify(result,null,2));
console.log(JSON.stringify(result,null,2));
process.exit(result.ok?0:1);
