(function(){
'use strict';
const root=document.documentElement,key='tradestack-theme',allowed=['light','dark','system'];
let pref='system';try{const saved=localStorage.getItem(key);if(allowed.includes(saved))pref=saved}catch(e){}
function apply(value){pref=allowed.includes(value)?value:'system';if(pref==='system')root.removeAttribute('data-theme');else root.setAttribute('data-theme',pref);root.setAttribute('data-theme-preference',pref);root.style.colorScheme=pref==='system'?'light dark':pref}
apply(pref);
const icons={light:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',dark:'<path d="M20.8 14.5A9 9 0 0 1 9.5 3.2 9 9 0 1 0 20.8 14.5Z"/>',system:'<rect x="3" y="4" width="18" height="13" rx="1"/><path d="M8 21h8m-4-4v4"/>'};
const icon=v=>'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[v]+'</svg>';
document.addEventListener('DOMContentLoaded',()=>{
const control=document.getElementById('theme-preference');if(!control)return;
const host=control.parentElement;control.value=pref;
const choices=document.createElement('div');choices.className='appearance-options';
choices.setAttribute('role','radiogroup');choices.setAttribute('aria-label','Theme');const pill=document.createElement('span');pill.className='appearance-pill';pill.setAttribute('aria-hidden','true');choices.append(pill);
for(const v of allowed){const option=document.createElement('button');option.type='button';option.className='appearance-option';option.dataset.value=v;option.title=v[0].toUpperCase()+v.slice(1);option.setAttribute('role','radio');option.setAttribute('aria-label',option.title);option.innerHTML='<span>'+icon(v)+'<span class="appearance-label">'+option.title+'</span></span>';choices.append(option)}
const disclosure=document.createElement('button');disclosure.type='button';disclosure.className='appearance-trigger';disclosure.setAttribute('aria-expanded','false');disclosure.setAttribute('aria-controls','appearance-options');choices.id='appearance-options';
host.append(disclosure,choices);host.classList.add('appearance-enhanced');host.hidden=false;control.hidden=true;control.disabled=true;
function sync(){control.value=pref;choices.style.setProperty('--appearance-index',allowed.indexOf(pref));choices.querySelectorAll('[role=radio]').forEach(r=>{const selected=r.dataset.value===pref;r.setAttribute('aria-checked',String(selected));r.tabIndex=selected?0:-1});disclosure.innerHTML=icon(pref)+'<span>Appearance</span><span aria-hidden="true">⌄</span>';disclosure.setAttribute('aria-label','Appearance: '+pref)}
function close(restore){host.classList.remove('appearance-open');disclosure.setAttribute('aria-expanded','false');if(restore)disclosure.focus()}
function select(value,focus){apply(value);sync();try{localStorage.setItem(key,pref)}catch(e){}if(focus)choices.querySelector('[aria-checked=true]').focus()}
choices.addEventListener('click',e=>{const option=e.target.closest('[role=radio]');if(!option)return;select(option.dataset.value,false);if(matchMedia('(max-width: 1199px)').matches)close(true);else option.focus()});
choices.addEventListener('keydown',e=>{const delta={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key];if(delta===undefined)return;e.preventDefault();select(allowed[(allowed.indexOf(pref)+delta+allowed.length)%allowed.length],true)});
disclosure.addEventListener('click',()=>{const open=host.classList.toggle('appearance-open');disclosure.setAttribute('aria-expanded',String(open));if(open)choices.querySelector('[aria-checked=true]')?.focus()});
host.addEventListener('keydown',e=>{if(e.key==='Escape'&&host.classList.contains('appearance-open')){e.preventDefault();e.stopPropagation();close(true)}});
document.addEventListener('pointerdown',e=>{if(!host.contains(e.target))close(false)});
document.addEventListener('focusin',e=>{if(!host.contains(e.target))close(false)});
window.addEventListener('pageshow',()=>{try{apply(localStorage.getItem(key)||pref);sync()}catch{}});
window.addEventListener('storage',e=>{if(e.key===key||e.key===null){apply(e.newValue||'system');sync()}});
matchMedia('(max-width: 1199px)').addEventListener('change',()=>close(false));sync();
});
})();