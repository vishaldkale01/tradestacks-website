/**
 * Incremental Astro migration: stage the existing static site into Astro's public folder.
 * Intentionally copy an explicit allowlist, never the whole repository or .env files.
 * Astro builds the new Markdown blog; the legacy HTML routes and roadmap are copied into the build.
 */
import { cp, rm, copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');
const legacyFiles = [
  'index.html', 'platform.html', 'trading-engine.html', 'dashboard.html',
  'architecture.html', 'research.html', 'research-case-study.html',
  'developers.html', 'contact.html', 'styles.css', 'details.css',
  'showcase.css', 'docs.css', 'site.js', 'robots.txt', '_headers', '404.html'
];
await mkdir(publicDir, { recursive: true });
for (const name of legacyFiles) {
  await copyFile(path.join(root, name), path.join(publicDir, name));
}
await mkdir(path.join(publicDir, 'roadmap'), { recursive: true });
await copyFile(path.join(root, 'roadmap/index.html'), path.join(publicDir, 'roadmap/index.html'));
await cp(path.join(root, 'assets'), path.join(publicDir, 'assets'), { recursive: true });
// Keep bookmarked datasets explicitly dated and out of the active report.
const assetRoot = path.join(publicDir, 'assets/v3');
await rm(path.join(assetRoot, 'dashboard-history.js'), {force:true});
for (const file of ['snapshot.json','dashboard-history.json']) {
  const dest = path.join(assetRoot, 'research', file);
  const record = JSON.parse(await readFile(dest, 'utf8'));
  const cutoff = record.metadata?.cutoff ?? record.cutoff;
  if (!Number.isFinite(Date.parse(cutoff))) throw Error('Missing archive cutoff');
  const archive = {status:'Archived', cutoff, currentReport:'/api/research'};
  await writeFile(dest, JSON.stringify({archive,...record}));
}
await copyFile(path.join(root, 'favicon.svg'), path.join(publicDir, 'favicon.svg'));

const posts = (await readdir(path.join(root, 'src/content/blog')))
  .filter(name => name.endsWith('.md'));
const published = [];
for (const name of posts) {
  const source = await readFile(path.join(root, 'src/content/blog', name), 'utf8');
  if (!/^draft:\s*true\s*$/m.test(source.split('---', 3)[1] || '')) published.push(name);
}
const sitePaths = [
  '/', ...legacyFiles.filter(name => name.endsWith('.html') && name !== 'index.html' && name !== '404.html').map(name => '/' + name),
  '/roadmap/', '/blog/', ...published.map(name => '/blog/' + name.slice(0, -3) + '/')
];
const escapeXml = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...sitePaths.map(link => '  <url><loc>https://tradestacks.dev' + escapeXml(link) + '</loc></url>'),
  '</urlset>', ''
].join('\n');
await writeFile(path.join(publicDir, 'sitemap.xml'), sitemap, 'utf8');
console.log('Staged ' + legacyFiles.length + ' preserved website files and ' + published.length + ' published Markdown article routes.');
