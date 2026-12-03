const $=s=>document.querySelector(s),A=$('#a'),t=k=>I.T[I.lang][k]??I.T.ru[k]??k;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const toast=m=>{const e=document.createElement('div');e.className='toast';e.textContent=m;document.body.append(e);setTimeout(()=>e.remove(),3500)};
const fail=e=>{const m=e.message||String(e);toast(t('saveFail')+(/relation|does not exist|schema cache/.test(m)?t('needSql'):/permission denied|row-level/.test(m)?m+' — '+t('needSql'):m))};
const fdate=x=>x?new Date(x).toLocaleString(I.lang==='ru'?'ru-RU':'en-GB'):'';
const toLocal=x=>{const d=x?new Date(x):new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16)};
const num=v=>{v=String(v).trim();if(v==='')return null;const n=Number(v);if(!Number.isInteger(n)||n<0||n>MAXV)throw new Error(`0–${MAXV}`);return n};
let tab='dash',D;
const TABS=['dash','users','questions','teams','announcements','home','characters','news','codes','tiers','ads','settings','log'],TL={dash:'adm_overview',users:'users',questions:'adm_questions',teams:'adm_teams',announcements:'adm_ann',home:'adm_home',characters:'characters',news:'news',codes:'codes',tiers:'tiers',ads:'ads',settings:'settings',log:'adm_log'};const safeUrl=u=>{const s=String(u||'').trim();return !s||/^https:\/\//i.test(s)||s.startsWith('#/')?s:null};const askReason=()=>{const r=prompt(t('adm_reason'));if(r===null)return null;if(r.trim().length<3){toast(t('adm_reason'));return null}return r.trim()};
async function saveSite(mut){let d=(await sb.from('site_content').select('data').eq('id',1).maybeSingle()).data?.data;if(!d)d=await loadStatic();d=JSON.parse(JSON.stringify(d));mut(d);const{error}=await sb.from('site_content').upsert({id:1,data:d,updated_at:new Date().toISOString()});if(error)throw error;return d}
async function readSite(){return(await sb.from('site_content').select('data').eq('id',1).maybeSingle()).data?.data||await loadStatic()}
async function main(){if(!sb){A.innerHTML='<p class="err" style="padding:20px">Supabase not configured (config.js)</p>';return}
 try{const{data:{session}}=await withTimeout(sb.auth.getSession());session?await panel():login()}catch(e){console.error('admin init failed',e);A.innerHTML=`<div class="authbox glass"><p class="err">${esc(e.message||String(e))}</p><button class="btn" onclick="location.reload()">${t('retry')}</button></div>`}}
function login(){A.innerHTML=`<div class="authbox glass"><h2>${t('admin')}</h2><form class="f" id="lf" style="margin-top:14px"><label>${t('email')}<input name="e" type="email" autocomplete="username" required></label><label>${t('password')}<input name="p" type="password" autocomplete="current-password" required></label><button class="btn">${t('login')}</button><p id="m" class="err"></p></form></div>`;
 $('#lf').onsubmit=async ev=>{ev.preventDefault();const f=ev.target,{error}=await sb.auth.signInWithPassword({email:f.e.value,password:f.p.value});error?$('#m').textContent=t(authErr(error)):panel()}}
async function panel(){const{data:ok,error}=await sb.rpc('is_admin');
 if(!ok){A.innerHTML=`<div class="authbox glass"><p class="err">${error?esc(error.message)+' — '+t('needSql'):t('notAdmin')}</p><button class="btn" id="lo">${t('logout')}</button></div>`;$('#lo').onclick=async()=>{await sb.auth.signOut();login()};return}
 D=await loadContent(true);shell()}
function shell(){A.innerHTML=`<div class="adm"><nav class="adm-side glass">${TABS.map(k=>`<button data-t="${k}" class="${k===tab?'on':''}">${t(TL[k])}</button>`).join('')}<button id="lo">${t('logout')}</button></nav><section id="v"></section></div>`;
 A.querySelector('.adm-side').onclick=e=>{const b=e.target.closest('[data-t]');if(b){tab=b.dataset.t;shell()}};$('#lo').onclick=async()=>{await sb.auth.signOut();login()};VIEW[tab]()}
const V=()=>$('#v');
const VIEW={
async dash(){
 V().innerHTML=`<div class="loading"></div>`;
 const[{data:ov,error:oe},{data:s}]=await Promise.all([sb.rpc('admin_overview'),sb.rpc('admin_stats')]);
 const m=ov||{};
 const cards=[
  [t('totalUsers'),m.users??s?.users??'—'],
  [t('adm_7d'),m.users_7d??'—'],
  [t('adm_30d'),m.users_30d??'—'],
  [t('banned'),m.restricted??'—'],
  [t('adm_teams'),m.teams??'—'],
  [t('adm_recruiting'),m.teams_recruiting??'—'],
  [t('adm_questions'),m.questions??'—'],
  [t('adm_unans'),m.unanswered??'—'],
  [t('adm_hidden'),m.hidden_items??'—'],
  [t('totalChars'),s?.characters??'—'],
  [t('pubNews'),s?.news??'—'],
  [t('actCodes'),s?.codes??'—']
 ];
 const ru=(m.recent_users||[]).map(u=>`<p class="meta" style="margin:4px 0"><a href="../#/u/${esc(u.username)}" target="_blank" rel="noopener"><b>${esc(u.username)}</b></a> · ${fdate(u.created_at)}</p>`).join('')||`<p class="mu">${t('adm_noData')}</p>`;
 const rq=(m.recent_questions||[]).map(q=>`<p class="meta" style="margin:4px 0">${esc(q.title)} · ${fdate(q.created_at)}</p>`).join('')||`<p class="mu">${t('adm_noData')}</p>`;
 V().innerHTML=`<div class="adm-metrics">${cards.map(([l,v])=>`<div class="adm-m"><b>${v}</b><small>${l}</small></div>`).join('')}</div>
 <div class="row" style="margin-bottom:14px">${['users','questions','teams','announcements','home','log'].map(k=>`<button type="button" class="btn sm alt" data-go="${k}">${t(TL[k])}</button>`).join('')}</div>
 <div class="two"><div class="box"><h3 style="margin:0 0 8px">${t('users')}</h3>${ru}</div><div class="box"><h3 style="margin:0 0 8px">${t('adm_questions')}</h3>${rq}</div></div>
 ${oe?`<p class="err" style="margin-top:10px">${esc(oe.message)} — ${t('needSql')}</p>`:''}`;
 V().querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{tab=b.dataset.go;shell()});
},

async characters(){const{data=[],error}=await sb.from('characters').select('*').order('sort').order('name');
 V().innerHTML=`<div class="row" style="margin-bottom:12px"><button class="btn" id="new">${t('create')}</button>${data.length?'':`<button class="btn alt" id="imp">${t('importJson')}</button>`}${error?`<span class="err">${esc(error.message)} ${t('needSql')}</span>`:''}</div><div class="box tblw"><table class="tbl"><tbody>${data.map(c=>`<tr><td><img class="thumb" src="${esc(c.img||'../assets/images/characters/'+c.id+'.webp')}" alt="" onerror="this.style.visibility='hidden'"></td><td><b>${esc(c.name)}</b><br><span class="meta">${esc(c.team)} · ${esc(c.pos||'—')}</span></td><td><button class="btn sm alt" data-e="${esc(c.id)}">${t('edit')}</button> <button class="btn sm danger" data-d="${esc(c.id)}">${t('del')}</button></td></tr>`).join('')}</tbody></table></div>`;
 $('#new').onclick=()=>charForm(null);if($('#imp'))$('#imp').onclick=async()=>{try{const s=await loadStatic(),{error}=await sb.from('characters').upsert(s.characters.map((c,i)=>({id:c.id,name:c.name,team:c.team,pos:c.pos||null,img:c.img||null,desc_ru:c.desc.ru||null,desc_en:c.desc.en||null,sort:i})),{onConflict:'id',ignoreDuplicates:true});if(error)throw error;toast(t('imported'));VIEW.characters()}catch(e){fail(e)}};
 V().querySelector('tbody')?.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.e)charForm(data.find(c=>c.id===b.dataset.e));if(b.dataset.d&&confirm(t('confirmDel'))){const{error}=await sb.from('characters').delete().eq('id',b.dataset.d);error?fail(error):VIEW.characters()}})},
