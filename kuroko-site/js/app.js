const $=s=>document.querySelector(s);
const t=(k,v)=>{let s=I.T[I.lang][k]??I.T.ru[k]??k;if(v)for(const x in v)s=s.replace('{'+x+'}',v[x]);return s};
const L=o=>!o?'':typeof o==='string'?o:(o[I.lang]||o.ru||o.en||'');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon=k=>`<svg class="icon" aria-hidden="true"><use href="assets/icons.svg#${k}"></use></svg>`;
const fdate=x=>x?new Date(x).toLocaleDateString(I.lang==='ru'?'ru-RU':'en-GB',{day:'numeric',month:'long',year:'numeric'}):'';
const imgUrl=c=>c.img||'assets/images/characters/'+c.id+'.webp';
const ph=i=>{i.outerHTML=`<div class="ph" aria-hidden="true">${esc((i.alt||'?').split(/\s+/).map(w=>w[0]).join('').slice(0,2))}</div>`};
const pic=c=>`<img src="${esc(imgUrl(c))}" alt="${esc(c.name)}" loading="lazy" decoding="async" onerror="ph(this)">`;
const toast=m=>{const e=document.createElement('div');e.className='toast';e.setAttribute('role','status');e.textContent=m;document.body.append(e);setTimeout(()=>e.remove(),3200)};
const title=(k,txt)=>`<div class="page-title"><h1>${icon(k)}${txt||t(k)}</h1></div>`;
const empty=(k,txt)=>`<div class="box empty"><span class="tile-icon">${icon(k)}</span><p>${txt}</p></div>`;
const search=(id,v='')=>`<div class="search">${icon('search')}<input id="${id}" type="search" aria-label="${t("search")}" placeholder="${t('search')}" value="${esc(v)}"></div>`;
const ext=(u,l,s,v='')=>`<a class="btn ${v}" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${icon(s)}${l}${icon('external')}</a>`;
const opts=(a,all,lbl)=>(all?`<option value="">${lbl||t('all')}</option>`:'')+a.map(x=>`<option>${esc(x)}</option>`).join('');
const csel=(id,cur)=>`<select id="${id}"><option value="">${t('choose')}</option>${D.characters.map(c=>`<option value="${esc(c.id)}"${c.id===cur?' selected':''}>${esc(c.name)}</option>`).join('')}</select>`;
const GL={off:'offense',def:'defense',gen:'general'};
// Markdown-lite для новостей (безопасно: сначала экранирование)
function mdr(s){let h=esc(s||'');
 h=h.replace(/!\[([^\]]*)\]\((https:\/\/[^\s)]+)\)/g,'<img src="$2" alt="$1" loading="lazy">').replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/\*([^*]+)\*/g,'<i>$1</i>');
 return h.split(/\n{2,}/).map(b=>/^### /.test(b)?`<h3>${b.slice(4)}</h3>`:/^## /.test(b)?`<h2>${b.slice(3)}</h2>`:/^- /m.test(b)?'<ul>'+b.split('\n').map(l=>`<li>${l.replace(/^- /,'')}</li>`).join('')+'</ul>':`<p>${b.replace(/\n/g,'<br>')}</p>`).join('')}
// ---- Шкала статов ----
// 100 = стандартная граница шкалы. Значения выше 100 допустимы: они НЕ обрезаются,
// а домен (max оси) расширяется под реальные данные контекста. Хранимые значения не меняются.
const REF=100;
const domainOf=vals=>{const m=Math.max(REF,...vals.filter(v=>v!=null).map(Number));return m>REF?Math.ceil(m/10)*10:REF};
const pc=(v,d)=>(v/d*100).toFixed(2)+'%';
// Полоса: сегмент до 100 + отдельный сегмент перелива выше 100 + метка 100
function track(v,d,cls='track',lbl=''){const base=v==null?0:Math.min(v,REF),ov=v!=null&&v>REF?v-REF:0;
 return`<div class="${cls}${ov?' capped':''}" role="progressbar" aria-valuemin="0" aria-valuemax="${d}" aria-valuenow="${v??''}" aria-valuetext="${v==null?t('noval'):v+(ov?' ('+t('over')+')':'')}"${lbl?` aria-label="${esc(lbl)}"`:''}><div class="fill" style="width:${pc(base,d)}"></div>${ov?`<div class="ovf" style="left:${pc(REF,d)};width:${pc(ov,d)}"></div>`:''}${d>REF?`<span class="ref" style="left:${pc(REF,d)}"></span>`:''}</div>`}
const vnum=v=>v==null?'—':v>REF?`${v}<sup>+${v-REF}</sup>`:v;
const overList=c=>ATTRS.filter(a=>c.attrs&&c.attrs[a.k]!=null&&c.attrs[a.k]>REF);
// Радар (SVG). null-значения не рисуются как ноль: вершина пропускается. Домен динамический, кольцо 100 выделено
function radar(labels,series){const S=380,c=S/2,R=118,n=labels.length,D=domainOf(series.flatMap(s=>s.vals)),pt=(i,v)=>{const a=-Math.PI/2+2*Math.PI*i/n,r=R*v/D;return[c+r*Math.cos(a),c+r*Math.sin(a)]};
 const poly=v=>labels.map((_,i)=>pt(i,v).map(x=>x.toFixed(1)).join(',')).join(' ');
 let g=[25,50,75].map(v=>`<polygon class="grid-l" points="${poly(v)}"/>`).join('')+`<polygon class="ref-l" points="${poly(REF)}"/>`+(D>REF?`<polygon class="dom-l" points="${poly(D)}"/>`:'');
 g+=labels.map((l,i)=>{const[x,y]=pt(i,D),[lx,ly]=pt(i,D*1.17);return`<line class="grid-l" x1="${c}" y1="${c}" x2="${x}" y2="${y}"/><text x="${lx}" y="${ly}" text-anchor="${lx<c-8?'end':lx>c+8?'start':'middle'}" dominant-baseline="middle">${esc(l)}</text>`}).join('');
 g+=`<text class="rl r" x="${c+4}" y="${(c-R*REF/D-4).toFixed(1)}">100</text>`+(D>REF?`<text class="rl" x="${c-4}" text-anchor="end" y="${(c-R-4).toFixed(1)}">${D}</text>`:'');
 g+=series.map(s=>{const p=s.vals.map((v,i)=>v==null?null:[...pt(i,v),v>REF]).filter(Boolean);if(!p.length)return'';return`<g class="ser"><polygon points="${p.map(q=>q[0].toFixed(1)+','+q[1].toFixed(1)).join(' ')}" fill="${s.color}" fill-opacity=".18" stroke="${s.color}" stroke-width="2" stroke-linejoin="round"/>`+p.map(q=>`<circle cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="${q[2]?5:3}" fill="${q[2]?'var(--over)':s.color}"${q[2]?' class="o" stroke="#fff" stroke-width="1.2"':''}/>`).join('')+'</g>'}).join('');
 return`<svg class="radar" viewBox="-40 -10 ${S+80} ${S+20}" role="img" aria-label="${t('overview')}">${g}</svg>`}
const scaleNote=d=>`<p class="scale-note"><span class="k"><i></i>0–100</span>${d>REF?`<span class="k o"><i></i>${t('over')}</span><span class="k r"><i></i>${t('ref')}</span>`:''}<span>${t('scaleNote')}</span></p>`;
const R=['home','characters','compare','news','codes','tier','guides','builds','teams','questions'];
let D,st={q:'',team:'',pos:'',sort:'team',c:'',tierAttr:'close',f:{q:'',rank:'',pos:'',server:'',sort:'new'},ads:[],user:null,me:null},tok=0;
const LOCAL_ART=['liu-wei','mitsuhiro-hayakawa','satoshi-tsuchida'];
const TC={Seirin:'#7fdcff',Kaijo:'#f4c66b',Shutoku:'#5fe0b0',Too:'#6f86ff',Yosen:'#c79bff',Rakuzan:'#ff6b80'};
const courtArt=()=>`<svg class="hero-art" viewBox="0 0 520 420" aria-hidden="true" fill="none"><defs><linearGradient id="g2" x1="0" x2="1"><stop offset="0" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--violet)"/></linearGradient></defs>
<g stroke="var(--line2)" stroke-width="1.5"><path d="M40 360 140 250h240l100 110z"/><path d="M200 360 220 250M320 360 300 250"/><path d="M190 250a70 40 0 0 0 140 0"/></g>
<rect x="215" y="50" width="90" height="62" rx="10" stroke="var(--line2)" stroke-width="1.5"/><rect x="238" y="72" width="44" height="30" rx="4" stroke="var(--accent)" stroke-width="1.5"/><ellipse cx="260" cy="128" rx="38" ry="9" stroke="url(#g2)" stroke-width="4"/>
<g transform="translate(260 216)"><circle r="36" fill="url(#g2)"/><g stroke="#fff" stroke-width="2" opacity=".8"><path d="M-36 0h72M0-36v72M-25-25a36 36 0 0 1 0 50M25-25a36 36 0 0 0 0 50"/></g></g></svg>`;
// Сцена героя: только реальные арты персонажей (из БД или локальных файлов). Нет артов — CSS-атмосфера
const hero=()=>{const art=D.characters.filter(c=>c.img||LOCAL_ART.includes(c.id)).slice(0,3);if(art.length===3)art.unshift(art.splice(1,1)[0]);const ord=art;
 return`<div class="stage" aria-hidden="true"><span class="ring"></span><span class="ring r2"></span><span class="orb"></span>${ord.length?ord.map(c=>`<figure class="hc" style="margin:0"><img src="${esc(imgUrl(c))}" alt="" decoding="async" onerror="this.closest('.hc').remove()"><figcaption><b>${esc(c.name)}</b><small>${esc(c.team)}${c.pos?' · '+esc(c.pos):''}</small></figcaption></figure>`).join(''):courtArt()}<span class="sweep"></span></div>`};
const V={
home:()=>{const tm=D.settings.teams.filter(x=>D.characters.some(c=>c.team===x)),s=D.settings,ht=s.homeTitle?esc(L(s.homeTitle)):'<span class="l1">Kuroko no Basket</span><span>Street Rivals EU</span>',hi=s.homeIntro?esc(L(s.homeIntro)):t('homeIntro'),dc=safeLink(s.discord||'https://discord.gg/UKKG4gwMg');setTimeout(loadAnnouncements,0);return`<div id="home-ann"></div><section class="hero"><div><div class="hero-zwrap in-1"><div class="hero-zlogo" data-zlogo="hero"></div><div class="hero-zbrand"><strong>ZAVET</strong><small>${t('heroKicker')}</small></div></div><h1 class="in-2">${ht}</h1><p class="hero-description in-3">${hi}</p><div class="btns in-4"><a class="btn" href="#/characters">${icon('characters')}${t('explore')}</a>${safeLink(s.appstore)?ext(safeLink(s.appstore),'App Store','apple','alt'):''}${safeLink(s.telegram)?ext(safeLink(s.telegram),'Telegram','telegram','alt'):''}${dc?ext(dc,'Discord','discord','alt'):''}</div>
<div class="hero-stats in-5"><div><b data-count="${D.characters.length}">${D.characters.length}</b><small>${t('statChars')}</small></div><div><b data-count="${tm.length}">${tm.length}</b><small>${t('statTeams')}</small></div><div><b data-count="${POS.length}">${POS.length}</b><small>${t('statPos')}</small></div></div></div>${hero()}</section>
<section><div class="section-top"><h2>${t('playbook')}</h2></div><div class="quick-grid">${['characters','compare','codes','news','tier','team'].map(k=>`<a class="quick" href="#/${k}"><span class="tile-icon">${icon(k)}</span><span class="go">${icon('external')}</span><span><strong>${t(k)}</strong><small>${t(k+'Intro')}</small></span></a>`).join('')}</div></section>
${tm.length?`<section><div class="section-top"><h2>${t('teamsTitle')}</h2></div><div class="teams">${tm.map(x=>`<a class="team-t" href="#/characters" data-team="${esc(x)}" style="--tc:${TC[x]||'var(--accent)'}"><b>${esc(x)}</b><small>${D.characters.filter(c=>c.team===x).length}</small></a>`).join('')}</div></section>`:''}`},
characters(){$('#app').innerHTML=`${title('characters')}<div class="bar">${search('q',st.q)}<select id="tm" aria-label="${t('allteams')}">${opts(D.settings.teams,1,t('allteams'))}</select><select id="so" aria-label="${t('sort')}"><option value="team">${t('byteam')}</option><option value="name">${t('byname')}</option></select></div>
<div class="chips" role="group" aria-label="${t('position')}"><button type="button" class="chip" data-pos="">${t('allpos')}</button>${POS.map(p=>`<button type="button" class="chip" data-pos="${p}">${p}</button>`).join('')}</div><div class="grid" id="grid" aria-live="polite"></div>`;
 $('#tm').value=st.team;$('#so').value=st.sort;$('#q').oninput=e=>{st.q=e.target.value;grid()};$('#tm').onchange=e=>{st.team=e.target.value;grid()};$('#so').onchange=e=>{st.sort=e.target.value;grid()};
 document.querySelectorAll('[data-pos]').forEach(b=>b.onclick=()=>{st.pos=b.dataset.pos;grid()});grid()},
tier(){$('#app').innerHTML=`${title('tier')}`+(D.settings.tierImage?`<p class="mu">${t('zoom')}</p><button type="button" class="tier-trigger" data-zoom="${esc(D.settings.tierImage)}" aria-label="${t('zoomIn')}"><img class="tier" src="${esc(D.settings.tierImage)}" alt="${t('tier')}" loading="lazy"></button>`:empty('tier',t('notier')))+`<section class="tier-rankings" aria-labelledby="tier-rank-title"><div class="tier-rank-head"><div><h2 id="tier-rank-title">${t('statRanking')}</h2><p>${t('statRankingIntro')}</p></div><label class="tier-sort"><span>${t('rankBy')}</span><select id="tier-stat">${['off','def','gen'].map(g=>`<optgroup label="${t(GL[g])}">${ATTRS.filter(a=>a.g===g).map(a=>`<option value="${a.k}">${esc(a.name)}</option>`).join('')}</optgroup>`).join('')}</select></label></div><ol class="tier-list" id="tier-list" aria-live="polite"></ol></section>`;
 $('#tier-stat').value=st.tierAttr;$('#tier-stat').onchange=e=>{st.tierAttr=e.target.value;tierList()};tierList()},
guides(){$('#app').innerHTML=`${title('guides')}<label class="picker">${t('choose')}${csel('gs',st.c)}</label><div id="gv" aria-live="polite"></div>`;$('#gs').onchange=e=>{st.c=e.target.value;gv()};gv()},
builds(){$('#app').innerHTML=`${title('builds')}<label class="picker">${t('choose')}${csel('gs',st.c)}</label><div id="gv" aria-live="polite"></div>`;$('#gs').onchange=e=>{st.c=e.target.value;bv()};bv()},
team(){const s=D.settings;$('#app').innerHTML=`${title('team')}<div class="two"><form class="ad-form" id="af" novalidate><h2>${t('newad')}</h2>
<label>${t('nick')}<input name="nick" maxlength="32" autocomplete="off"></label><label>${t('rank')}<select name="rank">${opts(s.ranks)}</select></label><label>${t('pos')}<select name="position">${opts(s.positions)}</select></label><label>${t('server')}<select name="server">${opts(s.servers)}</select></label>
<label>${t('slots')}<select name="slots">${[1,2,3,4,5,6].map(n=>`<option>${n}</option>`).join('')}</select></label><label>${t('desc')}<textarea name="description" maxlength="500"></textarea></label><label>${t('contact')}<input name="contact" maxlength="100" autocomplete="off"></label>
<input class="hp" name="website" tabindex="-1" aria-hidden="true" autocomplete="off"><button class="btn">${icon('telegram')}${t('submit')}</button><p id="msg" role="status"></p></form>
<div><h2 style="margin-bottom:12px">${t('board')}</h2><div class="bar">${search('fq',st.f.q)}<select id="fr">${opts(s.ranks,1)}</select><select id="fp">${opts(s.positions,1)}</select><select id="fs">${opts(s.servers,1)}</select><select id="fo"><option value="new">${t('newest')}</option><option value="open">${t('open')}</option></select></div><div class="grid" id="board"></div></div></div>`;
 const f=$('#af');f.onsubmit=async e=>{e.preventDefault();const m=$('#msg'),v=Object.fromEntries(new FormData(f));if(v.website)return;
  if(v.nick.trim().length<2||v.description.trim().length<5||v.contact.trim().length<3){m.textContent=t('err');return}
  if(Date.now()-(+localStorage.lastAd||0)<60000){m.textContent=t('wait');return}
  try{await Ads.add({nick:v.nick.trim(),rank:v.rank,position:v.position,server:v.server,slots:+v.slots,description:v.description.trim(),contact:v.contact.trim(),status:'pending'});localStorage.lastAd=Date.now();f.reset();m.textContent=t('sent')}catch(x){m.textContent=x.message==='nodb'?t('nodb'):t('err')}};
 [['fq','q'],['fr','rank'],['fp','pos'],['fs','server'],['fo','sort']].forEach(([id,k])=>{const el=$('#'+id);el.value=st.f[k];el.oninput=e=>{st.f[k]=e.target.value;board()}});
 const my=tok;$('#board').innerHTML=empty('team',t('loading'));Ads.list().then(a=>{if(my!==tok)return;st.ads=a;board()}).catch(()=>{if(my===tok)$('#board').innerHTML=empty('about',t('loadError'))})},
about:()=>{const s=D.settings,lead=s.aboutLead?esc(L(s.aboutLead)):t('aboutLead'),dc=safeLink(s.discord||'https://discord.gg/UKKG4gwMg'),tg=safeLink(s.telegram||'https://t.me/z4vet_kbsr'),ap=safeLink(s.appstore);
 const feats=[['characters','feat_chars','#/characters'],['teams','feat_teams','#/teams'],['questions','feat_qa','#/questions'],['user','feat_prof','#/account'],['award','feat_ranks','#/teams'],['shield','feat_iq','#/questions'],['bell','feat_notif',''],['sun','feat_ui','']];
 return`${title('about')}<section class="box glass about-hero"><div class="hero-zwrap"><div class="hero-zlogo" data-zlogo="hero" style="width:60px;height:60px"></div><div class="hero-zbrand"><strong>ZAVET</strong><small>${t('unoff')}</small></div></div><p class="about-lead">${lead}</p></section>
 <section class="feat-grid" aria-label="${t('about')}">${feats.map(([ic,k,href])=>href?`<a class="feat-card glass-3d" href="${href}"><span class="tile-icon">${icon(ic)}</span><span class="go">${icon('external')}</span><div><h3>${t(k+'_t')}</h3><p>${t(k+'_d')}</p></div></a>`:`<article class="feat-card glass-3d"><span class="tile-icon">${icon(ic)}</span><div><h3>${t(k+'_t')}</h3><p>${t(k+'_d')}</p></div></article>`).join('')}</section>
 <section class="box glass row about-links">${tg?ext(tg,'Telegram','telegram'):''}${dc?ext(dc,'Discord','discord','alt'):''}${ap?ext(ap,'App Store','apple','alt'):''}</section>`}
};
function tierList(){const key=st.tierAttr,a=ATTRS.find(x=>x.k===key)||ATTRS[0],chars=rankCharacters(D.characters,key),d=domainOf(chars.map(c=>c.attrs&&c.attrs[key]));
 $('#tier-list').innerHTML=chars.map((c,i)=>{const v=c.attrs&&c.attrs[key],top=v!=null&&i<3?` top top-${i+1}`:'';return`<li class="tier-item${top}"><a class="tier-row" href="#/char/${esc(c.id)}" style="--tc:${TC[c.team]||'var(--accent)'}"><span class="tier-place"><b>${String(i+1).padStart(2,'0')}</b>${v!=null&&i<3?`<small>TOP ${i+1}</small>`:''}</span><span class="tier-person">${pic(c)}<span class="tier-name"><b>${esc(c.name)}</b><small>${esc(c.team)}${c.pos?' · '+esc(c.pos):''}</small></span></span><span class="tier-meter">${track(v,d,'track',c.name+' · '+a.name)}</span><span class="tier-value${v==null?' empty-value':''}">${vnum(v)}<small>${esc(a.name)}</small></span></a></li>`}).join('')}
function grid(){const q=st.q.toLowerCase(),tm=D.settings.teams;document.querySelectorAll('[data-pos]').forEach(b=>b.classList.toggle('on',b.dataset.pos===st.pos));
 const a=D.characters.filter(c=>(!st.team||c.team===st.team)&&(!st.pos||c.pos===st.pos)&&c.name.toLowerCase().includes(q)).sort((x,y)=>(st.sort==='team'?tm.indexOf(x.team)-tm.indexOf(y.team):0)||x.name.localeCompare(y.name));
 $('#grid').innerHTML=a.map(c=>{const o=overList(c);return`<a class="card" href="#/char/${esc(c.id)}" style="--tc:${TC[c.team]||'var(--accent)'}">${o.length?`<span class="ob" title="${esc(t('overCount',{n:o.length}))}">${Math.max(...o.map(x=>c.attrs[x.k]))}</span>`:''}${(v=>v==null?'':`<span class="ovr ${ovrTier(v)}" title="OVR"><b>${v}</b><small>OVR</small></span>`)(ovr(c))}${pic(c)}<div class="cb"><h3>${esc(c.name)}</h3><p class="meta">${esc(c.team)}${c.pos?' · '+esc(c.pos):''}</p></div></a>`}).join('')||empty('search',t('noresults'))}
function gv(){const c=D.characters.find(x=>x.id===st.c),g=D.guides.find(x=>x.char===st.c);if(!c){$('#gv').innerHTML=empty('guides',t('choose'));return}
 const B=(k,v)=>L(v)?`<div class="box"><h4>${t(k)}</h4><p>${esc(L(v))}</p></div>`:'';
 $('#gv').innerHTML=`<div class="two"><a class="card" href="#/char/${esc(c.id)}">${pic(c)}<div class="cb"><h3>${esc(c.name)}</h3><p class="meta">${esc(c.team)}</p></div></a><div>`+((g&&(B('style',g.style)+B('str',g.strengths)+B('weak',g.weaknesses)+B('tips',g.tips)+B('extra',g.extra)+(/^https?:\/\//.test(g.youtube||'')?ext(g.youtube,t('yt'),'play'):'')))||empty('guides',t('noguide')))+'</div></div>'}
function bv(){const c=D.characters.find(x=>x.id===st.c);if(!c){$('#gv').innerHTML=empty('builds',t('choose'));return}const a=D.builds.filter(b=>b.char===st.c);
 $('#gv').innerHTML=`<div class="two"><div class="card">${pic(c)}<div class="cb"><h3>${esc(c.name)}</h3></div></div><div>`+(a.map(b=>[['build',b.build],['upg',b.upgrades],['extra',b.extra]].map(([k,v])=>L(v)?`<div class="box"><h4>${t(k)}</h4><p>${esc(L(v))}</p></div>`:'').join('')).join('')||empty('builds',t('nobuild')))+'</div></div>'}
function board(){const f=st.f,q=f.q.toLowerCase();const a=st.ads.filter(x=>(!f.rank||x.rank===f.rank)&&(!f.pos||x.position===f.pos)&&(!f.server||x.server===f.server)&&(x.nick+' '+x.description).toLowerCase().includes(q));if(f.sort==='open')a.sort((x,y)=>x.slots-y.slots);
 $('#board').innerHTML=a.map(x=>`<article class="card ad"><div class="cb"><p class="sl slots" aria-label="${esc(t('slots'))}: ${esc(x.slots)}/6">${[1,2,3,4,5,6].map(n=>`<i class="${n<=x.slots?'f':''}"></i>`).join('')}<b>${esc(x.slots)}/6</b></p><h3>${esc(x.nick)}</h3><p class="meta">${esc(x.rank)} · ${esc(x.position)} · ${esc(x.server)}</p><p>${esc(x.description)}</p><p class="ct">${esc(x.contact)}</p></div></article>`).join('')||empty('team',t('noads'))}
// ---- Страница персонажа ----
function groupCard(c,g,d){const a=ATTRS.filter(x=>x.g===g),o=a.filter(x=>c.attrs[x.k]!=null&&c.attrs[x.k]>REF).length;return`<section class="box sg ${g}"><h3>${t(GL[g])}${o?`<small>+${o} ${t('over')}</small>`:''}</h3>${a.map(x=>{const v=c.attrs[x.k];return`<div class="bar-row${v!=null&&v>REF?' over':''}"><span>${x.name}</span><b>${vnum(v)}</b>${track(v,d,'track',x.name)}</div>`}).join('')}</section>`}
function charPage(id){const c=D.characters.find(x=>x.id===id);if(!c){$('#app').innerHTML=empty('search',t('noresults'));return}
 const vals=ATTRS.map(a=>c.attrs[a.k]),has=vals.some(v=>v!=null),d=domainOf(vals),o=overList(c),tc=TC[c.team]||'var(--accent)';
 const filled=ATTRS.filter(a=>c.attrs[a.k]!=null),top=[...filled].sort((x,y)=>c.attrs[y.k]-c.attrs[x.k]).slice(0,5);
 $('#app').innerHTML=`<p class="back"><a class="btn sm alt" href="#/characters">${icon('arrow')}${t('back2')}</a></p><div class="char-head" style="--tc:${tc}">${pic(c)}<div><div class="badges"><span class="badge"><i></i>${esc(c.team)}</span>${c.pos?`<span class="badge">${esc(c.pos)}</span>`:''}${o.length?`<span class="badge o">${esc(t('overCount',{n:o.length}))}</span>`:''}</div><h1 style="margin-top:14px">${esc(c.name)}</h1><p class="desc">${esc(L(c.desc)||t('nodesc'))}</p>
 ${top.length?`<div class="summary"><div><b>${c.attrs[top[0].k]}</b><small>${t('peak')} · ${esc(top[0].name)}</small></div><div><b>${filled.length}/${ATTRS.length}</b><small>${t('overview')}</small></div></div>`:''}
 <div class="row" style="margin-top:20px"><a class="btn sm" href="#/compare/${esc(c.id)}">${icon('compare')}${t('compare')}</a><a class="btn sm alt" href="#/guides" data-guide="${esc(c.id)}">${icon('guides')}${t('guides')}</a></div></div></div>`+
 (has?`${scaleNote(d)}<div class="stats">${['off','def','gen'].map(g=>groupCard(c,g,d)).join('')}</div><section class="box radar-box"><div>${radar(ATTRS.map(a=>a.name),[{vals,color:'var(--accent)'}])}</div><div class="radar-side"><h3>${t('overview')}</h3><ul>${top.map(a=>`<li class="${c.attrs[a.k]>REF?'o':''}"><span>${esc(a.name)}</span><b>${c.attrs[a.k]}</b></li>`).join('')}</ul></div></section>`:empty('tier',t('statsEmpty')))}
// ---- Сравнение ----
function cmpPage(a,b){const A=D.characters.find(x=>x.id===a),B=D.characters.find(x=>x.id===b);
 $('#app').innerHTML=`${title('compare')}<div class="cmp-pick"><label class="picker">${t('pickA')}<input id="ca" list="dl" value="${esc(A?.name||'')}" placeholder="${t('search')}" autocomplete="off"></label><label class="picker">${t('pickB')}<input id="cb" list="dl" value="${esc(B?.name||'')}" placeholder="${t('search')}" autocomplete="off"></label></div><datalist id="dl">${D.characters.map(c=>`<option value="${esc(c.name)}">`).join('')}</datalist><div id="cv"></div>`;
 const go=()=>{const f=v=>D.characters.find(c=>c.name.toLowerCase()===v.trim().toLowerCase())?.id||'';const x=f($('#ca').value),y=f($('#cb').value);location.hash=`#/compare/${x}/${y}`.replace(/\/$/,'')};
 $('#ca').onchange=go;$('#cb').onchange=go;
 if(!A||!B){$('#cv').innerHTML=empty('compare',t('cmpEmpty'));return}
 const cA='var(--accent)',cB='var(--off)',D2=domainOf(ATTRS.flatMap(x=>[A.attrs[x.k],B.attrs[x.k]])),card=(c,k)=>`<div class="box ${k}">${pic(c)}<div><h3>${esc(c.name)}</h3><p class="meta" style="margin:0">${esc(c.team)}${c.pos?' · '+esc(c.pos):''}</p></div></div>`;
 const row=x=>{const va=A.attrs[x.k],vb=B.attrs[x.k],w=va!=null&&vb!=null&&va!==vb?(va>vb?'a':'b'):'',cl=(v,s)=>(w===s?'win ':'')+(v!=null&&v>REF?'ov':'');return`<div class="cmp-row"><span class="n ${cl(va,'a')}">${va??'—'}</span><span class="lbl">${x.name}</span><span class="n ${cl(vb,'b')}">${vb??'—'}</span><div class="duo">${track(va,D2,'half l sa',A.name+' · '+x.name)}${track(vb,D2,'half sb',B.name+' · '+x.name)}</div></div>`};
 $('#cv').innerHTML=`<div class="cmp-head">${card(A,'sa')}<span class="vs">VS</span>${card(B,'sb')}</div>${scaleNote(D2)}<section class="box"><div class="legend"><span><i style="background:${cA}"></i>${esc(A.name)}</span><span><i style="background:${cB}"></i>${esc(B.name)}</span></div>${radar(ATTRS.map(a=>a.name),[{vals:ATTRS.map(a=>A.attrs[a.k]),color:cA},{vals:ATTRS.map(a=>B.attrs[a.k]),color:cB}])}</section>`+
 ['off','def','gen'].map(g=>`<section class="box sg ${g}"><h3>${t(GL[g])}</h3>${ATTRS.filter(x=>x.g===g).map(row).join('')}</section>`).join('')}
// ---- Новости и коды ----
async function newsPage(id){const my=tok;$('#app').innerHTML=`<div class="loading"></div>`;let n;try{n=await News.list()}catch(e){if(my===tok)$('#app').innerHTML=empty('news',t('loadError')+' '+t('needSql'));return}if(my!==tok)return;
 if(id){const x=n.find(i=>i.id===id);if(!x){location.hash='#/news';return}
  $('#app').innerHTML=`<article class="article"><a class="btn sm alt" href="#/news">${icon('arrow')}${t('back')}</a><p class="meta" style="margin-top:16px"><span class="tag">${t(x.category)}</span> ${fdate(x.published_at)}</p><h1>${esc(L({ru:x.title_ru,en:x.title_en}))}</h1>${x.cover_url?`<img class="cover" src="${esc(x.cover_url)}" alt="">`:''}<div class="body">${mdr(L({ru:x.body_ru,en:x.body_en}))}</div>${/^https?:\/\//.test(x.source_url||'')?`<p>${ext(x.source_url,t('source'),'news','alt')}</p>`:''}</article>`;return}
 $('#app').innerHTML=title('news')+(n.length?`<div class="news-grid">${n.map(x=>`<a class="card news-card" href="#/news/${x.id}">${x.cover_url?`<img src="${esc(x.cover_url)}" alt="" loading="lazy">`:`<div class="ph">${icon('news')}</div>`}<div class="cb"><p class="meta"><span class="tag">${t(x.category)}</span> ${fdate(x.published_at)}</p><h3>${esc(L({ru:x.title_ru,en:x.title_en}))}</h3></div></a>`).join('')}</div>`:empty('news',t('newsEmpty')))}
async function codesPage(){const my=tok;$('#app').innerHTML=`<div class="loading"></div>`;let c;try{c=await Codes.list()}catch(e){if(my===tok)$('#app').innerHTML=empty('codes',t('loadError')+' '+t('needSql'));return}if(my!==tok)return;
 const now=Date.now(),isExp=x=>x.status==='Expired'||(x.expires_at&&new Date(x.expires_at)<now);c.sort((a,b)=>isExp(a)-isExp(b));
 $('#app').innerHTML=title('codes')+(c.length?`<div class="codes">${c.map(x=>{const e=isExp(x);return`<div class="code box ${e?'expired':''}"><div class="row" style="justify-content:space-between"><span class="st ${e?'e':'a'}">${t(e?'expired':'active')}</span>${x.expires_at?`<span class="meta">${t('expiresAt')} ${fdate(x.expires_at)}</span>`:''}</div><div class="c">${esc(x.code)}</div><p class="mu">${esc(L({ru:x.reward_ru,en:x.reward_en}))}</p><button type="button" class="btn sm alt" data-copy="${esc(x.code)}">${icon('copy')}${t('copy')}</button></div>`}).join('')}</div>`:empty('codes',t('codesEmpty')))}
// ---- Авторизация ----
function fld(n,l,type='text',extra=''){return`<label>${l}<input name="${n}" type="${type}" ${extra} required></label>`}
function authForm(kind){const k={login:[fld('email',t('email'),'email','autocomplete="email"')+fld('password',t('password'),'password','autocomplete="current-password"'),'login'],
 register:[fld('username',t('username'),'text','autocomplete="username" maxlength="20" autocapitalize="off"')+fld('email',t('email'),'email','autocomplete="email"')+fld('password',t('password'),'password','minlength="8" autocomplete="new-password"')+fld('password2',t('password2'),'password','minlength="8" autocomplete="new-password"'),'register'],
 forgot:[fld('email',t('email'),'email','autocomplete="email"'),'sendReset'],reset:[fld('password',t('password'),'password','minlength="8" autocomplete="new-password"')+fld('password2',t('password2'),'password','minlength="8" autocomplete="new-password"'),'saveNew']}[kind];
 const links={login:`<a href="#/forgot">${t('forgot')}</a><a href="#/register">${t('register')}</a>`,register:`<span class="mu">${t('haveacc')}</span><a href="#/login">${t('login')}</a>`,forgot:`<a href="#/login">${t('back')}</a>`,reset:''}[kind];
 $('#app').innerHTML=`<div class="authbox glass"><h2 style="margin-bottom:16px">${t(kind==='forgot'?'forgot':kind==='reset'?'resetTitle':kind)}</h2><form class="f" id="auf" novalidate>${k[0]}<button class="btn">${t(k[1])}</button><p id="msg" class="err" role="alert"></p></form><div class="links">${links}</div></div>`;
 $('#auf').onsubmit=async e=>{e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f)),m=$('#msg'),b=f.querySelector('button');m.className='err';m.textContent='';
  if(!sb){m.textContent=t('nodb');return}
  const bad=k=>{m.textContent=t(k);return 1};
  if(v.email!==undefined&&!/^\S+@\S+\.\S+$/.test(v.email))return bad('e_email');
  if(v.password2!==undefined&&v.password!==v.password2)return bad('e_match');
  if(v.password!==undefined&&kind!=='login'&&v.password.length<8)return bad('e_weak');
  b.disabled=true;const old=b.textContent;b.textContent=t('loading');
  try{let r;
   if(kind==='login'){r=await sb.auth.signInWithPassword({email:v.email,password:v.password});if(r.error)throw r.error;location.hash='#/account'}
   else if(kind==='register'){if(!/^[A-Za-z0-9_]{3,20}$/.test(v.username))return bad('e_username');
    const{data:ex}=await sb.from('profiles').select('id').ilike('username',v.username.replace(/_/g,'\\_')).maybeSingle();if(ex)return bad('e_taken');
    r=await sb.auth.signUp({email:v.email,password:v.password,options:{data:{username:v.username},emailRedirectTo:location.origin+location.pathname}});if(r.error)throw r.error;
    if(r.data.user&&r.data.user.identities&&!r.data.user.identities.length)return bad('e_exists');
    m.className='ok';m.textContent=t('checkMail');f.reset()}
   else if(kind==='forgot'){r=await sb.auth.resetPasswordForEmail(v.email,{redirectTo:location.origin+location.pathname});m.className='ok';m.textContent=t('resetSent')}
   else{r=await sb.auth.updateUser({password:v.password});if(r.error)throw r.error;toast(t('pwUpdated'));location.hash='#/account'}
  }catch(x){m.textContent=t(authErr(x))}finally{b.disabled=false;b.textContent=old}}}
// ---- Профили ----
const avatarEl=(p,big)=>p&&p.avatar_url?`<img class="avatar" src="${esc(p.avatar_url)}" alt="" loading="lazy" onerror="this.outerHTML='<span class=avatar>${esc((p?.username||'?')[0].toUpperCase())}</span>'">`:`<span class="avatar" aria-hidden="true">${esc((p?.username||'?')[0].toUpperCase())}</span>`;
const teamLogoUrl=lp=>lp&&sb?pubUrl('team-logos',lp):'';
const teamBadgeEl=tm=>tm?`<a class="team-badge" href="#/teams">${tm.logo_path&&sb?`<img src="${esc(teamLogoUrl(tm.logo_path))}" alt="" onerror="this.remove()">`:''}<span>${esc(tm.name)}</span></a>`:'';
const iqPill=v=>`<span class="iq-pill" title="${esc(t('rivalIqHelp'))}">IQ ${Number(v)||0}</span>`;
const DEFAULT_LAYOUT={order:['favorites','rank','bio','team'],hidden:[]};
const normLayout=l=>{const base=DEFAULT_LAYOUT.order;const ord=Array.isArray(l?.order)?l.order.filter(k=>base.includes(k)):[];base.forEach(k=>{if(!ord.includes(k))ord.push(k)});const hid=Array.isArray(l?.hidden)?l.hidden.filter(k=>base.includes(k)):[];return{order:ord,hidden:hid}};
const favGrid=ids=>{const cs=ids.map(i=>D.characters.find(c=>c.id===i)).filter(Boolean);return cs.length?`<div class="favs n${cs.length}">${cs.map(c=>`<a class="card" href="#/char/${esc(c.id)}">${pic(c)}<div class="cb"><h3>${esc(c.name)}</h3><p class="meta">${esc(c.team)}${c.pos?' · '+esc(c.pos):''}</p></div></a>`).join('')}</div>`:`<p class="mu">${t('noFavs')}</p>`};
async function loadAnnouncements(){const el=$('#home-ann');if(!el||!sb)return;try{const{data,error}=await withTimeout(sb.from('announcements').select('id,title,body,link').eq('published',true).eq('on_home',true).order('created_at',{ascending:false}).limit(3));if(error||!data||!data.length)return;el.innerHTML=`<div class="ann-bar">${data.map(a=>{const lk=safeLink(a.link);return`<div class="ann-card"><div><b>${esc(a.title)}</b>${a.body?`<p>${esc(a.body)}</p>`:''}</div>${lk?`<a class="btn sm alt" href="${esc(lk)}"${/^https?:/i.test(lk)?' target="_blank" rel="noopener"':''}>${t('details')}</a>`:''}</div>`}).join('')}</div>`}catch(e){}}
async function fetchUserTeam(uid){if(!sb||!uid)return null;try{const{data:m}=await sb.from('team_members').select('team_id,role').eq('user_id',uid).maybeSingle();if(!m)return null;const{data:tm}=await sb.from('teams').select('id,name,logo_path,recruiting').eq('id',m.team_id).maybeSingle();return tm?{...tm,role:m.role}:null}catch(e){return null}}
function renderProfileBlocks(p,favIds,tm){const lay=normLayout(p.layout);
 const blocks={
  favorites:()=>`<section class="p-block"><h3>${t('favorites')}</h3>${favGrid(favIds)}</section>`,
  rank:()=>`<section class="p-block"><h3>${t('block_rank')}</h3>${p.rank?`<div>${rankBadge(p.rank,I.lang,p.rank_verified)}<p class="mu" style="margin:6px 0 0;font-size:12px">${p.rank_verified?t('verifiedRank'):t('communityRank')}</p></div>`:`<p class="mu">${t('rankNone')}</p>`}</section>`,
  bio:()=>`<section class="p-block"><h3>${t('block_bio')}</h3><p style="margin:0">${p.bio?esc(p.bio).replace(/\n/g,'<br>'):`<span class="mu">—</span>`}</p></section>`,
  team:()=>`<section class="p-block"><h3>${t('block_team')}</h3>${tm?`<div class="team-head">${tm.logo_path?`<img class="tlogo" src="${esc(teamLogoUrl(tm.logo_path))}" alt="" onerror="this.style.display='none'">`:`<span class="tlogo-ph">${esc(tm.name.slice(0,2).toUpperCase())}</span>`}<div><a href="#/teams"><b>${esc(tm.name)}</b></a><p class="meta" style="margin:2px 0 0">${tm.role==='owner'?t('roleLeader'):tm.role==='co_leader'?t('roleCoLeader'):t('roleMember')}</p></div></div>`:`<p class="mu">—</p>`}</section>`
 };
 return lay.order.filter(k=>!lay.hidden.includes(k)).map(k=>blocks[k]?blocks[k]():'').join('');
}
async function profilePage(name){const my=tok;$('#app').innerHTML=`<div class="loading"></div>`;
 try{let{data:p,error}=await sb.from('profiles').select('id,username,avatar_url,banner_url,created_at,bio,rank,rank_verified,rival_iq,show_team_badge,show_rank_badge,layout').ilike('username',name.replace(/_/g,'\\_')).maybeSingle();
  if(error){const r=await sb.from('profiles').select('id,username,avatar_url,banner_url,created_at').ilike('username',name.replace(/_/g,'\\_')).maybeSingle();p=r.data}
  if(my!==tok)return;if(!p){$('#app').innerHTML=empty('user',t('noProfile'));return}
  const[fr,tm]=await Promise.all([sb.from('favorite_characters').select('character_id').eq('user_id',p.id).order('position'),fetchUserTeam(p.id)]);if(my!==tok)return;
  const favIds=(fr.data||[]).map(x=>x.character_id);
  const badges=`<div class="name-badges">${p.show_rank_badge!==false&&p.rank?rankBadge(p.rank,I.lang,p.rank_verified):''}${p.show_team_badge!==false&&tm?teamBadgeEl(tm):''}${iqPill(p.rival_iq)}</div>`;
  $('#app').innerHTML=`<div class="pwrap glass"><div class="pbanner" style="${esc(bannerCss(p.banner_url))}"></div><div class="phead">${avatarEl(p)}<div><h1>${esc(p.username)}</h1>${badges}<p class="meta" style="margin:4px 0 0">${t('joined')}: ${fdate(p.created_at)}</p></div>${st.user&&st.user.id===p.id?`<a class="btn sm alt" href="#/account" style="margin-left:auto">${icon('user')}${t('edit')}</a>`:''}</div></div><div style="display:grid;gap:14px">${renderProfileBlocks(p,favIds,tm)}</div>`}
 catch(e){if(my===tok)$('#app').innerHTML=empty('user',t('loadError'))}}
async function accountPage(){if(!sb){$('#app').innerHTML=empty('user',t('nodb'));return}
 if(!st.user){$('#app').innerHTML=empty('user',t('needLogin')+` <a class="btn sm" href="#/login">${t('login')}</a>`);return}
 const my=tok;const[{data:p},{data:f},tm]=await Promise.all([sb.from('profiles').select('*').eq('id',st.user.id).maybeSingle(),sb.from('favorite_characters').select('character_id').eq('user_id',st.user.id).order('position'),fetchUserTeam(st.user.id)]);if(my!==tok)return;
 st.me=p;const cur=new Set((f||[]).map(x=>x.character_id).filter(id=>D.characters.some(c=>c.id===id))),order=[...cur],byId=id=>D.characters.find(c=>c.id===id);
 const curBn=(p?.banner_url||'').startsWith('grad:')?p.banner_url.slice(5):'';
 let avatarUrl=p?.avatar_url||null,pendingAvFile=null,removeAv=false,lay=normLayout(p?.layout);
 const kit=`<section class="pe-kit"><h3>${t('banner')}</h3><div class="pe-grads" role="radiogroup" aria-label="${esc(t('banner'))}">${Object.keys(BANNERS).map(k=>`<label class="pe-grad" style="background:${BANNERS[k]}" title="${k}"><input class="vh" type="radio" name="bn" value="${k}"${k===curBn?' checked':''} aria-label="${k}"></label>`).join('')}</div>
  <h3>${t('avatar')}</h3>
  <div class="file-row"><label class="btn sm alt file-lbl">${icon('upload')}<span>${t('uploadAvatar')}</span><input type="file" id="av-file" accept="image/png,image/jpeg,image/webp" class="vh"></label><button type="button" class="btn sm danger" id="av-rm">${icon('trash')}${t('removeAvatar')}</button><span class="meta">${t('imgHint')}</span></div>
  <div class="up-prog" id="av-prog" hidden><i></i><span>${t('uploading')}</span></div></section>`;
 const metaSec=`<section class="box" style="display:grid;gap:12px">
  <div class="fgrid"><label>${t('rankLabel')}<select name="rank" id="p-rank">${rankOptions(p?.rank||'',true,t('rankNone'))}</select></label>
  <div style="display:grid;gap:6px;align-content:end"><span class="meta">${p?.rank_verified?t('verifiedRank'):t('communityRank')}</span><div>${iqPill(p?.rival_iq)} <span class="meta">${t('rivalIqHelp')}</span></div></div></div>
  <label>${t('bio')}<textarea name="bio" id="p-bio" maxlength="300" rows="3" placeholder="${esc(t('bioPh'))}">${esc(p?.bio||'')}</textarea></label>
  <div class="row"><label class="row" style="gap:6px;cursor:pointer"><input type="checkbox" name="show_rank_badge" id="p-srb"${p?.show_rank_badge!==false?' checked':''}><span>${t('showRankBadge')}</span></label>
  <label class="row" style="gap:6px;cursor:pointer"><input type="checkbox" name="show_team_badge" id="p-stb"${p?.show_team_badge!==false?' checked':''}><span>${t('showTeamBadge')}</span></label></div>
 </section>`;
 const builderSec=`<section class="box" style="display:grid;gap:12px">
  <div><h3 style="margin:0">${t('profileLayout')}</h3><p class="mu" style="margin:4px 0 0">${t('layoutHint')}</p></div>
  <div class="pb-grid"><div class="pb-list" id="pb-list"></div><div><p class="meta" style="margin:0 0 8px"><b>${t('livePreview')}</b></p><div class="pb-preview" id="pb-prev"></div></div></div>
 </section>`;
 $('#app').innerHTML=`${title('user',t('account'))}<form class="pe f" id="pf" novalidate>
 <section class="pe-hero"><div class="pe-banner" id="bprev" style="${esc(bannerCss(p?.banner_url))}"></div>
  <div class="pe-id"><span class="pe-av"><span id="aprev">${avatarEl(p)}</span></span>
  <div class="pe-who"><label class="pe-field">${t('username')}<input name="username" value="${esc(p?.username||'')}" maxlength="20" autocapitalize="off" autocomplete="username"></label><small class="mu">3–20 · A–Z a–z 0–9 _</small></div>
  <div class="row pe-links"><a class="btn sm alt" href="#/u/${esc(p?.username||'')}">${icon('user')}${t('myProfile')}</a><button type="button" class="btn sm alt" id="lo">${t('logout')}</button></div></div></section>
 ${kit}${metaSec}${builderSec}
 <section class="pe-fav"><div class="pe-fh"><h3>${t('favorites')}</h3><b class="pe-cnt" id="cnt"></b></div><p class="mu">${t('favHint')}</p>
  <div class="pe-lineup" id="lu" aria-live="polite"></div>
  <label class="search pe-search">${icon('search')}<input type="search" id="fq" placeholder="${esc(t('search'))}" autocomplete="off"></label>
  <div class="pe-pick" id="pk">${D.characters.map(c=>`<label class="pe-c" data-q="${esc((c.name+' '+c.team).toLowerCase())}" style="--tc:${TC[c.team]||'var(--accent)'}"><input class="vh" type="checkbox" name="fav" value="${esc(c.id)}"${cur.has(c.id)?' checked':''}>${pic(c)}<span class="pe-cn"><b>${esc(c.name)}</b><small>${esc(c.team)}${c.pos?' · '+esc(c.pos):''}</small></span><i class="pe-ck" aria-hidden="true"></i></label>`).join('')}</div></section>
 <div class="pe-save"><button class="btn">${t('saveChanges')}</button><p id="msg" class="err" role="alert"></p></div></form>`;
 const f2=$('#pf'),cnt=$('#cnt'),lu=$('#lu'),box=id=>[...f2.querySelectorAll('[name=fav]')].find(x=>x.value===id);
 const renderBuilder=()=>{
  $('#pb-list').innerHTML=lay.order.map((k,i)=>`<div class="pb-item" draggable="true" data-i="${i}"><label class="row" style="gap:8px;cursor:pointer"><span class="pb-drag" aria-hidden="true">⋮⋮</span><input type="checkbox" data-bk="${k}"${!lay.hidden.includes(k)?' checked':''}><span>${t('block_'+k)}</span></label><div class="row"><button type="button" class="btn sm alt" data-mv="${i}:-1"${i===0?' disabled':''} aria-label="${t('moveUp')}">↑</button><button type="button" class="btn sm alt" data-mv="${i}:1"${i===lay.order.length-1?' disabled':''} aria-label="${t('moveDown')}">↓</button></div></div>`).join('');
  const sim={username:f2.username.value.trim()||p?.username||'Player',rank:$('#p-rank').value||null,rank_verified:p?.rank_verified&&$('#p-rank').value===p?.rank,bio:$('#p-bio').value.trim(),rival_iq:p?.rival_iq||0,show_rank_badge:$('#p-srb').checked,show_team_badge:$('#p-stb').checked,layout:lay};
  $('#pb-prev').innerHTML=`<div><b>${esc(sim.username)}</b><div class="name-badges">${sim.show_rank_badge&&sim.rank?rankBadge(sim.rank,I.lang,sim.rank_verified):''}${sim.show_team_badge&&tm?teamBadgeEl(tm):''}${iqPill(sim.rival_iq)}</div></div>`+renderProfileBlocks(sim,order,tm);
 };
 const sync=()=>{cnt.textContent=order.length+'/5';cnt.classList.toggle('full',order.length===5);
  lu.innerHTML=[0,1,2,3,4].map(n=>{const c=byId(order[n]);return c?`<button type="button" class="pe-slot on" data-id="${esc(c.id)}" style="--tc:${TC[c.team]||'var(--accent)'}" aria-label="${esc(c.name)}">${pic(c)}<span>${esc(c.name.split(' ').pop())}</span><i aria-hidden="true">${icon('close')}</i></button>`:`<span class="pe-slot" aria-hidden="true"><em>${n+1}</em></span>`}).join('');
  f2.querySelectorAll('.pe-c').forEach(l=>{const i=order.indexOf(l.querySelector('input').value);l.classList.toggle('on',i>-1);l.dataset.n=i>-1?i+1:''});renderBuilder()};
 sync();
 $('#av-file').onchange=e=>{const file=e.target.files[0];if(!file)return;if(!checkImg(file,2)){toast(t('e_file',{n:2}));e.target.value='';return}pendingAvFile=file;removeAv=false;const url=URL.createObjectURL(file);$('#aprev').innerHTML=`<img class="avatar" src="${url}" alt="">`};
 $('#av-rm').onclick=()=>{pendingAvFile=null;removeAv=true;avatarUrl=null;$('#av-file').value='';$('#aprev').innerHTML=avatarEl({username:f2.username.value||p?.username})};
 let dragIdx=-1;
 $('#pb-list').ondragstart=e=>{const it=e.target.closest('.pb-item');if(!it)return;dragIdx=+it.dataset.i;it.classList.add('dragging');e.dataTransfer.effectAllowed='move'};
 $('#pb-list').ondragover=e=>{if(dragIdx<0)return;e.preventDefault();const it=e.target.closest('.pb-item');$('#pb-list').querySelectorAll('.pb-item.over').forEach(x=>x.classList.remove('over'));if(it&&+it.dataset.i!==dragIdx)it.classList.add('over')};
 $('#pb-list').ondrop=e=>{e.preventDefault();const it=e.target.closest('.pb-item');if(!it||dragIdx<0)return;const to=+it.dataset.i;if(to!==dragIdx){const[mv]=lay.order.splice(dragIdx,1);lay.order.splice(to,0,mv);renderBuilder()}dragIdx=-1};
 $('#pb-list').ondragend=()=>{dragIdx=-1;$('#pb-list').querySelectorAll('.pb-item').forEach(x=>x.classList.remove('dragging','over'))};
 $('#pb-list').onclick=e=>{const mv=e.target.closest('[data-mv]');if(mv){const[i,d]=mv.dataset.mv.split(':').map(Number),j=i+d;if(j>=0&&j<lay.order.length){[lay.order[i],lay.order[j]]=[lay.order[j],lay.order[i]];renderBuilder()}}};
 $('#pb-list').onchange=e=>{const bk=e.target.dataset.bk;if(!bk)return;if(e.target.checked)lay.hidden=lay.hidden.filter(x=>x!==bk);else if(!lay.hidden.includes(bk))lay.hidden.push(bk);renderBuilder()};
 f2.oninput=e=>{if(['username','bio'].includes(e.target.name))renderBuilder()};
 f2.onchange=e=>{const x=e.target;if(x.name==='fav'){if(x.checked){if(order.length>=5){x.checked=false;toast(t('e_fav'));return}order.push(x.value)}else{const i=order.indexOf(x.value);if(i>-1)order.splice(i,1)}sync()}
  else if(x.name==='bn')$('#bprev').setAttribute('style',bannerCss('grad:'+x.value));
  else if(['rank','show_rank_badge','show_team_badge'].includes(x.name))renderBuilder()};
 lu.onclick=e=>{const b=e.target.closest('.pe-slot.on');if(!b)return;const x=box(b.dataset.id);if(x)x.checked=false;const i=order.indexOf(b.dataset.id);if(i>-1)order.splice(i,1);sync()};
 $('#fq').oninput=e=>{const q=e.target.value.trim().toLowerCase();f2.querySelectorAll('.pe-c').forEach(l=>l.hidden=!!q&&!l.dataset.q.includes(q))};
 $('#fq').onkeydown=e=>{if(e.key==='Enter')e.preventDefault()};
 $('#lo').onclick=async()=>{await sb.auth.signOut();location.hash='#/'};
 f2.onsubmit=async e=>{e.preventDefault();const m=$('#msg'),b=f2.querySelector('.pe-save .btn');m.textContent='';const name=f2.username.value.trim(),bn=f2.querySelector('[name=bn]:checked'),sel=[...order];
  if(!/^[A-Za-z0-9_]{3,20}$/.test(name)){m.textContent=t('e_username');return}if(sel.length<1||sel.length>5){m.textContent=t('e_fav');return}
  if(p?.banned||(p?.suspended_until&&new Date(p.suspended_until)>new Date())){m.textContent=t('e_banned');return}
  b.disabled=true;const pg=$('#av-prog');try{
   if(pendingAvFile){if(pg)pg.hidden=false;const ext=extOf(pendingAvFile);avatarUrl=await uploadImg('avatars',`${st.user.id}/avatar.${ext}`,pendingAvFile);pendingAvFile=null}
   else if(removeAv&&p?.avatar_url){const m=p.avatar_url.match(/\/avatars\/(.+?)(\?|$)/);if(m)removeImg('avatars',decodeURIComponent(m[1])).catch(()=>{})}
   const u={id:st.user.id,username:name,bio:$('#p-bio').value.trim()||null,rank:$('#p-rank').value||null,show_rank_badge:$('#p-srb').checked,show_team_badge:$('#p-stb').checked,layout:lay};
   if(removeAv)u.avatar_url=null;else if(avatarUrl)u.avatar_url=avatarUrl;
   if(bn)u.banner_url='grad:'+bn.value;
   let r=await sb.from('profiles').upsert(u,{onConflict:'id'});
   if(r.error&&/column|schema cache/i.test(r.error.message)){
    const fb={id:st.user.id,username:name};if(removeAv)fb.avatar_url=null;else if(avatarUrl)fb.avatar_url=avatarUrl;if(bn)fb.banner_url='grad:'+bn.value;
    r=await sb.from('profiles').upsert(fb,{onConflict:'id'});
   }
   if(r.error){if(r.error.code==='23505'){m.textContent=t('e_taken');return}throw r.error}
   const rm=[...cur].filter(x=>!sel.includes(x)),addc=sel.filter(x=>!cur.has(x)),keep=sel.filter(x=>cur.has(x));
   if(rm.length){const d=await sb.from('favorite_characters').delete().eq('user_id',st.user.id).in('character_id',rm);if(d.error)throw d.error}
   if(addc.length){const i=await sb.from('favorite_characters').insert(addc.map(c=>({user_id:st.user.id,character_id:c,position:sel.indexOf(c)})));if(i.error)throw i.error}
   await Promise.all(keep.map(c=>sb.from('favorite_characters').update({position:sel.indexOf(c)}).eq('user_id',st.user.id).eq('character_id',c)));
   await loadMe();toast(t('saved'));location.hash='#/u/'+name}catch(x){console.error('profile save',x);m.textContent=t('e_generic')+(x&&(x.message||x.code)?'\n'+(x.message||x.code):'')}finally{b.disabled=false;if(pg)pg.hidden=true}}}
// ---- Роутер ----
function modal(h,label){const m=$('#modal');m.setAttribute('aria-label',label);m.innerHTML=`<div class="mb"><button type="button" class="x" aria-label="${t('close')}" autofocus>${icon('close')}</button>${h}</div>`;m.showModal()}
function chrome(r){const dark=document.documentElement.dataset.theme!=='light';$('#theme').innerHTML=icon(dark?'sun':'moon');$('#theme').setAttribute('aria-label',dark?'Light theme':'Dark theme');
 $('#nav').setAttribute('aria-label',t('navigation'));$('#nav').innerHTML=R.map(k=>`<a href="#/${k==='home'?'':k}"${k===r?' class="on" aria-current="page"':''}>${icon(k)}${t(k)}</a>`).join('');
 const a=$('#nav .on'),n=$('#nav');if(a&&n.scrollWidth>n.clientWidth)n.scrollLeft=a.offsetLeft-n.clientWidth/2+a.offsetWidth/2;
 document.querySelectorAll('[data-l]').forEach(b=>{const s=b.dataset.l===I.lang;b.classList.toggle('on',s);b.setAttribute('aria-pressed',s)});
 $('#menu').setAttribute('aria-label',t('menu'));$('#acc').href=st.user?'#/account':'#/login';$('#acc').innerHTML=st.user?avatarEl(st.me):icon('user');$('#acc').setAttribute('aria-label',t(st.user?'account':'login'));
 const f=$('#footer');f.innerHTML=`<div class="footer-inner"><span><span class="ftr-logo" data-zlogo="mark"></span>ZAVET · STREET RIVALS EU</span><nav><a href="#/teams">${t('teams')}</a><a href="#/questions">${t('questions')}</a><a href="#/about">${t('about')}</a></nav></div>`;f.hidden=false;window.ZLogo?.mountAll(f)}
function renderRoute(){const h=location.hash.slice(2).split('/'),r0=h[0]||'home';tok++;document.querySelector('.site-header')?.classList.remove('open');$('#menu')?.setAttribute('aria-expanded','false');document.documentElement.lang=I.lang;const m=$('#modal');if(m.open)m.close();
 const nav=['home','characters','compare','news','codes','tier','guides','builds','teams','questions'].includes(r0)?r0:r0==='char'?'characters':r0==='team'?'teams':'';chrome(nav);window.scrollTo(0,0);$('#app').setAttribute('aria-busy','false');
 if(!D){$('#app').innerHTML=empty('about',t('loadError'))+`<p style="text-align:center"><button type="button" class="btn" onclick="location.reload()">${t('retry')}</button></p>`;return}
 const A=$('#app');
 if(r0==='char')charPage(h[1]);else if(r0==='compare')cmpPage(h[1],h[2]);else if(r0==='news')newsPage(h[1]);else if(r0==='codes')codesPage();else if(r0==='teams')teamsPage();else if(r0==='questions')questionsPage();
 else if(r0==='u'&&h[1])profilePage(decodeURIComponent(h[1]));else if(r0==='account')accountPage();
 else if(['login','register','forgot','reset'].includes(r0))authForm(r0);
 else{const o=(V[r0]||V.home)();if(typeof o==='string')A.innerHTML=o}}
document.addEventListener('click',e=>{const m=$('#modal');if(e.target.closest('.x')||e.target===m)m.close();
 const z=e.target.closest('[data-zoom]');if(z)modal(`<div class="zw"><button type="button" class="zi" aria-pressed="false"><img src="${esc(z.dataset.zoom)}" alt="${t('tier')}" style="max-width:100%"></button></div>`,t('tier'));
 const zi=e.target.closest('.zi');if(zi){const on=zi.getAttribute('aria-pressed')==='false';zi.setAttribute('aria-pressed',on);zi.firstElementChild.style.maxWidth=on?'none':'100%'}
 const g=e.target.closest('[data-guide]');if(g)st.c=g.dataset.guide;
 const tm=e.target.closest('[data-team]');if(tm){st.team=tm.dataset.team;st.pos='';st.q=''}
 const mn=e.target.closest('#menu');if(mn){const o=document.querySelector('.site-header').classList.toggle('open');mn.setAttribute('aria-expanded',o)}
 const cp=e.target.closest('[data-copy]');if(cp){const v=cp.dataset.copy;(navigator.clipboard?navigator.clipboard.writeText(v):Promise.reject()).catch(()=>{const x=document.createElement('textarea');x.value=v;document.body.append(x);x.select();document.execCommand('copy');x.remove()}).then(()=>toast(t('copied')))}
 if(e.target.closest('#theme')){const d=document.documentElement.dataset.theme==='light'?'dark':'light';document.documentElement.dataset.theme=d;localStorage.theme=d;document.querySelector('meta[name=theme-color]').content=d==='dark'?'#0a0e19':'#eef1f8';chrome(location.hash.slice(2).split('/')[0]||'home')}
 const l=e.target.closest('[data-l]');if(l&&l.dataset.l!==I.lang){I.lang=l.dataset.l;localStorage.lang=I.lang;render()}});
function render(){try{renderRoute()}catch(e){console.error('render failed',e);const A=$('#app');A.setAttribute('aria-busy','false');
 A.innerHTML=empty('about',t('loadError'))+`<p style="text-align:center"><button type="button" class="btn" onclick="location.reload()">${t('retry')}</button></p>`}}
addEventListener('hashchange',render);
async function loadMe(){if(!st.user){st.me=null;window.ZNotif?.updateBadge();return}try{const{data}=await withTimeout(sb.from('profiles').select('id,username,avatar_url,banned').eq('id',st.user.id).maybeSingle());st.me=data;window.ZNotif?.refresh()}catch(e){console.warn('profile load failed',e);st.me=null}}
async function boot(){
 // 1) Мгновенный показ сайта из локального data/content.json: без ожидания Supabase и интернета
 try{D=await loadStatic()}catch(e){console.error('static content failed',e)}
 render();
 // 2) В фоне подключаем Supabase (библиотека грузится с таймаутом) и обновляем данные
 await window.sbReady;initSb();
 if(!sb)return;
 try{D=await loadContent(true)||D}catch(e){console.error('content load failed',e)}
 try{const{data}=await withTimeout(sb.auth.getSession());st.user=data?.session?.user||null;await loadMe()}catch(e){console.error('auth init failed',e);st.user=null;st.me=null}
 try{sb.auth.onAuthStateChange((ev,s)=>{const prev=st.user?.id;st.user=s?.user||null;if(ev==='PASSWORD_RECOVERY'){location.hash='#/reset';return}if(prev!==st.user?.id)setTimeout(async()=>{await loadMe();render()},0)})}catch(e){console.error('auth listener failed',e)}
 if(location.search.includes('code='))setTimeout(()=>history.replaceState(null,'',location.pathname+location.hash),1500);
 const f=document.activeElement;if(!(f&&/INPUT|TEXTAREA|SELECT/.test(f.tagName))&&!$('#modal').open)render()}
boot();


