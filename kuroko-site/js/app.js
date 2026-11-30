const $=s=>document.querySelector(s),t=k=>I.T[I.lang]?.[k]||I.T.ru[k]||I.ui[I.lang]?.[k]||I.ui.ru[k]||k;
const L=o=>!o?'':typeof o==='string'?o:(o[I.lang]||o.ru||'');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=k=>`<svg class="icon" aria-hidden="true" focusable="false"><use href="assets/icons.svg#${k}"></use></svg>`;
const portrait=name=>`<div class="ph" aria-hidden="true">${icon('ball')}<span>${esc(name.trim().split(/\s+/).map(word=>word[0]).join('').slice(0,2))}</span></div>`;
const ph=image=>{image.outerHTML=portrait(image.alt)};
const pic=c=>`<img src="${esc(c.img||'assets/images/characters/'+c.id+'.webp')}" alt="${esc(c.name)}" loading="lazy" onerror="ph(this)">`;
const opts=(a,all,lbl)=>(all?`<option value="">${lbl||t('all')}</option>`:'')+a.map(x=>`<option>${esc(x)}</option>`).join('');
const csel=(id,cur)=>`<select id="${id}"><option value="">${t('choose')}</option>${D.characters.map(c=>`<option value="${esc(c.id)}"${c.id===cur?' selected':''}>${esc(c.name)}</option>`).join('')}</select>`;
const R=['home','characters','tier','guides','builds','team','about'];
let D,st={q:'',team:'',sort:'team',c:'',f:{q:'',rank:'',pos:'',server:'',sort:'new'},ads:[]};
const title=k=>`<div class="page-title"><p class="eyebrow">Street Rivals EU</p><h1>${icon(k)}${t(k)}</h1></div>`;
const empty=(k,text)=>`<div class="box empty"><span class="tile-icon">${icon(k)}</span><p>${t(text)}</p></div>`;
const search=(id,value='')=>`<div class="search">${icon('search')}<input id="${id}" type="search" aria-label="${t('search')}" placeholder="${t('search')}" value="${esc(value)}"></div>`;
const quick=k=>`<a class="quick" href="#/${k}"><span class="tile-icon">${icon(k)}</span><span><strong>${t(k)}</strong><small>${t(k+'Intro')}</small></span>${icon('external')}</a>`;
const external=(url,label,symbol,variant='')=>`<a class="btn ${variant}" href="${esc(url)}" target="_blank" rel="noopener">${icon(symbol)}${label}${icon('external')}</a>`;

