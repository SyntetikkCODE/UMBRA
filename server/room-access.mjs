import {createHash} from 'node:crypto';
import {leaderAccess,linkedVoiceRoomBase,voiceLinkInBriefing} from '../src/model.mjs';
// Additions keep a room connected. Revocations rotate it because self-hosted
// LiveKit cannot invalidate an already-issued participant JWT.
export class RoomAccess {
 constructor(){this.state=null;this.entries=new Map();}
 sync(state){
  if(this.state===state)return;const next=new Map(),admins=state.players.filter(p=>p.admin).map(p=>p.id),members=q=>q.slots.flatMap(t=>t.playerId?[t.playerId]:[]);
  next.set('lobby',state.players.map(p=>p.id));next.set('leaders',state.players.filter(p=>leaderAccess(state,p.id)).map(p=>p.id));
  for(const q of state.squads){next.set('squad-'+q.id,[...members(q),...admins]);next.set('direct-'+q.id,[...members(q),...admins]);}
  for(const o of state.operations||[]){
   const active=o.phase!=='Terminée';
   next.set('brief-'+o.id,[...state.squads.filter(q=>active&&o.briefingSquadIds.includes(q.id)).flatMap(members),...admins]);
   next.set('operation-'+o.id,state.squads.filter(q=>active&&o.squadIds.includes(q.id)).flatMap(members));
   if(!active)continue;
   for(const link of o.voiceLinks||[]){
    if(!voiceLinkInBriefing(o,link))next.set(linkedVoiceRoomBase(link.id),[...state.squads.filter(q=>link.squadIds.includes(q.id)).flatMap(members),...admins]);
   }
  }
  for(const base of new Set([...this.entries.keys(),...next.keys()])){const allowed=new Set(next.get(base)||[]),old=this.entries.get(base),revoked=old&&[...old.allowed].some(id=>!allowed.has(id));this.entries.set(base,{allowed,revision:(old?.revision||0)+(revoked?1:0)});}
  this.state=state;
 }
 name(state,base,seed){this.sync(state);return createHash('sha256').update(seed+'|'+(this.entries.get(base)?.revision||0)).digest('hex').slice(0,14);}
}
