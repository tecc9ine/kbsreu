/* ZAVET Команды и Вопросы. Все права и анти-накрутка проверяются на сервере (RLS + RPC 004/005). */
Object.assign(I.T.ru,{teams:'Команды',questions:'Вопросы',needMig:'Раздел ещё не включён: выполните миграции 004 и 005 в Supabase.',c_ads:'Набор игроков',c_search:'Поиск',c_new:'Новые',c_big:'Большие',c_create:'Создать команду',c_name:'Название',c_desc:'Описание',c_join:'Подать заявку',c_pend:'Заявка отправлена',c_leave:'Выйти из команды',c_del:'Удалить',c_mem:'Участники',c_reqs:'Заявки',c_ok:'Принять',c_no:'Отклонить',c_kick:'Исключить',c_login:'Войдите, чтобы участвовать.',c_none:'Пока ничего нет.',c_done:'Готово',c_ask:'Задать вопрос',c_qt:'Заголовок',c_qb:'Подробности',c_tags:'Теги через запятую (до 5)',c_ans:'Ответить',c_answers:'Ответы',c_unans:'Без ответа',c_act:'Активные',c_acc:'Лучший ответ',c_accd:'Принят',c_send:'Отправить',c_you:'Вы в команде',c_own:'Leader'});
Object.assign(I.T.en,{teams:'Teams',questions:'Questions',needMig:'This section is not enabled yet: run migrations 004 & 005 in Supabase.',c_ads:'Player search',c_search:'Search',c_new:'Newest',c_big:'Largest',c_create:'Create a team',c_name:'Name',c_desc:'Description',c_join:'Request to join',c_pend:'Request sent',c_leave:'Leave team',c_del:'Delete',c_mem:'Members',c_reqs:'Requests',c_ok:'Accept',c_no:'Reject',c_kick:'Remove',c_login:'Sign in to take part.',c_none:'Nothing here yet.',c_done:'Done',c_ask:'Ask a question',c_qt:'Title',c_qb:'Details',c_tags:'Tags, comma-separated (max 5)',c_ans:'Answer',c_answers:'Answers',c_unans:'Unanswered',c_act:'Most active',c_acc:'Best answer',c_accd:'Accepted',c_send:'Send',c_you:'You are in a team',c_own:'Leader'});
const cErr=e=>{const m=(e&&e.message)||String(e);return/relation|does not exist|schema cache|find the function/i.test(m)?t('needMig'):m};
const cProfiles=async ids=>{ids=[...new Set(ids)].filter(Boolean);if(!ids.length)return{};let{data,error}=await sb.from('profiles').select('id,username,rank,rank_verified,rival_iq').in('id',ids);if(error){const r=await sb.from('profiles').select('id,username').in('id',ids);data=r.data}return Object.fromEntries((data||[]).map(p=>[p.id,p]))};
const cTabs=on=>`<p class="row"><a class="btn sm${on==='teams'?'':' alt'}" href="#/teams">${t('teams')}</a> <a class="btn sm alt" href="#/team">${t('c_ads')}</a></p>`;
const tLogoEl=x=>x.logo_path&&sb?`<img class="tlogo" src="${esc(pubUrl('team-logos',x.logo_path))}" alt="" loading="lazy" onerror="this.outerHTML='<span class=tlogo-ph>${esc((x.name||'T').slice(0,2).toUpperCase())}</span>'">`:`<span class="tlogo-ph" aria-hidden="true">${esc((x.name||'T').slice(0,2).toUpperCase())}</span>`;
const roleLbl=r=>r==='owner'?t('roleLeader'):r==='co_leader'?t('roleCoLeader'):t('roleMember');