const V={
home:()=>`<section class="hero">
  <img class="hero-art" src="assets/court.svg" alt="" width="640" height="560">
  <div class="hero-copy"><p class="eyebrow">${t('fanGuide')} / EU</p><h1>Kuroko no Basket<span>Street Rivals</span></h1><p class="hero-description">${t('homeIntro')}</p>
  <div class="btns">${external(D.settings.appstore,'App Store','apple')}${external(D.settings.telegram,'Telegram','telegram','alt')}</div></div>
  <span class="hero-index" aria-hidden="true">${icon('ball')} COURT / EU</span>
  </section><section aria-labelledby="quick-title"><div class="section-top"><div><p class="eyebrow">${t('quickAccess')}</p><h2 id="quick-title">${t('playbook')}</h2></div><span class="section-line" aria-hidden="true"></span></div>
  <div class="quick-grid">${['characters','tier','team'].map(quick).join('')}</div></section>`,
characters(){$('#app').innerHTML=`${title('characters')}<div class="bar">${search('q',st.q)}<select id="tm" aria-label="${t('allteams')}">${opts(D.settings.teams,1,t('allteams'))}</select><select id="so" aria-label="${t('sort')}"><option value="team">${t('byteam')}</option><option value="name">${t('byname')}</option></select></div><div class="grid" id="grid" aria-live="polite"></div>`;
 $('#tm').value=st.team;$('#so').value=st.sort;
 $('#q').oninput=e=>{st.q=e.target.value;grid()};$('#tm').onchange=e=>{st.team=e.target.value;grid()};$('#so').onchange=e=>{st.sort=e.target.value;grid()};grid()},
tier:()=>`${title('tier')}`+(D.settings.tierImage?`<p class="mu">${t('zoom')}</p><button type="button" class="tier-trigger" data-zoom="${esc(D.settings.tierImage)}" aria-label="${t('zoomIn')}"><img class="tier" src="${esc(D.settings.tierImage)}" alt="${t('tier')}"></button>`:empty('tier','notier')),
guides(){$('#app').innerHTML=`${title('guides')}<label class="picker">${t('choose')}${csel('gs',st.c)}</label><div id="gv" aria-live="polite"></div>`;$('#gs').onchange=e=>{st.c=e.target.value;gv()};gv()},
builds(){$('#app').innerHTML=`${title('builds')}<label class="picker">${t('choose')}${csel('gs',st.c)}</label><div id="gv" aria-live="polite"></div>`;$('#gs').onchange=e=>{st.c=e.target.value;bv()};bv()},
team(){const s=D.settings;$('#app').innerHTML=`${title('team')}<div class="two"><form class="ad-form" id="af" novalidate><h2>${t('newad')}</h2>
<label>${t('nick')}<input name="nick" maxlength="32" autocomplete="off" autocapitalize="off"></label>
<label>${t('rank')}<select name="rank">${opts(s.ranks)}</select></label><label>${t('pos')}<select name="position">${opts(s.positions)}</select></label><label>${t('server')}<select name="server">${opts(s.servers)}</select></label>
<label>${t('slots')}<select name="slots">${[1,2,3,4,5,6].map(n=>`<option>${n}</option>`).join('')}</select></label>
<label>${t('desc')}<textarea name="description" maxlength="500"></textarea></label><label>${t('contact')}<input name="contact" maxlength="100" autocomplete="off" autocapitalize="off"></label>
<input class="hp" name="website" tabindex="-1" aria-hidden="true" autocomplete="off"><button class="btn">${icon('telegram')}${t('submit')}</button><p id="msg" role="status"></p></form>
<div><h2>${t('board')}</h2><div class="bar">${search('fq',st.f.q)}<select id="fr" aria-label="${t('rank')}">${opts(s.ranks,1)}</select><select id="fp" aria-label="${t('pos')}">${opts(s.positions,1)}</select><select id="fs" aria-label="${t('server')}">${opts(s.servers,1)}</select><select id="fo" aria-label="${t('sort')}"><option value="new">${t('newest')}</option><option value="open">${t('open')}</option></select></div><div class="grid" id="board" aria-live="polite"></div></div></div>`;
 const f=$('#af');f.onsubmit=async e=>{e.preventDefault();const m=$('#msg'),v=Object.fromEntries(new FormData(f));if(v.website)return;
  if(v.nick.trim().length<2||v.description.trim().length<5||v.contact.trim().length<3){m.textContent=t('err');return}
  if(Date.now()-(+localStorage.lastAd||0)<60000){m.textContent=t('wait');return}
  try{await Ads.add({nick:v.nick.trim(),rank:v.rank,position:v.position,server:v.server,slots:+v.slots,description:v.description.trim(),contact:v.contact.trim(),status:'pending'});localStorage.lastAd=Date.now();f.reset();m.textContent=t('sent')}catch(x){m.textContent=x.message==='nodb'?t('nodb'):t('err')}};
 [['fq','q'],['fr','rank'],['fp','pos'],['fs','server'],['fo','sort']].forEach(([id,k])=>{const field=$('#'+id);field.value=st.f[k];field.oninput=e=>{st.f[k]=e.target.value;board()}});
 const list=$('#board');list.innerHTML=empty('team','loading');
 Ads.list().then(a=>{if(!list.isConnected)return;st.ads=a;board()}).catch(()=>{if(list.isConnected)list.innerHTML=empty('about','loadError')})},
about:()=>`${title('about')}<div class="about-grid"><div><div class="box"><p>${t('about1')}</p></div><div class="box"><p>${t('unoff')}</p></div></div><aside class="box author"><span class="tile-icon">${icon('telegram')}</span><h2>${t('author')}</h2>${external('https://t.me/z4vet_kbsr','@z4vet_kbsr','telegram')}</aside></div>`
};
function grid(){const q=st.q.toLowerCase(),tm=D.settings.teams;
 const a=D.characters.filter(c=>(!st.team||c.team===st.team)&&c.name.toLowerCase().includes(q)).sort((x,y)=>(st.sort==='team'?tm.indexOf(x.team)-tm.indexOf(y.team):0)||x.name.localeCompare(y.name));
 $('#grid').innerHTML=a.map(c=>`<article class="card">${pic(c)}<div class="cb"><h3>${esc(c.name)}</h3><p class="meta">${esc(c.team)}${c.pos?' · '+esc(c.pos):''}</p><p>${esc(L(c.desc)||t('nodesc'))}</p><button class="btn sm alt" data-id="${esc(c.id)}">${t('details')}${icon('arrow')}</button></div></article>`).join('')||empty('search','noresults')}
