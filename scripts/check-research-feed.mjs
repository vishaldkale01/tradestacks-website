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
await assert.rejects(context.loadResearch(),/unavailable/);
console.log('PASS research feed and error cases');
// No host may substitute an archived report on a failed refresh.
for (const hostname of ['localhost','tradestacks.dev','other.example']) {
  const calls=[];
  const test={AbortSignal,location:{hostname},fetch:async path=>{
    calls.push(path);
    return new Response(null,{status:503});
  }};
  runInNewContext(read('research-feed.js'),test);
  await assert.rejects(test.loadResearch(),/unavailable/);
  assert.deepEqual(calls,['/api/research']);
  test.fetch=async()=>Response.json({...data,archive:{status:'Archived'}});
  await assert.rejects(test.loadResearch(),/Archived report/);
}
let blob;
context.document={createElement:()=>({})};
context.URL={createObjectURL:value=>{blob=value;return 'blob:report'}};
context.Blob=Blob;
const link=context.reportDownload(d);
assert.deepEqual(JSON.parse(await blob.text()),data.snapshot);
assert.ok(link.download.includes(h.cutoff.slice(0,10)));
assert.equal(link.href,'blob:report');
if(d.metadata.status==='Synthetic test only') assert.match(context.reportTime(h.cutoff),/^Synthetic/);
for (const hostname of ['tradestacks.dev','www.tradestacks.dev','tradestacks-website.pages.dev']) {
  const candidate=structuredClone(data);
  const site={AbortSignal,location:{hostname},fetch:async path=>{
    assert.equal(path,'/api/research');
    return Response.json(candidate);
  }};
  runInNewContext(read('research-feed.js'),site);
  if(d.metadata.status!=='Synthetic test only'){
    const [live]=await site.loadResearch();
    assert.equal(live.summary.trades,h.trades.length);
    assert.doesNotMatch(site.reportTime(h.cutoff),/^Archived/);
  }
  candidate.snapshot.metadata.status='Synthetic test only';
  await assert.rejects(site.loadResearch(),/Synthetic feed outside preview/);
}
console.log('PASS production feed, preview isolation and download consistency');

const enriched=structuredClone(data);
const sample={generated:3,rejected:4,ignored:1,no_signal:2};
enriched.history.decisions=d.sessions.map(({date})=>({date,...sample,total:10}));
for(const [key,value] of Object.entries(sample)) enriched.snapshot.signals[key]=value*d.sessions.length;
const point={instrument:'Nifty Bank',time:'14:15:00',date:d.sessions[0].date,spot:123,stale:true};
enriched.history.market=[point];
context.validateResearch(enriched);
for(const damage of [
  x=>x.history.decisions[0].total++,
  x=>x.history.decisions.push(x.history.decisions[0]),
  x=>x.history.decisions.pop(),
  x=>x.history.market.push(point),
  x=>x.history.market[0].time='30:00:01',
  x=>x.history.market[0].stale=null
]){
 const invalid=structuredClone(enriched);
 damage(invalid);
 assert.throws(()=>context.validateResearch(invalid));
}
console.log('PASS decision counts and market observations');
