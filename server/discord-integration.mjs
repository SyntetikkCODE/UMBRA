import {PREDEFINED_ROLES} from '../src/roles.mjs';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {reduce,validateState,operationForSquad,deputyIds,pruneOperationVoiceLinks} from '../src/model.mjs';
import {validateDay,canSynchronize,parisClock,nightPhase} from '../discord-bot/schedule.mjs';
import {validatePlan,APP_SQUAD_TYPES} from '../discord-bot/roster.mjs';
const snowflake=id=>typeof id==='string'&&/^\d{16,22}$/.test(id);
const digest=value=>createHash('sha256').update(value).digest('hex');
const metadata=db=>db.discordIntegration||{version:1,links:[],codes:[],nights:{}};
const fingerprint=(state,q)=>{const squad=structuredClone(q);if(deputyIds(q).length<=1)delete squad.deputyIds;return digest(JSON.stringify({squad,operation:operationForSquad(state,q.id)?.id||null}));};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const storedSquadType=(night,id)=>night?.squadTypes?.[id]??night?.plan?.squads.find(q=>q.id===id)?.type;
function discordSquadType(squad,declared){
 const compatible=Object.keys(APP_SQUAD_TYPES).filter(type=>APP_SQUAD_TYPES[type].kind===squad.type);
 return compatible.find(type=>type===declared)??compatible.find(type=>APP_SQUAD_TYPES[type].icon===squad.icon)??compatible[0]??'INFANTERIE';
}

