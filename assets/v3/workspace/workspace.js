(()=>{'use strict';const $=id=>document.getElementById(id),m=n=>Number.isFinite(n)?new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2,minimumFractionDigits:2}).format(n):'Unavailable',v=n=>n==null?'Unavailable':String(n),e=(tag,t)=>{let a=document.createElement(tag);if(t!=null)a.textContent=t;return a},put=(id,t)=>$(id).textContent=t;const tabs=[...document.querySelectorAll('[role=tab]')],titles=['Session overview','Configuration','Past paper sessions','Paper trade history','Signal history','Analytics'];function navigate(i,focus){tabs.forEach((t,k)=>{t.classList.toggle('selected',i===k);t.setAttribute('aria-selected',String(i===k));t.tabIndex=i===k?0:-1;$(t.dataset.page).hidden=i!==k});put('breadcrumb',tabs[i].textContent.trim());put('pageTitle',titles[i]);if(focus)tabs[i].focus();resize()}tabs.forEach((t,i)=>{t.onclick=()=>navigate(i,false);t.onkeydown=x=>{let n={ArrowDown:i+1,ArrowRight:i+1,ArrowUp:i-1,ArrowLeft:i-1,Home:0,End:tabs.length-1}[x.key];if(n!==undefined){x.preventDefault();navigate((n+tabs.length)%tabs.length,true)}}});const workspace=document.querySelector('.workspace');let resizeFrame=0;function resize(){if(!window.frameElement||!workspace)return;cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{const height=Math.ceil(workspace.getBoundingClientRect().height);if(height>0&&Math.abs(window.frameElement.getBoundingClientRect().height-height-2)>1)window.frameElement.style.height=(height+2)+'px'})}if(window.frameElement){document.documentElement.classList.add('embedded-workspace');if(window.ResizeObserver)new ResizeObserver(resize).observe(workspace);window.addEventListener('resize',resize);document.fonts?.ready.then(resize);}
const scheme=matchMedia('(prefers-color-scheme: dark)');
const picker=$('themeSelect');
const embedded=window.parent!==window;
function theme(){
 let mode=picker.value;
 if(mode==='site'){
   let saved;
   try{saved=embedded?parent.document.documentElement.dataset.theme:localStorage.getItem('tradestack-theme')}catch{}
   mode=['dark','light'].includes(saved)?saved:(scheme.matches?'dark':'light');
 }
 document.body.classList.remove('theme-light','theme-blue','theme-dark','theme-black');
 document.body.classList.add('theme-'+mode);
 document.documentElement.style.colorScheme=['dark','black'].includes(mode)?'dark':'light';
}
picker.value='site';
if(!embedded){
 try{const saved=localStorage.getItem('tradestack-workspace-theme');if(['light','blue','dark','black'].includes(saved))picker.value=saved}catch{}
}
picker.onchange=()=>{theme();if(!embedded)try{localStorage.setItem('tradestack-workspace-theme',picker.value)}catch{}};
scheme.addEventListener('change',theme);
window.addEventListener('storage',theme);
if(embedded)try{new MutationObserver(()=>{picker.value='site';theme()}).observe(parent.document.documentElement,{attributes:true,attributeFilter:['data-theme-preference']})}catch{}
theme();

