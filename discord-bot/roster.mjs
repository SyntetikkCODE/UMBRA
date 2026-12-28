import {arrivalTime} from './attendance.mjs';
import {randomUUID} from 'node:crypto';
import {PREDEFINED_ROLES} from '../src/roles.mjs';
import {nightPhase,parisClock,validateDay} from './schedule.mjs';

export const APP_SQUAD_TYPES=Object.freeze({
 INFANTERIE:{kind:'Infanterie',icon:'users'},
 TANK:{kind:'Appui',icon:'squad'},
 FOB:{kind:'Logistique',icon:'shield'},
 RECON:{kind:'Reconnaissance',icon:'target'},
 HELICO:{kind:'Appui',icon:'box'}
});
export const SQUAD_TYPES=Object.freeze(Object.keys(APP_SQUAD_TYPES));
export const squadTypeLabel=type=>type==='HELICO'?'Hélico':type;
const text=(value,max=80)=>typeof value==='string'&&value.trim().length>0&&value.length<=max&&!/[\x00-\x1f]/.test(value);
const role=value=>PREDEFINED_ROLES.includes(value);
const fail=message=>{throw new Error(message);};
const chronological=(a,b)=>a.joinedAt.localeCompare(b.joinedAt)||a.discordId.localeCompare(b.discordId);
const emptyPlan=()=>({squads:[],assignments:[],waiting:[]});

export function validatePlan(plan){
 if(!plan||!Array.isArray(plan.squads)||!Array.isArray(plan.assignments)||!Array.isArray(plan.waiting)||plan.squads.length>50||plan.assignments.length>300||plan.waiting.length>300)fail('Plan de squads invalide.');
 const squads=new Map(),slots=new Set(),users=new Set(),players=new Set();
 for(const q of plan.squads){if(!text(q.id)||squads.has(q.id)||!text(q.leaderDiscordId)||!text(q.name,40)||!SQUAD_TYPES.includes(q.type)||!Array.isArray(q.slots)||q.slots.length<1||q.slots.length>16)fail('Squad du plan invalide.');squads.set(q.id,q);for(const t of q.slots){if(!text(t.id)||slots.has(t.id)||!role(t.role))fail('Poste du plan invalide.');slots.add(t.id);}}
 const occupied=new Set();for(const a of plan.assignments){const q=squads.get(a.squadId),slot=q?.slots.find(t=>t.id===a.slotId);if(!text(a.discordId)||!text(a.playerId)||users.has(a.discordId)||players.has(a.playerId)||!slot||slot.role!==a.role||occupied.has(slot.id)||typeof a.leader!=='boolean'||a.leader&&(q.leaderDiscordId!==a.discordId||q.slots[0].id!==slot.id))fail('Affectation du plan invalide.');users.add(a.discordId);players.add(a.playerId);occupied.add(slot.id);}
 for(const w of plan.waiting)if(!text(w.discordId)||users.has(w.discordId)||!['unlinked','already-temporary','no-compatible-slot','awaiting-selection'].includes(w.reason))fail('Liste d’attente invalide.');
 for(const q of plan.squads)if(plan.assignments.filter(a=>a.squadId===q.id&&a.leader).length!==1)fail('Chaque squad doit avoir son Squad Lead.');
 return plan;
}

export function createNight(day){validateDay(day);return {version:1,day,revision:0,signups:[],squads:[],selections:[],frozenAt:null,plan:emptyPlan(),appliedPlan:null,appliedRevision:null};}
export function validateNight(night){
 if(!night||night.version!==1||!Number.isSafeInteger(night.revision)||night.revision<0||!Array.isArray(night.signups)||night.signups.length>300||!Array.isArray(night.squads)||night.squads.length>50)fail('Soirée invalide.');validateDay(night.day);
 const users=new Set(),ids=new Set(),leaders=new Set(),slotIds=new Set();
 for(const p of night.signups){if(!text(p.discordId)||users.has(p.discordId)||!SQUAD_TYPES.includes(p.type)||!role(p.role)||!Number.isFinite(Date.parse(p.joinedAt))||typeof p.late!=='boolean'||p.delayed!==undefined&&typeof p.delayed!=='boolean'||p.arrivalTime!==undefined&&(typeof p.arrivalTime!=='string'||arrivalTime(p.arrivalTime)!==p.arrivalTime))fail('Inscription invalide.');users.add(p.discordId);}
 for(const q of night.squads){
  if(!text(q.id)||ids.has(q.id)||!text(q.name,40)||!SQUAD_TYPES.includes(q.type)||!text(q.leaderDiscordId)||leaders.has(q.leaderDiscordId)||!Array.isArray(q.slots)||q.slots.length<1||q.slots.length>16||!Number.isFinite(Date.parse(q.createdAt)))fail('Squad invalide.');ids.add(q.id);leaders.add(q.leaderDiscordId);
  for(const slot of q.slots){if(!text(slot.id)||slotIds.has(slot.id)||!role(slot.role))fail('Poste invalide.');slotIds.add(slot.id);}
 }
 if(night.frozenAt!==null&&!Number.isFinite(Date.parse(night.frozenAt)))fail('Verrouillage invalide.');
 if(night.publication&&(!['sending','sent','uncertain'].includes(night.publication.status)||night.publication.status==='sent'&&!text(night.publication.messageId)))fail('Publication invalide.');
 if(night.selections!==undefined&&(!Array.isArray(night.selections)||night.selections.length>300||night.selections.some(a=>!text(a.discordId)||!text(a.squadId)||!text(a.slotId))))fail('Sélections invalides.');
 validatePlan(night.plan);if(night.appliedPlan!==null)validatePlan(night.appliedPlan);
 if(night.appliedRevision!==null&&(!Number.isSafeInteger(night.appliedRevision)||night.appliedRevision<0||night.appliedRevision>night.revision))fail('Révision appliquée invalide.');
 return night;
}

