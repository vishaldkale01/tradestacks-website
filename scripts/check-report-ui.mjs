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
  for (const width of [390,1440]) for (const path of ['/','/assets/v3/workspace/']) {
    const viewport={width,height:844};
    const home = path === '/';
    const result = home ? '#overview-data' : '#overview';
    const status = home ? '#report-message' : '#message';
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
    if (home) {
      assert.equal(await page.locator('.plot .net rect').count(),data.snapshot.sessions.length);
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
    await page.close();
  }
} finally {
  await browser.close();
}
