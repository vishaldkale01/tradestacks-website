/**
 * Static output checks: validate every legacy page, its preserved content,
 * the new blog routes, RSS, sitemap, logo, and internal links.
 * Does not make network calls, touch broker data or require credentials.
 */
import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const mainRoutes = [
  'index.html','platform.html','trading-engine.html','dashboard.html',
  'architecture.html','research.html','research-case-study.html',
  'developers.html','contact.html'
];
const shared = ['roadmap/index.html','assets/v3/roadmap.css','styles.css','details.css','showcase.css','docs.css','site.js','favicon.svg','assets/tradestack-logo.webp','robots.txt','_headers','blog.css','sitemap.xml','rss.xml','blog/index.html'];
const posts = [];
for (const name of (await readdir(path.join(root, 'src/content/blog'))).filter(name => name.endsWith('.md'))) {
  const source = await readFile(path.join(root, 'src/content/blog', name), 'utf8');
  if (!/^draft:\s*true\s*$/m.test(source.split('---', 3)[1] || '')) posts.push(name);
}
for (const name of [...mainRoutes, ...shared, ...posts.map(name => 'blog/' + name.slice(0,-3) + '/index.html')]) {
  const info = await stat(path.join(dist, name));
  assert(info.isFile(), 'Missing built output: ' + name);
}
for (const name of mainRoutes) {
  const before = await readFile(path.join(root, name));
  const after = await readFile(path.join(dist, name));
  assert.deepEqual(after, before, 'Legacy HTML changed unexpectedly: ' + name);
}
const sitemap = await readFile(path.join(dist, 'sitemap.xml'), 'utf8');
const rss = await readFile(path.join(dist, 'rss.xml'), 'utf8');
assert(rss.includes('<rss version="2.0">'), 'RSS feed missing');
assert(sitemap.includes('https://tradestacks.dev/blog/'), 'Blog missing from sitemap');
for (const md of posts) {
  const slug = md.slice(0,-3);
  const page = await readFile(path.join(dist,'blog',slug,'index.html'),'utf8');
  assert(sitemap.includes('https://tradestacks.dev/blog/' + slug + '/'), 'Article missing from sitemap: ' + slug);
  assert(rss.includes('/blog/' + slug + '/'), 'Article missing from RSS: ' + slug);
  assert(page.includes('<h1'), 'Article heading missing: ' + slug);
  assert(page.includes('tradestack-logo.webp'), 'Brand absent: ' + slug);
  assert(page.includes('rel="canonical"'), 'Article canonical URL missing: ' + slug);
}
for (const file of [...mainRoutes,'roadmap/index.html','blog/index.html',...posts.map(name=>'blog/'+name.slice(0,-3)+'/index.html')]) {
  const html = await readFile(path.join(dist,file),'utf8');
  assert(html.includes('href="/blog/"'), 'Journal link missing on ' + file);
  for (const [,uri] of html.matchAll(/\b(?:src|href)="(\/[^"#?]+)"/g)) {
    if (uri.startsWith('//')) continue;
    if (uri === '/api/research') {
      const routes = JSON.parse(await readFile(path.join(dist,'_routes.json'),'utf8'));
      assert(routes.include.includes(uri));
      assert((await stat(path.join(root,'functions/api/research.js'))).isFile());
      continue;
    }
    const filePath = uri === '/' ? path.join(dist,'index.html') : path.join(dist, uri.replace(/^\//,''));
    let found = false;
    for (const variant of [filePath, path.join(filePath,'index.html'),filePath+'.html']) {
      try { if ((await stat(variant)).isFile()) { found = true; break; } } catch { /* try next */ }
    }
    assert(found, 'Broken local link in ' + file + ': ' + uri);
  }
}
console.log('PASS: ' + mainRoutes.length + ' unchanged legacy pages; ' + posts.length + ' Astro articles, sitemap, RSS, links and brand assets verified.');

const snapshot = JSON.parse(await readFile(path.join(dist,'assets/v3/research/snapshot.json'),'utf8'));
for (const key of ['monthly','sessions','strategies','market-regimes','direction','exit-analysis']) {
 const rows=snapshot[key]; assert.equal(rows.reduce((s,r)=>s+r.trades,0),snapshot.summary.trades,key+' trade count');
 assert(Math.abs(rows.reduce((s,r)=>s+r.net,0)-snapshot.summary.net)<0.02,key+' net reconciliation');
}
assert.equal(snapshot.signals.unique_exact_matches,snapshot.summary.trades);
for(const name of ['tokens.css','editorial.css','homepage.css','instrument.js']) assert((await stat(path.join(dist,'assets/v3',name))).isFile());
const history = JSON.parse(await readFile(path.join(dist,'assets/v3/research/dashboard-history.json'),'utf8'));
for (const file of [snapshot,history]) {
  assert.equal(file.archive.status,'Archived');
  assert.equal(file.archive.cutoff,snapshot.metadata.cutoff);
}
assert.equal(history.cutoff,snapshot.metadata.cutoff);
await assert.rejects(stat(path.join(dist,'assets/v3/dashboard-history.js')), {code:'ENOENT'});
console.log('PASS: dated archives and shared assets');

for (const page of [...mainRoutes,'roadmap/index.html','blog/index.html',...posts.map(name=>'blog/'+name.slice(0,-3)+'/index.html'),'404.html']) {const html=await readFile(path.join(dist,page),'utf8');assert(html.includes('/assets/v3/theme.js'),page+' theme boot missing');assert(html.includes('id="theme-preference"'),page+' theme selector missing');}
console.log('PASS: theme boot and selector present on all public routes and 404');

const roadmap = await readFile(path.join(dist,'roadmap/index.html'),'utf8');
const home = await readFile(path.join(dist,'index.html'),'utf8');
assert(sitemap.includes('https://tradestacks.dev/roadmap/'), 'Roadmap missing from sitemap');
assert(home.includes('href="/roadmap/"'), 'Home roadmap link missing');
assert(!home.includes('class="rm-card"'), 'Detailed roadmap leaked into homepage');
assert(roadmap.includes('class="rm-focus"'), 'Next release focus missing');
assert(roadmap.includes('class="rm-release rm-history"'), 'Development history missing');
assert.equal((roadmap.match(/class="rm-history-list"/g)||[]).length,1);
assert(!roadmap.includes('data-rm-tab'), 'Old tab navigation remains');
assert.deepEqual([...roadmap.matchAll(/github\.com\/vishaldkale01\/tradestacks-website\/issues\/(\d+)/g)].map(m=>Number(m[1])).sort((a,b)=>a-b),Array.from({length:18},(_,i)=>i+13));
console.log('PASS: compact homepage, dedicated roadmap route and issue coverage');

const themedPages = [...new Set([...mainRoutes, 'roadmap/index.html', '404.html', 'blog/index.html',
  ...posts.map(name => 'blog/' + name.slice(0, -3) + '/index.html')])];
for (const page of themedPages) {
  const html = await readFile(path.join(dist, page), 'utf8');
  for (const file of ['/styles.css', '/assets/v3/site-theme.css', '/assets/v3/theme.js']) {
    assert(html.includes('"' + file + '"'), page + ' is missing ' + file);
    assert((await stat(path.join(dist, file))).isFile());
  }
  assert.equal(html.match(/id="theme-preference"/g)?.length, 1, page + ' must have one theme selector');
}
const workspaceHtml = await readFile(path.join(dist, 'assets/v3/workspace/index.html'), 'utf8');
assert(workspaceHtml.includes('value="site"'), 'Workspace must support following the site theme');
console.log('PASS: shared styles and theme controls on ' + themedPages.length + ' pages plus workspace');

for (const html of [home,workspaceHtml]) {
  assert.match(html, /<noscript>[^<]*<p>[^<]*<a href="\/api\/research"/);
  assert.doesNotMatch(html, /research\/(?:snapshot|dashboard-history)\.json|Loading…|₹2,022.11|Awaiting report/);
}
assert.match(home,/id="overview-data" hidden/);
assert.match(home,/id="report-data" hidden/);
assert.match(workspaceHtml,/body:not\(\.report-ready\)/);
await import('./check-research-feed.mjs');
