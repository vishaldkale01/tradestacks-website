'use strict';
(async function () {
  const byId = id => document.getElementById(id);
  const money = new Intl.NumberFormat('en-IN', {style:'currency', currency:'INR'}).format;
  const compact = new Intl.NumberFormat('en-IN', {notation:'compact', maximumFractionDigits:1}).format;
  const date = day => new Date(day+'T00:00:00Z').toLocaleDateString('en-GB', {
    day:'numeric', month:'short', year:'numeric', timeZone:'UTC'
  });
  function element(tag, value) {
    const node = document.createElement(tag);
    node.textContent = value;
    return node;
  }

  // Check the fields specific to this report in addition to the shared ledger checks.
  function reconcile({metadata:m, summary:s, sessions}) {
    let peak=0, decline=0, fees=0, gross=0;
    for (const row of sessions) {
      peak = Math.max(peak,row.cumulative);
      decline = Math.max(decline,peak-row.cumulative);
      if (![row.gross,row.charges].every(Number.isFinite) || row.charges<0 ||
          Math.abs(row.gross-row.charges-row.net)>.01) throw Error('Invalid daily costs');
      fees+=row.charges;
      gross+=row.gross;
    }
    if (!Number.isSafeInteger(m.excluded) || m.excluded<0 || m.raw_recent!==s.trades+m.excluded ||
        m.coverage[0]>sessions[0].date || m.coverage[1]<sessions.at(-1).date ||
        Math.abs(decline-s.drawdown)>.01 || Math.abs(fees-s.charges)>.01 ||
        Math.abs(gross-s.gross)>.01) throw Error('Inconsistent research report');
  }

  function chart(rows) {
    const host=byId('series'), picker=byId('day');
    const controls=document.querySelectorAll('[data-series]');
    let series='cumulative';
    const label=()=>series==='net'?'Daily':'Cumulative';
    function draw() {
      const w=host.clientWidth, h=host.clientHeight;
      if (!w || !h) return;
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      function add(tag,attrs) {
        const node=document.createElementNS(svg.namespaceURI,tag);
        for(const [key,value] of Object.entries(attrs)) node.setAttribute(key,value);
        svg.append(node);
        return node;
      }
      const low=rows.reduce((a,r)=>Math.min(a,r[series]),0);
      const high=rows.reduce((a,r)=>Math.max(a,r[series]),0);
      const span=high-low || 1;
      const left=65, right=w-9, floor=h-30, step=(right-left)/rows.length;
      const x=i=>left+step*(i+.5), y=n=>floor-(n-low)/span*(floor-14);
      function tick(value) {
        add('line',{x1:left,x2:right,y1:y(value),y2:y(value),stroke:value?'var(--edge)':'var(--sub)'});
        add('text',{x:left-7,y:y(value)+4,'text-anchor':'end',fill:'var(--sub)','font-size':12})
          .textContent='₹'+compact(value);
      }
      tick(0);
      for (const v of [low,high]) {
        const space=Math.abs(y(v)-y(0));
        if (space>22) tick(v);
        if (space>88) tick(v/2);
      }
      for(const i of new Set([0,rows.length-1])) {
        add('text',{x:i?right:left,y:h-5,'text-anchor':i?'end':'start',fill:'var(--sub)','font-size':12})
          .textContent=date(rows[i].date);
      }
      if (series==='cumulative') {
        const points=rows.map((r,i)=>x(i)+','+y(r.cumulative)).join(' ');
        add('polygon',{points:x(0)+','+y(0)+' '+points+' '+x(rows.length-1)+','+y(0),fill:'var(--link)',opacity:.09});
        add('polyline',{points,stroke:'var(--link)','stroke-width':2.5,fill:'none','stroke-linejoin':'round'});
      } else {
        const width=Math.min(36,step*.72);
        rows.forEach((r,i)=>add('rect',{x:x(i)-width/2,y:Math.min(y(0),y(r.net)),width,
          height:Math.abs(y(r.net)-y(0)),fill:r.net<0?'var(--ts-negative)':'var(--ts-positive)'}));
      }
      const cursor=add('line',{y1:8,y2:floor,stroke:'var(--link)','stroke-dasharray':'3 4'});
      const marker=add('circle',{r:5,fill:'var(--link)',stroke:'var(--panel)','stroke-width':2});
      function inspect(i) {
        const row=rows[i];
        picker.selectedIndex=i;
        cursor.setAttribute('x1',x(i));
        cursor.setAttribute('x2',x(i));
        marker.setAttribute('cx',x(i));
        marker.setAttribute('cy',y(row[series]));
        byId('day-value').textContent=label()+' · '+money(row[series]);
      }
      picker.onchange=()=>inspect(picker.selectedIndex);
      svg.onpointerdown=event=>{
        const i=Math.floor((event.clientX-svg.getBoundingClientRect().left-left)/step);
        if (i>=0 && i<rows.length) inspect(i);
      };
      host.replaceChildren(svg);
      inspect(picker.selectedIndex);
    }
    for (const btn of controls) btn.onclick=()=>{
      series=btn.dataset.series;
      controls.forEach(other=>other.setAttribute('aria-pressed',String(btn===other)));
      draw();
    };
    picker.selectedIndex=rows.length-1;
    draw();
    new ResizeObserver(draw).observe(host);
  }

  const message=byId('report-message'), panel=byId('paper-report');
  message.textContent='Loading paper results…';
  try {
    const [report]=await loadResearch();
    reconcile(report);
    const {summary:s, metadata:m, sessions}=report;
    byId('period').textContent=m.coverage.map(date).join(' – ')+' · '+sessions.length+' recorded dates';
    const status=reportTime(m.cutoff);
    byId('as-of').textContent=status.replace(' · ',' · Cutoff ').replace(' IST','\u00a0IST');
    if (status.startsWith('Stale')) byId('as-of').setAttribute('data-stale','');
    byId('net').textContent=money(s.net);
    byId('net').style.color=s.net<0?'var(--ts-negative)':s.net>0?'var(--ts-positive)':'var(--fg)';
    const stats=[
      ['Paper trades',s.trades],['Wins / losses',s.wins+' / '+s.losses],
      ['Win rate',(s.win_rate*100).toFixed(2)+'%'],
      ['Profit factor',s.profit_factor?.toFixed(2) ?? 'Unavailable'],
      ['Gross P&L',money(s.gross)],['Estimated charges',money(s.charges)],
      ['Max drawdown',money(s.drawdown)]
    ];
    for (const [name,value] of stats) {
      const pair=document.createElement('div');
      pair.append(element('dt',name),element('dd',value));
      byId('figures').append(pair);
    }
    byId('screening').textContent=m.raw_recent+' records reviewed · '+m.excluded+' excluded · '+s.trades+' retained';
    byId('report-method').textContent=m.method;
    byId('download').append(reportDownload(report));
    for (const row of sessions) {
      byId('day').add(new Option(date(row.date),row.date));
      const tr=document.createElement('tr'), header=element('th',date(row.date));
      header.scope='row';
      tr.append(header,element('td',row.trades));
      for (const key of ['gross','charges','net','cumulative']) tr.append(element('td',money(row[key])));
      byId('days').append(tr);
    }
    panel.hidden=false;
    chart(sessions);
    message.hidden=true;
  } catch {
    panel.hidden=true;
    const retry=element('button','Reload report');
    retry.type='button';
    retry.onclick=()=>location.reload();
    message.replaceChildren('Paper results are unavailable. ',retry);
  }
})();