async news(){const{data=[],error}=await sb.from('news').select('*').order('published_at',{ascending:false});
 V().innerHTML=`<div class="row" style="margin-bottom:12px"><button class="btn" id="new">${t('create')}</button>${error?`<span class="err">${esc(error.message)} ${t('needSql')}</span>`:''}</div><div class="box tblw"><table class="tbl"><tbody>${data.map(n=>`<tr><td><b>${esc(n.title_en||n.title_ru)}</b><br><span class="meta">${t(n.category)} · ${fdate(n.published_at)}</span></td><td>${n.published?t('publish'):t('draft')}</td><td><button class="btn sm alt" data-e="${n.id}">${t('edit')}</button> <button class="btn sm danger" data-d="${n.id}">${t('del')}</button></td></tr>`).join('')}</tbody></table></div>`;
 $('#new').onclick=()=>newsForm(null);V().querySelector('tbody')?.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.e)newsForm(data.find(n=>n.id===b.dataset.e));if(b.dataset.d&&confirm(t('confirmDel'))){const{error}=await sb.from('news').delete().eq('id',b.dataset.d);error?fail(error):VIEW.news()}})},
async codes(){const{data=[],error}=await sb.from('codes').select('*').order('created_at',{ascending:false});
 V().innerHTML=`<div class="row" style="margin-bottom:12px"><button class="btn" id="new">${t('create')}</button>${error?`<span class="err">${esc(error.message)} ${t('needSql')}</span>`:''}</div><div class="box tblw"><table class="tbl"><tbody>${data.map(c=>`<tr><td><b>${esc(c.code)}</b><br><span class="meta">${esc(c.reward_en||c.reward_ru||'')}</span></td><td>${t(c.status==='Active'?'active':'expired')}${c.expires_at?'<br><span class="meta">'+fdate(c.expires_at)+'</span>':''}</td><td><button class="btn sm alt" data-e="${c.id}">${t('edit')}</button> <button class="btn sm danger" data-d="${c.id}">${t('del')}</button></td></tr>`).join('')}</tbody></table></div>`;
 $('#new').onclick=()=>codeForm(null);V().querySelector('tbody')?.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.e)codeForm(data.find(c=>c.id===b.dataset.e));if(b.dataset.d&&confirm(t('confirmDel'))){const{error}=await sb.from('codes').delete().eq('id',b.dataset.d);error?fail(error):VIEW.codes()}})},
