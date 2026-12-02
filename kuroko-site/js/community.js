/* Команды и Вопросы. Права проверяет сервер (RLS + функции из supabase/migrations/004); интерфейс только показывает кнопки. */
Object.assign(I.T.ru,{teams:'Команды',questions:'Вопросы',needMig:'Раздел ещё не включён: нужно выполнить миграцию 004 в Supabase.',c_ads:'Набор игроков',c_search:'Поиск',c_new:'Новые',c_big:'Большие',c_create:'Создать команду',c_name:'Название',c_desc:'Описание',c_logo:'Эмблема',c_join:'Запросить вступление',c_pend:'Заявка отправлена',c_leave:'Выйти из команды',c_del:'Удалить',c_mem:'Участники',c_reqs:'Заявки',c_ok:'Принять',c_no:'Отклонить',c_kick:'Исключить',c_login:'Войдите, чтобы участвовать.',c_none:'Пока ничего нет.',c_done:'Готово',c_ask:'Задать вопрос',c_qt:'Заголовок',c_qb:'Подробности',c_tags:'Теги через запятую (до 5)',c_ans:'Ответить',c_answers:'Ответы',c_unans:'Без ответа',c_act:'Активные',c_acc:'Лучший ответ',c_accd:'Принят',c_send:'Отправить',c_you:'Вы в команде',c_own:'владелец'});
Object.assign(I.T.en,{teams:'Teams',questions:'Questions',needMig:'This section is not enabled yet: run migration 004 in Supabase.',c_ads:'Player search',c_search:'Search',c_new:'Newest',c_big:'Largest',c_create:'Create a team',c_name:'Name',c_desc:'Description',c_logo:'Emblem',c_join:'Request to join',c_pend:'Request sent',c_leave:'Leave team',c_del:'Delete',c_mem:'Members',c_reqs:'Requests',c_ok:'Accept',c_no:'Reject',c_kick:'Remove',c_login:'Sign in to take part.',c_none:'Nothing here yet.',c_done:'Done',c_ask:'Ask a question',c_qt:'Title',c_qb:'Details',c_tags:'Tags, comma-separated (max 5)',c_ans:'Answer',c_answers:'Answers',c_unans:'Unanswered',c_act:'Most active',c_acc:'Best answer',c_accd:'Accepted',c_send:'Send',c_you:'You are in a team',c_own:'owner'});
const cErr=e=>{const m=(e&&e.message)||String(e);return/relation|does not exist|schema cache|find the function/i.test(m)?t('needMig'):m};
const cNames=async ids=>{ids=[...new Set(ids)].filter(Boolean);if(!ids.length)return{};const{data}=await sb.from('profiles').select('id,username').in('id',ids);return Object.fromEntries((data||[]).map(p=>[p.id,p.username]))};
const cTabs=on=>`<p class="row"><a class="btn sm${on==='teams'?'':' alt'}" href="#/teams">${t('teams')}</a> <a class="btn sm alt" href="#/team">${t('c_ads')}</a></p>`;
const cLogo=id=>`<img src="assets/avatars/${esc(id)}.svg" alt="" width="44" height="44" onerror="this.style.visibility='hidden'">`;

