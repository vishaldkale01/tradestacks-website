import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
import { mkdir, readdir, writeFile } from 'node:fs/promises';
const out='evidence/theme-audit';
await mkdir(out,{recursive:true});
const base='http://127.0.0.1:4173', before='http://127.0.0.1:4174';
const routes=['/','/platform.html','/trading-engine.html','/dashboard.html','/architecture.html','/research.html','/research-case-study.html','/developers.html','/contact.html','/blog/','/404.html',...(await readdir('src/content/blog')).filter(x=>x.endsWith('.md')).map(x=>'/blog/'+x.slice(0,-3)+'/')];
const browser=await chromium.launch();
const results={routes:[],functional:[],baseline:[],limitations:['Computed contrast checks only evaluate solid backgrounds; gradients, images, filters and non-unit opacity are flagged for manual inspection. Axe supplements these checks.','Screenshots are local built output, not independently fetched Cloudflare deployment.']};
const key='tradestack-theme';
async function choose(p,value){const trigger=p.locator('.appearance-trigger');if(await trigger.isVisible()&&await trigger.getAttribute('aria-expanded')!=='true')await trigger.click();await p.locator('input[name=appearance][value='+value+']').check();}
async function preference(p){return p.locator('html').getAttribute('data-theme-preference');}
function slug(route){return route.replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'')||'home'}
async function ready(page,url){const res=await page.goto(url,{waitUntil:'networkidle'});assert(res&&res.ok(),url);await page.locator('main').waitFor();await page.evaluate(()=>document.fonts.ready);}
async function contrast(page){return page.evaluate(()=>{
 const rgba=s=>{let m=s.match(/^rgba?\(([^)]+)\)$/);if(!m)return null;let a=m[1].split(/[, ]+/).filter(Boolean).map(Number);return a.length>=3&&a.every(Number.isFinite)?[a[0],a[1],a[2],a[3]??1]:null};
 const over=(f,b)=>{let a=f[3]+b[3]*(1-f[3]);return a?[0,1,2].map(i=>(f[i]*f[3]+b[i]*b[3]*(1-f[3]))/a).concat(a):[0,0,0,0]};
 const lum=a=>a.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
 let failures=[],manual=[],checked=0;
 for(const e of document.querySelectorAll('body *')){
  if(![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&!e.matches('input,select,textarea'))continue;
  const c=getComputedStyle(e),r=e.getBoundingClientRect();if(!r.width||!r.height||c.visibility!=='visible'||c.display==='none'||e.closest('svg,script,style'))continue;
  let fg=rgba(c.color),bg=[0,0,0,0],unknown=false;
  for(let a=e;a;a=a.parentElement){let s=getComputedStyle(a);if(s.backgroundImage!=='none'||Number(s.opacity)!==1||s.filter!=='none'||s.mixBlendMode!=='normal'){unknown=true;break;}let b=rgba(s.backgroundColor);if(b)bg=over(bg,b);if(bg[3]>=.999)break;}
  let label={tag:e.tagName,classes:String(e.className).slice(0,160),text:e.textContent.trim().slice(0,100),fg:c.color,bg};
  if(unknown||!fg||bg[3]<.999){manual.push(label);continue}
  const effective=over(fg,bg),ratio=(Math.max(lum(effective),lum(bg))+.05)/(Math.min(lum(effective),lum(bg))+.05),large=parseFloat(c.fontSize)>=24||(parseFloat(c.fontSize)>=18.66&&Number(c.fontWeight)>=700),threshold=large?3:4.5;checked++;if(ratio<threshold)failures.push({...label,ratio:Number(ratio.toFixed(3)),threshold});
 }return{checked,failures,manual};
 })}
