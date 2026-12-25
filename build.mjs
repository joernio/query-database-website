// Creates the website in build/. Needs Node.js 20 or newer and no packages.
import { createHash } from 'node:crypto';
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { renderPage } from './src/page.mjs';

process.chdir(import.meta.dirname);

const queries = JSON.parse(readFileSync('static/json/querydb.json', 'utf8'));
const version = createHash('sha256')
  .update(readFileSync('src/site.js'))
  .update(readFileSync('src/site.css'))
  .digest('hex')
  .slice(0, 10);
const page = renderPage(queries, version);

rmSync('build', {recursive: true, force: true});
cpSync('static', 'build', {recursive: true});
cpSync('src/fonts', 'build/fonts', {recursive: true});
cpSync('src/site.js', 'build/site.js');
cpSync('src/site.css', 'build/site.css');
writeFileSync('build/index.html', page);
console.log(`Created build/ with ${queries.length} queries`);
