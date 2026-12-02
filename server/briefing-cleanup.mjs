const signature=operation=>[...operation.briefingSquadIds].sort().join('|');
export class BriefingCleanup{
 constructor(graceMs=10000){this.graceMs=graceMs;this.empty=new Map();}
 touch(id){this.empty.delete(id);}
 unavailable(){this.empty.clear();}
 observe(state,present,now=Date.now()){
  const active=new Set(),expired=[];
  for(const operation of state.operations){
   if(operation.phase==='Terminée'||!operation.briefingSquadIds.length)continue;active.add(operation.id);
   if(present.has(operation.id)){this.empty.delete(operation.id);continue;}
   const key=signature(operation);let entry=this.empty.get(operation.id);
   if(!entry||entry.key!==key){entry={id:operation.id,key,since:now};this.empty.set(operation.id,entry);}
   if(now-entry.since>=this.graceMs)expired.push(entry);
  }
  for(const id of this.empty.keys())if(!active.has(id))this.empty.delete(id);
  return expired;
 }
 async close(accounts,candidates,stillEmpty){
  if(!candidates.length)return false;
  return accounts.serialized(async()=>{
   const db=structuredClone(accounts.db);let changed=false;
   for(const candidate of candidates){
    const operation=db.state.operations.find(o=>o.id===candidate.id);
    if(this.empty.get(candidate.id)!==candidate||!operation?.briefingSquadIds.length||signature(operation)!==candidate.key||!stillEmpty(candidate.id))continue;
    operation.briefingSquadIds=[];this.empty.delete(candidate.id);changed=true;
   }
   if(changed)await accounts.commit(db);return changed;
  });
 }
}