const PAGE_SIZE=5,tableStates=new Map(),barStates=new Map();
function pagination(parent,state,total,draw,label){let p=state.pager;if(!p){p=e('div');p.className='workspace-pagination';const status=e('span'),prev=e('button','← Previous'),next=e('button','Next →');status.setAttribute('role','status');prev.type=next.type='button';prev.setAttribute('aria-label','Previous '+label+' page');next.setAttribute('aria-label','Next '+label+' page');p.append(status,prev,next);parent.after(p);state.pager=p;state.status=status;state.prev=prev;state.next=next;prev.onclick=()=>{state.page--;draw();if(prev.disabled)next.focus()};next.onclick=()=>{state.page++;draw();if(next.disabled)prev.focus()}}state.status.textContent='Showing '+(total?state.page*PAGE_SIZE+1:0)+'–'+Math.min(total,(state.page+1)*PAGE_SIZE)+' of '+total+' · Page '+(state.page+1)+' / '+Math.max(1,Math.ceil(total/PAGE_SIZE));state.prev.disabled=state.page===0;state.next.disabled=(state.page+1)*PAGE_SIZE>=total;p.hidden=total<=PAGE_SIZE}
function rows(id,data){const b=$(id),table=b.closest('table'),wrap=table.parentElement;let state=tableStates.get(id)||{page:0};state.page=0;state.data=data;tableStates.set(id,state);function draw(){state.page=Math.max(0,Math.min(state.page,Math.max(0,Math.ceil(state.data.length/PAGE_SIZE)-1)));b.replaceChildren();for(const row of state.data.slice(state.page*PAGE_SIZE,(state.page+1)*PAGE_SIZE)){let tr=e('tr');for(const value of row){let td=e('td',v(value));if(typeof value==='string'&&/^-₹|^−₹/.test(value))td.classList.add('an-neg');tr.append(td)}b.append(tr)}if(!state.data.length){let tr=e('tr'),td=e('td','No matching records');td.colSpan=table.querySelectorAll('thead th').length;tr.append(td);b.append(tr)}pagination(wrap,state,state.data.length,draw,id);resize()}draw()}
function grid(id,items,tag='div'){let host=$(id);host.replaceChildren(...items.map(([a,b])=>{let x=e(tag);x.append(e(tag==='div'?'span':'dt',a),e(tag==='div'?'b':'dd',v(b)));return x}))}
const group=(rs,key)=>{let a=new Map();for(let r of rs){let k=key(r)||'Unavailable',x=a.get(k)||{name:k,count:0,net:0};x.count++;x.net+=r.net;a.set(k,x)}return [...a.values()].sort((x,y)=>y.count-x.count)};
function bars(id,items,byNet=false){const host=$(id);let state=barStates.get(id)||{page:0};state.page=0;state.items=items;barStates.set(id,state);function draw(){state.page=Math.max(0,Math.min(state.page,Math.max(0,Math.ceil(items.length/PAGE_SIZE)-1)));host.replaceChildren();let max=Math.max(1,...items.map(x=>Math.abs(byNet?x.net:x.count)));if(!items.length)host.append(e('p','No matching records'));for(const x of items.slice(state.page*PAGE_SIZE,(state.page+1)*PAGE_SIZE)){let r=e('div'),track=e('div'),fill=e('i'),n=byNet?x.net:x.count;r.className='public-bar';track.className='public-bar-track'+(byNet?' diverging':'');fill.style.width=Math.abs(n)/max*(byNet?50:100)+'%';if(byNet)fill.style.left=(n<0?50-Math.abs(n)/max*50:50)+'%';if(n<0)fill.className='loss';else if(byNet)fill.className='gain';track.setAttribute('aria-hidden','true');track.append(fill);r.append(e('span',x.name),track,e('strong',byNet?m(n):String(n)));host.append(r)}pagination(host,state,items.length,draw,id);resize()}draw()}
put('message','Loading screened paper records…');
loadResearch().then(([d,h])=>{put('date-count',d.sessions.length+' retained dates');put('feed-time',reportTime(h.cutoff));let dates=d.sessions.map(r=>r.date);$('recordedDate').replaceChildren(...dates.slice().reverse().map(x=>{let o=e('option',x);o.value=x;return o}));$('recordedDate').disabled=false;put('message','Screened historical paper records · '+d.metadata.coverage.join(' to ')+' · IST');rows('sessionRows',d.sessions.slice().reverse().map(x=>[x.date,x.trades,x.wins,x.losses,m(x.net),'Not verified']));
function render(){let day=d.sessions.find(x=>x.date===$('recordedDate').value),tr=h.trades.filter(x=>x.date===day.date),s=h.market.find(x=>x.date===day.date);put('dailyPnl',m(day.net));
  const stale = s?.stale !== false;
  const fmt = n => Number.isFinite(n) ? n.toLocaleString('en-IN',{maximumFractionDigits:2}) : null;
  put('marketState',s ? 'Recorded' : 'Unavailable');
  put('marketDetail',s ? s.time+' IST' : 'No observation');
  put('snapshotTime',s ? [s.instrument,day.date,s.time+' IST','Not session close'].filter(Boolean).join(' · ') : 'No recorded market observation');
  put('snapshotBias',!s ? 'Unavailable' : stale ? 'Stale indicators' : 'Recorded');
  grid('snapshotGrid',[['Stored spot',fmt(s?.spot)],['PCR',fmt(s?.pcr)],
    ['VWAP',fmt(s?.vwap)],['Trend',s?.trend],['Regime',s?.regime]]);
  const counts = h.decisions?.find(row=>row.date===day.date);
  const linked = tr.filter(t=>t.signal).length;
  put('match-count',linked+' linked trades');
  put('decisionStatus',day.date+' IST · '+(counts ? counts.total+' recorded decisions' : 'Decision counts unavailable'));
  grid('decisionGrid',[['Generated',counts?.generated],['Rejected',counts?.rejected],
    ['Ignored',counts?.ignored],['No signal',counts?.no_signal]]);
  grid('activity',[['Trades',day.trades],['Wins',day.wins],['Losses',day.losses]]);grid('activityDetails',[['Recorded date',day.date],['Gross P&L',m(day.gross)],['Estimated charges',m(day.charges)] ]);const pos=$('closedPositions'),ps=tableStates.get('positions')||{page:0};ps.page=0;tableStates.set('positions',ps);function drawPositions(){pos.replaceChildren(...tr.slice(ps.page*PAGE_SIZE,(ps.page+1)*PAGE_SIZE).map(t=>{let p=e('div');p.className='closed-position-row';p.append(e('b',t.direction),e('span',t.entry_time+' → '+t.exit_time),e('b',m(t.net)),e('span',v(t.exit_reason)));return p}));pagination(pos,ps,tr.length,drawPositions,'closed positions');resize()}drawPositions();put('tradeCount',tr.length+' trades');rows('tradeRows',tr.map(t=>[t.record+' / '+v(t.direction),t.entry_time+' → '+t.exit_date+' '+t.exit_time+' · '+m(t.entry)+' → '+m(t.exit),v(t.signal?.setup),t.signal?'Matched':'Unavailable',m(t.charges),m(t.net),v(t.exit_reason)]));signalRender();resize()}
function signalRender(){let q=$('signalSearch').value.toLowerCase(),dir=$('signalDirection').value;rows('signalRows',h.trades.filter(t=>t.date===$('recordedDate').value&&t.signal&&(!dir||dir===t.direction)&&v(t.signal.setup).toLowerCase().includes(q)).map(t=>[t.record+' / '+t.entry_time,t.signal.setup,t.signal.classification,'Linked screened trade',t.signal.score,t.signal.regime]));resize()}
$('recordedDate').onchange=render;$('signalSearch').oninput=signalRender;$('signalDirection').onchange=signalRender;
$('analyticsFrom').value=dates[0];$('analyticsTo').value=dates.at(-1);function analytic(){let a=$('analyticsFrom').value,b=$('analyticsTo').value;if(!a||!b||a>b){put('analyticsFilterError','Choose a valid date range.');return}put('analyticsFilterError','');let tr=h.trades.filter(t=>t.date>=a&&t.date<=b),sum=k=>tr.reduce((s,t)=>s+t[k],0),net=sum('net'),gross=sum('gross'),fees=sum('charges'),wins=tr.filter(t=>t.net>0),loss=tr.filter(t=>t.net<0),lossTotal=-loss.reduce((s,t)=>s+t.net,0),profit=wins.reduce((s,t)=>s+t.net,0);$('analyticsKpis').replaceChildren(...[['NET P&L',m(net)],['WIN RATE',tr.length?(wins.length/tr.length*100).toFixed(2)+'%':'Unavailable'],['EST. CHARGES',m(fees)],['SAMPLE SIZE',tr.length],['GROSS P&L',m(gross)],['FEES % GROSS',gross>0?(fees/gross*100).toFixed(2)+'%':'Unavailable'],['EXPECTANCY / TRADE',tr.length?m(net/tr.length):'Unavailable'],['PROFIT FACTOR',lossTotal?(profit/lossTotal).toFixed(2):'Unavailable']].map(([k,n])=>{let c=e('div');c.className='an-kpi-card';let s=e('span',k),b=e('b',n);s.className='an-kpi-label';b.className='an-kpi-value';c.append(s,b);return c}));
let daily=dates.filter(x=>x>=a&&x<=b).map(date=>tr.filter(t=>t.date===date).reduce((s,t)=>s+t.net,0)),cum=[0];daily.forEach(n=>cum.push(cum.at(-1)+n));let lo=Math.min(...cum),hi=Math.max(...cum),y=n=>175-(n-lo)/(hi-lo||1)*145;let ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 640 200');svg.setAttribute('class','public-curve');svg.setAttribute('role','img');svg.setAttribute('aria-label','Cumulative net ledger P&L, ending '+m(net));let line=document.createElementNS(ns,'path');line.setAttribute('d','M40 '+y(0)+'H620');svg.append(line);let p=document.createElementNS(ns,'polyline');p.setAttribute('points',cum.map((n,i)=>(40+i*580/Math.max(1,cum.length-1))+','+y(n)).join(' '));svg.append(p);let label=document.createElementNS(ns,'text');label.setAttribute('x','40');label.setAttribute('y','15');label.textContent='Ending net: '+m(net);svg.append(label);$('curve').replaceChildren(svg,e('p','Selected range · cumulative net ledger, not account equity.'));bars('exitChart',group(tr,t=>t.exit_reason));bars('hourChart',group(tr,t=>t.entry_time.slice(0,2)+':00').sort((x,y)=>x.name.localeCompare(y.name)));bars('directionChart',group(tr,t=>t.direction),true);bars('strategyChart',group(tr,t=>t.signal?.setup),true);resize()}
$('analyticsFilterBtn').onclick=analytic;document.querySelectorAll('[data-range]').forEach(b=>b.onclick=()=>{let end=dates.at(-1),start=new Date(end+'T00:00:00Z');start.setUTCDate(start.getUTCDate()-Number(b.dataset.range)+1);$('analyticsFrom').value=b.dataset.range==='all'?dates[0]:start.toISOString().slice(0,10);$('analyticsTo').value=end;analytic()});render();
analytic();
put('report-state','Recorded data');
document.body.classList.add('report-ready');
resize();
}).catch(()=>{
  document.body.classList.remove('report-ready');
  put('report-state','Unavailable');
  put('feed-time','—');
  const retry=e('button','Reload report');
  retry.type='button';
  retry.onclick=()=>location.reload();
  $('message').replaceChildren('Historical research data unavailable. ',retry);
  resize();
});
resize();
})();