async function check(name,fn){try{await fn();results.functional.push({name,pass:true})}catch(e){results.functional.push({name,pass:false,error:String(e)})}}
try{
 for(const mode of ['light','dark']){
  for(const width of [1440,390]){
   const ctx=await browser.newContext({viewport:{width,height:width===1440?900:844},colorScheme:mode});
   await ctx.addInitScript(({key,mode})=>localStorage.setItem(key,mode),{key,mode});
   for(const route of routes){
    const page=await ctx.newPage();let errors=[];page.on('pageerror',e=>errors.push(String(e)));
    try{await ready(page,base+route);assert.equal(await page.locator('html').getAttribute('data-theme'),mode);await page.screenshot({path:out+'/'+slug(route)+'-'+mode+'-'+width+'.png',fullPage:true});if(route==='/')await page.locator('.theme-control').screenshot({path:out+'/appearance-'+mode+'-'+width+'.png'});let axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();results.routes.push({route,mode,width,errors,overflow:await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),contrast:await contrast(page),axe:axe.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}))});}
    catch(e){results.routes.push({route,mode,width,error:String(e),errors})}finally{await page.close();}
   }await ctx.close();
  }
 }
 if(process.env.BASELINE_AVAILABLE==='true') { const old=await browser.newContext({viewport:{width:1440,height:900},colorScheme:'light'});for(const route of routes.filter(r=>r!='/404.html')){const p=await old.newPage();try{await ready(p,before+route);await p.screenshot({path:out+'/before-'+slug(route)+'.png',fullPage:true});results.baseline.push({route,contrast:await contrast(p)})}catch(e){results.baseline.push({route,error:String(e)})}await p.close()}await old.close(); } else results.baseline.push({error:'Baseline build unavailable; candidate audit continued'});
 const ctx=await browser.newContext({colorScheme:'light',viewport:{width:390,height:844}}),p=await ctx.newPage();
 await check('First visit and system change',async()=>{await ready(p,base+'/');assert.equal(await preference(p),'system');assert.equal(await p.locator('html').getAttribute('data-theme'),null);assert.equal(await p.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),'light');await p.emulateMedia({colorScheme:'dark'});assert.equal(await p.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),'dark')});
 await check('Manual selection and persistence across reload and Astro',async()=>{await choose(p,'light');assert.equal(await p.locator('html').getAttribute('data-theme'),'light');await p.reload();assert.equal(await preference(p),'light');await ready(p,base+'/blog/');assert.equal(await preference(p),'light');await choose(p,'dark');await ready(p,base+'/platform.html');assert.equal(await preference(p),'dark')});
 await check('Cross-tab synchronization',async()=>{const other=await ctx.newPage();await ready(other,base+'/blog/');await choose(p,'light');await other.waitForFunction(()=>document.documentElement.dataset.theme==='light');assert.equal(await preference(other),'light');await other.close()});
 await check('Mobile keyboard and menu focus restoration',async()=>{await ready(p,base+'/platform.html');await p.locator('.appearance-trigger').focus();assert.equal(await p.locator('.appearance-trigger').evaluate(e=>e===document.activeElement),true);await p.locator('.appearance-trigger').click();await p.screenshot({path:out+'/mobile-appearance.png'});await p.keyboard.press('Escape');assert.equal(await p.locator('.appearance-trigger').getAttribute('aria-expanded'),'false');await p.locator('.menu-toggle').click();await p.screenshot({path:out+'/mobile-menu.png',fullPage:true});await p.keyboard.press('Escape');assert.equal(await p.locator('.menu-toggle').getAttribute('aria-expanded'),'false');assert.equal(await p.locator('.menu-toggle').evaluate(e=>e===document.activeElement),true)});
 await check('Stored preference applied before DOM ready',async()=>{await choose(p,'dark');await p.addInitScript(()=>{document.addEventListener('DOMContentLoaded',()=>{window.__themeAtReady=document.documentElement.dataset.theme},{once:true})});await p.reload();assert.equal(await p.evaluate(()=>window.__themeAtReady),'dark')});
 await ctx.close();
 await check('Unavailable localStorage',async()=>{const c=await browser.newContext();await c.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}})});const p=await c.newPage();await ready(p,base+'/');assert.equal(await preference(p),'system');await choose(p,'dark');assert.equal(await p.locator('html').getAttribute('data-theme'),'dark');await c.close()});
 await check('No JavaScript system fallback',async()=>{const c=await browser.newContext({javaScriptEnabled:false,colorScheme:'dark'});const p=await c.newPage();await ready(p,base+'/platform.html');assert.equal(await p.locator('#theme-preference').isVisible(),false);assert.equal(await p.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),'dark');await c.close()});
}finally{await writeFile(out+'/report.json',JSON.stringify(results,null,2));await browser.close()}
const bad=results.routes.filter(r=>r.error||r.errors?.length||r.overflow||r.contrast?.failures.length||r.axe?.length);console.log(JSON.stringify({rendered:results.routes.length,routeFailures:bad.length,functional:results.functional,manualReviewRequired:true},null,2));assert.equal(results.functional.filter(x=>!x.pass).length,0,'Theme behavior failures');assert.equal(bad.length,0,'Route audit failures; inspect artifacts');
