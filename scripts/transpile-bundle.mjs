import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import babel from '@babel/core';

const require = createRequire(import.meta.url);

const jsDir = 'dist/_expo/static/js/android';
const files = fs.readdirSync(jsDir).filter(f => f.endsWith('.js') && !f.endsWith('.transpiled.js'));
if (files.length === 0) {
  console.error('No .js bundle found in', jsDir);
  process.exit(1);
}

const targetFile = path.join(jsDir, files[0]);
console.log('Reading bundle:', targetFile);
const code = fs.readFileSync(targetFile, 'utf8');

console.log('Transpiling with Babel for Hermes engine compatibility...');
const startTime = Date.now();

const candidatePlugins = [
  '@babel/plugin-transform-optional-chaining',
  '@babel/plugin-transform-nullish-coalescing-operator',
  '@babel/plugin-transform-logical-assignment-operators',
  '@babel/plugin-transform-class-properties',
  '@babel/plugin-transform-private-methods',
  '@babel/plugin-transform-private-property-in-object',
  '@babel/plugin-transform-async-to-generator',
  '@babel/plugin-transform-classes'
];

const plugins = [];
for (const p of candidatePlugins) {
  try {
    plugins.push(require.resolve(p));
    console.log('Using plugin:', p);
  } catch {
    // Plugin not present
  }
}

const result = babel.transformSync(code, {
  configFile: false,
  babelrc: false,
  compact: true,
  minified: false,
  plugins: plugins
});

let finalCode = result.code;
const target = 'var o=s(e);if(!o)throw new Error(`Cannot find native module \'${e}\'`);return o;}';
const replacement = 'var o=s(e);if(!o){if(e==="ExpoUI")return{isDynamicColorAvailable:false,getMaterialColors:function(){return null;},SwitchDefaultIconSize:24,ViewPrototypes:{}};throw new Error(`Cannot find native module \'${e}\'`);}return o;}';

const unminifiedTarget = "if(!nativeModule){throw new Error(`Cannot find native module '${moduleName}'`);}";
const unminifiedReplacement = "if(!nativeModule){if(moduleName===\"ExpoUI\")return{isDynamicColorAvailable:false,getMaterialColors:function(){return null;},SwitchDefaultIconSize:24,ViewPrototypes:{}};throw new Error(`Cannot find native module '${moduleName}'`);}";

if (finalCode.includes(unminifiedTarget)) {
  finalCode = finalCode.replace(unminifiedTarget, unminifiedReplacement);
  console.log('Successfully patched unminified requireNativeModule to stub ExpoUI safely');
} else if (finalCode.includes(target)) {
  finalCode = finalCode.replace(target, replacement);
  console.log('Successfully patched minified requireNativeModule to stub ExpoUI safely');
} else {
  const nativeModuleRegex = /function\s+requireNativeModule\(([\w$]+)\)\s*\{([\s\S]*?)if\s*\(!([\w$]+)\)\s*\{/g;
  if (nativeModuleRegex.test(finalCode)) {
    finalCode = finalCode.replace(nativeModuleRegex, (match, p1, p2, p3) => {
      return `function requireNativeModule(${p1}){${p2}if(!${p3}){if(${p1}==="ExpoUI")return{isDynamicColorAvailable:false,getMaterialColors:function(){return null;},SwitchDefaultIconSize:24,ViewPrototypes:{}};`;
    });
    console.log('Successfully patched requireNativeModule via regex fallback');
  } else {
    console.warn('Target string not found in bundle for patching requireNativeModule');
  }
}

const boolTarget = 'e.parseBooleanToOptionalBooleanNativeProp=function(t){switch(t){case void 0:return\'undefined\';case!0:return\'true\';case!1:return\'false\';}};';
const boolReplacement = 'e.parseBooleanToOptionalBooleanNativeProp=function(t){return t;};';

const unminifiedBool = "function parseBooleanToOptionalBooleanNativeProp(prop){switch(prop){case undefined:return'undefined';case true:return'true';case false:return'false';}}";
const unminifiedBoolReplacement = "function parseBooleanToOptionalBooleanNativeProp(prop){return prop;}";

if (finalCode.includes(unminifiedBool)) {
  finalCode = finalCode.replace(unminifiedBool, unminifiedBoolReplacement);
  console.log('Successfully patched unminified parseBooleanToOptionalBooleanNativeProp');
} else if (finalCode.includes(boolTarget)) {
  finalCode = finalCode.replace(boolTarget, boolReplacement);
  console.log('Successfully patched minified parseBooleanToOptionalBooleanNativeProp');
} else {
  const boolRegex = /function\s+parseBooleanToOptionalBooleanNativeProp\(([\w$]+)\)\s*\{[\s\S]*?case\s+false:return'false';\}\}/g;
  if (boolRegex.test(finalCode)) {
    finalCode = finalCode.replace(boolRegex, 'function parseBooleanToOptionalBooleanNativeProp($1){return $1;}');
    console.log('Successfully patched parseBooleanToOptionalBooleanNativeProp via regex fallback');
  } else {
    console.warn('boolTarget not found in bundle');
  }
}

const outPath = targetFile; // Overwrite in place
fs.writeFileSync(outPath, finalCode, 'utf8');
console.log(`Transpilation complete in ${(Date.now() - startTime) / 1000}s. New size: ${finalCode.length} bytes`);

console.log('Compiling to Hermes Bytecode v96 using hermesc.exe...');
const { execFileSync } = await import('node:child_process');
const hbcPath = path.join(jsDir, 'index.hbc');
execFileSync('package/hermesc/win64-bin/hermesc.exe', [
  '-emit-binary',
  '-w',
  '-out',
  hbcPath,
  outPath
], { maxBuffer: 50 * 1024 * 1024 });
console.log('Hermes bytecode v96 compiled successfully to:', hbcPath, '(' + fs.statSync(hbcPath).size + ' bytes)');
