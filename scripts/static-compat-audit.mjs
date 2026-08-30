import fs from "node:fs";
import path from "node:path";
const root=process.cwd(), skip=new Set(["node_modules",".git",".expo","dist","build"]), source=[];
function walk(dir){for(const n of fs.readdirSync(dir)){if(skip.has(n))continue;const p=path.join(dir,n),s=fs.statSync(p);if(s.isDirectory())walk(p);else if(/\.(ts|tsx|js|jsx)$/.test(n))source.push(p)}}
walk(root);
const pkg=JSON.parse(fs.readFileSync("package.json","utf8"));
const deps={...(pkg.dependencies||{}),...(pkg.devDependencies||{})};
const builtins=new Set(["assert","buffer","child_process","cluster","console","constants","crypto","dgram","diagnostics_channel","dns","domain","events","fs","http","http2","https","module","net","os","path","perf_hooks","process","punycode","querystring","readline","repl","stream","string_decoder","sys","timers","tls","trace_events","tty","url","util","v8","vm","wasi","worker_threads","zlib"]);
const missing=new Set(),localMissing=[];
function localExists(file,mod){const base=mod.startsWith("@/")?path.join(root,mod.slice(2)):path.resolve(path.dirname(file),mod);return [base,base+".ts",base+".tsx",base+".js",base+".jsx",path.join(base,"index.ts"),path.join(base,"index.tsx")].some(fs.existsSync)}
for(const file of source){const text=fs.readFileSync(file,"utf8");for(const m of text.matchAll(/(?:from\s+|import\s*\(\s*|require\s*\(\s*)["']([^"']+)["']/g)){const mod=m[1];if(mod.startsWith(".")||mod.startsWith("@/")){if(!localExists(file,mod))localMissing.push([path.relative(root,file),mod]);continue}if(mod.startsWith("http://")||mod.startsWith("https://")||mod.startsWith("node:"))continue;if(builtins.has(mod))continue;const top=mod.startsWith("@")?mod.split("/").slice(0,2).join("/"):mod.split("/")[0];if(["expo","react","react-native"].includes(top)&&deps[top])continue;if(!deps[top]&&!deps[mod])missing.add(top)}}
const report={sourceFiles:source.length,missingDependencies:[...missing].sort(),missingLocalImports:localMissing,ok:missing.size===0&&localMissing.length===0};
fs.writeFileSync("docs/STATIC_COMPATIBILITY_AUDIT.json",JSON.stringify(report,null,2));
console.log(JSON.stringify(report,null,2));process.exit(report.ok?0:1);
