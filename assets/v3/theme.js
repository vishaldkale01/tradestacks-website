(function(){
'use strict';
const root=document.documentElement,key='tradestack-theme',allowed=['light','dark','system'];
let pref='system';try{const saved=localStorage.getItem(key);if(allowed.includes(saved))pref=saved}catch(e){}
function apply(value){pref=allowed.includes(value)?value:'system';if(pref==='system')root.removeAttribute('data-theme');else root.setAttribute('data-theme',pref);root.setAttribute('data-theme-preference',pref)}
apply(pref);
const icons={light:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',dark:'<path d="M20.8 14.5A9 9 0 0 1 9.5 3.2 9 9 0 1 0 20.8 14.5Z"/>',system:'<rect x="3" y="4" width="18" height="13" rx="1"/><path d="M8 21h8m-4-4v4"/>'};
const icon=v=>'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[v]+'</svg>';
document.addEventListener('DOMContentLoaded',()=>{
const control=document.getElementById('theme-preference');if(!control)return;
const host=control.parentElement;control.value=pref;
const choices=document.createElement('div');choices.className='appearance-options';
choices.setAttribute('role','group');choices.setAttribute('aria-label','Website appearance');
for(const v of allowed){const label=document.createElement('label');label.className='appearance-option';label.title=v[0].toUpperCase()+v.slice(1)+' appearance';const input=document.createElement('input');input.type='radio';input.name='appearance';input.value=v;input.setAttribute('aria-label',v[0].toUpperCase()+v.slice(1));label.append(input);const face=document.createElement('span');face.innerHTML=icon(v)+'<span class="appearance-label">'+v[0].toUpperCase()+v.slice(1)+'</span>';label.append(face);choices.append(label)}
const disclosure=document.createElement('button');disclosure.type='button';disclosure.className='appearance-trigger';disclosure.setAttribute('aria-expanded','false');disclosure.setAttribute('aria-controls','appearance-options');choices.id='appearance-options';
host.append(disclosure,choices);host.classList.add('appearance-enhanced');host.hidden=false;control.hidden=true;control.disabled=true;
function sync(){control.value=pref;choices.querySelectorAll('input').forEach(r=>r.checked=r.value===pref);disclosure.innerHTML=icon(pref)+'<span>Appearance</span><span aria-hidden="true">⌄</span>';disclosure.setAttribute('aria-label','Appearance: '+pref)}
function close(restore){host.classList.remove('appearance-open');disclosure.setAttribute('aria-expanded','false');if(restore)disclosure.focus()}
choices.addEventListener('change',e=>{if(e.target.type!=='radio')return;apply(e.target.value);sync();try{localStorage.setItem(key,pref)}catch(e){}if(matchMedia('(max-width: 1199px)').matches&&e.target.matches(':focus')===false)close(true)});
choices.addEventListener('click',e=>{if(e.target.type==='radio'&&matchMedia('(max-width: 1199px)').matches)close(true)});
disclosure.addEventListener('click',()=>{const open=host.classList.toggle('appearance-open');disclosure.setAttribute('aria-expanded',String(open));if(open)choices.querySelector('input:checked')?.focus()});
host.addEventListener('keydown',e=>{if(e.key==='Escape'&&host.classList.contains('appearance-open')){e.preventDefault();e.stopPropagation();close(true)}});
document.addEventListener('pointerdown',e=>{if(!host.contains(e.target))close(false)});
document.addEventListener('focusin',e=>{if(!host.contains(e.target))close(false)});
window.addEventListener('storage',e=>{if(e.key===key||e.key===null){apply(e.newValue||'system');sync()}});
matchMedia('(max-width: 1199px)').addEventListener('change',()=>close(false));sync();
});
})();