export class DiscordIntegration{
 constructor(accounts,{now=()=>new Date()}={}){this.accounts=accounts;this.now=now;this.failures=new Map();}
 status(userId){this.accounts.session(userId);const link=metadata(this.accounts.db).links.find(l=>l.playerId===userId);return {linked:!!link,discordId:link?.discordId||null};}
 startLink(userId){return this.accounts.serialized(async()=>{
  this.accounts.session(userId);if(this.status(userId).linked)throw new Error('Dissocie d’abord ton ancien compte Discord.');
  const db=structuredClone(this.accounts.db),data=metadata(db),now=this.now().getTime(),code=randomBytes(12).toString('hex').toUpperCase(),expires=now+10*60000;
  data.codes=data.codes.filter(c=>c.playerId!==userId&&c.expires>now);data.codes.push({hash:digest(code),playerId:userId,expires});db.discordIntegration=data;await this.accounts.commit(db);return {code,expires};
 });}
 claimLink({discordId,code}){return this.accounts.serialized(async()=>{
  if(!snowflake(discordId)||typeof code!=='string'||code.length>80)throw new Error('Liaison invalide.');
  const now=this.now().getTime(),limit=this.failures.get(discordId);if(limit?.until>now&&limit.count>=5)throw new Error('Attends une minute avant de réessayer.');
  const db=structuredClone(this.accounts.db),data=metadata(db),hash=digest(code.trim().replaceAll('-','').toUpperCase()),pending=data.codes.find(c=>c.hash===hash&&c.expires>now),player=pending&&db.state.players.find(p=>p.id===pending.playerId);
  if(!player){const previous=limit?.until>now?limit:{count:0,until:now+60000};previous.count++;this.failures.set(discordId,previous);throw new Error('Code invalide ou expiré. Crée un nouveau code dans HEXAGONE.');}
  data.links=data.links.filter(l=>db.accounts.some(a=>a.id===l.playerId));
  if(data.links.some(l=>l.discordId===discordId&&l.playerId!==player.id)||data.links.some(l=>l.playerId===player.id&&l.discordId!==discordId))throw new Error('Un de ces comptes est déjà associé. Dissocie-le d’abord dans HEXAGONE.');
  data.links=data.links.filter(l=>l.playerId!==player.id);data.links.push({discordId,playerId:player.id});data.codes=data.codes.filter(c=>c.playerId!==player.id&&c.expires>now);db.discordIntegration=data;await this.accounts.commit(db);this.failures.delete(discordId);return {playerId:player.id,name:player.name};
 });}
 unlink(userId){return this.accounts.serialized(async()=>{this.accounts.session(userId);const db=structuredClone(this.accounts.db),data=metadata(db);data.links=data.links.filter(l=>l.playerId!==userId);data.codes=data.codes.filter(c=>c.playerId!==userId);db.discordIntegration=data;await this.accounts.commit(db);return {linked:false};});}
 resetDay({day}){return this.accounts.serialized(async()=>{
  validateDay(day);if(parisClock(this.now()).day!==day||!canSynchronize(day,this.now()))throw new Error('Le nettoyage quotidien accompagne le message à partir de 10 h, heure de Paris.');
  const db=structuredClone(this.accounts.db),data=metadata(db),state=db.state;
  if(data.dailyResets?.[day])return {changed:false,removed:0,removedOperations:0,at:data.dailyResets[day].at};
  // Keep squads already prepared for the new evening, including when an
  // interaction reached the API just before the scheduler posted the message.
  const today=new Set(data.nights[day]?.squadIds||[]),removed=state.squads.filter(q=>!today.has(q.id)),ids=new Set(removed.map(q=>q.id));
  const pastOperationIds=new Set(Object.entries(data.nights).filter(([date,night])=>date<day&&night.operationId).map(([,night])=>night.operationId));
  const operations=state.operations.filter(o=>pastOperationIds.has(o.id));
  const operationLinks=state.operations.filter(o=>o.squadIds.some(id=>ids.has(id))).map(o=>({id:o.id,squadIds:[...o.squadIds],briefingSquadIds:[...o.briefingSquadIds]}));
  state.squads=state.squads.filter(q=>!ids.has(q.id));
  state.operations=state.operations.filter(o=>!pastOperationIds.has(o.id));
  for(const o of state.operations){o.squadIds=o.squadIds.filter(id=>!ids.has(id));o.briefingSquadIds=o.briefingSquadIds.filter(id=>!ids.has(id));pruneOperationVoiceLinks(o);}
  const at=this.now().toISOString();data.dailyResets={...data.dailyResets,[day]:{at,squads:removed,operations,operationLinks}};db.discordIntegration=data;
  validateState(state);if(parisClock(this.now()).day!==day||!canSynchronize(day,this.now()))throw new Error('Le créneau du nettoyage quotidien est terminé.');await this.accounts.commit(db);return {changed:true,removed:removed.length,removedOperations:operations.length,at};
 });}
 finalize({day,signups=[]}){return this.accounts.serialized(async()=>{
  validateDay(day);if(parisClock(this.now()).day!==day||nightPhase(day,this.now())!=='locked')throw new Error('L’opération est créée à partir de 20 h 30, heure de Paris.');
  const db=structuredClone(this.accounts.db),data=metadata(db),state=db.state;
  if(!Array.isArray(signups)||signups.length>300||signups.some(p=>!snowflake(p?.discordId)||!PREDEFINED_ROLES.includes(p.role))||new Set(signups.map(p=>p.discordId)).size!==signups.length)throw new Error('Inscrits restants invalides.');
  if(!data.nights[day]&&!signups.length)return {changed:false,operation:null};
  const night=data.nights[day]??={revision:0,plan:{squads:[],assignments:[],waiting:[]},squadIds:[],fingerprints:{}};
  if(night.finalizedAt)return {changed:false,operation:state.operations.find(o=>o.id===night.operationId)||null};
  if(night.operationId){const operation=state.operations.find(o=>o.id===night.operationId);return {changed:false,operation:operation?{id:operation.id,name:operation.name,startsAt:operation.startsAt}:null};}
  const links=new Map(data.links.map(l=>[l.discordId,l.playerId])),occupied=new Set(state.squads.flatMap(q=>q.slots.flatMap(t=>t.playerId?[t.playerId]:[]))),remaining=signups.filter(p=>links.has(p.discordId)&&state.players.some(t=>t.id===links.get(p.discordId))&&!occupied.has(links.get(p.discordId))),creator=state.players.find(p=>p.admin)?.id;
  if(remaining.length&&!creator)throw new Error('Un administrateur est requis pour préparer les renforts.');
  for(let i=0;i<remaining.length;i+=16){const q={id:randomUUID(),name:'Infanterie · Renforts'+(remaining.length>16?' '+(i/16+1):''),formation:'temporary',type:'Infanterie',icon:'users',mood:'Tactique',leaderId:null,deputyId:null,deputyIds:[],createdBy:creator,awaitingLeader:true,slots:remaining.slice(i,i+16).map(p=>({id:randomUUID(),role:p.role,playerId:links.get(p.discordId)}))};state.squads.push(q);night.squadIds.push(q.id);night.fingerprints[q.id]=fingerprint(state,q);}
  night.finalizedAt=this.now().toISOString();
  const squads=state.squads.filter(q=>night.squadIds.includes(q.id)&&(q.leaderId||q.awaitingLeader)&&!operationForSquad(state,q.id));
  if(!squads.length){db.discordIntegration=data;await this.accounts.commit(db);return {changed:true,operation:null};}
  const managed=new Set(squads.filter(q=>fingerprint(state,q)===night.fingerprints[q.id]).map(q=>q.id)),[year,month,date]=day.split('-');
  const operation={id:randomUUID(),name:'OP '+date+'/'+month+'/'+year+' 21:00',type:'Match',phase:'Préparation',description:'',server:'',startsAt:day+'T21:00',createdBy:squads[0].leaderId||creator||squads[0].createdBy,squadIds:squads.map(q=>q.id),briefingSquadIds:[]};
  state.operations.push(operation);night.operationId=operation.id;night.operationCreatedAt=this.now().toISOString();
  for(const q of squads)if(managed.has(q.id))night.fingerprints[q.id]=fingerprint(state,q);
  db.discordIntegration=data;validateState(state);await this.accounts.commit(db);return {changed:true,operation:{id:operation.id,name:operation.name,startsAt:operation.startsAt}};
 });}
 ownership(day,activeSquadIds=new Set()){
  const state=this.accounts.db.state,data=metadata(this.accounts.db),current=data.nights[day],editable=new Set(),obsolete=new Set(),protectedIds=new Set();
  for(const [date,night]of Object.entries(data.nights))for(const id of night.squadIds){const q=state?.squads.find(q=>q.id===id);if(!q)continue;const unchanged=fingerprint(state,q)===night.fingerprints[id];if(!unchanged){protectedIds.add(id);continue;}if(date===day)editable.add(id);else if(date<day&&!activeSquadIds.has(id))obsolete.add(id);}
  return {current,editable,obsolete,protectedIds};
 }
 snapshot(activeSquadIds=new Set()){
  const db=this.accounts.db,day=parisClock(this.now()).day,{editable,obsolete,protectedIds}=this.ownership(day,activeSquadIds),state=db.state;
  const night=metadata(db).nights[day],links=metadata(db).links.filter(l=>db.accounts.some(a=>a.id===l.playerId)),discordIds=new Map(links.map(l=>[l.playerId,l.discordId])),tracked=new Set(night?.squadIds||[]),visiblePlan={squads:[],assignments:[],waiting:[]};
  for(const q of state?.squads||[])if(tracked.has(q.id)){
   visiblePlan.squads.push({id:q.id,name:q.name,type:discordSquadType(q,storedSquadType(night,q.id)),slots:q.slots.map(t=>({id:t.id,role:t.role}))});
   for(const t of q.slots)if(t.playerId)visiblePlan.assignments.push({discordId:discordIds.get(t.playerId)||'hex:'+t.playerId,playerId:t.playerId,squadId:q.id,slotId:t.id,role:t.role,leader:q.leaderId===t.playerId});
  }
  return {day,links,visiblePlan,players:(state?.players||[]).map(p=>({id:p.id,name:p.name})),occupiedTemporaryIds:[...new Set((state?.squads||[]).filter(q=>!editable.has(q.id)&&!obsolete.has(q.id)).flatMap(q=>q.slots.flatMap(t=>t.playerId?[t.playerId]:[])))],protectedSquadIds:[...protectedIds],appliedRevision:metadata(db).nights[day]?.revision??null,applied:metadata(db).nights[day]?.plan?{revision:metadata(db).nights[day].revision,plan:structuredClone(metadata(db).nights[day].plan),at:metadata(db).nights[day].appliedAt}:null};
 }
 recruitProtected({day,squadId,slotId,leaderDiscordId,memberDiscordId,removePlayerId}){
  return this.accounts.serialized(async()=>{
   const open=()=>canSynchronize(day,this.now());
   if(!open())throw new Error('Les affectations Discord sont fermées après 20 h 30.');
   if(!snowflake(leaderDiscordId)||typeof squadId!=='string'||typeof slotId!=='string'||
     (removePlayerId===undefined?!snowflake(memberDiscordId):typeof removePlayerId!=='string')){
    throw new Error('Affectation Discord invalide.');
   }
   const db=structuredClone(this.accounts.db),data=metadata(db),state=db.state;
   const squad=state?.squads.find(q=>q.id===squadId);
   const leader=data.links.find(link=>link.discordId===leaderDiscordId);
   if(!squad||!leader||squad.leaderId!==leader.playerId||!data.nights[day]?.squadIds.includes(squadId)){
    throw new Error('Seul le chef actuel peut gérer les joueurs de cette squad du soir.');
   }
   if(!this.ownership(day).protectedIds.has(squadId)){
    throw new Error('La squad a changé. Actualise la liste des postes.');
   }
   const slot=squad.slots.find(t=>t.id===slotId);
   if(!slot)throw new Error('Ce poste n’existe plus.');
   let action;
   if(removePlayerId!==undefined){
    if(slot.playerId!==removePlayerId||slot.playerId===squad.leaderId){
     throw new Error('Le joueur de ce poste a changé ou est chef de la squad.');
    }
    action={type:'remove',squadId,playerId:removePlayerId};
   }else{
    const playerId=data.links.find(link=>link.discordId===memberDiscordId)?.playerId;
    if(!playerId)throw new Error('Ce joueur doit lier son compte HEXAGONE.');
    if(slot.playerId===playerId)return {changed:false,playerId};
    action={type:'assign',squadId,slotId,playerId};
   }
   const next=reduce({...state,currentUserId:leader.playerId},action);
   db.state={...next,currentUserId:state.currentUserId};
   if(!open())throw new Error('Le verrouillage de 20 h 30 est atteint.');
   await this.accounts.commit(db);
   return {changed:true,playerId:action.playerId};
  });
 }
 apply({day,revision,plan,eligibleLeaderIds},activeSquadIds=new Set()){return this.accounts.serialized(async()=>{
  validateDay(day);if(parisClock(this.now()).day!==day||!canSynchronize(day,this.now()))throw new Error('Les affectations automatiques sont fermées après 20 h 30.');
  if(!Number.isSafeInteger(revision)||revision<0||!Array.isArray(eligibleLeaderIds)||eligibleLeaderIds.length>300||eligibleLeaderIds.some(id=>!snowflake(id)))throw new Error('Plan ou droits des chefs invalides.');validatePlan(plan);
  const db=structuredClone(this.accounts.db),data=metadata(db),state=db.state;if(!state)throw new Error('Aucun compte HEXAGONE disponible.');
  const requestHash=digest(JSON.stringify(plan)),previous=data.nights[day];if(previous&&revision<=previous.revision){if(revision===previous.revision&&requestHash===previous.requestHash)return {revision,changed:false,appliedAt:previous.appliedAt};throw new Error('Une répartition plus récente a déjà été appliquée.');}
  const links=new Map(data.links.filter(l=>db.accounts.some(a=>a.id===l.playerId)).map(l=>[l.discordId,l.playerId])),eligible=new Set(eligibleLeaderIds);
  for(const a of plan.assignments)if(links.get(a.discordId)!==a.playerId||a.leader&&!eligible.has(a.discordId))throw new Error('Compte non lié ou Squad Lead non confirmé.');
  const {editable,obsolete,protectedIds}=this.ownership(day,activeSquadIds),replaced=new Set([...editable,...obsolete]);
  for(const q of plan.squads){const existing=state.squads.find(t=>t.id===q.id);if(existing&&!editable.has(q.id))throw new Error('Une squad a été reprise manuellement ou n’appartient pas au bot.');}
  const assignments=new Map(plan.assignments.map(a=>[a.slotId,a])),desired=plan.squads.map(q=>{const type=APP_SQUAD_TYPES[q.type],leader=plan.assignments.find(a=>a.squadId===q.id&&a.leader);return {id:q.id,name:q.name,formation:'temporary',type:type.kind,icon:type.icon,mood:'Tactique',leaderId:leader.playerId,deputyId:null,deputyIds:[],createdBy:leader.playerId,slots:q.slots.map(t=>({id:t.id,role:t.role,playerId:assignments.get(t.id)?.playerId||null}))};});
  for(const old of state.squads.filter(q=>replaced.has(q.id)&&activeSquadIds.has(q.id))){const next=desired.find(q=>q.id===old.id);if(!next||old.slots.some(t=>t.playerId&&!next.slots.some(n=>n.playerId===t.playerId)))throw new Error('Une squad concernée est en vocal. Le staff doit reprendre cette modification.');}
  state.squads=[...state.squads.filter(q=>!replaced.has(q.id)),...desired];const removed=new Set([...replaced].filter(id=>!desired.some(q=>q.id===id)));
  for(const o of state.operations){o.squadIds=o.squadIds.filter(id=>!removed.has(id));o.briefingSquadIds=o.briefingSquadIds.filter(id=>!removed.has(id));pruneOperationVoiceLinks(o);}
  validateState(state);const tracked=[...new Set([...(previous?.squadIds||[]).filter(id=>protectedIds.has(id)),...desired.map(q=>q.id)])];
  const squadTypes=new Map(plan.squads.map(q=>[q.id,q.type]));
  for(const id of tracked){
   const type=storedSquadType(previous,id);
   if(protectedIds.has(id)&&type)squadTypes.set(id,type);
  }
  const appliedAt=this.now().toISOString();data.nights[day]={revision,requestHash,plan:structuredClone(plan),appliedAt,squadIds:tracked,squadTypes:Object.fromEntries(squadTypes),fingerprints:Object.fromEntries(tracked.map(id=>[id,protectedIds.has(id)?previous.fingerprints[id]:fingerprint(state,state.squads.find(q=>q.id===id))]))};
  db.discordIntegration=data;if(!canSynchronize(day,this.now()))throw new Error('Le verrouillage de 20 h 30 est atteint.');
  if(same(db,this.accounts.db))return {revision,changed:false};await this.accounts.commit(db);return {revision,changed:true,squads:desired.length,appliedAt};
 });}
}
