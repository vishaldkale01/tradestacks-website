// Run against the local dist server with Playwright installed. No production writes.
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const base = 'http://127.0.0.1:8491';
const read = async name => JSON.parse(await readFile('assets/v3/research/'+name+'.json','utf8'));
const data = process.argv[2] ? JSON.parse(await readFile(process.argv[2],'utf8')) :
  {schema:1,snapshot:await read('snapshot'),history:await read('dashboard-history')};
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try {
  for (const width of [390,1440]) for (const path of ['/','/assets/v3/workspace/','/research.html']) {
    const viewport={width,height:844};
    const home = path === '/';
    const research = path === '/research.html';
    const result = research ? '#paper-report' : home ? '#overview-data' : '#overview';
    const status = home || research ? '#report-message' : '#message';
    const plain = await browser.newPage({viewport,javaScriptEnabled:false});
    await plain.goto(base+path);
    assert.ok(await plain.locator('noscript a[href="/api/research"]').isVisible());
    assert.ok(await plain.locator(result).isHidden());
    assert.doesNotMatch(await plain.locator('body').innerText(),/Loading|₹[0-9]|Awaiting/);
    await plain.close();

    const page = await browser.newPage({viewport});
    page.setDefaultTimeout(6000);
    let release;
    const pending = new Promise(resolve=>{release=resolve});
    let calls=0;
    const archives=[];
    page.on('request',request=>{
      if (request.url().includes('/assets/v3/research/')) archives.push(request.url());
    });
    await page.route('**/api/research',async route=>{
      calls++;
      if (calls===1) {
        await pending;
        await route.fulfill({status:503,body:'Unavailable'});
      } else await route.fulfill({json:data});
    });
    await page.goto(base+path);
    assert.match(await page.locator(status).innerText(),/Loading/);
    assert.ok(await page.locator(result).isHidden());
    release();
    const retry=page.getByRole('button',{name:'Reload report'});
    await retry.waitFor();
    assert.match(await page.locator(status).innerText(),/unavailable/);
    assert.ok(await page.locator(result).isHidden());
    assert.equal(await page.locator('#export-snapshot').count(),0);
    await retry.click();
    await page.locator(result).waitFor();
    if (research) {
      const {summary,metadata,sessions}=data.snapshot;
      const money=n=>n.toLocaleString('en-IN',{style:'currency',currency:'INR'});
      assert.equal(await page.locator('#net').innerText(),money(summary.net));
      const values=await page.locator('#figures dd').allTextContents();
      assert.deepEqual(values,[String(summary.trades),summary.wins+' / '+summary.losses,
        (summary.win_rate*100).toFixed(2)+'%',summary.profit_factor?.toFixed(2) ?? 'Unavailable',
        money(summary.gross),money(summary.charges),money(summary.drawdown)]);
      assert.ok((await page.locator('#screening').innerText()).includes(metadata.excluded+' excluded'));
      assert.equal(await page.locator('#days tr').count(),sessions.length);
      assert.equal(await page.locator('#day').inputValue(),sessions.at(-1).date);
      await page.locator('[data-series="net"]').click();
      assert.equal(await page.locator('#series rect').count(),sessions.length);
      await page.locator('#day').selectOption(sessions[0].date);
      assert.equal(await page.locator('#day-value').innerText(),'Daily · '+money(sessions[0].net));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
    if (home || research) {
      if (home) assert.equal(await page.locator('.plot .net rect').count(),data.snapshot.sessions.length);
      const download=page.waitForEvent('download');
      await page.locator('#export-snapshot').click();
      const file=await download;
      assert.ok(file.suggestedFilename().includes(data.history.cutoff.slice(0,10)));
      assert.deepEqual(JSON.parse(await readFile(await file.path(),'utf8')),data.snapshot);
    } else {
      const day=data.snapshot.sessions.at(-1);
      assert.equal(await page.locator('#recordedDate').inputValue(),day.date);
      assert.equal(await page.locator('#dailyPnl').innerText(),
        day.net.toLocaleString('en-IN',{style:'currency',currency:'INR'}));
    }
    assert.equal(calls,2);
    assert.deepEqual(archives,[]);
    console.log('PASS',width,path,'no JS, pending, unavailable, reload and current report');
    if (research) {
      await page.unroute('**/api/research');
      const copy=structuredClone(data);
      copy.history.cutoff=copy.snapshot.metadata.cutoff='2020-01-01T00:00:00Z';
      await page.route('**/api/research',route=>route.fulfill({json:copy}));
      await page.reload();
      await page.locator('#as-of[data-stale]').waitFor();
      copy.snapshot.summary.drawdown+=1;
      await page.reload();
      await retry.waitFor();
      assert.ok(await page.locator(result).isHidden());
    }
    await page.close();
  }
} finally {
  await browser.close();
}