async function teamsPage(){
 const A=$('#app'),my=tok;if(!sb){A.innerHTML=empty('teams',t('nodb'));return}
 A.innerHTML=title('teams')+`<div class="loading"></div>`;
 const uid=st.user?.id;
 const[tm,mb,rq,meProf]=await Promise.all([
  sb.from('teams').select('*').order('created_at',{ascending:false}),
  sb.from('team_members').select('team_id,user_id,role'),
  uid?sb.from('team_join_requests').select('id,team_id,user_id,status').eq('status','pending'):Promise.resolve({data:[]}),
  uid?sb.from('profiles').select('id,rank').eq('id',uid).maybeSingle():Promise.resolve({data:null})
 ]);
 if(my!==tok)return;const bad=tm.error||mb.error||rq.error;
 if(bad){A.innerHTML=title('teams')+cTabs('teams')+empty('about',esc(cErr(bad)));return}
 const teams=(tm.data||[]).filter(x=>!x.hidden),mem=mb.data||[],req=rq.data||[],mine=mem.find(m=>m.user_id===uid),myRank=meProf.data?.rank||null;
 const profs=await cProfiles([...mem.map(m=>m.user_id),...req.map(r=>r.user_id)]);if(my!==tok)return;
 const cnt=id=>mem.filter(m=>m.team_id===id).length;
 const userMeta=u=>{const p=profs[u];if(!p)return'?';return`<a href="#/u/${esc(p.username)}"><b>${esc(p.username)}</b></a> ${p.rank?rankBadge(p.rank,I.lang,p.rank_verified):''} <span class="iq-pill">IQ ${p.rival_iq||0}</span>`};
 const call=async(b,fn,args)=>{b&&(b.disabled=true);try{const{error}=await sb.rpc(fn,args);if(error)throw error;toast(t('c_done'));teamsPage()}catch(x){toast(cErr(x));b&&(b.disabled=false)}};

 const openTeamModal=id=>{
  const x=teams.find(z=>z.id===id);if(!x)return;
  const ms=mem.filter(m=>m.team_id===x.id),rs=req.filter(r=>r.team_id===x.id);
  const myRole=mine&&mine.team_id===x.id?mine.role:null,isOwner=myRole==='owner',canMgr=myRole==='owner'||myRole==='co_leader';
  const recOpen=x.recruiting!==false;
  const mgrHtml=canMgr?`<details class="box" style="margin-top:10px"><summary><b>${t('editTeam')}</b></summary>
   <form class="f" id="tm-edit" data-tid="${esc(x.id)}" style="margin-top:10px">
    <label class="row" style="gap:8px;cursor:pointer"><input type="checkbox" name="rec"${recOpen?' checked':''}><span>${t('recruitingOpen')}</span></label>
    <label>${t('minRank')}<select name="mr">${rankOptions(x.min_rank||'',true,t('rankNone'))}</select></label>
    <label>${t('c_desc')}<textarea name="desc" maxlength="500" rows="3">${esc(x.description||'')}</textarea></label>
    <button class="btn sm">${t('saveChanges')}</button>
   </form>
   <div class="file-row" style="margin-top:10px"><label class="btn sm alt file-lbl">${icon('upload')}<span>${t('uploadLogo')}</span><input type="file" id="tl-file" accept="image/png,image/jpeg,image/webp" class="vh"></label>${x.logo_path?`<button type="button" class="btn sm danger" id="tl-rm" data-tid="${esc(x.id)}">${icon('trash')}${t('removeLogo')}</button>`:''}<span class="meta">${t('imgHint')}</span></div>
    <div class="up-prog" id="tl-prog" hidden><i></i><span>${t('uploading')}</span></div>
   </details>`:'';
   const reqHtml=canMgr&&rs.length?`<div class="box" style="margin-top:10px"><h3 style="margin:0 0 8px">${t('c_reqs')} (${rs.length})</h3>${rs.map(r=>`<div class="mem-row"><span>${userMeta(r.user_id)}</span><span class="row"><button type="button" class="btn sm" data-ma="yes" data-r="${esc(r.id)}">${t('c_ok')}</button><button type="button" class="btn sm alt" data-ma="no" data-r="${esc(r.id)}">${t('c_no')}</button></span></div>`).join('')}</div>`:'';
   const memHtml=`<div class="box" style="margin-top:10px"><h3 style="margin:0 0 8px">${t('c_mem')} (${ms.length})</h3>${ms.map(m=>`<div class="mem-row"><span>${userMeta(m.user_id)} <span class="qa-tag">${roleLbl(m.role)}</span></span><span class="row">${isOwner&&m.role==='member'?`<button type="button" class="btn sm alt" data-ma="co" data-t="${esc(x.id)}" data-u="${esc(m.user_id)}">${t('promoteCo')}</button>`:''}${isOwner&&m.role==='co_leader'?`<button type="button" class="btn sm alt" data-ma="mem" data-t="${esc(x.id)}" data-u="${esc(m.user_id)}">${t('demoteMem')}</button>`:''}${((isOwner&&m.role!=='owner')||(myRole==='co_leader'&&m.role==='member'))?`<button type="button" class="btn sm danger" data-ma="kick" data-t="${esc(x.id)}" data-u="${esc(m.user_id)}">${t('c_kick')}</button>`:''}</span></div>`).join('')}</div>`;
   modal(`<div class="team-head">${tLogoEl(x)}<div><h2 style="margin:0">${esc(x.name)}</h2><div class="team-meta"><span class="rec-badge ${recOpen?'open':'closed'}">${recOpen?t('recruitingOpen'):t('recruitingClosed')}</span><span class="meta">${t('c_mem')}: ${ms.length}</span>${x.min_rank?`<span class="qa-tag">${t('minRank')}: ${esc(x.min_rank)}</span>`:''}</div></div></div>${x.description?`<p style="margin:10px 0">${esc(x.description)}</p>`:''}${memHtml}${reqHtml}${mgrHtml}`,x.name);
   const mEl=$('#modal');
   const ef=mEl.querySelector('#tm-edit');
   if(ef)ef.onsubmit=e=>{e.preventDefault();call(null,'set_team_settings',{p_team:ef.dataset.tid,p_recruiting:ef.rec.checked,p_min_rank:ef.mr.value||null,p_description:ef.desc.value.trim()});mEl.close()};
   const lf=mEl.querySelector('#tl-file'),lp=mEl.querySelector('#tl-prog');
   if(lf)lf.onchange=async e=>{const f=e.target.files[0];if(!f)return;if(!checkImg(f,2)){toast(t('e_file',{n:2}));return}if(lp)lp.hidden=false;lf.disabled=true;try{const path=`${x.id}/logo-${Date.now()}.${extOf(f)}`;await uploadImg('team-logos',path,f);const{error}=await sb.rpc('set_team_logo',{p_team:x.id,p_path:path});if(error)throw error;if(x.logo_path)removeImg('team-logos',x.logo_path).catch(()=>{});toast(t('c_done'));mEl.close();teamsPage()}catch(err){toast(cErr(err))}finally{if(lp)lp.hidden=true;lf.disabled=false}};
   const lr=mEl.querySelector('#tl-rm');
   if(lr)lr.onclick=()=>{if(x.logo_path)removeImg('team-logos',x.logo_path).catch(()=>{});call(lr,'set_team_logo',{p_team:x.id,p_path:null});mEl.close()};
  mEl.onclick=e=>{const b=e.target.closest('[data-ma]');if(!b)return;const a=b.dataset.ma;
   if(a==='yes'||a==='no'){call(b,'respond_request',{p_request:b.dataset.r,p_approve:a==='yes'});mEl.close()}
   if(a==='kick'){call(b,'remove_member',{p_team:b.dataset.t,p_user:b.dataset.u});mEl.close()}
   if(a==='co'||a==='mem'){call(b,'set_member_role',{p_team:b.dataset.t,p_user:b.dataset.u,p_role:a==='co'?'co_leader':'member'});mEl.close()}
  };
 };

 const card=x=>{
  const myRole=mine&&mine.team_id===x.id?mine.role:null,owner=myRole==='owner',canMgr=myRole==='owner'||myRole==='co_leader';
  const pend=req.some(r=>r.team_id===x.id&&r.user_id===uid);
  const recOpen=x.recruiting!==false,okRank=meetsRank(myRank,x.min_rank);
  const joinBtn=!uid||mine?'':pend?`<span class="meta">${t('c_pend')}</span>`:!recOpen?`<span class="meta">${t('recruitingClosed')}</span>`:!okRank?`<span class="meta rank-warn">${t('rankTooLow',{r:x.min_rank})} · ${myRank?t('rankYours',{r:myRank}):`<a href="#/account">${t('rankNeedProfile')}</a>`}</span>`:`<button type="button" class="btn sm" data-a="join" data-t="${esc(x.id)}">${t('c_join')}</button>`;
  return`<article class="box team-card" style="display:grid;gap:12px">
   <div class="team-head">${tLogoEl(x)}<div style="flex:1;min-width:0"><h3 style="margin:0">${esc(x.name)}</h3><div class="team-meta"><span class="rec-badge ${recOpen?'open':'closed'}">${recOpen?t('recruitingOpen'):t('recruitingClosed')}</span><span class="meta">${t('c_mem')}: ${cnt(x.id)}</span>${x.min_rank?`<span class="qa-tag">${t('minRank')}: ${esc(x.min_rank)}</span>`:''}</div></div></div>
   ${x.description?`<p class="team-desc">${esc(x.description)}</p>`:''}
   <div class="row" style="margin-top:auto">
    <button type="button" class="btn sm alt" data-a="open" data-t="${esc(x.id)}">${t('teamPage')}</button>
    ${joinBtn}
    ${myRole&&!owner?`<button type="button" class="btn sm alt" data-a="leave">${t('c_leave')}</button>`:''}
    ${owner?`<button type="button" class="btn sm danger" data-a="del" data-t="${esc(x.id)}">${t('c_del')}</button>`:''}
   </div>
  </article>`;
 };

 const form=!uid?`<p class="meta">${t('c_login')}</p>`:mine?`<p class="meta">${t('c_you')} (${roleLbl(mine.role)})</p>`:`<details class="box"><summary><b>${t('c_create')}</b></summary><form class="f" id="tc" style="margin-top:10px"><label>${t('c_name')}<input name="n" required minlength="2" maxlength="40"></label><label>${t('c_desc')}<textarea name="d" maxlength="500" rows="3"></textarea></label><div class="file-row"><span id="tc-prev" class="tlogo-ph" aria-hidden="true">TM</span><label class="btn sm alt file-lbl">${icon('upload')}<span>${t('uploadLogo')}</span><input type="file" id="tc-logo" accept="image/png,image/jpeg,image/webp" class="vh"></label><span class="meta">${t('imgHint')}</span></div><div class="up-prog" id="tc-prog" hidden><i></i><span>${t('uploading')}</span></div><button class="btn">${t('c_create')}</button></form></details>`;
 A.innerHTML=title('teams')+cTabs('teams')+`<div class="bar"><input id="ts" type="search" placeholder="${t('c_search')}" maxlength="40"><select id="tf"><option value="all">${t('all')}</option><option value="open">${t('recruitingOpen')}</option></select><select id="tso"><option value="new">${t('c_new')}</option><option value="big">${t('c_big')}</option></select></div>${form}<div class="teams-grid" id="tl"></div>`;
 const draw=()=>{const s=$('#ts').value.trim().toLowerCase(),rf=$('#tf').value,o=$('#tso').value;let l=teams.filter(x=>(!s||(x.name+' '+x.description).toLowerCase().includes(s))&&(rf!=='open'||x.recruiting!==false));if(o==='big')l=[...l].sort((a,b)=>cnt(b.id)-cnt(a.id));$('#tl').innerHTML=l.map(card).join('')||empty('teams',t('c_none'))};
 $('#ts').oninput=draw;$('#tf').onchange=draw;$('#tso').onchange=draw;draw();
 if($('#tc')){let pendingLogo=null;$('#tc-logo').onchange=e=>{const f=e.target.files[0];if(!f)return;if(!checkImg(f,2)){toast(t('e_file',{n:2}));e.target.value='';return}pendingLogo=f;$('#tc-prev').outerHTML=`<img id="tc-prev" class="tlogo" src="${URL.createObjectURL(f)}" alt="">`};
  $('#tc').onsubmit=async e=>{e.preventDefault();const f=e.target,btn=f.querySelector('button[type=submit],button:not([type])'),pg=$('#tc-prog');if(btn)btn.disabled=true;if(pendingLogo&&pg)pg.hidden=false;try{const{data:tid,error}=await sb.rpc('create_team',{p_name:f.n.value.trim(),p_description:f.d.value.trim(),p_logo:null});if(error)throw error;if(pendingLogo&&tid){const path=`${tid}/logo-${Date.now()}.${extOf(pendingLogo)}`;await uploadImg('team-logos',path,pendingLogo);const{error:le}=await sb.rpc('set_team_logo',{p_team:tid,p_path:path});if(le)throw le}toast(t('c_done'));teamsPage()}catch(x){toast(cErr(x));if(btn)btn.disabled=false;if(pg)pg.hidden=true}};}
 $('#tl').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='open')openTeamModal(b.dataset.t);
  if(a==='join')call(b,'request_join',{p_team:b.dataset.t});
  if(a==='leave')call(b,'leave_team',{});
  if(a==='del'&&confirm(t('c_del')+'?'))call(b,'delete_team',{p_team:b.dataset.t});
 };
}