async tiers(){let s;try{s=(await readSite()).settings}catch(e){return fail(e)}const u=s.tierImage;
 V().innerHTML=`<div class="box"><h3>${t('tier')}</h3>${u?`<img class="tier" src="${esc(u)}" alt="" style="margin:12px 0;max-height:420px">`:`<p class="mu">${t('noImg')}</p>`}<div class="row"><label class="btn">${t(u?'replaceImg':'upload')}<input id="up" type="file" accept="image/png,image/jpeg,image/webp" hidden></label>${u?`<button class="btn danger" id="rm">${t('removeImg')}</button>`:''}</div></div>`;
 $('#up').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(!checkImg(f,8))return toast(t('e_file',{n:8}));try{const url=await uploadImg('site',`tier/tier-${Date.now()}.${extOf(f)}`,f);await saveSite(d=>{d.settings.tierImage=url});toast(t('saved'));VIEW.tiers()}catch(x){fail(x)}};
 if($('#rm'))$('#rm').onclick=async()=>{if(!confirm(t('confirmDel')))return;try{await saveSite(d=>{d.settings.tierImage=''});const m=u.match(/\/site\/(.+?)(\?|$)/);if(m)await sb.storage.from('site').remove([decodeURIComponent(m[1])]);VIEW.tiers()}catch(x){fail(x)}}},
async users(){
 V().innerHTML=`<div class="loading"></div>`;
 let{data=[],error}=await sb.from('profiles').select('id,username,created_at,banned,suspended_until,rank,rank_verified,rival_iq').order('created_at',{ascending:false});
 if(error){const r=await sb.from('profiles').select('id,username,created_at,banned').order('created_at',{ascending:false});data=r.data||[];error=r.error}
 const draw=q=>{
  const s=(q||'').trim().toLowerCase(),list=data.filter(u=>!s||(u.username||'').toLowerCase().includes(s)||(u.rank||'').toLowerCase().includes(s));
  $('#u-tb').innerHTML=list.map(u=>{
   const susp=u.suspended_until&&new Date(u.suspended_until)>new Date();
   return`<tr><td><a href="../#/u/${esc(u.username)}" target="_blank" rel="noopener"><b>${esc(u.username)}</b></a>${u.banned?` <span class="st e">${t('banned')}</span>`:susp?` <span class="st e">${t('suspendedUntil')} ${fdate(u.suspended_until)}</span>`:''}<br><span class="meta">${u.rank?rankBadge(u.rank,I.lang,u.rank_verified):t('rankNone')} · IQ ${u.rival_iq||0}</span></td>
   <td><select class="u-rk" data-u="${u.id}" aria-label="${t('rankLabel')}">${rankOptions(u.rank||'',true,t('rankNone'))}</select></td>
   <td class="row"><button type="button" class="btn sm alt" data-act="temp" data-u="${u.id}">${t('adm_banTemp')}</button><button type="button" class="btn sm${u.banned||susp?'':' danger'}" data-act="${u.banned||susp?'unban':'ban'}" data-u="${u.id}">${t(u.banned||susp?'adm_unban':'adm_banPerm')}</button></td></tr>`;
  }).join('')||`<tr><td colspan="3" class="mu">${t('adm_noData')}</td></tr>`;
 };
 V().innerHTML=`${error?`<p class="err">${esc(error.message)} ${t('needSql')}</p>`:''}<div class="bar"><input id="uq" type="search" placeholder="${t('search')}"></div><div class="box tblw"><table class="tbl"><tbody id="u-tb"></tbody></table></div>`;
 draw('');
 $('#uq').oninput=e=>draw(e.target.value);
 $('#u-tb').onchange=async e=>{const sel=e.target.closest('.u-rk');if(!sel)return;const r=askReason();if(!r){VIEW.users();return}const{error:er}=await sb.rpc('admin_set_rank',{p_user:sel.dataset.u,p_rank:sel.value||null,p_reason:r});er?fail(er):(toast(t('saved')),VIEW.users())};
 $('#u-tb').onclick=async e=>{const b=e.target.closest('[data-act]');if(!b)return;const act=b.dataset.act,uid=b.dataset.u;
  if(act==='temp'){const days=parseInt(prompt(t('adm_banTemp'),'7')||'',10);if(!days||days<1||days>365)return;const r=askReason();if(!r)return;const until=new Date(Date.now()+days*86400000).toISOString();const{error:er}=await sb.rpc('admin_set_restriction',{p_user:uid,p_mode:'suspend',p_until:until,p_reason:r});er?fail(er):(toast(t('saved')),VIEW.users())}
  else if(act==='ban'){if(!confirm(t('adm_confirm')))return;const r=askReason();if(!r)return;const{error:er}=await sb.rpc('admin_set_restriction',{p_user:uid,p_mode:'ban',p_until:null,p_reason:r});er?fail(er):(toast(t('saved')),VIEW.users())}
  else if(act==='unban'){const r=askReason();if(!r)return;const{error:er}=await sb.rpc('admin_set_restriction',{p_user:uid,p_mode:'clear',p_until:null,p_reason:r});er?fail(er):(toast(t('saved')),VIEW.users())}
 };
},

