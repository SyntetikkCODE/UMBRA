import {membership} from './model.mjs';
export function briefingSquads(state,operation){return !operation||operation.phase==='Terminée'?[]:state.squads.filter(q=>operation.squadIds.includes(q.id)&&operation.briefingSquadIds.includes(q.id));}
export function briefingAccess(state,operation,userId=state.currentUserId){
 const squads=briefingSquads(state,operation),own=membership(state,userId);
 const admin=state.players.some(p=>p.id===userId&&p.admin);
 const home=squads.some(q=>q.id===own?.id),targetSquadId=squads[0]?.id||null;
 return {visible:!!targetSquadId,allowed:!!targetSquadId&&(home||admin),visitSquadId:home||!admin?null:targetSquadId,targetSquadId};
}
export function primaryVoicePeople(users,{squadId,operationId,lobby=false}={}){
 const seen=new Set();return users.filter(user=>{if(seen.has(user.id))return false;const match=user.channels.some(c=>c.kind==='primary'&&(operationId?c.operationId===operationId:!c.operationId&&(lobby?!c.squadId:c.squadId===squadId)));if(match)seen.add(user.id);return match;});
}
