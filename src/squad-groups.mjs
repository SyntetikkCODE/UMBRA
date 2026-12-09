export const FORMATION_GROUPS=[{id:'fixed',label:'Squads fixes'},{id:'temporary',label:'Squads temporaires'}];
export const formationId=q=>q?.formation==='fixed'?'fixed':'temporary';
export function squadGroups(state,squads=state.squads){
 const operations=(state.operations||[]).map(o=>({id:'operation:'+o.id,label:o.name,operation:o,squads:squads.filter(q=>o.squadIds.includes(q.id))}));
 const enrolled=new Set((state.operations||[]).flatMap(o=>o.squadIds));
 return [...operations,...FORMATION_GROUPS.map(g=>({...g,squads:squads.filter(q=>!enrolled.has(q.id)&&formationId(q)===g.id)}))];
}
export function channelGroup(state,channel){
 const q=channel?.scope==='squad'&&state.squads.find(q=>q.id===channel.squadId);
 if(!q)return 'team';
 const operation=(state.operations||[]).find(o=>o.squadIds.includes(q.id));
 return operation?'operation:'+operation.id:formationId(q);
}
export class GroupPreferences{
 constructor(key,storage=globalThis.localStorage){this.key=key;this.storage=storage;}
 read(){try{const value=JSON.parse(this.storage.getItem('hex-squad-groups:'+this.key())||'[]');return Array.isArray(value)?value.filter(id=>typeof id==='string').slice(0,200):[];}catch{return [];}}
 collapsed(surface,id){return this.read().includes(surface+':'+id);}
 toggle(surface,id){const key=surface+':'+id,values=new Set(this.read());values.has(key)?values.delete(key):values.add(key);this.storage.setItem('hex-squad-groups:'+this.key(),JSON.stringify([...values]));}
}
