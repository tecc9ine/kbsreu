// Единый порядок для рейтинга: значение по убыванию, затем имя; пустые значения — в конце.
function rankCharacters(characters,attribute){
 return characters.map((character,index)=>({character,index})).sort((a,b)=>{
  const av=a.character.attrs&&a.character.attrs[attribute],bv=b.character.attrs&&b.character.attrs[attribute];
  if(av==null&&bv==null)return a.character.name.localeCompare(b.character.name)||a.index-b.index;
  if(av==null)return 1;
  if(bv==null)return-1;
  return Number(bv)-Number(av)||a.character.name.localeCompare(b.character.name)||a.index-b.index;
 }).map(entry=>entry.character);
}