export function freezeNight(night,now=new Date()){
 const next=structuredClone(night);if(!next.frozenAt&&['locked','past'].includes(nightPhase(next.day,now))){next.frozenAt=new Date(now).toISOString();next.plan=structuredClone(next.appliedPlan||emptyPlan());}return next;
}

// actor permissions are supplied by the signed Discord interaction handler,
// never by a user-selectable option. Signup identities cannot target another user.
export function changeNight(night,action,actor,now=new Date()){
 validateNight(night);if(!text(actor?.discordId))fail('Compte Discord introuvable.');
 if(parisClock(now).day!==night.day)fail('Cette soirée n’est plus ouverte aux inscriptions.');
 const next=freezeNight(night,now),locked=!!next.frozenAt,stamp=new Date(now).toISOString();
 if(locked&&!['signup','withdraw'].includes(action.type))fail('Les squads sont figées. Utilise HEXAGONE pour les modifier.');
 if(next.selections===undefined)next.selections=(next.appliedPlan?.assignments||[]).filter(a=>!a.leader).map(({discordId,squadId,slotId})=>({discordId,squadId,slotId}));
 const existing=next.signups.find(p=>p.discordId===actor.discordId),owned=next.squads.find(q=>q.leaderDiscordId===actor.discordId);
 if(action.type==='signup'){
  if(!SQUAD_TYPES.includes(action.squadType)||!role(action.role))fail('Type de squad ou rôle invalide.');
  if(!locked&&owned&&(owned.type!==action.squadType||owned.slots[0].role!==action.role))fail('Modifie ta squad pour changer le poste de son chef.');
  if(action.delayed!==undefined&&typeof action.delayed!=='boolean')fail('Disponibilité invalide.');const delayed=action.delayed??existing?.delayed??false;
  const signup={discordId:actor.discordId,type:action.squadType,role:action.role,joinedAt:existing?.joinedAt||stamp,late:locked,delayed,arrivalTime:delayed?arrivalTime(action.arrivalTime??existing?.arrivalTime??''):''};
  if(existing)Object.assign(existing,signup);else next.signups.push(signup);
 }else if(action.type==='withdraw'){
  next.signups=next.signups.filter(p=>p.discordId!==actor.discordId);
  if(!locked)next.squads=next.squads.filter(q=>q.leaderDiscordId!==actor.discordId);
 }else if(action.type==='createSquad'||action.type==='editSquad'){
  if(actor.canLead!==true)fail('Le rôle Discord Squad Lead est requis.');
  if(!text(action.name,40)||!SQUAD_TYPES.includes(action.squadType)||!role(action.leaderRole)||!Array.isArray(action.roles)||action.roles.length>15||action.roles.some(r=>!role(r)))fail('Nom, type et composition requis (16 places maximum avec le chef).');
  const q=action.type==='editSquad'?next.squads.find(q=>q.id===action.squadId):null;
  if(action.type==='editSquad'&&(!q||q.leaderDiscordId!==actor.discordId))fail('Seul le chef de cette squad peut modifier sa composition.');
  if(action.type==='createSquad'&&owned)fail('Tu as déjà ouvert une squad pour cette soirée.');
  const desired=[action.leaderRole,...action.roles],slots=desired.map((r,i)=>({id:q?.slots[i]?.role===r?q.slots[i].id:randomUUID(),role:r}));
  const values={name:action.name.trim(),type:action.squadType,slots};
  if(q)Object.assign(q,values);else{if(next.squads.length>=50)fail('50 squads maximum.');next.squads.push({id:randomUUID(),leaderDiscordId:actor.discordId,createdAt:stamp,...values});}
  const signup={discordId:actor.discordId,type:action.squadType,role:action.leaderRole,joinedAt:existing?.joinedAt||stamp,late:false,delayed:existing?.delayed===true,arrivalTime:existing?.arrivalTime||''};if(existing)Object.assign(existing,signup);else next.signups.push(signup);
 }else if(action.type==='selectPlayer'||action.type==='unselectPlayer'){
  const q=next.squads.find(q=>q.id===action.squadId);if(!q||q.leaderDiscordId!==actor.discordId||actor.canLead!==true)fail('Seul le Squad Lead de cette squad peut choisir ses joueurs.');
  const slot=q.slots.slice(1).find(t=>t.id===action.slotId);if(!slot)fail('Poste indisponible.');
  if(action.type==='unselectPlayer')next.selections=next.selections.filter(a=>a.squadId!==q.id||a.slotId!==slot.id);
  else{const p=next.signups.find(p=>p.discordId===action.discordId&&!p.late);if(!p||next.squads.some(q=>q.leaderDiscordId===p.discordId)||next.selections.some(a=>a.discordId===p.discordId||a.slotId===slot.id))fail('Ce joueur ou ce poste n’est plus disponible.');next.selections.push({discordId:p.discordId,squadId:q.id,slotId:slot.id});}
 }else if(action.type==='deleteSquad'){
  const q=next.squads.find(q=>q.id===action.squadId);if(!q||q.leaderDiscordId!==actor.discordId&&actor.staff!==true)fail('Action réservée au chef ou au staff.');next.squads=next.squads.filter(t=>t.id!==q.id);
 }else if(action.type==='freeze'){
  if(actor.staff!==true)fail('Action réservée au staff.');next.frozenAt=stamp;next.plan=structuredClone(next.appliedPlan||emptyPlan());
 }else fail('Action du bot inconnue.');
 if(!locked)next.selections=next.selections.filter(a=>next.signups.some(p=>p.discordId===a.discordId)&&next.squads.some(q=>q.id===a.squadId&&q.slots.slice(1).some(t=>t.id===a.slotId)));
 next.revision++;return validateNight(next);
}

