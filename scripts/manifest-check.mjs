import fs from "node:fs";
const pkg=JSON.parse(fs.readFileSync("package.json","utf8"));
const required=[
 ["dependencies","expo"],["dependencies","expo-router"],["dependencies","react"],
 ["dependencies","react-native"],["dependencies","@supabase/supabase-js"],
 ["devDependencies","typescript"],["devDependencies","jest"],["devDependencies","jest-expo"]
];
const missing=required.filter(([group,name])=>!pkg[group]?.[name]).map(x=>x.join(":"));
const result={ok:missing.length===0,missing,packageManager:"npm"};
console.log(JSON.stringify(result,null,2));
process.exit(result.ok?0:1);
