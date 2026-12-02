// ===== Личный кабинет: аватарки и баннеры =====
// Аватар теперь загружается пользователем (хранится в Supabase bucket 'avatars').
// Старые SVG-аватарки убраны. Оставляем баннеры-градиенты.
const BANNERS={
 court:'linear-gradient(135deg,#0f172a,#1e3a8a 55%,#38bdf8)',
 seirin:'linear-gradient(135deg,#7f1d1d,#dc2626 55%,#fca5a5)',
 kaijo:'linear-gradient(135deg,#0c4a6e,#0284c7 55%,#7dd3fc)',
 too:'linear-gradient(135deg,#111827,#4b5563 55%,#d1d5db)',
 shutoku:'linear-gradient(135deg,#14532d,#f97316 60%,#fde68a)',
 yosen:'linear-gradient(135deg,#3b0764,#7c3aed 55%,#c4b5fd)',
 rakuzan:'linear-gradient(135deg,#450a0a,#b91c1c 50%,#fbbf24)',
 zone:'linear-gradient(135deg,#020617,#0891b2 45%,#a855f7 75%,#f43f5e)',
 sunset:'linear-gradient(135deg,#f97316,#ec4899 55%,#6366f1)',
 mint:'linear-gradient(135deg,#064e3b,#10b981 55%,#a7f3d0)'};
function bannerCss(v){if(typeof v==='string'&&v.startsWith('grad:')&&BANNERS[v.slice(5)])return'background:'+BANNERS[v.slice(5)];if(v&&!v.startsWith('grad:'))return`background-image:url('${String(v).replace(/'/g,'')}')`;return''}