async settings(){let s;try{s=(await readSite()).settings}catch(e){return fail(e)}
 V().innerHTML=`<form class="box f" id="sf"><label>App Store URL<input name="appstore" value="${esc(s.appstore||'')}"></label><label>Telegram URL<input name="telegram" value="${esc(s.telegram||'')}"></label><label>Discord URL<input name="discord" value="${esc(s.discord||'https://discord.gg/UKKG4gwMg')}"></label><p class="meta">${t('adm_linksNote')}</p><button class="btn">${t('saveChanges')}</button></form>`;
 $('#sf').onsubmit=async e=>{e.preventDefault();const f=e.target;const a=safeUrl(f.appstore.value),tg=safeUrl(f.telegram.value),dc=safeUrl(f.discord.value);if(a===null||tg===null||dc===null){toast(t('adm_linksNote'));return}try{await saveSite(d=>{d.settings.appstore=a;d.settings.telegram=tg;d.settings.discord=dc});toast(t('saved'))}catch(x){fail(x)}}},

async home(){let s;try{s=(await readSite()).settings}catch(e){return fail(e)}
 const ht=s.homeTitle||{ru:'',en:''},hi=s.homeIntro||{ru:'',en:''},al=s.aboutLead||{ru:'',en:''};
 V().innerHTML=`<form class="box f" id="hf"><h3>${t('adm_home')}</h3>
  <label>Home Title RU<input name="ht_ru" value="${esc(ht.ru||'')}"></label><label>Home Title EN<input name="ht_en" value="${esc(ht.en||'')}"></label>
  <label>Home Intro RU<textarea name="hi_ru" rows="2">${esc(hi.ru||'')}</textarea></label><label>Home Intro EN<textarea name="hi_en" rows="2">${esc(hi.en||'')}</textarea></label>
  <label>About Lead RU<textarea name="al_ru" rows="3">${esc(al.ru||'')}</textarea></label><label>About Lead EN<textarea name="al_en" rows="3">${esc(al.en||'')}</textarea></label>
  <button class="btn">${t('saveChanges')}</button></form>`;
 $('#hf').onsubmit=async e=>{e.preventDefault();const f=e.target;try{await saveSite(d=>{d.settings.homeTitle={ru:f.ht_ru.value.trim(),en:f.ht_en.value.trim()};d.settings.homeIntro={ru:f.hi_ru.value.trim(),en:f.hi_en.value.trim()};d.settings.aboutLead={ru:f.al_ru.value.trim(),en:f.al_en.value.trim()}});toast(t('saved'))}catch(x){fail(x)}}},