// Only Squad Leads select players. Existing confirmed placements are migrated once.
export function allocateNight(night,{links,eligibleLeaders,occupiedTemporaryIds=new Set(),protectedSquadIds=new Set()},now=new Date()){
 validateNight(night);if(!(links instanceof Map)||!(eligibleLeaders instanceof Set)||!(occupiedTemporaryIds instanceof Set))fail('Les liaisons et droits des chefs doivent être vérifiés.');
 const linked=[...links.values()];if(linked.some(id=>!text(id))||new Set(linked).size!==linked.length)fail('Les liaisons HEXAGONE doivent être uniques.');
 if(night.frozenAt||['locked','past'].includes(nightPhase(night.day,now)))return structuredClone(night.appliedPlan||emptyPlan());
 const active=night.signups.filter(p=>!p.late).sort(chronological),registered=new Map(active.map(p=>[p.discordId,p])),assigned=new Set(),slotsUsed=new Set(),waiting=[],squads=[],assignments=[];
 const available=p=>links.has(p.discordId)&&!occupiedTemporaryIds.has(links.get(p.discordId));
 for(const q of [...night.squads].sort((a,b)=>a.createdAt.localeCompare(b.createdAt)||a.id.localeCompare(b.id))){
  if(protectedSquadIds.has(q.id))continue;
  const lead=registered.get(q.leaderDiscordId);if(!lead||!eligibleLeaders.has(q.leaderDiscordId)||!available(lead))continue;
  squads.push(structuredClone(q));const slot=q.slots[0];assignments.push({discordId:lead.discordId,playerId:links.get(lead.discordId),squadId:q.id,slotId:slot.id,role:slot.role,leader:true});assigned.add(lead.discordId);slotsUsed.add(slot.id);
 }
 const squadMap=new Map(squads.map(q=>[q.id,q]));
 for(const old of night.selections??(night.appliedPlan?.assignments||[]).filter(a=>!a.leader)){
  const p=registered.get(old.discordId),q=squadMap.get(old.squadId),slot=q?.slots.find(s=>s.id===old.slotId);
  if(!p||assigned.has(p.discordId)||!available(p)||!slot||slotsUsed.has(slot.id))continue;
  assignments.push({discordId:p.discordId,playerId:links.get(p.discordId),squadId:q.id,slotId:slot.id,role:slot.role,leader:false});assigned.add(p.discordId);slotsUsed.add(slot.id);
 }
 for(const p of active)if(!assigned.has(p.discordId))waiting.push({discordId:p.discordId,reason:!available(p)?links.has(p.discordId)?'already-temporary':'unlinked':'awaiting-selection'});
 return {squads,assignments,waiting};
}

export function reconcileNight(night,context,now=new Date()){
 const next=freezeNight(night,now);if(next.selections===undefined)next.selections=(next.appliedPlan?.assignments||[]).filter(a=>!a.leader).map(({discordId,squadId,slotId})=>({discordId,squadId,slotId}));if(!next.frozenAt){const plan=allocateNight(next,context,now);if(JSON.stringify(plan)!==JSON.stringify(next.plan)){next.plan=plan;next.revision++;}}return next;
}
export function acknowledgePlan(night,revision,now=new Date()){
 if(night.revision!==revision||night.frozenAt||nightPhase(night.day,now)!=='open')fail('Le plan a changé ou la synchronisation est fermée.');
 const next=structuredClone(night);next.appliedRevision=revision;next.appliedPlan=structuredClone(next.plan);return next;
}
