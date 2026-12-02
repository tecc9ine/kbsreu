const BASE=window.BASE||'';
const sb=(CFG.SUPABASE_URL&&window.supabase)?supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce'}}):null;
const fixTeam=s=>s==='Touou'?'Too':s;
// Кэш в памяти: один запрос на сессию страницы
const cache={};const once=(k,fn)=>cache[k]||(cache[k]=fn().catch(e=>{delete cache[k];throw e}));
const normChar=r=>({id:r.id,name:r.name,team:fixTeam(r.team),pos:r.pos||'',img:r.img||'',desc:{ru:r.desc_ru||'',en:r.desc_en||''},attrs:Object.fromEntries(ATTRS.map(a=>[a.k,r[a.col]??null]))});
async function loadStatic(){return once('static',async()=>{const d=await(await fetch(BASE+'data/content.json')).json();d.settings.teams=d.settings.teams.map(fixTeam);d.characters.forEach(c=>{c.team=fixTeam(c.team);c.attrs=Object.fromEntries(ATTRS.map(a=>[a.k,null]))});return d})}
async function loadContent(force){if(force)delete cache.content;return once('content',async()=>{
 const d=await loadStatic();const out=JSON.parse(JSON.stringify(d));
 if(sb){try{const{data}=await sb.from('site_content').select('data').eq('id',1).maybeSingle();if(data&&data.data){const s=data.data.settings||{};Object.assign(out.settings,s);out.settings.teams=(s.teams||out.settings.teams).map(fixTeam);['guides','builds'].forEach(k=>{if(Array.isArray(data.data[k]))out[k]=data.data[k]})}}catch(e){}
  try{const{data,error}=await sb.from('characters').select('*').order('sort').order('name');if(!error&&data&&data.length){out.characters=data.map(normChar);out.fromDb=true}}catch(e){}}
 if(!out.settings.teams.includes('Too'))out.settings.teams.push('Too');
 return out})}
const Ads={async list(){if(!sb)return[];const{data}=await sb.from('ads').select('*').eq('status','approved').order('created_at',{ascending:false});return data||[]},
 async add(a){if(!sb)throw new Error('nodb');const{error}=await sb.from('ads').insert(a);if(error)throw error}};
const News={list:()=>once('news',async()=>{const{data,error}=await sb.from('news').select('*').eq('published',true).lte('published_at',new Date().toISOString()).order('published_at',{ascending:false});if(error)throw error;return data||[]})};
const Codes={list:()=>once('codes',async()=>{const{data,error}=await sb.from('codes').select('*').order('created_at',{ascending:false});if(error)throw error;return data||[]})};
// Публичные URL из storage
const pubUrl=(b,p)=>sb.storage.from(b).getPublicUrl(p).data.publicUrl;
// Валидация и загрузка изображений
function checkImg(f,mb){return f&&['image/png','image/jpeg','image/webp'].includes(f.type)&&f.size<=mb*1048576}
async function uploadImg(bucket,path,f){const{error}=await sb.storage.from(bucket).upload(path,f,{upsert:true,contentType:f.type,cacheControl:'3600'});if(error)throw error;return pubUrl(bucket,path)+'?v='+Date.now()}
const extOf=f=>({'image/png':'png','image/jpeg':'jpg','image/webp':'webp'}[f.type]);
// Сообщения об ошибках Supabase Auth -> ключи i18n
function authErr(e){const m=(e&&e.message||'').toLowerCase();
 if(!navigator.onLine||m.includes('fetch'))return'e_net';if(m.includes('invalid login'))return'e_creds';if(m.includes('not confirmed'))return'e_unconfirmed';
 if(m.includes('already registered')||m.includes('already been registered'))return'e_exists';if(m.includes('password'))return'e_weak';if(m.includes('rate')||e.status===429)return'e_rate';return'e_generic'}