async questions(){
 V().innerHTML=`<div class="loading"></div>`;
 const[{data:qs=[],error:qe},{data:as=[]}]=await Promise.all([sb.from('questions').select('*').order('created_at',{ascending:false}),sb.from('answers').select('*').order('created_at',{ascending:false})]);
 if(qe){V().innerHTML=`<p class="err">${esc(qe.message)} ${t('needSql')}</p>`;return}
 const draw=(q,flt)=>{
  const s=(q||'').trim().toLowerCase(),list=qs.filter(x=>{
   if(s&&!(x.title+' '+x.body).toLowerCase().includes(s))return false;
   if(flt==='un'&&as.some(a=>a.question_id===x.id))return false;
   if(flt==='hid'&&!x.hidden)return false;
   return true;
  });
  $('#q-list').innerHTML=list.map(x=>{
   const ans=as.filter(a=>a.question_id===x.id);
   return`<div class="box" style="margin-bottom:10px"><div class="row" style="justify-content:space-between"><b>${x.pinned?'📌 ':''}${esc(x.title)}${x.hidden?` <span class="st e">${t('adm_hidden')}</span>`:''}</b><span class="row"><button class="btn sm alt" data-qa="pin" data-i="${x.id}" data-v="${x.pinned?0:1}">${t(x.pinned?'adm_unpin':'adm_pin')}</button><button class="btn sm alt" data-qa="hid" data-k="question" data-i="${x.id}" data-v="${x.hidden?0:1}">${t(x.hidden?'adm_show':'adm_hide')}</button><button class="btn sm danger" data-qa="del" data-k="questions" data-i="${x.id}">${t('del')}</button></span></div>
   <p class="meta" style="margin:4px 0">${fdate(x.created_at)} · ${t('c_answers')}: ${ans.length}</p>
   ${ans.map(a=>`<div class="ans-card" style="margin-top:6px"><div class="row" style="justify-content:space-between"><span>${esc(a.body.slice(0,180))}${a.hidden?` <span class="st e">${t('adm_hidden')}</span>`:''}</span><span class="row"><button class="btn sm alt" data-qa="hid" data-k="answer" data-i="${a.id}" data-v="${a.hidden?0:1}">${t(a.hidden?'adm_show':'adm_hide')}</button><button class="btn sm danger" data-qa="del" data-k="answers" data-i="${a.id}">${t('del')}</button></span></div></div>`).join('')}
   </div>`;
  }).join('')||`<p class="mu">${t('adm_noData')}</p>`;
 };
 V().innerHTML=`<div class="bar"><input id="qq" type="search" placeholder="${t('search')}"><select id="qf"><option value="all">${t('all')}</option><option value="un">${t('adm_unans')}</option><option value="hid">${t('adm_hidden')}</option></select></div><div id="q-list"></div>`;
 draw('','all');
 $('#qq').oninput=()=>$('#qf').onchange();
 $('#qf').onchange=()=>draw($('#qq').value,$('#qf').value);
 $('#q-list').onclick=async e=>{const b=e.target.closest('[data-qa]');if(!b)return;const act=b.dataset.qa;
  if(act==='pin'){const{error}=await sb.rpc('admin_set_pinned',{p_question:b.dataset.i,p_pinned:b.dataset.v==='1'});error?fail(error):(toast(t('saved')),VIEW.questions())}
  else if(act==='hid'){const r=askReason();if(!r)return;const{error}=await sb.rpc('admin_set_hidden',{p_kind:b.dataset.k,p_id:b.dataset.i,p_hidden:b.dataset.v==='1',p_reason:r});error?fail(error):(toast(t('saved')),VIEW.questions())}
  else if(act==='del'&&confirm(t('confirmDel'))){const{error}=await sb.from(b.dataset.k).delete().eq('id',b.dataset.i);error?fail(error):(toast(t('saved')),VIEW.questions())}
 };
},

async teams(){
 V().innerHTML=`<div class="loading"></div>`;
 const[{data:tms=[],error:te},{data:mbs=[]}]=await Promise.all([sb.from('teams').select('*').order('created_at',{ascending:false}),sb.from('team_members').select('team_id,user_id,role')]);
 if(te){V().innerHTML=`<p class="err">${esc(te.message)} ${t('needSql')}</p>`;return}
 const uids=[...new Set(mbs.map(m=>m.user_id))];
 const{data:profs=[]}=uids.length?await sb.from('profiles').select('id,username').in('id',uids):{data:[]};
 const uname=id=>profs.find(p=>p.id===id)?.username||id.slice(0,8);
 const draw=q=>{
  const s=(q||'').trim().toLowerCase(),list=tms.filter(x=>!s||(x.name+' '+x.description).toLowerCase().includes(s));
  $('#t-list').innerHTML=list.map(x=>{
   const ms=mbs.filter(m=>m.team_id===x.id);
   return`<div class="box" style="margin-bottom:10px"><div class="row" style="justify-content:space-between"><b>${esc(x.name)}${x.hidden?` <span class="st e">${t('adm_hidden')}</span>`:''}</b><span class="row"><button class="btn sm alt" data-ta="edit" data-i="${x.id}">${t('edit')}</button><button class="btn sm alt" data-ta="hid" data-i="${x.id}" data-v="${x.hidden?0:1}">${t(x.hidden?'adm_show':'adm_hide')}</button><button class="btn sm danger" data-ta="del" data-i="${x.id}">${t('del')}</button></span></div>
   <p class="meta" style="margin:4px 0">${x.recruiting!==false?t('recruitingOpen'):t('recruitingClosed')} · ${t('minRank')}: ${esc(x.min_rank||'—')} · ${t('c_mem')}: ${ms.length}</p>
   ${ms.map(m=>`<div class="mem-row"><span>${esc(uname(m.user_id))} (${esc(m.role)})</span>${m.role!=='owner'?`<button class="btn sm danger" data-ta="kick" data-i="${x.id}" data-u="${m.user_id}">${t('c_kick')}</button>`:''}</div>`).join('')}
   </div>`;
  }).join('')||`<p class="mu">${t('adm_noData')}</p>`;
 };
 V().innerHTML=`<div class="bar"><input id="tq" type="search" placeholder="${t('search')}"></div><div id="t-list"></div>`;
 draw('');
 $('#tq').oninput=e=>draw(e.target.value);
 $('#t-list').onclick=async e=>{const b=e.target.closest('[data-ta]');if(!b)return;const act=b.dataset.ta;
  if(act==='hid'){const r=askReason();if(!r)return;const{error}=await sb.rpc('admin_set_hidden',{p_kind:'team',p_id:b.dataset.i,p_hidden:b.dataset.v==='1',p_reason:r});error?fail(error):(toast(t('saved')),VIEW.teams())}
  else if(act==='kick'&&confirm(t('adm_confirm'))){const r=askReason();if(!r)return;const{error}=await sb.rpc('admin_remove_member',{p_team:b.dataset.i,p_user:b.dataset.u,p_reason:r});error?fail(error):(toast(t('saved')),VIEW.teams())}
  else if(act==='edit'){const x=tms.find(z=>z.id===b.dataset.i);const nm=prompt(t('c_name'),x.name);if(nm===null)return;const ds=prompt(t('c_desc'),x.description||'');if(ds===null)return;const r=askReason();if(!r)return;const{error}=await sb.rpc('admin_edit_team',{p_team:x.id,p_name:nm,p_description:ds,p_reason:r});error?fail(error):(toast(t('saved')),VIEW.teams())}
  else if(act==='del'&&confirm(t('confirmDel'))){const{error}=await sb.from('teams').delete().eq('id',b.dataset.i);error?fail(error):(toast(t('saved')),VIEW.teams())}
 };
},

