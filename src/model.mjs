import {audioSettings,validateAudio} from './audio.mjs';
import {squadAppearance,validateAppearance} from './squad-appearance.mjs';
import {profileAppearance,validateProfileAppearance} from './profile-appearance.mjs';
export const uid = () => globalThis.crypto.randomUUID();
export const MOODS = ['Vocal calme', 'Tactique', 'Chill', 'Tryhard'];
export const TYPES = ['Infanterie', 'Reconnaissance', 'Logistique', 'Appui'];
export const OPERATION_TYPES = ['Match', 'Entraînement', 'Compétition', 'Événement', 'Autre'];
export const OPERATION_PHASES = ['Préparation', 'Briefing', 'En jeu', 'Terminée'];
export const operationForSquad = (s,id) => (s.operations||[]).find(o=>o.squadIds.includes(id));
export const canManageOperation = (s,o) => s.players.find(p=>p.id===s.currentUserId)?.admin || o.createdBy===s.currentUserId;
export const deputyIds=q=>q?(Array.isArray(q.deputyIds)?q.deputyIds:q.deputyId?[q.deputyId]:[]):[];
export const isDeputy=(q,id)=>deputyIds(q).includes(id);
export const operationVoiceLink=(operation,squadId)=>operation?.voiceLinks?.find(link=>link.squadIds.includes(squadId));
export const voiceLinkInBriefing=(operation,link)=>link.squadIds.some(id=>operation.briefingSquadIds.includes(id));
export const linkedVoiceRoomBase=id=>'link-'+id;
export function pruneOperationVoiceLinks(operation){
  if(!operation.voiceLinks)return;
  const links=operation.phase==='Terminée'?[]:operation.voiceLinks.filter(link=>link.squadIds.every(id=>operation.squadIds.includes(id)));
  if(links.length)operation.voiceLinks=links;
  else delete operation.voiceLinks;
}
export function setDeputies(q,ids){q.deputyIds=[...ids];q.deputyId=q.deputyIds[0]||null;}
export const removeDeputy=(q,id)=>setDeputies(q,deputyIds(q).filter(value=>value!==id));
function releasePlayer(squad,id){
  for(const slot of squad.slots)if(slot.playerId===id)slot.playerId=null;
  removeDeputy(squad,id);
  if(squad.leaderId===id){
    squad.leaderId=deputyIds(squad)[0]||squad.slots.find(slot=>slot.playerId)?.playerId||null;
    removeDeputy(squad,squad.leaderId);
  }
}
export function upgradeState(state) {
  const s=structuredClone(state);s.operations ||= [];s.settings=audioSettings(s.settings);
  for(const p of s.players){p.squadLeader??=false;p.description ??= '';p.picture ??= '';const a=profileAppearance(p);p.banner??=a.banner;p.profileGradient??=a.gradient;p.primaryRole??=a.primaryRole;p.secondaryRole??=a.secondaryRole;}
  for(const q of s.squads||[])if(q.deputyIds===undefined)setDeputies(q,q.deputyId?[q.deputyId]:[]);
  const fixed=(s.squads||[]).filter(q=>q.formation==='fixed');
  if(fixed.length){
    const alreadyAssigned=new Set(s.squads.filter(q=>q.formation!=='fixed').flatMap(q=>q.slots.map(slot=>slot.playerId)).filter(Boolean));
    for(const q of fixed){
      for(const slot of q.slots)if(alreadyAssigned.has(slot.playerId))releasePlayer(q,slot.playerId);
      q.formation='temporary';
    }
  }
  return s;
}
const fail = message => { throw new Error(message); };
const str = (s,max=60) => typeof s === 'string' && s.trim().length > 0 && s.length <= max;
export function validateState(s) {
  if (!s || s.version !== 1 || typeof s.demo !== 'boolean' || !Array.isArray(s.players) || !Array.isArray(s.squads) || s.players.length > 300 || s.squads.length > 50) fail('Format de sauvegarde invalide.');
  const ids = new Set();
  for (const p of s.players) { if (!str(p.id,80) || ids.has(p.id) || !str(p.name,32) || typeof p.admin !== 'boolean' || typeof p.commander !== 'boolean'||p.squadLeader!==undefined&&typeof p.squadLeader!=='boolean') fail('Profil invalide.'); ids.add(p.id); }
  if (!ids.has(s.currentUserId)) fail('Profil actif introuvable.');
  for(const p of s.players){
    validateProfileAppearance(p);
    if(p.description!==undefined && (typeof p.description!=='string' || p.description.length>280))fail('Description de profil trop longue (280 caractères).');
    if(p.picture!==undefined && (typeof p.picture!=='string' || p.picture.length>400000 || (p.picture && !/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(p.picture))))fail('Photo de profil invalide.');
  }
  const assigned = new Set(), squadIds = new Set(), slotIds = new Set();
  for (const q of s.squads) {
    if (!str(q.id,80) || squadIds.has(q.id) || !str(q.name,40) || !TYPES.includes(q.type) || !MOODS.includes(q.mood) || !Array.isArray(q.slots) || q.slots.length < 1 || q.slots.length > 16) fail('Escouade invalide (1 à 16 places).');
    if(q.formation!==undefined&&q.formation!=='temporary')fail('Type de squad invalide.');
    if(q.createdBy!==undefined&&!ids.has(q.createdBy))fail('Créateur de squad introuvable.');
    squadIds.add(q.id);
    validateAppearance(q);
    for (const slot of q.slots) {
      if (!str(slot.id,80) || slotIds.has(slot.id) || !str(slot.role,32)) fail('Poste invalide.'); slotIds.add(slot.id);
      if (slot.playerId !== null) { if (!ids.has(slot.playerId) || assigned.has(slot.playerId)) fail('Un joueur ne peut occuper qu’une place dans les escouades.'); assigned.add(slot.playerId); }
    }
    if(q.awaitingLeader!==undefined&&typeof q.awaitingLeader!=='boolean')fail('Statut de commandement invalide.');
    if(q.leaderId===null){if(q.slots.some(t=>t.playerId)&&q.awaitingLeader!==true||q.deputyId!==null)fail('Une escouade occupée doit avoir un chef.');}
    else if (!ids.has(q.leaderId) || !q.slots.some(t => t.playerId === q.leaderId)) fail('Le chef doit appartenir à l’escouade.');
    if (q.deputyId !== null && (q.deputyId === q.leaderId || !q.slots.some(t => t.playerId === q.deputyId))) fail('Adjoint invalide.');
    if(q.deputyIds!==undefined&&(!Array.isArray(q.deputyIds)||q.deputyIds.length>15||new Set(q.deputyIds).size!==q.deputyIds.length||q.deputyId!==(q.deputyIds[0]||null)||q.deputyIds.some(id=>!ids.has(id)||id===q.leaderId||!q.slots.some(t=>t.playerId===id))||q.leaderId===null&&q.deputyIds.length))fail('Adjoints invalides.');
  }
  const t = s.settings;
  if(s.operations!==undefined){
    if(!Array.isArray(s.operations)||s.operations.length>50)fail('Liste des opérations invalide.');
    const opIds=new Set(),enrolled=new Set(),linkIds=new Set();
    for(const o of s.operations){
      if(!str(o.id,80)||opIds.has(o.id)||!str(o.name,60)||typeof o.description!=='string'||o.description.length>1500||!OPERATION_TYPES.includes(o.type)||!OPERATION_PHASES.includes(o.phase)||typeof o.server!=='string'||o.server.length>120||typeof o.startsAt!=='string'||!ids.has(o.createdBy)||!Array.isArray(o.squadIds)||!Array.isArray(o.briefingSquadIds))fail('Opération invalide.');
      opIds.add(o.id);
      if(o.startsAt && (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(o.startsAt)||!Number.isFinite(Date.parse(o.startsAt+'Z'))||new Date(o.startsAt+'Z').toISOString().slice(0,16)!==o.startsAt))fail('Horaire invalide.');
      for(const id of o.squadIds){if(!squadIds.has(id)||enrolled.has(id))fail('Une escouade ne peut rejoindre qu’une opération.');enrolled.add(id);}
      if(new Set(o.briefingSquadIds).size!==o.briefingSquadIds.length||o.briefingSquadIds.some(id=>!o.squadIds.includes(id))||o.phase==='Terminée'&&o.briefingSquadIds.length)fail('Composition du briefing invalide.');
      if(o.voiceLinks!==undefined){
        if(!Array.isArray(o.voiceLinks)||o.voiceLinks.length>Math.floor(o.squadIds.length/2)||o.phase==='Terminée'&&o.voiceLinks.length)fail('Liaisons vocales invalides.');
        const linkedSquads=new Set();
        for(const link of o.voiceLinks){
          if(!link||typeof link.id!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(link.id)||linkIds.has(link.id)||!Array.isArray(link.squadIds)||link.squadIds.length!==2)fail('Liaison vocale invalide.');
          linkIds.add(link.id);
          for(const id of link.squadIds){
            if(!o.squadIds.includes(id)||linkedSquads.has(id))fail('Une escouade ne peut être liée qu’à une autre escouade de la même opération.');
            linkedSquads.add(id);
          }
        }
      }
    }
  }
  validateAudio(t);
  return s;
}
export const membership = (s,id=s.currentUserId) => s.squads.find(q=>q.slots.some(slot=>slot.playerId===id));
export const belongsToSquad = (s,squadId,id=s.currentUserId) => membership(s,id)?.id===squadId;
export const canManage = (s,q) => s.players.find(p=>p.id===s.currentUserId)?.admin || q.leaderId===s.currentUserId || q.createdBy===s.currentUserId;
export const canBrief = (s,q) => q&&(q.leaderId===s.currentUserId||isDeputy(q,s.currentUserId));
export const canLinkSquadVoice=(s,q)=>!!q&&(canBrief(s,q)||s.players.some(p=>p.id===s.currentUserId&&p.admin));
export const leaderAccess = (s,id=s.currentUserId) => s.players.find(p=>p.id===id)?.commander || s.squads.some(q=>q.leaderId===id || isDeputy(q,id));
export function reduce(state, action) {
  const s = upgradeState(state), me = s.currentUserId;
  const q = s.squads.find(q=>q.id===action.squadId);
  const requireSquad = () => { if (!q) fail('Escouade introuvable.'); };
  const manage = () => { requireSquad(); if (!canManage(s,q)) fail('Action réservée au chef, au créateur ou à un admin.'); };
  const releaseFromSource = playerId => {
    const source=membership(s,playerId);
    if(source?.id!==action.sourceSquadId)fail('L’affectation du joueur a changé. Réessaie depuis la composition actuelle.');
    if(source)releasePlayer(source,playerId);
  };
  switch(action.type) {
    case 'join': {
      requireSquad();
      const slot = q.slots.find(t=>t.id===action.slotId); if (!slot || slot.playerId) fail('Cette place n’est plus disponible.');
      if(action.sourceSquadId===q.id)fail('Choisis un autre poste dans cette escouade.');
      releaseFromSource(me);
      slot.playerId=me;if(q.leaderId===null&&!q.awaitingLeader)q.leaderId=me;break;
    }
    case 'moveSlot': {
      requireSquad();if(!belongsToSquad(s,q.id))fail('Tu dois appartenir à cette escouade pour changer de poste.');
      const source=q.slots.find(t=>t.playerId===me),target=q.slots.find(t=>t.id===action.slotId);
      if(!target||target.playerId)fail('Cette place n’est plus disponible.');
      source.playerId=null;target.playerId=me;break;
    }
    case 'leave': {
      requireSquad();
      if(belongsToSquad(s,q.id))releasePlayer(q,me);
      break;
    }
    case 'create': {
      const join=action.join!==false;
      if(join)releaseFromSource(me);
      validateAppearance(action);
      s.squads.push({id:uid(),name:action.name.trim(),formation:'temporary',createdBy:me,type:action.kind,mood:action.mood,...squadAppearance(action),leaderId:join?me:null,deputyId:null,deputyIds:[],slots:[{id:uid(),role:action.role.trim(),playerId:join?me:null},...action.roles.map(role=>({id:uid(),role:role.trim(),playerId:null}))]}); break;
    }
    case 'edit': {
      manage(); q.name=action.name.trim(); q.type=action.kind; q.mood=action.mood;
      validateAppearance(action);if(action.icon!==undefined)q.icon=action.icon;if(action.color!==undefined)q.color=action.color;
      if(action.slots) {
        const occupied=q.slots.filter(t=>t.playerId);
        if(occupied.some(t=>!action.slots.some(n=>n.id===t.id && n.playerId===t.playerId))) fail('Impossible de supprimer une place occupée.');
        q.slots=action.slots;
      } break;
    }
    case 'assign': {
      manage(); const slot=q.slots.find(t=>t.id===action.slotId); if(!slot || slot.playerId) fail('Place indisponible.');
      if(!s.players.some(p=>p.id===action.playerId) || membership(s,action.playerId)) fail('Joueur indisponible.'); slot.playerId=action.playerId;if(q.leaderId===null&&!q.awaitingLeader)q.leaderId=action.playerId;break;
    }
    case 'transferPlayer': {
      if(!s.players.find(p=>p.id===me)?.admin)fail('Action réservée aux admins.');
      requireSquad();
      if(!action.sourceSquadId||action.sourceSquadId===q.id||!s.players.some(p=>p.id===action.playerId))fail('Choisis un joueur d’une autre escouade.');
      const slot=q.slots.find(t=>t.id===action.slotId);if(!slot||slot.playerId)fail('Place indisponible.');
      releaseFromSource(action.playerId);
      slot.playerId=action.playerId;if(q.leaderId===null&&!q.awaitingLeader)q.leaderId=action.playerId;break;
    }
    case 'remove': {
      manage(); if(q.leaderId===action.playerId){if(q.slots.some(t=>t.playerId&&t.playerId!==action.playerId))fail('Transfère d’abord le commandement.');q.leaderId=null;}
      q.slots.forEach(t=>{if(t.playerId===action.playerId)t.playerId=null;}); removeDeputy(q,action.playerId); break;
    }
    case 'leader': { manage(); if(!q.slots.some(t=>t.playerId===action.playerId)) fail('Le chef doit être membre.'); q.leaderId=action.playerId; removeDeputy(q,action.playerId); break; }
    case 'deputy': { manage();if(action.enabled!==undefined&&typeof action.enabled!=='boolean')fail('Adjoint invalide.');if(action.playerId===null){removeDeputy(q,q.deputyId);}else if(action.enabled===false){removeDeputy(q,action.playerId);}else if(!isDeputy(q,action.playerId))setDeputies(q,[...deputyIds(q),action.playerId]);break; }
    case 'delete': { manage();s.squads=s.squads.filter(t=>t.id!==q.id);for(const o of s.operations){o.squadIds=o.squadIds.filter(id=>id!==q.id);o.briefingSquadIds=o.briefingSquadIds.filter(id=>id!==q.id);} break; }
    case 'profile': { const p=s.players.find(p=>p.id===me);p.name=action.name.trim();if(action.description!==undefined)p.description=action.description.trim();if(action.picture!==undefined)p.picture=action.picture;for(const key of ['banner','profileGradient','primaryRole','secondaryRole'])if(action[key]!==undefined)p[key]=structuredClone(action[key]);break; }
    case 'operationCreate': {
      if(!leaderAccess(s)&&!s.players.find(p=>p.id===me).admin)fail('La création d’une opération est réservée aux leaders, au commandement et aux admins.');
      const mine=membership(s),id=uid();
      const selected=action.squadIds===undefined?(mine?.leaderId===me&&!operationForSquad(s,mine.id)?[mine.id]:[]):action.squadIds;
      if(!Array.isArray(selected)||selected.length>s.squads.length||new Set(selected).size!==selected.length||selected.some(id=>!s.squads.some(q=>q.id===id)))fail('Sélection d’escouades invalide.');
      if(!s.players.find(p=>p.id===me).admin&&selected.some(id=>s.squads.find(q=>q.id===id)?.leaderId!==me))fail('Seul un admin peut inscrire les autres escouades.');
      for(const o of s.operations){o.squadIds=o.squadIds.filter(id=>!selected.includes(id));o.briefingSquadIds=o.briefingSquadIds.filter(id=>!selected.includes(id));}
      s.operations.push({id,name:action.name.trim(),description:action.description.trim(),type:action.kind,server:action.server.trim(),startsAt:action.startsAt,phase:'Préparation',createdBy:me,squadIds:[...selected],briefingSquadIds:[]});break;
    }
    case 'operationEdit':case 'operationDelete': {
      const o=s.operations.find(o=>o.id===action.operationId);if(!o)fail('Opération introuvable.');
      if(!canManageOperation(s,o))fail('Action réservée à l’organisateur ou à un admin.');
      if(action.type==='operationDelete'){s.operations=s.operations.filter(t=>t.id!==o.id);break;}
      Object.assign(o,{name:action.name.trim(),description:action.description.trim(),type:action.kind,server:action.server.trim(),startsAt:action.startsAt,phase:action.phase});if(o.phase==='Terminée')o.briefingSquadIds=[];break;
    }
    case 'operationAssign': {
      if(!s.players.find(p=>p.id===me)?.admin)fail('Action réservée aux admins.');requireSquad();
      const target=action.operationId===null?null:s.operations.find(o=>o.id===action.operationId);if(action.operationId!==null&&!target)fail('Opération introuvable.');if(target?.phase==='Terminée')fail('Cette opération est terminée.');
      for(const o of s.operations){o.squadIds=o.squadIds.filter(id=>id!==q.id);o.briefingSquadIds=o.briefingSquadIds.filter(id=>id!==q.id);}if(target)target.squadIds.push(q.id);break;
    }
    case 'linkSquadVoice':case 'unlinkSquadVoice': {
      requireSquad();
      if(!canLinkSquadVoice(s,q))fail('Action réservée au chef, aux adjoints ou à un admin.');
      const operation=operationForSquad(s,q.id);
      if(!operation||operation.phase==='Terminée'||operation.id!==action.operationId)fail('Cette escouade doit être dans une opération active.');
      const existing=operationVoiceLink(operation,q.id);
      if(action.type==='unlinkSquadVoice'){
        if(!existing||existing.id!==action.linkId)fail('La liaison a changé. Réessaie depuis le vocal actuel.');
        operation.voiceLinks=operation.voiceLinks.filter(link=>link.id!==existing.id);
        break;
      }
      const target=action.targetSquadId;
      if(target===q.id||!operation.squadIds.includes(target))fail('Choisis une autre escouade de la même opération.');
      if(existing||operationVoiceLink(operation,target))fail('Une de ces escouades est déjà liée à un autre vocal.');
      (operation.voiceLinks??=[]).push({id:uid(),squadIds:[q.id,target]});
      break;
    }
    case 'operationJoin':case 'operationLeave':case 'briefingJoin':case 'briefingLeave': {
      const o=s.operations.find(o=>o.id===action.operationId);if(!o)fail('Opération introuvable.');requireSquad();
      if(action.type.startsWith('briefing')?!canBrief(s,q):q.leaderId!==me)fail('Seul le chef, ou son adjoint pour le briefing, peut agir pour cette escouade.');
      if(action.type==='operationJoin'){
        if(o.phase==='Terminée')fail('Cette opération est terminée.');
        if(operationForSquad(s,q.id))fail('Quitte d’abord l’opération actuelle de ton escouade.');o.squadIds.push(q.id);
      }else if(action.type==='operationLeave'){
        o.squadIds=o.squadIds.filter(id=>id!==q.id);o.briefingSquadIds=o.briefingSquadIds.filter(id=>id!==q.id);
      }else{
        if(!o.squadIds.includes(q.id))fail('Inscris d’abord ton escouade à cette opération.');
        if(action.type==='briefingJoin'){if(o.phase==='Terminée')fail('Cette opération est terminée.');if(!o.briefingSquadIds.includes(q.id))o.briefingSquadIds.push(q.id);}
        else o.briefingSquadIds=o.briefingSquadIds.filter(id=>id!==q.id);
      }break;
    }
    case 'settings': { s.settings={...s.settings,...action.values}; break; }
    case 'addPlayer': {
      if(!s.players.find(p=>p.id===me).admin) fail('Action réservée aux admins.');
      if(s.players.some(p=>p.name.toLowerCase()===action.name.trim().toLowerCase())) fail('Ce pseudo existe déjà.');
      s.players.push({id:uid(),name:action.name.trim(),admin:false,commander:false}); break;
    }
    case 'rights': {
      if(!s.players.find(p=>p.id===me).admin) fail('Action réservée aux admins.');
      const p=s.players.find(p=>p.id===action.playerId); if(!p)fail('Joueur introuvable.');
      if(p.id===me && !action.admin) fail('Conserve ton accès admin pour gérer cette version locale.');
      p.admin=!!action.admin;p.commander=!!action.commander;if(action.squadLeader!==undefined)p.squadLeader=!!action.squadLeader;break;
    }
    case 'deletePlayer': {
      if(!s.players.find(p=>p.id===me)?.admin)fail('Action réservée aux admins.');
      const target=s.players.find(p=>p.id===action.playerId);if(!target)fail('Joueur introuvable.');if(target.id===me)fail('Tu ne peux pas supprimer ton propre compte.');
      for(const squad of s.squads){if(squad.createdBy===target.id)squad.createdBy=me;releasePlayer(squad,target.id);}
      for(const operation of s.operations)if(operation.createdBy===target.id)operation.createdBy=me;
      s.players=s.players.filter(p=>p.id!==target.id);break;
    }
    case 'clearSquads': {
      if(!s.players.find(p=>p.id===me)?.admin)fail('Action réservée aux admins.');s.squads=[];for(const operation of s.operations){operation.squadIds=[];operation.briefingSquadIds=[];}break;
    }
    case 'clean': { const p=s.players.find(p=>p.id===me); s.players=[p];s.squads=[];s.operations=[];s.demo=false;break; }
    default: fail('Action inconnue.');
  }
  for(const operation of s.operations)pruneOperationVoiceLinks(operation);
  validateState(s); return s;
}