// ===== Команды и профили (новые поля: rank, team, discord, bio, avatar_url) =====
const Teams={
 async list(){if(!sb)return[];const{data}=await sb.from('teams').select('*').order('created_at',{ascending:false});return data||[]},
 async get(id){if(!sb)return null;const{data}=await sb.from('teams').select('*').eq('id',id).maybeSingle();return data},
 async add(t){if(!sb)throw new Error('nodb');const{data,error}=await sb.from('teams').insert(t).select().single();if(error)throw error;return data},
 async update(id,t){if(!sb)throw new Error('nodb');const{error}=await sb.from('teams').update(t).eq('id',id);if(error)throw error},
 async del(id){if(!sb)throw new Error('nodb');const{error}=await sb.from('teams').delete().eq('id',id);if(error)throw error},
 async members(teamId){if(!sb)return[];const{data}=await sb.from('team_members').select('*,profiles(username,avatar_url,rank)').eq('team_id',teamId).order('joined_at');return data||[]},
 async myMemberships(){if(!sb)return[];const{data:{session}}=await sb.auth.getSession();if(!session)return[];const{data}=await sb.from('team_members').select('team_id,role').eq('user_id',session.user.id);return data||[]},
 async requests(teamId){if(!sb)return[];const{data}=await sb.from('team_join_requests').select('*,profiles(username,avatar_url,rank)').eq('team_id',teamId).order('created_at',{ascending:false});return data||[]},
 async myRequests(){if(!sb)return[];const{data}=await sb.from('team_join_requests').select('*,teams(name)').order('created_at',{ascending:false});return data||[]},
 async sendRequest(teamId,userId){if(!sb)throw new Error('nodb');const{error}=await sb.from('team_join_requests').insert({team_id:teamId,user_id:userId,status:'pending'});if(error)throw error},
 async respondRequest(id,status){if(!sb)throw new Error('nodb');const{error}=await sb.from('team_join_requests').update({status}).eq('id',id);if(error)throw error},
 async addMember(teamId,userId,role='member'){if(!sb)throw new Error('nodb');const{error}=await sb.from('team_members').insert({team_id:teamId,user_id:userId,role});if(error)throw error},
 async removeMember(teamId,userId){if(!sb)throw new Error('nodb');const{error}=await sb.from('team_members').delete().eq('team_id',teamId).eq('user_id',userId);if(error)throw error},
 async leave(teamId,userId){return Teams.removeMember(teamId,userId)}
};
const Profiles={
 async get(id){if(!sb)return null;const{data}=await sb.from('profiles').select('*').eq('id',id).maybeSingle();return data},
 async update(id,fields){if(!sb)throw new Error('nodb');const{error}=await sb.from('profiles').upsert({id,...fields},{onConflict:'id'});if(error)throw error},
 async uploadAvatar(userId,file){if(!sb)throw new Error('nodb');if(!checkImg(file,4))throw new Error('e_file');const path=`avatars/${userId}/${Date.now()}.${extOf(file)}`;return uploadImg('avatars',path,file)},
 async uploadBanner(userId,file){if(!sb)throw new Error('nodb');if(!checkImg(file,8))throw new Error('e_file');const path=`banners/${userId}/${Date.now()}.${extOf(file)}`;return uploadImg('banners',path,file)}
};
const Questions={
 async list(){if(!sb)return[];const{data}=await sb.from('questions').select('*,profiles(username,avatar_url,rank)').order('created_at',{ascending:false});return data||[]},
 async add(q){if(!sb)throw new Error('nodb');const{error}=await sb.from('questions').insert(q);if(error)throw error},
 async answer(id,answer){if(!sb)throw new Error('nodb');const{error}=await sb.from('questions').update({answer,answered_at:new Date().toISOString()}).eq('id',id);if(error)throw error},
 async del(id){if(!sb)throw new Error('nodb');const{error}=await sb.from('questions').delete().eq('id',id);if(error)throw error}
};
