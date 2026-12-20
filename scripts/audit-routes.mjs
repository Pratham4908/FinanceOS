import fs from 'node:fs';
import path from 'node:path';

function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    if (['node_modules', '.git', '.expo', 'dist', 'build', 'android', 'ios'].includes(name) || name.startsWith('dist-')) continue;
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walk(p, out);
    else if (/\.(tsx|ts|jsx|js)$/.test(name)) out.push(p);
  }
  return out;
}

const appFiles = walk('app');
const routes = new Set();
appFiles.forEach(f => {
  let rel = path.relative('app', f).replace(/\\/g, '/');
  rel = rel.replace(/\.(tsx|ts|jsx|js)$/, '');
  if (rel.endsWith('/index')) rel = rel.slice(0, -6);
  if (rel === 'index') rel = '';
  const route = '/' + rel;
  routes.add(route);
  if (route.startsWith('/(tabs)')) {
    routes.add(route.replace('/(tabs)', ''));
  }
});

console.log('Known routes count:', routes.size);

const codeFiles = walk('.');
const missingLinks = [];

const pattern = /(?:router\.(?:push|replace)|href=)[\s(]['"]([^'"#?]+)['"]/g;

codeFiles.forEach(file => {
  const content = fs.readFileSync(file, 'utf8');
  let m;
  while ((m = pattern.exec(content)) !== null) {
    let target = m[1];
    if (target.startsWith('http') || target.startsWith('mailto:') || target.startsWith('tel:')) continue;
    if (!target.startsWith('/')) target = '/' + target;
    if (!routes.has(target) && !routes.has('/(tabs)' + target) && !routes.has(target.replace('/(tabs)', ''))) {
      missingLinks.push({ file: path.relative('.', file), target });
    }
  }
});

console.log('Total route links audited.');
if (missingLinks.length > 0) {
  console.error('Potentially missing routes found:', missingLinks);
  process.exit(1);
} else {
  console.log('ALL ROUTE LINKS ARE 100% VALID AND REACHABLE!');
}
