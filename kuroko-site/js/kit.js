// ===== Личный кабинет: аватарки и баннеры =====
// Чтобы добавить аватарку: положите SVG в assets/avatars/ и допишите имя файла (без .svg) в список ниже.
const AVATARS=['ball','hoop','phantom','tiger','crown','eye','flame','jersey','sneaker','zone'];
const avatarSrc=n=>'assets/avatars/'+n+'.svg';
// Баннер хранится в profiles.banner_url как "grad:<id>"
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

// ===== OVR (как в FIFA) =====
// Вес каждой характеристики зависит от позиции. Ключевые для позиции — вес 3, важные — 2, остальные — 1.
const OVR_W={
 PG:{pass:3,dribble:3,stl:3,three:2,run:2,mid:2},
 SG:{three:3,mid:3,dribble:2,run:2,stl:2,contest_res:2},
 SF:{mid:3,layup:3,three:2,dunk:2,contest:2,run:2},
 PF:{reb:3,strength:3,close:3,dunk:2,blk:2,vertical:2},
 C:{reb:3,blk:3,strength:3,close:2,dunk:2,contest:2}};
// OVR = округлить( Σ(вес × значение) / Σ(вес) ) по заполненным характеристикам. Без потолка: может быть > 100.
function ovr(c){const w=OVR_W[c.pos]||{};let s=0,n=0;for(const a of ATTRS){const v=c.attrs&&c.attrs[a.k];if(v==null)continue;const k=w[a.k]||1;s+=k*Number(v);n+=k}return n?Math.round(s/n):null}
const ovrTier=v=>v==null?'':v>=100?'icon':v>=90?'gold':v>=80?'silver':'bronze';
