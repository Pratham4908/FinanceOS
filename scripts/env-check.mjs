import fs from "node:fs";
const env=fs.existsSync(".env")?fs.readFileSync(".env","utf8"):"";
const keys=["EXPO_PUBLIC_SUPABASE_URL","EXPO_PUBLIC_SUPABASE_ANON_KEY"];
const result={};
for(const k of keys)result[k]=new RegExp(`^${k}=.+$`,"m").test(env);
result.ok=Object.values(result).every(Boolean);
console.log(JSON.stringify(result,null,2));
process.exit(result.ok?0:1);