async announcements(){
 const{data=[],error}=await sb.from('announcements').select('*').order('created_at',{ascending:false});
 V().innerHTML=`<form class="box f" id="af" style="margin-bottom:14px"><h3>${t('adm_addAnn')}</h3><label>${t('title')}<input name="t" required minlength="2" maxlength="80"></label><label>${t('body')}<textarea name="b" maxlength="300" rows="2"></textarea></label><label>Link (${t('adm_linksNote')})<input name="l" placeholder="https:// or #/"></label><div class="row"><label><input type="checkbox" name="pub" checked> ${t('publish')}</label><label><input type="checkbox" name="home" checked> Home</label></div><button class="btn">${t('create')}</button></form>
 ${error?`<p class="err">${esc(error.message)} ${t('needSql')}</p>`:''}
 <div class="box tblw"><table class="tbl"><tbody>${data.map(a=>`<tr><td><b>${esc(a.title)}</b><br><span class="meta">${esc(a.body||'')}</span></td><td>${a.published?t('publish'):t('draft')}</td><td><button class="btn sm alt" data-an="tog" data-i="${a.id}" data-v="${a.published?0:1}">${t(a.published?'draft':'publish')}</button> <button class="btn sm danger" data-an="del" data-i="${a.id}">${t('del')}</button></td></tr>`).join('')||`<tr><td colspan="3" class="mu">${t('adm_noData')}</td></tr>`}</tbody></table></div>`;
 $('#af').onsubmit=async e=>{e.preventDefault();const f=e.target,lk=safeUrl(f.l.value);if(lk===null){toast(t('adm_linksNote'));return}const{error:er}=await sb.from('announcements').insert({title:f.t.value.trim(),body:f.b.value.trim(),link:lk||null,published:f.pub.checked,on_home:f.home.checked});er?fail(er):(toast(t('saved')),VIEW.announcements())};
 V().querySelector('tbody')?.addEventListener('click',async e=>{const b=e.target.closest('[data-an]');if(!b)return;if(b.dataset.an==='tog'){const{error:er}=await sb.from('announcements').update({published:b.dataset.v==='1'}).eq('id',b.dataset.i);er?fail(er):VIEW.announcements()}else if(b.dataset.an==='del'&&confirm(t('confirmDel'))){const{error:er}=await sb.from('announcements').delete().eq('id',b.dataset.i);er?fail(er):VIEW.announcements()}});
},

async log(){
 const{data=[],error}=await sb.from('admin_log').select('*').order('created_at',{ascending:false}).limit(100);
 V().innerHTML=`${error?`<p class="err">${esc(error.message)} ${t('needSql')}</p>`:''}<div class="box tblw"><table class="tbl"><tbody>${data.map(l=>`<tr><td><b>${esc(l.action)}</b> · ${esc(l.entity)} <code>${esc(l.entity_id)}</code><br><span class="meta">${esc(l.reason||'—')}</span></td><td>${fdate(l.created_at)}</td></tr>`).join('')||`<tr><td colspan="2" class="mu">${t('adm_noData')}</td></tr>`}</tbody></table></div>`;
},

