/* ZAVET Notification Center: серверные уведомления через RLS + RPC mark_notification_read / mark_all_notifications_read */
(function(){
 let items=[],loaded=false,unavail=false;
 const NL={
  ru:{notif:'Уведомления',notifEmpty:'Новых уведомлений пока нет.',notifAll:'Прочитать все',notifNeed:'Уведомления станут доступны после миграции 005.',
   nt_answer:'Новый ответ на ваш вопрос',nt_accepted:'Ваш ответ отмечен лучшим',nt_join_req:'Новая заявка в команду',nt_join_ok:'Заявка в команду принята',nt_join_no:'Заявка в команду отклонена'},
  en:{notif:'Notifications',notifEmpty:'No notifications yet.',notifAll:'Mark all read',notifNeed:'Notifications will be available after migration 005.',
   nt_answer:'New answer on your question',nt_accepted:'Your answer was marked best',nt_join_req:'New team join request',nt_join_ok:'Team join request accepted',nt_join_no:'Team join request declined'}
 };
 Object.assign(I.T.ru,NL.ru);Object.assign(I.T.en,NL.en);

 function updateBadge(){
  const btn=$('#notif-btn'),b=$('#notif-badge');
  if(!btn||!b)return;
  if(!st.user){btn.hidden=true;b.hidden=true;return}
  btn.hidden=false;
  const unread=items.filter(x=>!x.read_at).length;
  b.textContent=unread>99?'99+':String(unread);
  b.hidden=unread===0;
  btn.setAttribute('aria-label',t('notif')+(unread?' ('+unread+')':''));
 }

 async function refresh(){
  if(!sb||!st.user){items=[];loaded=false;updateBadge();return}
  try{
   const{data,error}=await withTimeout(sb.from('notifications').select('id,kind,title,body,link,read_at,created_at').order('created_at',{ascending:false}).limit(30));
   if(error){if(/relation|does not exist|schema cache/i.test(error.message))unavail=true;items=[];updateBadge();return}
   unavail=false;items=data||[];loaded=true;updateBadge();
  }catch(e){updateBadge()}
 }

 function labelKind(k){return t('nt_'+k)||k}

 function open(){
  if(!st.user)return;
  const unread=items.filter(x=>!x.read_at).length;
  const body=unavail?`<p class="mu">${t('notifNeed')}</p>`:items.length?`<div class="notif-list">${items.map(n=>`<div class="notif-item${n.read_at?'':' unread'}" data-nid="${esc(n.id)}" data-nlink="${esc(n.link||'')}">
   <div class="notif-top"><b>${esc(n.title||labelKind(n.kind))}</b><span class="meta">${fdate(n.created_at)}</span></div>
   ${n.body?`<p class="notif-body">${esc(n.body)}</p>`:''}
   <div class="row" style="margin-top:6px">${n.link?`<a class="btn sm alt" href="${esc(n.link)}" data-ngo="${esc(n.id)}">${t('details')}</a>`:''}${!n.read_at?`<button type="button" class="btn sm alt" data-nread="${esc(n.id)}">✓</button>`:''}</div>
  </div>`).join('')}</div>`:`<p class="mu">${t('notifEmpty')}</p>`;
  modal(`<div class="notif-head"><h2>${icon('bell')} ${t('notif')}</h2>${unread?`<button type="button" class="btn sm alt" id="notif-all">${t('notifAll')}</button>`:''}</div>${body}`,t('notif'));
  const m=$('#modal');
  const allBtn=m.querySelector('#notif-all');
  if(allBtn)allBtn.onclick=async()=>{allBtn.disabled=true;try{await sb.rpc('mark_all_notifications_read');items.forEach(x=>{if(!x.read_at)x.read_at=new Date().toISOString()});updateBadge();open()}catch(e){toast(e.message||'Error')}};
  m.onclick=async e=>{
   const rb=e.target.closest('[data-nread]');
   if(rb){const id=rb.dataset.nread;try{await sb.rpc('mark_notification_read',{p_id:id});const it=items.find(x=>x.id===id);if(it)it.read_at=new Date().toISOString();updateBadge();open()}catch(err){}}
   const go=e.target.closest('[data-ngo]');
   if(go){const id=go.dataset.ngo;const it=items.find(x=>x.id===id);if(it&&!it.read_at){it.read_at=new Date().toISOString();updateBadge();sb.rpc('mark_notification_read',{p_id:id}).catch(()=>{})}m.close()}
  };
 }

 document.addEventListener('click',e=>{if(e.target.closest('#notif-btn')){refresh().then(open)}});
 window.ZNotif={refresh,open,updateBadge};
})();
