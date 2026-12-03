/* Единый источник рангов ZAVET: профиль, значки, баннер профиля и требования команд берут данные ТОЛЬКО отсюда.
   34 ранга в точном порядке от низшего к высшему. Сравнение детерминировано: индекс в массиве. Лишних рангов нет.
   Это «ранги сообщества» (их выбирает сам игрок), а не подтверждённые официальные ранги игры. */
const RANK_TIERS=[
 {n:1,c:'silver',names:['Rookie Recruit'],div:true},
 {n:2,c:'silver',names:['Rising Prodigy'],div:true},
 {n:3,c:'silver',names:['Starting Star'],div:true},
 {n:4,c:'silver',names:['Core Player'],div:true},
 {n:5,c:'gold',names:['Team Leader'],div:true},
 {n:6,c:'gold',names:['Ace Player'],div:true},
 {n:7,c:'purple',names:['Uncrowned King'],div:false},
 {n:8,c:'purple',names:['Hall Of Fame'],div:false},
 {n:9,c:'purple',names:['Generation of Miracles'],div:false},
 {n:10,c:'red',names:['King Of Zone'],div:false}];
const ROMAN=['V','IV','III','II','I'];
const RANKS=RANK_TIERS.flatMap(t=>t.div?ROMAN.map(r=>({name:t.names[0]+' '+r,tier:t.n,color:t.c,base:t.names[0],div:r})):[{name:t.names[0],tier:t.n,color:t.c,base:t.names[0],div:''}]).map((r,i)=>({...r,index:i}));
const RANK_NAMES=RANKS.map(r=>r.name);
const rankOf=n=>RANKS.find(r=>r.name===n)||null;
const rankIndex=n=>{const r=rankOf(n);return r?r.index:-1};
// Подходит ли игрок под минимальный ранг команды: нет требования → да; нет ранга у игрока → нет
const meetsRank=(userRank,minRank)=>!minRank||(rankIndex(userRank)>=0&&rankIndex(userRank)>=rankIndex(minRank));
const RANK_COLOR_RU={silver:'Серебро',gold:'Золото',purple:'Пурпур',red:'Красный'},RANK_COLOR_EN={silver:'Silver',gold:'Gold',purple:'Purple',red:'Red'};
// Бейдж: цвет + номер тира + текст (цвет — не единственный признак)
function rankBadge(name,lang){const r=rankOf(name);if(!r)return'';const cn=(lang==='en'?RANK_COLOR_EN:RANK_COLOR_RU)[r.color];
 return`<span class="rk rk-${r.color}" title="Tier ${r.tier} · ${cn}"><i class="rk-t" aria-hidden="true">T${r.tier}</i><span>${r.name.replace(/&/g,'&amp;').replace(/</g,'&lt;')}</span><span class="vh"> — Tier ${r.tier}, ${cn}</span></span>`}
// <option> для выбора ранга, сгруппированные по тирам
const rankOptions=(sel,withNone,noneLbl)=>(withNone?`<option value="">${noneLbl||'—'}</option>`:'')+RANK_TIERS.map(t=>`<optgroup label="Tier ${t.n}">${RANKS.filter(r=>r.tier===t.n).map(r=>`<option value="${r.name}"${r.name===sel?' selected':''}>${r.name}</option>`).join('')}</optgroup>`).join('');
if(typeof module!=='undefined')module.exports={RANKS,RANK_NAMES,rankIndex,meetsRank};