async ads(){const{data=[],error}=await sb.from('ads').select('*').order('created_at',{ascending:false});const g=s=>data.filter(x=>x.status===s);
 V().innerHTML=(error?`<p class="err">${esc(error.message)}</p>`:'')+[['pending','pending'],['approved','approved'],['rejected','rejected']].map(([s,k])=>`<h3 style="margin:14px 0 8px">${t(k)} (${g(s).length})</h3>`+g(s).map(x=>`<div class="box"><h4>${esc(x.nick)} · ${x.slots}/6</h4><p>${esc(x.rank)} · ${esc(x.position)} · ${esc(x.server)}\n${esc(x.description)}\n${esc(x.contact)}</p><div class="row" style="margin-top:10px">${s!=='approved'?`<button class="btn sm" data-a="approved" data-i="${x.id}">${t('approve')}</button>`:''}${s!=='rejected'?`<button class="btn sm alt" data-a="rejected" data-i="${x.id}">${t('reject')}</button>`:''}<button class="btn sm danger" data-a="del" data-i="${x.id}">${t('del')}</button></div></div>`).join('')).join('');
 V().onclick=async e=>{const b=e.target.closest('[data-a]');if(!b)return;let r;if(b.dataset.a==='del'){if(!confirm(t('confirmDel')))return;r=await sb.from('ads').delete().eq('id',b.dataset.i)}else r=await sb.from('ads').update({status:b.dataset.a}).eq('id',b.dataset.i);r.error?fail(r.error):VIEW.ads()}}
};
function formShell(h,onsave){V().innerHTML=`<form class="box f" id="ef" novalidate>${h}<div class="row"><button class="btn">${t('saveChanges')}</button><button type="button" class="btn alt" id="cx">${t('cancel')}</button></div></form>`;$('#cx').onclick=()=>VIEW[tab]();$('#ef').addEventListener('input',e=>{const x=e.target;if(x.type==='number')x.classList.toggle('over',+x.value>100)});
 $('#ef').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('.btn');b.disabled=true;try{await onsave(e.target);toast(t('saved'));VIEW[tab]()}catch(x){fail(x)}finally{b.disabled=false}}}
function charForm(c){const teams=[...new Set([...D.settings.teams,...(c?[c.team]:[])])];
 formShell(`<div class="fgrid"><label>ID (slug)<input name="id" value="${esc(c?.id||'')}" ${c?'readonly':''} pattern="[a-z0-9-]+" required></label><label>${t('name')}<input name="name" value="${esc(c?.name||'')}" required></label><label>${t('team_')}<select name="team">${teams.map(x=>`<option${c?.team===x?' selected':''}>${esc(x)}</option>`).join('')}</select></label><label>${t('position')}<select name="pos"><option value="">—</option>${POS.map(x=>`<option${c?.pos===x?' selected':''}>${x}</option>`).join('')}</select></label></div>
 <label>${t('image')} URL<input name="img" value="${esc(c?.img||'')}"></label><label>${t('upload')}<input type="file" name="file" accept="image/png,image/jpeg,image/webp"></label>
 <label>${t('desc')} RU<textarea name="desc_ru">${esc(c?.desc_ru||'')}</textarea></label><label>${t('desc')} EN<textarea name="desc_en">${esc(c?.desc_en||'')}</textarea></label>
 <p class="scale-hint">${t('admScale').replace('{n}',MAXV)}</p>${['off','def','gen'].map(g=>`<h3>${t({off:'offense',def:'defense',gen:'general'}[g])}</h3><div class="fgrid">${ATTRS.filter(a=>a.g===g).map(a=>`<label>${a.name}<input name="${a.col}" type="number" min="0" max="${MAXV}" step="1" inputmode="numeric" class="${c?.[a.col]>100?'over':''}" value="${c?.[a.col]??''}"></label>`).join('')}</div>`).join('')}`,
 async f=>{const id=f.id.value.trim(),row={id,name:f.name.value.trim(),team:f.team.value,pos:f.pos.value||null,img:f.img.value.trim()||null,desc_ru:f.desc_ru.value.trim()||null,desc_en:f.desc_en.value.trim()||null,updated_at:new Date().toISOString()};
  if(!/^[a-z0-9-]+$/.test(id)||!row.name)throw new Error('ID / name');ATTRS.forEach(a=>{row[a.col]=num(f[a.col].value)});
  const file=f.file.files[0];if(file){if(!checkImg(file,5))throw new Error(t('e_file',{n:5}));row.img=await uploadImg('site',`characters/${id}-${Date.now()}.${extOf(file)}`,file)}
  const{error}=c?await sb.from('characters').update(row).eq('id',id):await sb.from('characters').insert(row);if(error)throw error})}
