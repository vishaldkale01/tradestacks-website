// Progressive enhancement: all stages are visible without JavaScript.
const bar=document.querySelector('.rm-tabs');
if(bar){
 const buttons=[...bar.querySelectorAll('button[data-rm-tab]')];
 const panels=buttons.map(b=>document.getElementById('rm-'+b.dataset.rmTab));
 if(panels.every(Boolean)){
  const select=i=>{buttons.forEach((b,j)=>{b.setAttribute('aria-pressed',String(i===j));panels[j].hidden=i!==j;});};
  buttons.forEach((b,i)=>b.addEventListener('click',()=>select(i)));
  select(0);bar.classList.add('rm-ready');
 }
}