// ===== Система рангов =====
// römские цифры: V=5, IV=4, III=3, II=2, I=1
// Цветовые группы: 1-4 серебра, 5-6 золото, 7-9 фиолетовый, 10 красный
const ROMAN={5:'V',4:'IV',3:'III',2:'II',1:'I'};
const RANK_GROUPS=[
 {key:'rookie_recruit',   label:'Rookie Recruit',   levels:[5,4,3,2,1], color:'silver'},
 {key:'rising_prodigy',   label:'Rising Prodigy',   levels:[5,4,3,2,1], color:'silver'},
 {key:'starting_star',    label:'Starting Star',    levels:[5,4,3,2,1], color:'silver'},
 {key:'core_player',      label:'Core Player',      levels:[5,4,3,2,1], color:'silver'},
 {key:'team_leader',      label:'Team Leader',      levels:[5,4,3,2,1], color:'gold'},
 {key:'ace_player',       label:'Ace Player',       levels:[5,4,3,2,1], color:'gold'},
 {key:'uncrowned_king',   label:'Uncrowned King',   levels:null,        color:'purple'},
 {key:'hall_of_fame',     label:'Hall Of Fame',     levels:null,        color:'purple'},
 {key:'generation_of_m',  label:'Generation of Miracles', levels:null, color:'purple'},
 {key:'king_of_zone',     label:'King Of Zone',     levels:null,        color:'red'}
];
const RANK_COLOR={silver:'#c0c6d6',gold:'#f4c66b',purple:'#9b7bff',red:'#ff6b80'};
function rankList(){return RANK_GROUPS.map(g=>({key:g.key,label:g.label,color:g.color,levels:g.levels?g.levels.map(l=>({lvl:l,roman:ROMAN[l]})):null}))}
function rankDisplay(rankKey,lvl){
 const g=RANK_GROUPS.find(x=>x.key===rankKey);if(!g)return'';
 const roman=g.levels&&lvl?ROMAN[lvl]||String(lvl):'';
 return `${g.label}${roman?' '+roman:''}`;
}
function rankColor(rankKey){const g=RANK_GROUPS.find(x=>x.key===rankKey);return g?RANK_COLOR[g.color]:'var(--accent)'}
function rankTagHtml(rankKey,lvl,team){
 const g=RANK_GROUPS.find(x=>x.key===rankKey);if(!g)return'';
 const roman=g.levels&&lvl?ROMAN[lvl]||String(lvl):'';
 const name=`${g.label}${roman?' '+roman:''}`;
 const tc=rankColor(rankKey);
 const teamTag=team?`<span class="prof-tag prof-team" style="--tc:${TC[team]||'var(--accent)'}">${escHtml(team)}</span>`:'';
 return`<span class="prof-tag prof-rank" style="--tc:${tc}">${escHtml(name)}</span>${teamTag}`;
}
function escHtml(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

// Цвета команд для тегов (та же палитра, что и на сайте)
const TC={Seirin:'#7fdcff',Kaijo:'#f4c66b',Shutoku:'#5fe0b0',Too:'#6f86ff',Yosen:'#c79bff',Rakuzan:'#ff6b80'};

// ===== SVG иконки логотипов команд =====
const TEAM_LOGOS=[
 {id:'crown',  name:'Корона',  svg:'<circle cx="12" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M5 12l2-4 2 4 2-4 2 4" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>'},
 {id:'ball',   name:'Мяч',     svg:'<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M12 3v18M3 12h18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><path d="M7.5 7.5l9 9M16.5 7.5l-9 9" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".5"/>'},
 {id:'flame',  name:'Пламя',   svg:'<path d="M12 2c-3.5 0-6 4-6 7 0 5 6 11 6 11s6-6 6-11c0-3-2.5-7-6-7Z" fill="currentColor" opacity=".9"/><path d="M12 6c-1.5 0-3 2-3 5 0 3 3 6 3 6s3-3 3-6c0-3-1.5-5-3-5Z" fill="none" stroke="currentColor" stroke-width="2"/>'},
 {id:'eye',    name:'Глаз',    svg:'<path d="M2 12s4-4 10-4 10 4 10 4-4 4-10 4-10-4-10-4Z" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'},
 {id:'tiger',  name:'Тигр',    svg:'<path d="M6 12c0-3 3-3 3-3s3 3 3 3-3 3-3 3-3-3-3-3Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 12c0-3 3-3 3-3s3 3 3 3-3 3-3 3-3-3-3-3Z" fill="none" stroke="currentColor" stroke-width="2" opacity=".6"/><path d="M9 9l1 1M13 9l-1 1M9 15l1-1M13 15l-1-1" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'},
 {id:'zone',   name:'Зона',    svg:'<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0Z" fill="none" stroke="currentColor" stroke-width="1" opacity=".4"/><path d="M12 3v18M3 12h18" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".5"/>'},
 {id:'phantom',name:'Тень',    svg:'<path d="M7 15c0-2 3-3 5-3s5 1 5 3-3 3-5 3-5-3-5-3Z" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="M5 9c0-2 2-3 4-3s4 1 4 3-2 3-4 3-4-3-4-3Z" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".5"/>'},
 {id:'sneaker',name:'Кроссовок',svg:'<path d="M4 18h10l1-4H5Z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path d="M8 18l1-6M11 18l1-4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M14 18c0 1-1 2-2 2s-2-1-2-2" fill="none" stroke="currentColor" stroke-width="1.5"/>'},
 {id:'jersey', name:'Форма',   svg:'<path d="M8 6h8l1 12H7Z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><path d="M10 6v4M12 10h-2M8 14h8" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".7"/>'},
 {id:'crown2', name:'Корона 2',svg:'<path d="M4 14l2-4 2 4 2-4 2 4 2-4" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/><circle cx="12" cy="10" r="2" fill="none" stroke="currentColor" stroke-width="1.5"/>'},
 {id:'star',   name:'Звезда',  svg:'<path d="M12 2l-1 4-5 1 3 3-3 3 3-3 3 3-3-3 3-3-5 1Z" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/>'}
];

// ===== OVR (как в FIFA) =====
const OVR_W={
 PG:{pass:3,dribble:3,stl:3,three:2,run:2,mid:2},
 SG:{three:3,mid:3,dribble:2,run:2,stl:2,contest_res:2},
 SF:{mid:3,layup:3,three:2,dunk:2,contest:2,run:2},
 PF:{reb:3,strength:3,close:3,dunk:2,blk:2,vertical:2},
 C:{reb:3,blk:3,strength:3,close:2,dunk:2,contest:2}};
function ovr(c){const w=OVR_W[c.pos]||{};let s=0,n=0;for(const a of ATTRS){const v=c.attrs&&c.attrs[a.k];if(v==null)continue;const k=w[a.k]||1;s+=k*Number(v);n+=k}return n?Math.round(s/n):null}
const ovrTier=v=>v==null?'':v>=100?'icon':v>=90?'gold':v>=80?'silver':'bronze';

// checkImg / uploadImg / extOf определены в db.js и доступны глобально