function newsForm(n){const ins=(a,b='')=>{const x=$('#nb'),s=x.selectionStart,e=x.selectionEnd,sel=x.value.slice(s,e)||'text';x.setRangeText(a+sel+b,s,e,'end');x.focus()};
 formShell(`<div class="fgrid"><label>${t('category')}<select name="category">${CATS.map(x=>`<option value="${x}"${n?.category===x?' selected':''}>${t(x)}</option>`).join('')}</select></label><label>${t('pubDate')}<input name="published_at" type="datetime-local" value="${toLocal(n?.published_at)}"></label><label style="align-content:end"><span><input type="checkbox" name="published"${n?.published?' checked':''}> ${t('publish')}</span></label></div>
 <label>${t('title')} RU<input name="title_ru" value="${esc(n?.title_ru||'')}"></label><label>${t('title')} EN<input name="title_en" value="${esc(n?.title_en||'')}"></label>
 <div class="toolbar"><button type="button" data-m="b">B</button><button type="button" data-m="i">I</button><button type="button" data-m="h">H</button><button type="button" data-m="l">•</button><button type="button" data-m="a">🔗</button></div>
 <label>${t('body')} RU<textarea name="body_ru" style="min-height:180px" class="mdt">${esc(n?.body_ru||'')}</textarea></label><label>${t('body')} EN<textarea name="body_en" style="min-height:180px" class="mdt">${esc(n?.body_en||'')}</textarea></label>
 <label>${t('cover')}<input type="file" name="file" accept="image/png,image/jpeg,image/webp"></label>${n?.cover_url?`<img class="thumb" style="width:160px;height:90px" src="${esc(n.cover_url)}" alt=""><label><span><input type="checkbox" name="rmcover"> ${t('removeImg')}</span></label>`:''}<label>${t('sourceUrl')}<input name="source_url" type="url" value="${esc(n?.source_url||'')}"></label>`,
 async f=>{const row={category:f.category.value,published:f.published.checked,published_at:new Date(f.published_at.value||Date.now()).toISOString(),title_ru:f.title_ru.value.trim()||null,title_en:f.title_en.value.trim()||null,body_ru:f.body_ru.value||null,body_en:f.body_en.value||null,source_url:f.source_url.value.trim()||null};
  if(!row.title_ru&&!row.title_en)throw new Error(t('title'));if(f.rmcover?.checked)row.cover_url=null;const file=f.file.files[0];if(file){if(!checkImg(file,5))throw new Error(t('e_file',{n:5}));row.cover_url=await uploadImg('site',`news/${Date.now()}.${extOf(file)}`,file)}
  const{error}=n?await sb.from('news').update(row).eq('id',n.id):await sb.from('news').insert(row);if(error)throw error});
 let last=document.querySelector('.mdt');document.querySelectorAll('.mdt').forEach(x=>{x.onfocus=()=>{x.id='nb';document.querySelectorAll('.mdt').forEach(y=>{if(y!==x)y.removeAttribute('id')})}});last.id='nb';
 document.querySelector('.toolbar').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;({b:()=>ins('**','**'),i:()=>ins('*','*'),h:()=>ins('## '),l:()=>ins('- '),a:()=>ins('[',`](https://)`)})[b.dataset.m]()}}
function codeForm(c){formShell(`<div class="fgrid"><label>${t('code')}<input name="code" value="${esc(c?.code||'')}" required></label><label>${t('status')}<select name="status"><option value="Active"${c?.status!=='Expired'?' selected':''}>${t('active')}</option><option value="Expired"${c?.status==='Expired'?' selected':''}>${t('expired')}</option></select></label><label>${t('expDate')}<input name="expires_at" type="datetime-local" value="${c?.expires_at?toLocal(c.expires_at):''}"></label></div><label>${t('reward')} RU<input name="reward_ru" value="${esc(c?.reward_ru||'')}"></label><label>${t('reward')} EN<input name="reward_en" value="${esc(c?.reward_en||'')}"></label>`,
 async f=>{const row={code:f.code.value.trim(),status:f.status.value,expires_at:f.expires_at.value?new Date(f.expires_at.value).toISOString():null,reward_ru:f.reward_ru.value.trim()||null,reward_en:f.reward_en.value.trim()||null};if(!row.code)throw new Error(t('code'));
  const{error}=c?await sb.from('codes').update(row).eq('id',c.id):await sb.from('codes').insert(row);if(error)throw error})}
document.addEventListener('click',e=>{const l=e.target.closest('[data-l]');if(l){I.lang=l.dataset.l;localStorage.lang=I.lang;document.documentElement.lang=I.lang;sb&&A.querySelector('.adm')?shell():main()}
 if(e.target.closest('#theme')){const d=document.documentElement.dataset.theme==='light'?'dark':'light';document.documentElement.dataset.theme=d;localStorage.theme=d}});
document.querySelectorAll('[data-l]').forEach(b=>b.classList.toggle('on',b.dataset.l===I.lang));
main();