async function questionsPage(){
 const A=$('#app'),my=tok;if(!sb){A.innerHTML=empty('questions',t('nodb'));return}
 A.innerHTML=title('questions')+`<div class="loading"></div>`;
 const uid=st.user?.id;
 const[qs,as,vt]=await Promise.all([
  sb.from('questions').select('*').order('created_at',{ascending:false}),
  sb.from('answers').select('*').order('created_at'),
  sb.from('answer_votes').select('answer_id,user_id').then(r=>r).catch(()=>({data:[]}))
 ]);
 if(my!==tok)return;if(qs.error||as.error){A.innerHTML=title('questions')+empty('about',esc(cErr(qs.error||as.error)));return}
 const Q=(qs.data||[]).filter(q=>!q.hidden),An=(as.data||[]).filter(a=>!a.hidden),Vot=vt?.data||[];
 const profs=await cProfiles([...Q.map(q=>q.user_id),...An.map(a=>a.user_id)]);if(my!==tok)return;
 const ans=id=>An.filter(a=>a.question_id===id);
 const vCount=aid=>Vot.filter(v=>v.answer_id===aid).length;
 const vMine=aid=>uid&&Vot.some(v=>v.answer_id===aid&&v.user_id===uid);
 const authorEl=u=>{const p=profs[u];if(!p)return'?';return`<a href="#/u/${esc(p.username)}"><b>${esc(p.username)}</b></a> ${p.rank?rankBadge(p.rank,I.lang,p.rank_verified):''} <span class="iq-pill">IQ ${p.rival_iq||0}</span>`};
 const card=q=>{const a=ans(q.id),mineQ=q.user_id===uid,stPill=q.accepted_answer_id?`<span class="qa-st solved">${t('qa_solved')}</span>`:!a.length?`<span class="qa-st unans">${t('qa_unans')}</span>`:'';
  return`<details class="qa-card${q.pinned?' is-pin':''}"${q.pinned?' open':''}><summary class="qa-head"><div><div class="qa-badges">${q.pinned?`<span class="qa-tag">${t('pinned')}</span>`:''}${stPill}</div><b>${esc(q.title)}</b><div class="meta" style="margin-top:6px">${authorEl(q.user_id)} · ${fdate(q.created_at)} · ${t('c_answers')}: ${a.length}</div></div><span class="qa-chev" aria-hidden="true">▾</span></summary>
  ${q.body?`<p class="qa-body">${esc(q.body).replace(/\n/g,'<br>')}</p>`:''}
  ${(q.tags||[]).length?`<div class="qa-tags">${q.tags.map(x=>`<span class="qa-tag">#${esc(x)}</span>`).join('')}</div>`:''}
  ${mineQ?`<div><button type="button" class="btn sm danger" data-a="dq" data-i="${esc(q.id)}">${t('c_del')}</button></div>`:''}
  <h3 style="margin:6px 0 0;font-size:14px">${t('c_answers')} (${a.length})</h3>
  ${a.map(x=>{const best=q.accepted_answer_id===x.id,vc=vCount(x.id),vm=vMine(x.id),canVote=uid&&x.user_id!==uid;return`<div class="ans-card${best?' best':''}"><p style="margin:0">${esc(x.body).replace(/\n/g,'<br>')}</p><div class="row" style="justify-content:space-between;align-items:center"><span class="meta">${authorEl(x.user_id)} · ${fdate(x.created_at)}${best?` · <b style="color:var(--good)">${t('c_accd')}</b>`:''}</span><span class="row">${canVote?`<button type="button" class="btn sm${vm?'':' alt'}" data-a="vote" data-x="${esc(x.id)}">▲ ${t('helpful')} (${vc})</button>`:`<span class="meta">▲ ${vc}</span>`}${mineQ&&!best?`<button type="button" class="btn sm alt" data-a="acc" data-i="${esc(q.id)}" data-x="${esc(x.id)}">${t('c_acc')}</button>`:''}${x.user_id===uid?`<button type="button" class="btn sm danger" data-a="da" data-x="${esc(x.id)}">${t('c_del')}</button>`:''}</span></div></div>`}).join('')}
  ${uid?`<form class="f" data-q="${esc(q.id)}"><label>${t('c_ans')}<textarea name="b" required minlength="2" maxlength="2000" rows="3"></textarea></label><button class="btn sm">${t('c_send')}</button></form>`:''}</details>`};
 const form=!uid?`<p class="meta">${t('c_login')}</p>`:`<details class="box"><summary><b>${t('c_ask')}</b></summary><form class="f" id="qf" style="margin-top:10px"><label>${t('c_qt')}<input name="t" required minlength="5" maxlength="120"></label><label>${t('c_qb')}<textarea name="b" maxlength="2000" rows="4"></textarea></label><label>${t('c_tags')}<input name="g" maxlength="80"></label><button class="btn">${t('c_send')}</button></form></details>`;
 A.innerHTML=title('questions')+`<div class="bar"><input id="qs" type="search" placeholder="${t('c_search')}" maxlength="40"><select id="qf-st" aria-label="${t('status')}"><option value="all">${t('all')}</option><option value="un">${t('c_unans')}</option><option value="sol">${t('qa_solved')}</option></select><select id="qo" aria-label="${t('sort')}"><option value="new">${t('c_new')}</option><option value="act">${t('c_act')}</option><option value="old">${t('qa_old')}</option></select></div>${form}<div id="ql" style="display:grid;gap:12px"></div>`;
 const draw=()=>{const s=$('#qs').value.trim().toLowerCase(),flt=$('#qf-st').value,o=$('#qo').value;let l=Q.filter(q=>!s||(q.title+' '+q.body+' '+(q.tags||[]).join(' ')).toLowerCase().includes(s));
  if(flt==='un')l=l.filter(q=>!ans(q.id).length);if(flt==='sol')l=l.filter(q=>!!q.accepted_answer_id);
  if(o==='act')l=[...l].sort((a,b)=>ans(b.id).length-ans(a.id).length);else if(o==='old')l=[...l].sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));
  l.sort((a,b)=>(b.pinned?1:0)-(a.pinned?1:0));
  $('#ql').innerHTML=l.map(card).join('')||empty('questions',t('c_none'))};
 $('#qs').oninput=draw;$('#qf-st').onchange=draw;$('#qo').onchange=draw;draw();
 const run=async(p)=>{try{const{error}=await p;if(error)throw error;toast(t('c_done'));questionsPage()}catch(x){toast(cErr(x))}};
 if($('#qf'))$('#qf').onsubmit=e=>{e.preventDefault();const f=e.target;run(sb.from('questions').insert({user_id:uid,title:f.t.value.trim(),body:f.b.value.trim(),tags:[...new Set(f.g.value.split(',').map(x=>x.trim().toLowerCase()).filter(Boolean))].slice(0,5)}))};
 $('#ql').onsubmit=e=>{e.preventDefault();const f=e.target;if(f.dataset.q)run(sb.from('answers').insert({question_id:f.dataset.q,user_id:uid,body:f.b.value.trim()}))};
 $('#ql').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='dq'&&confirm(t('c_del')+'?'))run(sb.from('questions').delete().eq('id',b.dataset.i));
  if(a==='da'&&confirm(t('c_del')+'?'))run(sb.from('answers').delete().eq('id',b.dataset.x));
  if(a==='acc')run(sb.from('questions').update({accepted_answer_id:b.dataset.x}).eq('id',b.dataset.i));
  if(a==='vote'){const aid=b.dataset.x;run(vMine(aid)?sb.from('answer_votes').delete().eq('answer_id',aid).eq('user_id',uid):sb.from('answer_votes').insert({answer_id:aid,user_id:uid}))}
 };
}