async function teamsPage(){
 const A=$('#app'),my=tok;if(!sb){A.innerHTML=empty('team',t('nodb'));return}
 const uid=st.user?.id;
 const[tm,mb,rq]=await Promise.all([sb.from('teams').select('*').order('created_at',{ascending:false}),sb.from('team_members').select('team_id,user_id,role'),uid?sb.from('team_join_requests').select('id,team_id,user_id,status'):Promise.resolve({data:[]})]);
 if(my!==tok)return;const bad=tm.error||mb.error||rq.error;
 if(bad){A.innerHTML=title('team',t('teams'))+cTabs('teams')+empty('about',esc(cErr(bad)));return}
 const teams=tm.data||[],mem=mb.data||[],req=rq.data||[],mine=mem.find(m=>m.user_id===uid);
 const names=await cNames([...mem.map(m=>m.user_id),...req.map(r=>r.user_id)]);if(my!==tok)return;
 const cnt=id=>mem.filter(m=>m.team_id===id).length,nm=u=>esc(names[u]||'?');
 const card=x=>{const owner=mine&&mine.team_id===x.id&&mine.role==='owner',ms=mem.filter(m=>m.team_id===x.id),rs=req.filter(r=>r.team_id===x.id&&r.status==='pending');
  const pend=rs.some(r=>r.user_id===uid);
  const act=!uid?'':mine?(mine.team_id===x.id&&!owner?`<button type="button" class="btn sm alt" data-a="leave">${t('c_leave')}</button>`:''):pend?`<span class="meta">${t('c_pend')}</span>`:`<button type="button" class="btn sm" data-a="join" data-t="${esc(x.id)}">${t('c_join')}</button>`;
  return`<details class="box"><summary><b>${esc(x.name)}</b> <span class="meta">· ${cnt(x.id)} · ${fdate(x.created_at)}</span></summary>
   <div class="row">${cLogo(x.logo_id)}<p>${esc(x.description)||'—'}</p></div>
   <h3>${t('c_mem')}</h3><ul>${ms.map(m=>`<li><a href="#/u/${encodeURIComponent(names[m.user_id]||'')}">${nm(m.user_id)}</a>${m.role==='owner'?` <span class="meta">(${t('c_own')})</span>`:''}${owner&&m.role!=='owner'?` <button type="button" class="btn sm danger" data-a="kick" data-t="${esc(x.id)}" data-u="${esc(m.user_id)}">${t('c_kick')}</button>`:''}</li>`).join('')}</ul>
   ${owner?`<h3>${t('c_reqs')}</h3>${rs.map(r=>`<p>${nm(r.user_id)} <button type="button" class="btn sm" data-a="yes" data-r="${esc(r.id)}">${t('c_ok')}</button> <button type="button" class="btn sm alt" data-a="no" data-r="${esc(r.id)}">${t('c_no')}</button></p>`).join('')||`<p class="meta">${t('c_none')}</p>`}<button type="button" class="btn sm danger" data-a="del" data-t="${esc(x.id)}">${t('c_del')}</button>`:act}</details>`};
 const form=!uid?`<p class="meta">${t('c_login')}</p>`:mine?`<p class="meta">${t('c_you')}</p>`:`<details class="box"><summary><b>${t('c_create')}</b></summary><form class="f" id="tc"><label>${t('c_name')}<input name="n" required minlength="2" maxlength="40"></label><label>${t('c_desc')}<textarea name="d" maxlength="500" rows="3"></textarea></label><label>${t('c_logo')}<select name="l">${AVATARS.map(a=>`<option>${a}</option>`).join('')}</select></label><button class="btn">${t('c_create')}</button></form></details>`;
 A.innerHTML=title('team',t('teams'))+cTabs('teams')+`<div class="row"><input id="ts" type="search" placeholder="${t('c_search')}" maxlength="40"><select id="tso"><option value="new">${t('c_new')}</option><option value="big">${t('c_big')}</option></select></div>${form}<div id="tl"></div>`;
 const draw=()=>{const q=$('#ts').value.trim().toLowerCase();let l=teams.filter(x=>!q||(x.name+' '+x.description).toLowerCase().includes(q));if($('#tso').value==='big')l=[...l].sort((a,b)=>cnt(b.id)-cnt(a.id));$('#tl').innerHTML=l.map(card).join('')||empty('team',t('c_none'))};
 $('#ts').oninput=draw;$('#tso').onchange=draw;draw();
 const call=async(b,fn,args)=>{b&&(b.disabled=true);try{const{error}=await sb.rpc(fn,args);if(error)throw error;toast(t('c_done'));teamsPage()}catch(x){toast(cErr(x));b&&(b.disabled=false)}};
 if($('#tc'))$('#tc').onsubmit=e=>{e.preventDefault();const f=e.target;call(null,'create_team',{p_name:f.n.value.trim(),p_description:f.d.value.trim(),p_logo:f.l.value})};
 $('#tl').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='join')call(b,'request_join',{p_team:b.dataset.t});if(a==='leave')call(b,'leave_team',{});
  if(a==='del'&&confirm(t('c_del')+'?'))call(b,'delete_team',{p_team:b.dataset.t});
  if(a==='yes'||a==='no')call(b,'respond_request',{p_request:b.dataset.r,p_approve:a==='yes'});
  if(a==='kick')call(b,'remove_member',{p_team:b.dataset.t,p_user:b.dataset.u})}}