function gv(){const c=D.characters.find(x=>x.id===st.c),g=D.guides.find(x=>x.char===st.c);if(!c){$('#gv').innerHTML=empty('guides','choose');return}
 const B=(k,v)=>L(v)?`<div class="box"><h4>${t(k)}</h4><p>${esc(L(v))}</p></div>`:'';
 $('#gv').innerHTML=`<div class="two"><div class="card">${pic(c)}<div class="cb"><h3>${esc(c.name)}</h3><p class="meta">${esc(c.team)}</p></div></div><div>`+((g&&(B('style',g.style)+B('str',g.strengths)+B('weak',g.weaknesses)+B('tips',g.tips)+B('extra',g.extra)+(/^https?:\/\//.test(g.youtube||'')?external(g.youtube,t('yt'),'play'):'')))||empty('guides','noguide'))+'</div></div>'}
function bv(){const c=D.characters.find(x=>x.id===st.c);if(!c){$('#gv').innerHTML=empty('builds','choose');return}const a=D.builds.filter(b=>b.char===st.c);
 $('#gv').innerHTML=`<div class="two"><div class="card">${pic(c)}<div class="cb"><h3>${esc(c.name)}</h3><p class="meta">${esc(c.team)}</p></div></div><div>`+(a.map(b=>[['build',b.build],['upg',b.upgrades],['extra',b.extra]].map(([k,v])=>L(v)?`<div class="box"><h4>${t(k)}</h4><p>${esc(L(v))}</p></div>`:'').join('')).join('')||empty('builds','nobuild'))+'</div></div>'}
function board(){const f=st.f,q=f.q.toLowerCase();
 const a=st.ads.filter(x=>(!f.rank||x.rank===f.rank)&&(!f.pos||x.position===f.pos)&&(!f.server||x.server===f.server)&&(x.nick+' '+x.description).toLowerCase().includes(q));
 if(f.sort==='open')a.sort((x,y)=>x.slots-y.slots);
 $('#board').innerHTML=a.map(x=>`<article class="card ad"><p class="sl">${esc(x.slots)}/6</p><h3>${esc(x.nick)}</h3><p class="meta">${esc(x.rank)} · ${esc(x.position)} · ${esc(x.server)}</p><p>${esc(x.description)}</p><p class="ct">${esc(x.contact)}</p></article>`).join('')||empty('team','noads')}
function modal(h,label){const m=$('#modal');m.setAttribute('aria-label',label);m.innerHTML=`<div class="mb"><button type="button" class="x" aria-label="${t('close')}" autofocus>${icon('close')}</button>${h}</div>`;m.showModal()}
function openChar(id){const c=D.characters.find(x=>x.id===id);if(!c)return;
 modal(`${pic(c)}<h2>${esc(c.name)}</h2><p class="meta">${esc(c.team)}${c.pos?' · '+esc(c.pos):''}</p><p>${esc(L(c.desc)||t('nodesc'))}</p><button class="btn" id="tog">${icon('guides')}${t('guides')}${icon('arrow')}</button>`,c.name);
 $('#tog').onclick=()=>{st.c=id;$('#modal').close();location.hash='#/guides'}}
function render(){let r=(location.hash.slice(2)||'home');if(!R.includes(r))r='home';document.documentElement.lang=I.lang;
 const m=$('#modal');if(m.open)m.close();
 $('#nav').setAttribute('aria-label',t('navigation'));
 $('#nav').innerHTML=R.map(k=>`<a href="#/${k==='home'?'':k}"${k===r?' class="on" aria-current="page"':''}>${icon(k)}${t(k)}</a>`).join('');
 const active=$('#nav .on'),nav=$('#nav');if(nav.scrollWidth>nav.clientWidth)nav.scrollLeft=active.offsetLeft-nav.offsetLeft-nav.clientWidth/2+active.offsetWidth/2;
 document.querySelectorAll('[data-l]').forEach(b=>{const selected=b.dataset.l===I.lang;b.classList.toggle('on',selected);b.setAttribute('aria-pressed',selected)});
 const footer=$('#footer');footer.innerHTML=`<div class="footer-inner"><span>${icon('ball')} KNB // STREET RIVALS EU</span><a href="#/about">${icon('about')}${t('about')}</a></div>`;footer.hidden=false;
 const o=D?V[r]():empty('about','loadError');if(typeof o==='string')$('#app').innerHTML=o;$('#app').setAttribute('aria-busy','false');window.scrollTo(0,0)}
document.addEventListener('click',e=>{const m=$('#modal');if(e.target.closest('.x')||e.target===m)m.close();
 const b=e.target.closest('[data-id]');if(b)openChar(b.dataset.id);
 const z=e.target.closest('[data-zoom]');if(z)modal(`<div class="zw"><button type="button" class="zi" aria-label="${t('zoomIn')}" aria-pressed="false"><img src="${esc(z.dataset.zoom)}" alt="${t('tier')}"></button></div>`,t('tier'));
 const zoom=e.target.closest('.zi');if(zoom){const enlarged=zoom.getAttribute('aria-pressed')==='false';zoom.setAttribute('aria-pressed',enlarged);zoom.setAttribute('aria-label',t(enlarged?'zoomOut':'zoomIn'));if(!enlarged)zoom.parentElement.scrollLeft=0}
 const l=e.target.closest('[data-l]');if(l&&l.dataset.l!==I.lang){I.lang=l.dataset.l;localStorage.lang=I.lang;if($('#app').getAttribute('aria-busy')==='false')render()}});
addEventListener('hashchange',()=>{if($('#app').getAttribute('aria-busy')==='false')render()});
loadContent().then(d=>{D=d},()=>{}).then(render);
