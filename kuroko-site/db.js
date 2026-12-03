const BASE=window.BASE||'';
let sb=null;
// Клиент создаётся, как только библиотека Supabase загрузилась (на главной она грузится в фоне)
function initSb(){if(sb||!CFG.SUPABASE_URL||!window.supabase)return;try{sb=supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:'pkce'}})}catch(e){console.error('supabase init failed',e)}}
initSb();
const DISCORD_DEFAULT='https://discord.gg/UKKG4gwMg';
// Допускаются только приглашения Discord по https; всё остальное заменяется значением по умолчанию
const DISCORD_RE=/^https:\/\/(discord\.gg|discord\.com\/invite)\/[A-Za-z0-9_-]{2,32}$/;
const safeDiscord=u=>DISCORD_RE.test(String(u||'').trim())?String(u).trim():DISCORD_DEFAULT;
const fixTeam=s=>s==='Touou'?'Too':s;
// Любой запрос к Supabase ограничен по времени: иначе зависший запрос навсегда оставляет страницу пустой
const SB_TIMEOUT=7000;
const withTimeout=(p,ms=SB_TIMEOUT)=>Promise.race([Promise.resolve(p),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),ms))]);
// Кэш в памяти: один запрос на сессию страницы
const cache={};const once=(k,fn)=>cache[k]||(cache[k]=fn().catch(e=>{delete cache[k];throw e}));
const normChar=r=>({id:r.id,name:r.name,team:fixTeam(r.team),pos:r.pos||'',img:r.img||'',desc:{ru:r.desc_ru||'',en:r.desc_en||''},attrs:Object.fromEntries(ATTRS.map(a=>[a.k,r[a.col]??null]))});
async function loadStatic(){return once('static',async()=>{const d=await(await fetch(BASE+'data/content.json')).json();d.settings.teams=d.settings.teams.map(fixTeam);d.settings.discord=d.settings.discord||DISCORD_DEFAULT;d.characters.forEach(c=>{c.team=fixTeam(c.team);c.attrs=Object.fromEntries(ATTRS.map(a=>[a.k,null]))});return d})}
async function loadContent(force){if(force)delete cache.content;return once('content',async()=>{
 const d=await loadStatic();const out=JSON.parse(JSON.stringify(d));
 if(sb){try{const{data}=await withTimeout(sb.from('site_content').select('data').eq('id',1).maybeSingle());if(data&&data.data){const s=data.data.settings||{};Object.assign(out.settings,s);out.settings.teams=(s.teams||out.settings.teams).map(fixTeam);['guides','builds'].forEach(k=>{if(Array.isArray(data.data[k]))out[k]=data.data[k]})}}catch(e){}
  try{const{data,error}=await withTimeout(sb.from('characters').select('*').order('sort').order('name'));if(!error&&data&&data.length){out.characters=data.map(normChar);out.fromDb=true}}catch(e){}}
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
