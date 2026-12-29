import {createHash} from 'node:crypto';
import {membership,belongsToSquad,operationForSquad,leaderAccess,operationVoiceLink,voiceLinkInBriefing,linkedVoiceRoomBase} from '../src/model.mjs';
export function voiceChannels(state,userId,{visitSquadId=null,visitLobby=false,forcedDestinations=new Map(),primaryEpochs=new Map(),namespace='hex',epoch='',roomAccess=null,radioTargets=[]}={}) {
 const player=state.players.find(p=>p.id===userId);if(!player)throw new Error('Compte introuvable.');
 const admins=state.players.filter(p=>p.admin).map(p=>p.id);
 const make=(kind,base,label,allowed,publish=true)=>({kind,label,canPublish:publish,room:namespace+'-'+base+'-'+(roomAccess?roomAccess.name(state,base,epoch+'|'+(primaryEpochs.get(base)||0)):createHash('sha256').update(epoch+'|'+(primaryEpochs.get(base)||0)+'|'+[...new Set(allowed)].sort().join('|')).digest('hex').slice(0,14))});
 const home=membership(state,userId);
 let q=home;
 if(visitSquadId){if(!player.admin&&!belongsToSquad(state,visitSquadId,userId))throw new Error('Ce vocal est réservé aux membres de cette squad et aux admins.');q=state.squads.find(q=>q.id===visitSquadId);if(!q)throw new Error('Escouade introuvable.');}
 if(visitLobby)q=null;
 const forced=forcedDestinations.get(userId);if(forced)q=forced==='lobby'?null:state.squads.find(s=>s.id===forced)||q;
 let primary;
 const op=q&&operationForSquad(state,q.id),brief=op?.briefingSquadIds.includes(q.id)&&op.phase!=='Terminée';
 const link=op&&op.phase!=='Terminée'&&operationVoiceLink(op,q.id);
 if(brief){const ids=state.squads.filter(s=>op.briefingSquadIds.includes(s.id)).flatMap(s=>s.slots.filter(t=>t.playerId).map(t=>t.playerId));primary=make('primary','brief-'+op.id,'Briefing · '+op.name,[...ids,...admins]);}
 else if(link&&!voiceLinkInBriefing(op,link)){
  const squads=link.squadIds.map(id=>state.squads.find(s=>s.id===id));
  const ids=squads.flatMap(s=>s.slots.flatMap(slot=>slot.playerId?[slot.playerId]:[]));
  primary={...make('primary',linkedVoiceRoomBase(link.id),squads.map(s=>s.name).join(' + '),[...ids,...admins]),voiceLinkId:link.id};
 }
 else if(q)primary=make('primary','squad-'+q.id,q.name,[...q.slots.filter(t=>t.playerId).map(t=>t.playerId),...admins]);
 else primary=make('primary','lobby','Accueil',state.players.map(p=>p.id));
 primary.squadId=q?.id||null;primary.operationId=brief?op.id:null;
 const channels=[primary],operationHome=q&&belongsToSquad(state,q.id,userId)?q:home,operation=operationHome&&operationForSquad(state,operationHome.id);
 const leaders=state.players.filter(p=>leaderAccess(state,p.id)).map(p=>p.id);
 if(leaderAccess(state,userId))channels.push(make('leaders','leaders','Leaders de la team',leaders));
 if(operation&&operation.phase!=='Terminée'){
  const members=state.squads.filter(s=>operation.squadIds.includes(s.id)).flatMap(s=>s.slots.filter(t=>t.playerId).map(t=>t.playerId));
  channels.push({...make('broadcast','operation-'+operation.id,'Opération · '+operation.name,members),operationId:operation.id});
 }
 // Separate receive rooms keep a targeted call private even during a briefing.
 // Publishers cannot subscribe to squads they are calling from outside.
 for(const target of state.squads){const listen=target.id===q?.id,publish=radioTargets.includes(target.id);if(!listen&&!publish)continue;
  channels.push({...make('direct:'+target.id,'direct-'+target.id,'Radio · '+target.name,[...target.slots.flatMap(t=>t.playerId?[t.playerId]:[]),...admins],publish),canSubscribe:listen,squadId:target.id,personal:true});
 }
 return channels;
}
