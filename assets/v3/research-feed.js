const PREVIEW_FEED = globalThis.location?.hostname.endsWith('.tradestacks-website.pages.dev');
let syntheticFeed = false;
function validateResearch({schema, snapshot: d, history: h}) {
  const n = d.summary.trades;
  const valid = Number.isFinite;
  if (schema !== 1 || !Number.isInteger(n) || n < 1 || n !== h.trades.length ||
      !valid(Date.parse(h.cutoff)) || h.cutoff !== d.metadata.cutoff ||
      !d.sessions.length || d.sessions.length !== d.metadata.usable_dates ||
      ![d.summary.net,d.summary.gross,d.summary.charges,d.summary.win_rate,d.summary.drawdown].every(valid) ||
      !(d.summary.profit_factor === null || valid(d.summary.profit_factor)) ||
      !Array.isArray(h.market) || !Array.isArray(d.metadata.excluded_only_dates))
    throw Error('Incomplete research bundle');
  if (![d.summary.wins,d.summary.losses,h.signal_matches].every(x=>Number.isInteger(x)&&x>=0&&x<=n) ||
      d.summary.wins !== h.trades.filter(t=>t.net>0).length ||
      d.summary.losses !== h.trades.filter(t=>t.net<0).length ||
      Math.abs(d.summary.win_rate-d.summary.wins/n)>1e-8 ||
      !d.signals || d.signals.unique_exact_matches!==h.signal_matches ||
      d.metadata.coverage.length!==2 || d.metadata.coverage.some(x=>!/^\d{4}-\d{2}-\d{2}$/.test(x)))
    throw Error('Invalid summary');
  const dates = new Map();
  for (const t of h.trades) {
    if (![t.net,t.gross,t.charges].every(valid) || Math.abs(t.gross-t.charges-t.net) > .02000001)
      throw Error('Trade mismatch');
    const v = dates.get(t.date) || {count:0,net:0};
    v.count++;
    v.net += t.net;
    dates.set(t.date,v);
  }
  let net = 0, previous = '';
  for (const s of d.sessions) {
    const day = dates.get(s.date);
    if (!day || s.date <= previous || !/^\d{4}-\d{2}-\d{2}$/.test(s.date) ||
        !valid(s.net) || !valid(s.cumulative) || day.count !== s.trades ||
        Math.abs(day.net-s.net) > .01 || Math.abs((net+=s.net)-s.cumulative) > .01)
      throw Error('Session mismatch');
    previous = s.date;
    dates.delete(s.date);
  }
  if (dates.size || Math.abs(net-d.summary.net) > .01 ||
      Math.abs(d.summary.gross-d.summary.charges-net) > .01)
    throw Error('Ledger mismatch');
  for (const k of ['monthly','strategies','direction','exit-analysis','market-regimes','accounting-era']) {
    if (!Array.isArray(d[k]) || d[k].some(r=>/[<>&"']/.test(String(r.category || r.month))))
      throw Error('Invalid report');
  }
  if (h.decisions !== undefined) {
    const fields = ['generated','rejected','ignored','no_signal'];
    const remaining = new Set(d.sessions.map(row=>row.date));
    const totals = Object.fromEntries(fields.map(k=>[k,0]));
    if (!Array.isArray(h.decisions)) throw Error('Invalid decisions');
    for (const row of h.decisions) {
      if (!remaining.delete(row.date) || !Number.isSafeInteger(row.total) || row.total < 1 ||
          fields.some(k=>!Number.isSafeInteger(row[k]) || row[k]<0) ||
          fields.reduce((sum,k)=>sum+row[k],0)!==row.total)
        throw Error('Invalid decision counts');
      for (const k of fields) totals[k]+=row[k];
    }
    for (const k of fields) {
      if (remaining.size ? d.signals[k]!=null : totals[k]!==d.signals[k])
        throw Error('Decision coverage mismatch');
    }
    const marketDates=new Set(d.sessions.map(row=>row.date));
    for (const row of h.market) {
      if (!marketDates.delete(row.date) || row.instrument!=='Nifty Bank' ||
          typeof row.stale!=='boolean' || !/^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(row.time) ||
          [row.spot,row.pcr,row.vwap].some(n=>n!=null&&!Number.isFinite(n)))
        throw Error('Invalid observation');
    }
  }
  return [d,h];
}
async function loadResearch() {
  async function read(path) {
    const r = await fetch(path,{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(15000)});
    if (!r.ok) throw Error('Research unavailable');
    return r.json();
  }
  const bundle = await read('/api/research');
  if (bundle.archive || bundle.snapshot?.archive || bundle.history?.archive)
    throw Error('Archived report');
  const pair = validateResearch(bundle);
  syntheticFeed = pair[0].metadata.status === 'Synthetic test only';
  if (syntheticFeed && !PREVIEW_FEED) throw Error('Synthetic feed outside preview');
  if (syntheticFeed && globalThis.document) {
    const notice = document.createElement('div');
    notice.textContent = 'Synthetic preview · All research figures on this page are test data.';
    notice.setAttribute('role','status');
    notice.style.cssText = 'padding:12px;text-align:center;background:#ffdc88;color:#171d29;font:600 14px system-ui';
    document.body.prepend(notice);
  }
  return pair;
}

function reportDownload(snapshot) {
  const link = document.createElement('a');
  const cutoff = new Date(snapshot.metadata.cutoff).toISOString().replaceAll(':','-');
  link.id = 'export-snapshot';
  link.download = (syntheticFeed ? 'synthetic-' : 'paper-report-') + cutoff + '.json';
  link.textContent = 'Download this summary (JSON)';
  link.href = URL.createObjectURL(new Blob([JSON.stringify(snapshot)], {type:'application/json'}));
  return link;
}

function reportTime(cutoff) {
  const age = Date.now()-Date.parse(cutoff);
  const label = syntheticFeed ? 'Synthetic test' : age>96*3600000 ? 'Stale' : 'Provisional';
  return label+' · '+new Date(cutoff).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST';
}
function drawOverview(d) {
  const stats = document.querySelectorAll('.terminal .stats b'), s=d.summary;
  const values = [s.net.toLocaleString('en-IN',{style:'currency',currency:'INR'}),s.trades,
    (s.win_rate*100).toFixed(2)+'%',s.profit_factor?.toFixed(2) ?? '—'];
  stats.forEach((el,i)=>el.textContent=values[i]);
  stats[0].style.color = s.net < 0 ? 'var(--ts-negative)' : 'var(--ts-positive)';
  document.getElementById('feed-status').textContent =
    d.sessions.length+' dates · '+d.metadata.coverage.join(' – ')+' · '+reportTime(d.metadata.cutoff);
  for (const field of ['net','cumulative']) {
    const g = document.querySelector('.plot .'+field);
    const vals=d.sessions.map(r=>r[field]);
    const hi=vals.reduce((a,b)=>Math.max(a,b),0), lo=vals.reduce((a,b)=>Math.min(a,b),0);
    const y=v=>150-134*(v-lo)/(hi-lo||1);
    const step=840/vals.length;
    const points=vals.map((v,i)=>[step*(i+.5),y(v)]);
    function add(tag,attrs,parent=g) {
      const node=document.createElementNS('http://www.w3.org/2000/svg',tag);
      for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v);
      parent.append(node);
      return node;
    }
    g.replaceChildren();
    add('path',{d:'M0 '+y(0)+'h840',stroke:'#69819d','stroke-dasharray':'5 5'});
    if(field==='cumulative') {
      const path=points.join(' ');
      add('polygon',{points:'0,160 '+path+' 840,160',fill:'url(#ocean)'});
      add('polyline',{points:path,fill:'none',stroke:'currentColor','stroke-width':3});
    }
    points.forEach(([x,py],i)=>{
      const node=field==='net' ? add('rect',{x:x-step*.32,y:Math.min(py,y(0)),
        width:step*.64,height:Math.abs(y(0)-py),fill:vals[i]<0?'var(--ts-negative)':'var(--ts-positive)'})
        :add('circle',{cx:x,cy:py,r:Math.min(4,step/2)});
      add('title',{},node).textContent=d.sessions[i].date+' · ₹'+vals[i].toFixed(2);
    });
  }
}
