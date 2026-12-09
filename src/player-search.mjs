const collator=new Intl.Collator('fr',{sensitivity:'base',numeric:true});
const normalized=value=>String(value??'').normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('fr').trim();
export function searchPlayers(players,query=''){const term=normalized(query);return players.filter(p=>normalized(p.name).includes(term)).sort((a,b)=>collator.compare(a.name,b.name)||String(a.id).localeCompare(String(b.id)));}
