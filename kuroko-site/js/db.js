const BASE=window.BASE||'';
const sb=(CFG.SUPABASE_URL&&window.supabase)?supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_KEY):null;
// Контент: из Supabase (если админ сохранял), иначе из data/content.json
async function loadContent(){
 if(sb){try{const{data}=await sb.from('site_content').select('data').eq('id',1).maybeSingle();if(data&&data.data)return data.data}catch(e){}}
 return (await fetch(BASE+'data/content.json')).json();
}
const Ads={
 async list(){if(!sb)return[];const{data}=await sb.from('ads').select('*').eq('status','approved').order('created_at',{ascending:false});return data||[]},
 async add(a){if(!sb)throw new Error('nodb');const{error}=await sb.from('ads').insert(a);if(error)throw error}
};
function validateContent(d){const e=[];if(!d||typeof d!=='object')return['Файл не содержит JSON-объект'];
 const s=d.settings;if(!s||['teams','ranks','positions','servers'].some(k=>!Array.isArray(s[k])||!s[k].length))e.push('settings: нужны непустые списки teams, ranks, positions, servers');
 ['characters','guides','builds'].forEach(k=>{if(!Array.isArray(d[k]))e.push(k+': должен быть массивом')});
 if(Array.isArray(d.characters)){const ids=new Set();d.characters.forEach((c,i)=>{if(!c.id||!c.name||!c.team)e.push(`characters[${i}]: нужны id, name, team`);else if(s&&s.teams&&!s.teams.includes(c.team))e.push(`characters[${i}]: неизвестная команда "${c.team}"`);if(ids.has(c.id))e.push('повтор id: '+c.id);ids.add(c.id)});
  ['guides','builds'].forEach(k=>(d[k]||[]).forEach((x,i)=>{if(!ids.has(x.char))e.push(`${k}[${i}]: неизвестный персонаж "${x.char}"`)}))}
 return e}
