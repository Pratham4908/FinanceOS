import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const skipDirs = new Set(["node_modules", ".git", ".expo", "dist", "build", "android", "ios"]);
const source = [];

function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    if (skipDirs.has(name) || name.startsWith("dist-")) continue;
    const fullPath = path.join(dir, name);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) walk(fullPath);
    else if (/\.(ts|tsx|js|jsx)$/.test(name)) source.push(fullPath);
  }
}

function stripCommentsAndTemplateContent(code) {
  let out = "";
  let i = 0;
  let quote = null;
  let inLineComment = false;
  let inBlockComment = false;
  while (i < code.length) {
    const ch = code[i];
    const next = code[i + 1];
    if (inLineComment) {
      if (ch === "\n") {
        inLineComment = false;
        out += "\n";
      }
      i++;
      continue;
    }
    if (inBlockComment) {
      if (ch === "*" && next === "/") {
        inBlockComment = false;
        i += 2;
      } else {
        if (ch === "\n") out += "\n";
        i++;
      }
      continue;
    }
    if (quote) {
      if (ch === "\\") {
        out += quote === "`" ? "" : ch + (next ?? "");
        i += 2;
        continue;
      }
      if (ch === quote) {
        quote = null;
        out += quote === "`" ? "" : ch;
        i++;
        continue;
      }
      if (quote !== "`") out += ch;
      i++;
      continue;
    }
    if (ch === "/" && next === "/") {
      inLineComment = true;
      i += 2;
      continue;
    }
    if (ch === "/" && next === "*") {
      inBlockComment = true;
      i += 2;
      continue;
    }
    if (ch === "'" || ch === '"' || ch === "`") {
      quote = ch;
      if (ch !== "`") out += ch;
      i++;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

walk(root);
const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
const builtins = new Set([
  "assert", "buffer", "child_process", "cluster", "console", "constants", "crypto",
  "dgram", "diagnostics_channel", "dns", "domain", "events", "fs", "http", "http2",
  "https", "module", "net", "os", "path", "perf_hooks", "process", "punycode",
  "querystring", "readline", "repl", "stream", "string_decoder", "sys", "timers",
  "tls", "trace_events", "tty", "url", "util", "v8", "vm", "wasi", "worker_threads", "zlib",
]);

const missing = new Set();
const localMissing = [];

function localExists(file, mod) {
  const base = mod.startsWith("@/")
    ? path.join(root, mod.slice(2))
    : path.resolve(path.dirname(file), mod);
  return [
    base,
    base + ".ts",
    base + ".tsx",
    base + ".js",
    base + ".jsx",
    path.join(base, "index.ts"),
    path.join(base, "index.tsx"),
  ].some(fs.existsSync);
}

const importPattern = /(?:(?:^|[;\n}])\s*(?:import|export)\s+(?:[^"'\n;]*?\s+from\s+)?|\b(?:import|require)\s*\(\s*)["']([^"']+)["']/gm;

for (const file of source) {
  const clean = stripCommentsAndTemplateContent(fs.readFileSync(file, "utf8"));
  for (const m of clean.matchAll(importPattern)) {
    const mod = m[1];
    if (!mod || mod.includes("${") || /\s/.test(mod)) continue;
    if (mod.startsWith(".") || mod.startsWith("@/")) {
      if (!localExists(file, mod)) localMissing.push([path.relative(root, file), mod]);
      continue;
    }
    if (mod.startsWith("http://") || mod.startsWith("https://") || mod.startsWith("node:")) continue;
    if (builtins.has(mod)) continue;
    const top = mod.startsWith("@") ? mod.split("/").slice(0, 2).join("/") : mod.split("/")[0];
    if (["expo", "react", "react-native"].includes(top) && deps[top]) continue;
    if (!deps[top] && !deps[mod]) missing.add(top);
  }
}

const report = {
  sourceFiles: source.length,
  missingDependencies: [...missing].sort(),
  missingLocalImports: localMissing,
  ok: missing.size === 0 && localMissing.length === 0,
};
fs.writeFileSync("docs/STATIC_COMPATIBILITY_AUDIT.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
process.exit(report.ok ? 0 : 1);
