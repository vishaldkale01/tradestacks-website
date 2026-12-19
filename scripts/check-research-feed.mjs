import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
const read=name=>readFileSync(new URL('../assets/v3/'+name,import.meta.url),'utf8');
const data=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):{
  schema:1,snapshot:JSON.parse(read('research/snapshot.json')),
  history:JSON.parse(read('research/dashboard-history.json'))
};
const {onRequestGet}=await import('../functions/api/research.js');
const env={RESEARCH:{get:async key=>{
  assert.equal(key,'research-latest');
  return JSON.stringify(data);
}}};
const context={AbortSignal,location:{hostname:'test.tradestacks-website.pages.dev'},
  fetch:async url=>{
    assert.equal(url,'/api/research');
    return onRequestGet({env});
  }};
for(const binding of [undefined,{get:async()=>null},{get:async()=>{throw Error('quota')}}]){
  const response=await onRequestGet({env:{RESEARCH:binding}});
  assert.equal(response.status,503);
  assert.equal(response.headers.get('cache-control'),'no-store');
}
runInNewContext(read('research-feed.js'),context);
const [d,h]=await context.loadResearch();
assert.equal(d.summary.trades,h.trades.length);
for(const damage of [
  x=>x.history.cutoff='different',
  x=>x.history.trades.pop(),
  x=>x.snapshot.summary.net+=1,
  x=>x.snapshot.sessions[0].cumulative+=10,
  x=>x.snapshot.summary.losses='invalid'
]){
 const invalid=structuredClone(data);
 damage(invalid);
 assert.throws(()=>context.validateResearch(invalid));
}
context.fetch=async()=>({ok:false});
await assert.rejects(context.loadResearch('https://example.invalid/'),/unavailable/);
console.log('PASS research feed and error cases');
const production={AbortSignal,location:{hostname:'tradestacks.dev'},fetch:async path=>{
  assert.ok(path.startsWith('/assets/v3/research/'));
  return Response.json(JSON.parse(read(path.slice('/assets/v3/'.length))));
}};
runInNewContext(read('research-feed.js'),production);
await production.loadResearch();
assert.match(production.reportTime(h.cutoff),/^Archived/);
if(d.metadata.status==='Synthetic test only') assert.match(context.reportTime(h.cutoff),/^Synthetic/);
console.log('PASS Pages Function, preview mode and production archive isolation');
