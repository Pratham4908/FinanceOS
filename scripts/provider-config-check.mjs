import fs from "node:fs";
const names=["PROVIDER_CLIENT_ID","PROVIDER_CLIENT_SECRET","PROVIDER_BASE_URL","PROVIDER_REDIRECT_URI","PROVIDER_ENVIRONMENT"];
const env=fs.existsSync(".env.server")?fs.readFileSync(".env.server","utf8"):"";
const values=Object.fromEntries(names.map(n=>[n,new RegExp(`^${n}=.+$`,"m").test(env)]));
const publicLeaks=Object.keys(process.env).filter(k=>/^EXPO_PUBLIC_.*(SECRET|TOKEN|PASSWORD|PIN|CVV)/i.test(k));
const result={values,publicSecretLeakNames:publicLeaks,ok:Object.values(values).every(Boolean)&&publicLeaks.length===0};
console.log(JSON.stringify(result,null,2));
process.exit(result.ok?0:1);