async function questionsPage(){
 const A=$('#app'),my=tok;if(!sb){A.innerHTML=empty('about',t('nodb'));return}
 const uid=st.user?.id;
 const[qs,as]=await Promise.all([sb.from('questions').select('*').order('created_at',{ascending:false}),sb.from('answers').select('*').order('created_at')]);
 if(my!==tok)return;if(qs.error||as.error){A.innerHTML=title('about',t('questions'))+empty('about',esc(cErr(qs.error||as.error)));return}
 const Q=qs.data||[],An=as.data||[],names=await cNames([...Q.map(q=>q.user_id),...An.map(a=>a.user_id)]);if(my!==tok)return;
 const ans=id=>An.filter(a=>a.question_id===id),nm=u=>esc(names[u]||'?');
 const card=q=>{const a=ans(q.id),mineQ=q.user_id===uid;
  return`<details class="box"><summary><b>${esc(q.title)}</b> <span class="meta">· ${nm(q.user_id)} · ${fdate(q.created_at)} · ${a.length}</span></summary>
  <p>${esc(q.body).replace(/\n/g,'<br>')}</p><p class="meta">${(q.tags||[]).map(x=>'#'+esc(x)).join(' ')}</p>
  ${mineQ?`<button type="button" class="btn sm danger" data-a="dq" data-i="${esc(q.id)}">${t('c_del')}</button>`:''}
  <h3>${t('c_answers')} (${a.length})</h3>${a.map(x=>`<div class="box"><p>${esc(x.body).replace(/\n/g,'<br>')}</p><p class="meta">${nm(x.user_id)} · ${fdate(x.created_at)}${q.accepted_answer_id===x.id?` · <b>${t('c_accd')}</b>`:''}</p>${mineQ&&q.accepted_answer_id!==x.id?`<button type="button" class="btn sm alt" data-a="acc" data-i="${esc(q.id)}" data-x="${esc(x.id)}">${t('c_acc')}</button> `:''}${x.user_id===uid?`<button type="button" class="btn sm danger" data-a="da" data-x="${esc(x.id)}">${t('c_del')}</button>`:''}</div>`).join('')}
  ${uid?`<form class="f" data-q="${esc(q.id)}"><label>${t('c_ans')}<textarea name="b" required minlength="2" maxlength="2000" rows="3"></textarea></label><button class="btn sm">${t('c_send')}</button></form>`:''}</details>`};
 const form=!uid?`<p class="meta">${t('c_login')}</p>`:`<details class="box"><summary><b>${t('c_ask')}</b></summary><form class="f" id="qf"><label>${t('c_qt')}<input name="t" required minlength="5" maxlength="120"></label><label>${t('c_qb')}<textarea name="b" maxlength="2000" rows="4"></textarea></label><label>${t('c_tags')}<input name="g" maxlength="80"></label><button class="btn">${t('c_send')}</button></form></details>`;
 A.innerHTML=title('about',t('questions'))+`<div class="row"><input id="qs" type="search" placeholder="${t('c_search')}" maxlength="40"><select id="qo"><option value="new">${t('c_new')}</option><option value="un">${t('c_unans')}</option><option value="act">${t('c_act')}</option></select></div>${form}<div id="ql"></div>`;
 const draw=()=>{const s=$('#qs').value.trim().toLowerCase(),o=$('#qo').value;let l=Q.filter(q=>!s||(q.title+' '+q.body+' '+(q.tags||[]).join(' ')).toLowerCase().includes(s));
  if(o==='un')l=l.filter(q=>!ans(q.id).length);if(o==='act')l=[...l].sort((a,b)=>ans(b.id).length-ans(a.id).length);$('#ql').innerHTML=l.map(card).join('')||empty('about',t('c_none'))};
 $('#qs').oninput=draw;$('#qo').onchange=draw;draw();
 const run=async(p)=>{try{const{error}=await p;if(error)throw error;toast(t('c_done'));questionsPage()}catch(x){toast(cErr(x))}};
 if($('#qf'))$('#qf').onsubmit=e=>{e.preventDefault();const f=e.target;run(sb.from('questions').insert({user_id:uid,title:f.t.value.trim(),body:f.b.value.trim(),tags:[...new Set(f.g.value.split(',').map(x=>x.trim().toLowerCase()).filter(Boolean))].slice(0,5)}))};
 $('#ql').onsubmit=e=>{e.preventDefault();const f=e.target;if(f.dataset.q)run(sb.from('answers').insert({question_id:f.dataset.q,user_id:uid,body:f.b.value.trim()}))};
 $('#ql').onclick=e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='dq'&&confirm(t('c_del')+'?'))run(sb.from('questions').delete().eq('id',b.dataset.i));
  if(a==='da'&&confirm(t('c_del')+'?'))run(sb.from('answers').delete().eq('id',b.dataset.x));
  if(a==='acc')run(sb.from('questions').update({accepted_answer_id:b.dataset.x}).eq('id',b.dataset.i))}}
