/* KnB SR — визуальные эффекты. Не трогает данные и логику приложения. */
(()=>{'use strict';
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches,FINE=matchMedia('(hover:hover) and (pointer:fine)').matches,root=document.documentElement;
const TEAM={seirin:'#7fdcff',kaijo:'#f4c66b',shutoku:'#5fe0b0',too:'#6f86ff',yosen:'#c79bff',rakuzan:'#ff6b80'};
/* прогресс чтения */
const bar=document.createElement('div');bar.id='prog';bar.setAttribute('aria-hidden','true');document.body.appendChild(bar);
let sy=0,tick=false;
const onScroll=()=>{if(tick)return;tick=true;requestAnimationFrame(()=>{tick=false;const h=root.scrollHeight-innerHeight,p=h>0?Math.min(1,scrollY/h):0;bar.style.transform='scaleX('+p+')';if(!RM)root.style.setProperty('--sy',(p).toFixed(3))})};
addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',onScroll);onScroll();
/* появление блоков каскадом */
const io='IntersectionObserver'in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -6% 0px',threshold:.05}):null;
const SEL='.quick,.team-t,.section-top,.scale-note,.radar-box,.chips,.bar,.page-title,.grid>*,.news-grid>*,.codes>*,.stats>*,.two>*,.cmp-head>*,.cmp-row,.tier-item,#gv>.box,#cv>.box,.char-head,.article,.authbox,.pwrap,.empty,.about-hero,.feat-card,.about-links';
let busy=false;
/* счётчики: только для реальных чисел из data-count */
function count(){document.querySelectorAll('[data-count]:not([data-c])').forEach(el=>{el.dataset.c=1;const n=+el.dataset.count;if(RM||!n)return;const t0=performance.now(),d=900;const f=now=>{const p=Math.min(1,(now-t0)/d);el.textContent=Math.round(n*(1-Math.pow(1-p,3)));if(p<1)requestAnimationFrame(f)};el.textContent='0';requestAnimationFrame(f)})}
function scan(){busy=false;
 document.querySelectorAll('#app .card:not([data-t])').forEach(c=>{c.dataset.t=1;if(c.style.getPropertyValue('--tc'))return;const m=c.querySelector('.meta'),k=m&&m.textContent.split('·')[0].trim().toLowerCase();if(TEAM[k])c.style.setProperty('--tc',TEAM[k])});
 count();if(RM||!io)return;
 const seen=new Map();
 document.querySelectorAll('#app').forEach(a=>a.querySelectorAll(SEL).forEach(el=>{if(el.dataset.r)return;el.dataset.r=1;const p=el.parentElement,i=seen.get(p)||0;seen.set(p,i+1);el.style.setProperty('--i',Math.min(i,10));el.classList.add('rv');io.observe(el)}))}
const app=document.getElementById('app');
if(app){new MutationObserver(()=>{if(!busy){busy=true;requestAnimationFrame(scan)}}).observe(app,{childList:true,subtree:true});scan()}
/* наклон карточек + блик «Зоны» + параллакс фона — только мышь */
if(FINE&&!RM){let cur=null,ev=null,raf=0;
 const reset=c=>{if(c){c.style.removeProperty('--rx');c.style.removeProperty('--ry')}};
 const frame=()=>{raf=0;if(!ev)return;const e=ev;
  root.style.setProperty('--px',(e.clientX/innerWidth-.5).toFixed(3));root.style.setProperty('--py',(e.clientY/innerHeight-.5).toFixed(3));
  const c=e.target.closest&&e.target.closest('a.card,.quick,.feat-card,.code,.card.ad,.pe-c');
  if(c!==cur){reset(cur);cur=c}
  if(c){const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
   c.style.setProperty('--mx',(x*100).toFixed(1)+'%');c.style.setProperty('--my',(y*100).toFixed(1)+'%');
   if((c.classList.contains('card')||c.classList.contains('glass-3d'))&&!c.closest('.pe')){c.style.setProperty('--rx',((.5-y)*5.5).toFixed(2)+'deg');c.style.setProperty('--ry',((x-.5)*7).toFixed(2)+'deg')}}};
 addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;ev=e;if(!raf)raf=requestAnimationFrame(frame)},{passive:true});
 document.addEventListener('pointerleave',()=>{reset(cur);cur=null});addEventListener('blur',()=>{reset(cur);cur=null});
}
})();
