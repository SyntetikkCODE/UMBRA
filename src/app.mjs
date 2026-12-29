import {radioPanel,radioTargetsHTML} from './radio-panel.mjs';
import {searchSettings,settingsGroups,settingsTabs} from './settings-navigation.mjs';
import {captureGamepad} from './gamepad-keys.mjs';
import {migratePreferences} from './legacy-preferences.mjs';
import {squadGroups,channelGroup,GroupPreferences} from './squad-groups.mjs';
import {squadIcons} from '../assets/squad-icons.mjs';
import {searchKey,searchPlayers} from './player-search.mjs';
import {defaultAvatar} from './default-avatar.mjs';
import {briefingAccess,primaryVoicePeople} from './briefing-rail.mjs';
import {receptionSnapshot,diagnosticReport} from './reception-diagnostics.mjs';
import {voiceIndicator} from './voice-state.mjs';
import {VoiceClient} from './voice-client.mjs';
import {patchHTML,setText,animateReorder} from './dom-patch.mjs';
import {ChannelDrag} from './channel-drag.mjs';
import {VoiceOrder} from './voice-order.mjs';
import {VoiceMenu} from './voice-menu.mjs';
import {SquadDrag} from './squad-drag.mjs';
import {PlanningView} from './planning-view.mjs';
import {audioDeviceOptions,microphoneGraph,captureOptions} from './audio.mjs';
import {captureMicrophone} from './audio-devices.mjs';
import {splitOutputGain} from './output-gain.mjs';
import {receivedAudioGraph} from './participant-volumes.mjs';
import {voiceOverlayState} from './overlay-state.mjs';
import { rmsLevel, createVoiceGate, thresholdAmplitude, meterPercent, updateMicMeter } from './activity.mjs';
import { PREDEFINED_ROLES, CUSTOM_ROLE, roleChoice, roleLabel } from './roles.mjs';
import {memberGroups,MembersPreferences} from './members-panel.mjs';
import {ScrollPositions,readScroll,restoreScroll} from './scroll-position.mjs';
import {ChannelsView} from './channels-view.mjs';
import {MessageMenu} from './message-menu.mjs';
import {EMOJIS} from './message-format.mjs';
import {ChannelMenu} from './channel-menu.mjs';
import {PlayerMenu} from './player-menu.mjs';
import {PROFILE_ROLES,profileAppearance,profileBackground,primaryRoleIcon} from './profile-appearance.mjs';
import {roleIcons} from '../assets/role-icons.mjs';
import {captureKey,captureMouse,validateKeys} from './shortcut-keys.mjs';
import {SQUAD_ICONS,SQUAD_COLORS,squadAppearance} from './squad-appearance.mjs';
import { icons } from '../assets/icons.mjs';
import {SquadTemplates} from './squad-templates.mjs';
import {SHORTCUT_ACTIONS,validateBindings} from './custom-shortcuts.mjs';
import {diagnosticChecks} from './voice-diagnostics.mjs';
import {videoRoomPanel,updateVideoRoom,closeVideoMenu} from './video-room.mjs';
import {mediaIcons} from './media-icons.mjs';
import {releaseNotesHtml} from './release-notes.mjs';
import {StartupNotices} from './startup-notices.mjs';
import {SCREEN_QUALITIES} from './screen-quality.mjs';
import { deputyIds, isDeputy, reduce, membership, belongsToSquad, canManage, canBrief, leaderAccess, validateState, uid, TYPES, MOODS, OPERATION_TYPES, OPERATION_PHASES, operationForSquad, canManageOperation, canLinkSquadVoice, operationVoiceLink, voiceLinkInBriefing } from './model.mjs';
migratePreferences(localStorage);
const $ = s => document.querySelector(s);
const escape = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon = name => mediaIcons[name] || icons[name] || icons.squad;
const squadIcon = id => squadIcons[id] || icon(id);
const squadRank = (id,q=membership(state,id)) => q?.leaderId===id?`<span class="member-chief squad-rank" title="Chef d’escouade" aria-label="Chef d’escouade">${icon('crown')}</span>`:isDeputy(q,id)?`<span class="member-deputy squad-rank" title="Adjoint" aria-label="Adjoint">${squadIcons.deputy}</span>`:'';
const brand = '<img class="brand-mark" src="assets/hexagone-logo.png" alt="" width="48" height="48">';
const avatar = p => `<span class="avatar">${p.picture?`<img src="${escape(p.picture)}" alt="" loading="lazy">`:defaultAvatar(p.id)}</span>`;
const gradeNames=p=>[p.admin?'Admin':'',p.squadLeader?'Squad leader':'',p.commander?'Commandant':''].filter(Boolean);
const displayName=p=>`${primaryRoleIcon(p)}<span class="player-name">${escape(p?.name||'Ancien membre')}</span>`;
const speaking = (id,media=true) => `${media?`<span class="player-media-badges" data-live-player="${escape(id)}"></span>`:''}<span class="speech-ring" data-speaker="${escape(id)}" data-player="${escape(id)}" title="${shared?'Activité vocale transmise à la team':id===state?.currentUserId?'Indicateur du microphone local':'Activité vocale disponible avec le serveur partagé'}" aria-label="Activité vocale"><span class="speech-picture" aria-hidden="true">${player(id)?.picture?`<img src="${escape(player(id).picture)}" alt="" loading="lazy">`:defaultAvatar(id)}</span><span class="voice-mute-badge" aria-hidden="true"></span></span>`;
let shared=false,serverAddress='',networkOnline=false,voiceUsers=[],onlineIds=[],remoteSpeaking=new Map(),remoteVoiceStates=new Map();
export const voice=new VoiceClient(window.desktop,()=>updateVoiceUI());
const templates=new SquadTemplates();
const scrollPositions=new ScrollPositions();
const membersPreferences=new MembersPreferences(()=>serverAddress+'|'+state?.currentUserId);
let memberPanelQuery='',memberPanelFilter='all';
const operationDetails=new Map(),expandedRosters=new Set(),searchCollapsed=new Set();
const detailsKey=id=>serverAddress+'|'+state.currentUserId+'|'+id;
let textRailCollapsed=localStorage.getItem('hex-text-rail-collapsed')==='yes';
const viewScrollKey=()=>[serverAddress,state.currentUserId,page,page==='operations'?roomMode==='text'?'text:'+channelsView.selected:'voice':page==='detail'?selected:page==='mine'?mySquad()?.id:page==='settings'?settingsTab:''].join('|');
let cameraDevices=[],cameraPreview=null,lastMicLevelDb=null,cameraPreviewGeneration=0,cameraPreviewStarting=false;
let appVersion='0.26.0', updateState={phase:'portable',startup:false};
let settingsTab='voice',settingsQuery='';
let receptionResult=null,receptionScope=null,receptionBusy=false;
let overlayInfo={settings:{enabled:false,corner:'top-left',displayId:null},displays:[]},lastOverlayPayload='',micMonitorGraph=null;
let lastOverlayProfileState=null,lastOverlayProfileIds='',lastOverlayProfiles='';
let channelExperiment=localStorage.getItem('hex-channel-experiment')!=='off',roomMode='voice',gatePreview=null,railWasVisible=false;
const channelsView=new ChannelsView(window.desktop,()=>refreshChannelsUI(),error=>toast(friendlyError(error),true),message=>chatPing(message),()=>page==='operations'&&roomMode==='text');
const planningView=new PlanningView(window.desktop,()=>patchHTML($('.planning-page'),planningView.content(shared,icon)),error=>friendlyError(error));
let requestedPlanning=null;
function openRequestedPlanning(){
 if(!requestedPlanning||!state||$('#tour'))return false;
 const {week}=requestedPlanning;requestedPlanning=null;
 nav('planning',week);
 return true;
}
async function receivePlanningLink(){
 const link=await window.desktop.pendingPlanning();
 if(link){requestedPlanning=link;openRequestedPlanning();}
}
const channelMenu=new ChannelMenu({beforeOpen:()=>{voiceMenu.close();playerMenu.close();messageMenu.close();},channels:()=>channelsView.channels,key:()=>serverAddress+'|'+state?.currentUserId,changed:()=>refreshChannelsUI(),open:id=>openTextChannel(id),edit:id=>editTextChannel(id),duplicate:id=>duplicateTextChannel(id),delete:id=>deleteTextChannel(id),error:e=>toast(friendlyError(e),true)});
const playerMenu=new PlayerMenu({player:id=>state?.players.find(p=>p.id===id),self:()=>state?.currentUserId,getVolume:id=>voice.participantVolume(id),setVolume:(id,value)=>voice.setParticipantVolume(id,value),canRepair:id=>voice.canRepairParticipant(id),repair:async id=>{await voice.repairParticipant(id);toast('Écoute relancée pour '+(player(id)?.name||'ce joueur')+'.');},profile:id=>viewProfile(id),beforeOpen:()=>{voiceMenu.close();channelMenu.close();messageMenu.close();},error:e=>toast(friendlyError(e),true)});
const messageMenu=new MessageMenu({message:id=>channelsView.messages.find(m=>m.id===id),admin:()=>!!state&&me().admin,canWrite:()=>!!channelsView.channels.find(c=>c.id===channelsView.selected)?.canWrite&&!channelsView.sending,beforeOpen:()=>{voiceMenu.close();channelMenu.close();playerMenu.close();},reply:id=>channelsView.replyTo(id),react:id=>reactionDialog(id),copy:async id=>{const m=channelsView.messages.find(m=>m.id===id);if(m){await window.desktop.copyText(m.text);toast('Texte copié.');}},pin:id=>channelsView.pin(id),delete:id=>deleteMessage(id),error:e=>toast(friendlyError(e),true)});
const groupPreferences=new GroupPreferences(()=>serverAddress+'|'+state?.currentUserId);
const voiceOrder=new VoiceOrder(()=>serverAddress+'|'+state?.currentUserId);
const voiceMenu=new VoiceMenu({squad:id=>state?.squads.find(q=>q.id===id),canEdit:q=>canManage(state,q),canAssign:q=>me().admin&&(operationForSquad(state,q.id)||state.operations.some(o=>o.phase!=='Terminée')),assign:id=>squadOperationForm(squad(id)),voiceLinkAction,link:linkSquadVoiceForm,unlink:unlinkSquadVoice,beforeOpen:()=>{channelMenu.close();playerMenu.close();messageMenu.close();},open:id=>{selected=id;roomMode='voice';nav('detail');},edit:id=>{const q=squad(id);if(q&&canManage(state,q))squadForm(q);},error:e=>toast(friendlyError(e),true)});
new SquadDrag({admin:()=>!!state&&me().admin,group:id=>operationForSquad(state,id)?.id||null,reorderGroup:id=>channelGroup(state,{scope:'squad',squadId:id}),reorder:(id,target,after)=>{const top=$('#channel-rail')?.scrollTop||0;const rail=$('#channel-rail');animateReorder(rail,()=>{voiceOrder.move(state.squads,id,target,after);refreshChannelsUI();if(rail)rail.scrollTop=top;});},assign:assignSquadOperation,hasVacancy:id=>squad(id)?.slots.some(slot=>!slot.playerId),transfer:dropSquadPlayer,error:e=>toast(friendlyError(e),true)});
new ChannelDrag({group:id=>channelGroup(state,channelsView.channels.find(c=>c.id===id)),pinned:id=>channelMenu.isPinned(id),reorder:(id,target,after)=>{const rail=$('#channel-rail'),top=rail?.scrollTop||0;animateReorder(rail,()=>{channelMenu.move(id,target,after);if(rail)rail.scrollTop=top;});},error:e=>toast(friendlyError(e),true)});
let membersQuery='';
let state=null, page='operations', selected=null, query='', filter='all', toastTimer, loadError=null;
let stream=null, audioContext=null, frameId=null, micDevices=[], outputDevices=[], deviceLoading=false, micGraph=null, micMonitor=null, saving=false, micStarting=false, micMode=null;
const me=()=>state.players.find(p=>p.id===state.currentUserId);
const mySquad=()=>membership(state);
const player=id=>state.players.find(p=>p.id===id);
const squad=id=>state.squads.find(q=>q.id===id);
const button=(label,action,extra='',cls='')=>`<button type="button" class="btn ${cls}" data-action="${action}" ${extra}>${label}</button>`;
function toast(message,error=false){ const el=$('#toast');el.textContent=message;el.className='show'+(error?' error':'');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.className='',4500); }
const friendlyError = error => error?.message?.replace(/^Error invoking remote method '[^']+': (Error: )?/, '').trim()||'Une erreur est survenue. Réessaie.';
async function persist(next){ return window.desktop.replace(next); }
let settingsQueue=Promise.resolve();
function chatAccessKey(s){
 const current=s.players.find(p=>p.id===s.currentUserId);
 return JSON.stringify([!!current?.admin,!!current?.commander,current?.admin?s.squads.map(q=>q.id):membership(s)?.id]);
}
function dispatch(action,message){if(action.type!=='settings')return applyAction(action,message);const task=settingsQueue.catch(()=>{}).then(()=>applyAction(action,message));settingsQueue=task;return task;}
async function applyAction(action,message){
  if(saving)throw new Error('Sauvegarde en cours. Réessaie dans un instant.');
  saving=true;
  try{
   const next=await window.desktop.action(action);
   const refreshChat=channelExperiment&&shared&&chatAccessKey(state)!==chatAccessKey(next);
   state=next;
   voice.setRadioSquads(state.squads);
   if(voice.enabled)voice.sync(state.settings).then(()=>{voice.networkDown=false;voice.applyTransmit();}).catch(e=>{voice.error=friendlyError(e);updateVoiceUI();});
   if(action.type==='profile')localStorage.setItem('hex-last-name',me().name);
   if(action.type==='settings'&&page==='settings'){syncSettingsControls();updateVoiceUI();}else render();
   if(refreshChat)void channelsView.refresh(state);
   if(message)toast(message);
  }finally{saving=false;}
}
function nav(target,planningWeek){stopCameraPreview();if(target==='players'){if(!me().admin)return;settingsTab='members';target='settings';}if(micMode!=='activity')stopMic();page=target;render();if(target==='settings'&&['voice','video'].includes(settingsTab))refreshAudioDevices();if(target==='planning'&&shared)void planningView.refresh(planningWeek);}
function titlebar(){return `<header class="titlebar"><span class="titlebar-label">HEXAGONE</span><div class="window-controls"><button data-action="minimize" aria-label="Réduire">${icon('min')}</button><button data-action="maximize" aria-label="Agrandir">${icon('max')}</button><button data-action="close" aria-label="Fermer l’application">${icon('close')}</button></div></header>`;}
let deferredVideoRender=false,deferredPageRender=false,renderedViewKey=null;
function render(){
  if(!state)return;voice.setRadioSquads(state.squads);if(modal.open){deferredPageRender=true;return;}deferredPageRender=false;
  if(document.fullscreenElement?.matches('.video-tile')){deferredVideoRender=true;updateVoiceUI();return;}
  closeVideoMenu();
  if(page==='players'){page='settings';settingsTab=me().admin?'members':'voice';}if(settingsTab==='members'&&!me().admin)settingsTab='voice';
  scrollPositions.capture(document);
  if(renderedViewKey!==viewScrollKey()){channelMenu.close();voiceMenu.close();playerMenu.close();messageMenu.close();}else{channelMenu.reconcile();playerMenu.reconcile();messageMenu.reconcile();}renderedViewKey=viewScrollKey();voice.setVolumeScope(serverAddress+'|'+state.currentUserId);templates.load(serverAddress+'|'+state.currentUserId);
  if(gateDrag)cancelGateDrag();
  const mine=mySquad();
  channelsView.saveFocus();const showRail=channelExperiment&&shared,railEnter=showRail&&!railWasVisible;railWasVisible=showRail;document.body.classList.toggle('channel-layout',showRail);
  const titles={media:'Partage & vidéo',operations:'Escouades',mine:'Mon escouade',command:'Radio',planning:'Planning',players:'Membres',settings:'Réglages',detail:'Escouade'};
  patchHTML($('#app'),`${titlebar()}<div class="shell"><aside class="sidebar"><div class="brand">${brand}<div><div class="brand-name">HEXAGONE</div><div class="brand-sub">WARDOGS COMPANION</div></div></div>
  <nav class="primary-nav" aria-label="Navigation principale">${[['operations','grid','Escouades'],['mine','squad','Mon escouade'],['command','radio','Radio'],['planning','calendar','Planning']].filter(([id])=>id!=='players'||me().admin).map(([id,ic,label])=>`<button class="nav-item ${page===id || (id==='operations'&&page==='detail')?'active':''}" data-nav="${id}" title="${label}">${icon(ic)}<span>${id==='command'?'Radio':id==='mine'?'Ma squad':label}</span></button>`).join('')}</nav>${showRail?`<div class="channel-rail ${railEnter?'rail-enter':''}" id="channel-rail" data-scroll-anchor-attribute="data-scroll-anchor" data-scroll-key="${escape(serverAddress+'|'+state.currentUserId+'|rail')}">${channelRail()}</div>`:''}
  <div class="side-bottom">${shared?voiceSidebar():`<div class="local-micbar"><button data-action="activity" class="mic-activity-toggle" title="Détection locale uniquement, aucun son transmis">${icon('mic')}<span>${micMode==='activity'?'Micro local actif':'Activer le micro local'}</span>${speaking(state.currentUserId)}</button></div>`}<div class="sidebar-account"><button class="profile" data-action="profile" title="Personnaliser mon profil">${avatar(me())}<span><strong>${displayName(me())}</strong><small title="${escape(gradeNames(me()).join(' · ')||'Membre')}">${escape(gradeNames(me()).join(' · ')||'Membre')}</small></span></button><div class="sidebar-utilities"><button data-action="tutorial" aria-label="Guide rapide" title="Guide rapide">${icon('info')}</button><button class="${page==='settings'?'active':''}" data-nav="settings" aria-label="Réglages" title="Réglages">${icon('settings')}</button></div></div></div></aside>
  <section class="workspace"><header class="topbar"><div class="breadcrumbs">${page==='operations'&&channelExperiment&&roomMode==='text'?'Salons textuels':titles[page]}</div><div class="top-info"><span class="top-update-slot" data-top-update></span><span class="offline-dot"></span><span data-top-voice-status>${shared?'Serveur de la team':'Mode hors ligne'}</span><span class="build-label">HEXAGONE</span><button class="members-toggle" data-action="toggleMembers" aria-label="Afficher les membres" title="Membres de la team" aria-expanded="${membersPreferences.read().open}" aria-controls="members-panel">${icon('users')}</button></div></header><div class="workspace-body ${membersPreferences.read().open?'members-open':''}"><main class="content-scroll" data-scroll-key="${escape(viewScrollKey())}">${page==='media'?videoRoomPanel():page==='operations'?channelExperiment&&roomMode==='text'?textPage():operations():page==='mine'?mine?detail(mine):emptyMine():page==='detail'?squad(selected)?detail(squad(selected)):emptyMine():page==='command'?communicationPage():page==='planning'?'<section class="page planning-page">'+planningView.content(shared,icon)+'</section>':settings()}<footer class="footer"><span>HEXAGONE · ${escape(appVersion)}</span><span>${shared?'Synchronisé avec la team':'Enregistré sur ce PC'}</span></footer></main><aside id="members-panel" class="members-panel" aria-label="Membres de la team" aria-hidden="${!membersPreferences.read().open}" ${membersPreferences.read().open?'':'inert'} data-scroll-key="${escape(serverAddress+'|'+state.currentUserId+'|members')}" data-scroll-anchor-attribute="data-member-anchor">${$('#members-panel')?.innerHTML||''}</aside></div></section></div>`);
 updateVoiceUI();updateTopButton();channelsView.mount();scrollPositions.restore(document);
}

function toggleMembersPanel(){
 const log=$('#chat-messages'),position=log&&readScroll(log,{followBottom:true,anchorAttribute:'data-message'});
 const open=membersPreferences.toggle();
 updateVoiceUI();
 if(log?.isConnected)restoreScroll(log,position);
 if(open)$('#member-panel-search')?.focus({preventScroll:true});
 else $('.members-toggle')?.focus({preventScroll:true});
}
const memberStatusLabels={online:'En ligne',offline:'Hors ligne',unknown:'Présence indisponible'};
function updateMembersPanel(){
 const panel=$('#members-panel');if(!state||!panel)return;
 const prefs=membersPreferences.read(),toggle=$('.members-toggle');
 panel.parentElement.classList.toggle('members-open',prefs.open);
 panel.inert=!prefs.open;panel.setAttribute('aria-hidden',String(!prefs.open));
 toggle?.setAttribute('aria-expanded',String(prefs.open));
 toggle?.setAttribute('aria-label',prefs.open?'Masquer les membres':'Afficher les membres');
 if(!prefs.open)return;
 if(!panel.querySelector('#member-panel-search')){
  patchHTML(panel,`<header class="members-panel-heading">
   <div class="members-panel-title"><h2>Membres</h2><button class="members-close" type="button" data-action="toggleMembers" aria-label="Fermer les membres">${icon('close')}</button></div>
   <label class="search members-panel-search">${icon('search')}<input id="member-panel-search" type="search" autocomplete="off" aria-label="Rechercher dans les membres" placeholder="Rechercher un membre" value="${escape(memberPanelQuery)}"></label>
   <div class="members-filters" role="group" aria-label="Filtrer les membres">
    ${[['all','Tous'],['online','En ligne'],['voice','En vocal']].map(([value,label])=>`<button type="button" data-action="memberPanelFilter" data-filter="${value}" aria-pressed="false">${label}</button>`).join('')}
   </div>
  </header><div class="members-list"></div>`);
 }
 const refs=[state.players,state.squads,onlineIds,voiceUsers,networkOnline,state.currentUserId,memberPanelQuery,memberPanelFilter];
 const list=panel.querySelector('.members-list');
 const sameFilter=panel._memberRefs?.at(-1)===memberPanelFilter&&panel._memberRefs?.at(-2)===memberPanelQuery;
 if(list.firstElementChild&&panel._memberRefs?.every((v,i)=>v===refs[i]))return;
 panel._memberRefs=refs;
 for(const btn of panel.querySelectorAll('[data-filter]'))btn.setAttribute('aria-pressed',String(btn.dataset.filter===memberPanelFilter));
 const channels=new Map((networkOnline?voiceUsers:[]).map(v=>[v.id,v.channels.find(c=>c.kind==='primary')?.label]).filter(([,label])=>!!label));
 const term=searchKey(memberPanelQuery);
 const matches=state.players.filter(p=>(!term||searchKey(p.name).includes(term))&&(memberPanelFilter!=='voice'||channels.has(p.id)));
 const sections=memberGroups(matches,{onlineIds,selfId:state.currentUserId,shared,connected:networkOnline}).filter(group=>memberPanelFilter!=='online'||group.status==='online');
 const row=(p,status)=>{
  const channel=channels.get(p.id),subtitle=channel||p.description||'';
  return `<button type="button" class="members-row" data-action="viewProfile" data-player="${escape(p.id)}" data-member-anchor="${escape(p.id)}" data-presence="${status}" title="${escape(p.name+' · '+memberStatusLabels[status]+(channel?' · '+channel:''))}">
   <span class="members-portrait">${speaking(p.id,false)}<i class="members-presence" aria-hidden="true"></i></span>
   <span class="members-row-info"><span class="members-row-name">${displayName(p)}${squadRank(p.id)}</span>
    ${subtitle?`<small ${channel?'class="members-in-voice"':''}>${channel?icon('headset'):''}${escape(subtitle)}</small>`:''}</span>
  </button>`;
 };
 const position=sameFilter?readScroll(panel,{anchorAttribute:'data-member-anchor'}):null;
 patchHTML(list,sections.map(section=>`<section class="members-status-group" data-dom-key="members:${section.status}">
  <h3 class="members-status">${memberStatusLabels[section.status]} <small>${section.count}</small></h3>
  ${section.groups.map(g=>{
   const key=section.status+':'+g.id;
   return `<details class="members-grade" data-member-grade="${key}" data-dom-key="grade:${key}" ${prefs.collapsed.includes(key)?'':'open'}>
    <summary>${g.label}<span>${g.players.length}</span></summary><div>${g.players.map(p=>row(p,section.status)).join('')}</div>
   </details>`;
  }).join('')}
 </section>`).join('')||'<p class="members-empty" role="status">Aucun membre trouvé.</p>');
 if(position)restoreScroll(panel,position);else panel.scrollTop=0;
}
document.addEventListener('toggle',event=>{const group=event.target;if(!group.matches?.('[data-member-grade]')||!state)return;membersPreferences.collapse(group.dataset.memberGrade,!group.open);},true);

function experimentPanel(){return `<section class="panel"><div class="panel-heading">Interface des salons · essai</div><div class="panel-body"><label class="check"><input id="channel-experiment" type="checkbox" ${channelExperiment?'checked':''}>Activer la présentation des salons</label><p class="settings-note">Les escouades et salons se placent sur le côté quand tu rejoins une squad. Désactive cette option pour retrouver le tableau classique. Les messages et les escouades sont conservés.</p></div></section>`;}
function squadVoiceTarget(id){
 const own=mySquad(),operation=operationForSquad(state,id),link=operationVoiceLink(operation,id);
 if(link&&link.squadIds.includes(own?.id)&&!voiceLinkInBriefing(operation,link))return own.id;
 return me().admin||own?.id===id?id:null;
}
function railSquads(squads,operation,row){
 const seen=new Set();
 return squads.map(q=>{
  const link=operationVoiceLink(operation,q.id);
  if(!link)return row(q);
  if(seen.has(link.id))return '';
  seen.add(link.id);
  const linked=squads.filter(other=>link.squadIds.includes(other.id)),paused=voiceLinkInBriefing(operation,link);
  return `<div class="rail-voice-link ${paused?'is-paused':''}" data-dom-key="voice-link:${escape(link.id)}" data-voice-link="${escape(link.id)}" role="group" aria-label="${escape(linked.map(other=>other.name).join(' + '))}">
   <div class="rail-voice-link-title">${icon('link')}Team Linked${paused?' · En pause (briefing)':''}</div>${linked.map(row).join('')}</div>`;
 }).join('');
}
function channelRail(){
 const current=voice.rooms.get('primary')?.channel,ordered=voiceOrder.ordered(state.squads),texts=channelMenu.ordered(channelsView.channels.filter(c=>!c.id.startsWith('squad:')));
 const row=q=>`<button class="rail-squad ${selected===q.id&&page==='detail'?'active':''}" style="--squad-color:${squadAppearance(q).color}" draggable="true" data-action="voiceChannel" data-id="${escape(q.id)}" data-scroll-anchor="voice:${escape(q.id)}" title="${squadVoiceTarget(q.id)?operationForSquad(state,q.id)?.briefingSquadIds.includes(q.id)?'Rejoindre le briefing':'Rejoindre le vocal':'Voir cette escouade'}">${squadIcon(squadAppearance(q).icon)}<span>${escape(q.name)}</span>${belongsToSquad(state,q.id)?'<small class="rail-own">TOI</small>':''}<small class="rail-count">${q.slots.filter(t=>t.playerId).length}/${q.slots.length}</small>${voice.enabled&&!current?.operationId&&current?.squadId===q.id?'<i class="rail-status" aria-label="Vocal connecté"></i>':''}</button><div class="rail-people" data-rail-squad="${escape(q.id)}">${railVoicePeople(q.id)}</div>`;
 const groups=squadGroups(state,ordered).map(g=>{
  const channels=texts.filter(c=>channelGroup(state,c)===g.id),access=g.operation&&briefingAccess(state,g.operation),collapsed=groupPreferences.collapsed('rail',g.id),id='rail-group-'+g.id.replace(':','-');
  const mentions=channels.reduce((n,c)=>n+(channelsView.mentions.get(c.id)||0),0),unread=channels.some(c=>(channelsView.unread.get(c.id)||0)>0);
  return `<section class="rail-category ${g.operation?'rail-operation':'rail-'+g.id}" data-dom-key="rail-category:${escape(g.id)}" data-rail-group="${escape(g.id)}"><button class="rail-category-heading" data-action="toggleSquadGroup" data-surface="rail" data-group="${escape(g.id)}" aria-expanded="${!collapsed}" aria-controls="${escape(id)}">${icon('chevron')}<span>${escape(g.label)}</span><small>${g.squads.length}</small>${mentions?'<i class="category-mention" aria-label="Mentions en attente">'+mentions+'</i>':unread?'<i class="category-unread" aria-label="Messages non lus"></i>':''}</button><div id="${escape(id)}" ${collapsed?'hidden':''}>${channels.length&&(g.squads.length||access?.visible)?'<div class="rail-kind-label">Vocaux</div>':''}${access?.visible?briefingRail(g.operation,access):''}${railSquads(g.squads,g.operation,row)}${channels.length?'<div class="rail-kind-label">Textuels</div>'+channels.map(railText).join(''):''}${!g.squads.length?'<span class="rail-category-empty">Aucune squad</span>':''}</div></section>`;
 }).join('');
 return `${groups}<div class="channel-section-title">Commun</div><button class="rail-squad" data-action="voiceLobby" data-scroll-anchor="voice:lobby" title="Rejoindre l’accueil vocal">${icon('headset')}<span>Accueil vocal</span></button><div class="rail-people" data-rail-squad="lobby">${railVoicePeople('lobby')}</div><div class="channel-section-title rail-section-heading"><button data-action="toggleTextRail" aria-expanded="${!textRailCollapsed}" aria-controls="rail-text-channels"><span aria-hidden="true">${textRailCollapsed?'▸':'▾'}</span> Salons textuels</button> ${me().admin?`<button data-chat-create aria-label="Créer un salon textuel" title="Créer un salon">${icon('plus')}</button>`:''}</div><div id="rail-text-channels" ${textRailCollapsed?'hidden':''}>${texts.filter(c=>channelGroup(state,c)==='team').map(railText).join('')}</div>`;
}
function railText(c){return `<button class="rail-text ${page==='operations'&&roomMode==='text'&&channelsView.selected===c.id?'active':''}" draggable="true" data-chat-select="${escape(c.id)}" data-scroll-anchor="text:${escape(c.id)}"><span>#</span><span>${escape(c.name)}</span>${c.scope==='squad'?icon('lock'):''}${channelMenu.isPinned(c.id)?'<small class="rail-pin" title="Salon épinglé" aria-label="Salon épinglé">↑</small>':''}${channelsView.badge(c.id)}</button>`;}
function briefingRail(o,access){return `<button class="rail-squad rail-briefing" data-action="voiceBriefing" data-briefing-operation="${escape(o.id)}" data-briefing-target="${escape(access.targetSquadId)}" data-scroll-anchor="brief:${escape(o.id)}" ${access.allowed?'':'disabled'} title="${access.allowed?'Rejoindre le briefing de '+escape(o.name):'Réservé aux escouades rassemblées et aux admins'}">${icon('radio')}<span><span class="rail-briefing-name">Briefing · ${escape(o.name)}</span><small data-briefing-status="${escape(o.id)}">${access.allowed?'Rejoindre':'Accès réservé'}</small></span><small class="rail-count" data-briefing-count="${escape(o.id)}">${primaryVoicePeople(voiceUsers,{operationId:o.id}).length}</small></button><div class="rail-people rail-briefing-people" data-rail-briefing="${escape(o.id)}" data-scroll-anchor="brief-people:${escape(o.id)}">${railBriefingPeople(o.id)}</div>`;}
function railPeople(users,q){return users.map(v=>player(v.id)).filter(Boolean).map(p=>`<button class="rail-person" data-scroll-anchor="player:${escape(p.id)}" ${me().admin?'draggable="true"':''} data-action="viewProfile" data-player="${escape(p.id)}">${speaking(p.id)}<span class="rail-person-name">${displayName(p)}${squadRank(p.id,q)}</span>${q&&!belongsToSquad(state,q.id,p.id)?'<small class="rail-guest">Invité</small>':''}</button>`).join('');}
function railVoicePeople(id){return railPeople(primaryVoicePeople(voiceUsers,id==='lobby'?{lobby:true}:{squadId:id}),squad(id));}
function railBriefingPeople(id){return railPeople(primaryVoicePeople(voiceUsers,{operationId:id}));}

function chatPing(message){if(!state)return;const p=player(message.authorId),c=channelsView.channels.find(c=>c.id===message.channelId);toast((p?.name||'Un joueur')+' te mentionne dans #'+(c?.name||'un salon'));if(!voice.deafened&&state.settings.notificationSounds&&state.settings.soundsVolume>0){const ctx=new AudioContext(),gain=ctx.createGain();gain.gain.value=.12*state.settings.soundsVolume/100*state.settings.outputVolume/100;if(state.settings.output&&ctx.setSinkId)ctx.setSinkId(state.settings.output).catch(()=>{});gain.connect(ctx.destination);for(const [frequency,offset]of [[740,0],[980,.12]]){const osc=ctx.createOscillator();osc.frequency.value=frequency;osc.connect(gain);osc.start(ctx.currentTime+offset);osc.stop(ctx.currentTime+offset+.1);}setTimeout(()=>ctx.close(),600);}}
function textPage(){return channelsView.render({state,escape,icon,shared});}
function patchChannelRail(rail){
 patchHTML(rail,channelRail());
 updateSpeakerIndicators(rail);
 updateMediaBadges(rail);
 updateVoiceDock();
}
function refreshRail(){
 const rail=$('#channel-rail');if(!rail)return;
 const position=readScroll(rail,{anchorAttribute:'data-scroll-anchor'});
 patchChannelRail(rail);
 restoreScroll(rail,position);
}
function refreshChannelsUI(){
 if(!state||!channelExperiment)return;
 channelMenu.reconcile();playerMenu.reconcile();messageMenu.reconcile();
 scrollPositions.capture(document);channelsView.saveFocus();
 const rail=$('#channel-rail');if(rail)patchChannelRail(rail);
 if(page==='operations'&&roomMode==='text'){const content=$('.content-scroll');if(content){patchHTML(content,textPage());channelsView.mount();}}
 scrollPositions.restore(document);
}
function createTextChannel(){
 if(!me().admin)return;
 showDialog('Créer un salon textuel',`<label class="field"><span>Nom</span><input name="name" required maxlength="40" placeholder="Ex. organisation"></label><label class="field"><span>Description</span><input name="description" maxlength="200"></label><label class="field"><span>Accès</span><select name="scope"><option value="team">Toute la team</option>${state.squads.map(q=>`<option value="squad:${escape(q.id)}">Membres de ${escape(q.name)} + admins</option>`).join('')}</select></label>`,'Créer',async data=>{const choice=data.get('scope'),result=await window.desktop.chat('create',{name:data.get('name'),description:data.get('description'),scope:choice==='team'?'team':'squad',squadId:choice==='team'?undefined:choice.slice(6)});await channelsView.refresh(state);roomMode='text';channelsView.choose(result.channel.id);nav('operations');});
}
function reactionDialog(id){if(!channelsView.messages.some(m=>m.id===id))return;showDialog('Ajouter une réaction',`<div class="reaction-picker">${Object.values(EMOJIS).flat().map(emoji=>`<button type="button" data-action="messageReaction" data-message="${escape(id)}" data-emoji="${escape(emoji)}" aria-label="${escape(emoji)}">${escape(emoji)}</button>`).join('')}</div>`,null,()=>{});}
function deleteMessage(id){if(!me().admin)return;const channelId=channelsView.selected;confirmDialog('Supprimer ce message ?', 'Le message et ses fichiers seront définitivement supprimés.','Supprimer',async()=>{channelsView.mutation(await window.desktop.chat('delete-message',{channelId,messageId:id}));});}
async function showPinnedMessages(){const channelId=channelsView.selected,result=await window.desktop.chat('pins',{channelId});if(channelId!==channelsView.selected)return;showDialog('Messages épinglés',result.messages.length?`<div class="pinned-messages">${result.messages.map(m=>`<div class="pinned-message"><strong>${escape(player(m.authorId)?.name||'Ancien membre')}</strong><p>${escape(m.text.slice(0,280)||'Pièce jointe')}</p>${button('Ouvrir le message','jumpPin',`data-message="${escape(m.id)}"`,'ghost')}</div>`).join('')}</div>`:'<p class="dialog-description">Aucun message épinglé dans ce salon.</p>',null,()=>{});}
function deleteTextChannel(id){const c=channelsView.channels.find(c=>c.id===id);if(!c?.canDelete)return;confirmDialog('Supprimer #'+c.name+' ?','Les messages et fichiers de ce salon seront définitivement supprimés.','Supprimer',async()=>{await window.desktop.chat('delete',{channelId:id});await channelsView.refresh(state);toast('Salon supprimé.');});}
function openTextChannel(id){roomMode='text';channelsView.choose(id);nav('operations');}
function editTextChannel(id){
 const c=channelsView.channels.find(c=>c.id===id);if(!c?.canEdit)return;
 showDialog('Modifier le salon',`<label class="field"><span>Nom</span><input name="name" required maxlength="40" value="${escape(c.name)}"></label><label class="field"><span>Description</span><input name="description" maxlength="200" value="${escape(c.description)}"></label>${c.custom?`<label class="field"><span>Accès</span><select name="scope"><option value="team" ${c.scope==='team'?'selected':''}>Toute la team</option>${state.squads.map(q=>`<option value="squad:${escape(q.id)}" ${q.id===c.squadId?'selected':''}>Membres de ${escape(q.name)} + admins</option>`).join('')}</select></label><label class="field"><span>Publication des messages</span><select name="publication"><option value="all" ${!c.announcements?'selected':''}>Tous les lecteurs</option><option value="command" ${c.announcements?'selected':''}>Commandement et admins</option></select></label><p class="settings-note">Changer l’accès s’applique aussi aux messages et médias déjà présents dans ce salon.</p>`:'<p class="settings-note">Les accès de ce salon automatique restent liés à sa fonction.</p>'}`,'Enregistrer',async data=>{
  const choice=data.get('scope'),values={channelId:id,name:data.get('name'),description:data.get('description'),...(c.custom?{scope:choice==='team'?'team':'squad',squadId:choice==='team'?null:choice.slice(6),announcements:data.get('publication')==='command'}:{})};
  await window.desktop.chat('update',values);await channelsView.refresh(state);toast('Salon mis à jour.');
 });
}
async function duplicateTextChannel(id){const c=channelsView.channels.find(c=>c.id===id);if(!c?.canDuplicate)return;const result=await window.desktop.chat('duplicate',{channelId:id});await channelsView.refresh(state);openTextChannel(result.channel.id);toast('Salon dupliqué · les messages restent dans le salon original.');}
function operations(){
 return `<section class="page operations-page"><div class="page-heading"><div><h1>Escouades</h1><p class="subtext">${state.squads.length} escouade${state.squads.length===1?'':'s'}</p></div><div class="heading-actions">${leaderAccess(state)||me().admin?button(icon('target')+'Créer une opération','createOperation','','ghost'):''}${button('Modèles','templates','','ghost')}${button(icon('plus')+'Créer une escouade','create','','gold')}</div></div>${state.squads.length?`<div class="toolbar"><label class="search">${icon('search')}<input id="search" aria-label="Rechercher une escouade" placeholder="Escouade, joueur, poste ou opération" value="${escape(query)}"></label><select id="filter" class="filter" aria-label="Filtrer les escouades"><option value="all">Toutes les escouades</option><option value="open" ${filter==='open'?'selected':''}>Places disponibles</option>${TYPES.map(t=>`<option ${filter===t?'selected':''}>${t}</option>`).join('')}</select></div>`:''}<div id="squad-results">${cards()}</div>${shared?lobby():''}</section>`;
}
function cards(){
 const term=searchKey(query);
 const qs=state.squads.filter(q=>{
  const matchesFilter=filter==='all'||filter==='open'&&q.slots.some(t=>!t.playerId)||q.type===filter;
  if(!matchesFilter||!term)return matchesFilter;
  const terms=[q.name,q.type,operationForSquad(state,q.id)?.name,...q.slots.flatMap(t=>[roleLabel(t.role),t.playerId?player(t.playerId)?.name:null])];
  return terms.some(text=>searchKey(text).includes(term));
 });
 return squadGroups(state,qs).map(g=>{
  const collapsed=term?searchCollapsed.has(g.id):groupPreferences.collapsed('page',g.id),id='squad-group-'+g.id;
  const grid=g.squads.length?`<div class="squad-grid">${g.squads.map(card).join('')}</div>`:'';
  if(g.operation){
   const o=g.operation,empty=o.squadIds.length?'Aucune escouade ne correspond aux filtres.':'Aucune escouade inscrite.';
   return `<section class="operation-group" data-operation-group="${escape(o.id)}" ${o.phase==='Terminée'?'data-operation-closed':''} aria-label="Opération ${escape(o.name)}">
     ${operationBanner(g,collapsed,id)}
     <div class="operation-squads" id="${escape(id)}" ${collapsed?'hidden':''}>${grid||`<p class="operation-empty">${empty}</p>`}</div>
    </section>`;
  }
  return `<section class="free-squads formation-group" data-dom-key="squad-group:${g.id}" data-formation-group="${g.id}"><button class="formation-heading" data-action="toggleSquadGroup" data-surface="page" data-group="${g.id}" aria-expanded="${!collapsed}" aria-controls="${escape(id)}"><span class="formation-marker">${icon('users')}</span><span>${g.label}</span><small>${g.squads.length} squad${g.squads.length===1?'':'s'}</small>${icon('chevron')}</button>
   <div id="${escape(id)}" ${collapsed?'hidden':''}>${grid||`<p class="formation-empty">${term||filter!=='all'?'Aucune escouade ne correspond aux filtres.':'Aucune squad hors opération.'}</p>`}</div></section>`;
 }).join('');
}
function updateSquadResults(){
 const results=$('#squad-results');
 if(!results||modal.open)return;
 patchHTML(results,cards());
 updateSpeakerIndicators(results);
 updateSquadVoiceButtons(results);
 updateMediaBadges(results);
}
const transferGrip='<span class="transfer-grip" aria-hidden="true">⠿</span>';
function squadDragMember(q,t){
 return me().admin?`draggable="true" data-squad-transfer-player="${escape(t.playerId)}" data-squad-transfer-source="${escape(q.id)}" title="Glisser vers une autre escouade"`:'';
}
function card(q){
 const priority=id=>id===q.leaderId?0:isDeputy(q,id)?1:2;
 const members=q.slots.filter(t=>t.playerId).sort((a,b)=>priority(a.playerId)-priority(b.playerId));
 const free=q.slots.length-members.length,appearance=squadAppearance(q),openRoles=new Map();
 for(const t of q.slots.filter(t=>!t.playerId)){const label=roleLabel(t.role);openRoles.set(label,(openRoles.get(label)||0)+1);}
 const own=belongsToSquad(state,q.id),expanded=expandedRosters.has(q.id),extra=members.length-4,id=escape(q.id);
 const row=t=>`<div class="squad-member-row" data-dom-key="card-member:${escape(t.id)}" ${squadDragMember(q,t)}>${me().admin?transferGrip:''}${speaking(t.playerId)}<button class="name-link" data-action="viewProfile" data-player="${escape(t.playerId)}">${displayName(player(t.playerId))}</button>${squadRank(t.playerId,q)}<span class="member-role">${escape(roleLabel(t.role))}</span></div>`;
 const extraRoster=extra>0?`<div class="card-extra-roster" id="card-roster-${id}" ${expanded?'':'hidden'}>${expanded?members.slice(4).map(row).join(''):''}</div>
  <button type="button" class="card-roster-toggle" data-action="toggleSquadRoster" data-id="${id}" aria-expanded="${expanded}" aria-controls="card-roster-${id}">${expanded?'Voir moins':`Voir ${extra} autre${extra===1?' joueur':'s joueurs'}`} ${icon('chevron')}</button>`:'';
 const actions=own?shared?squadVoiceButton(q):'':free?button(mySquad()?'Changer d’escouade':'Rejoindre','chooseSlot',`data-id="${id}"`,'gold'):'';
 return `<article class="squad-card" ${me().admin?'draggable="true"':''} style="--squad-color:${appearance.color}" data-squad="${id}">
  <div class="card-head"><div class="squad-emblem">${squadIcon(appearance.icon)}</div><div class="card-title"><h3><button class="squad-title-link" data-action="detail" data-id="${id}">${escape(q.name)} ${icon('arrow')}</button></h3><p>${escape(q.type)}${own?' · Ta squad':''}</p></div><span class="card-count">${members.length}<small> / ${q.slots.length}</small></span>
   ${canManage(state,q)?button('<span aria-hidden="true">•••</span>','squadMenu',`data-id="${id}" aria-label="Options de ${escape(q.name)}" aria-haspopup="menu"`,'card-menu'):''}</div>
  ${members.length?`<div class="squad-members">${members.slice(0,4).map(row).join('')}${extraRoster}</div>`:''}
  ${openRoles.size?`<div class="card-open-roles" aria-label="Postes disponibles">${[...openRoles].slice(0,3).map(([role,count])=>`<span>${escape(role)}${count>1?` ×${count}`:''}</span>`).join('')}${openRoles.size>3?`<span>+${openRoles.size-3}</span>`:''}</div>`:''}
  <div class="card-foot"><span class="subtext">${free?`<strong>${free}</strong> place${free===1?' libre':'s libres'}`:'Complète'}</span><div class="card-actions">${actions}</div></div></article>`;
}
function squadVoiceButton(q){return button(icon('headset')+'Connexion','voiceSquad',`data-id="${escape(q.id)}" data-squad-connect="${escape(q.id)}"`,'gold');}
function lobby(){return `<section class="lobby-panel"><div class="lobby-heading">${icon('headset')}<div><h2>Accueil vocal</h2><p class="subtext">Un salon commun accessible à toute l’équipe.</p></div>${shared?button('Rejoindre l’accueil','voiceLobby','','ghost'):''}</div><div class="lobby-members" data-lobby-members>${lobbyMembers()}</div></section>`;}
function lobbyMembers(){const people=voiceUsers.filter(v=>v.channels.some(c=>c.kind==='primary'&&!c.squadId&&!c.operationId)).map(v=>player(v.id)).filter(Boolean);return people.length?people.map(p=>`<button class="person-chip" data-action="viewProfile" data-player="${escape(p.id)}">${speaking(p.id)}${displayName(p)}</button>`).join(''):'<span class="subtext">Personne dans l’accueil.</span>';}
function emptyMine(){return `<div class="page-heading"><div><h2>Mon escouade</h2><p class="subtext">Ta place dans l’opération.</p></div></div><div class="empty-state">${icon('squad')}<h3>Tu n’as pas encore d’escouade.</h3><p>Rejoins un poste disponible dans une équipe ou forme ta propre escouade avec la composition de ton choix.</p>${button('Parcourir les escouades','operations','','gold')} ${button('Créer mon escouade','create')}</div>`;}
function detail(q){
 const manage=canManage(state,q),own=belongsToSquad(state,q.id),appearance=squadAppearance(q),admin=me().admin;
 const members=q.slots.filter(t=>t.playerId),vacancies=q.slots.filter(t=>!t.playerId);
 const op=operationForSquad(state,q.id),id=escape(q.id),attrs=`data-id="${id}"`;
 const linked=operationVoiceLink(op,q.id),partner=linked&&squad(linked.squadIds.find(memberId=>memberId!==q.id));
 const linkAction=voiceLinkAction(q);
 const canTransfer=admin&&state.squads.some(other=>other.id!==q.id&&other.slots.some(t=>!t.playerId));
 const memberRow=t=>{
  const playerId=escape(t.playerId),leader=t.playerId===q.leaderId,deputy=isDeputy(q,t.playerId);
  const playerAttrs=`${attrs} data-player="${playerId}"`;
  return `<tr data-dom-key="slot:${escape(t.id)}"><td><div class="member" data-player="${playerId}" ${squadDragMember(q,t)}>${admin?transferGrip:''}${speaking(t.playerId)}
   <div><button class="name-link" data-action="viewProfile" data-player="${playerId}">${displayName(player(t.playerId))}${squadRank(t.playerId,q)}</button>
    ${leader?' <span class="tag gold" aria-hidden="true">CHEF</span>':deputy?' <span class="tag" aria-hidden="true">ADJOINT</span>':''}${t.playerId===state.currentUserId?' <span class="tag muted">VOUS</span>':''}</div>
   </div></td><td>${escape(roleLabel(t.role))}</td><td><div class="actions">
    ${manage&&!leader?button('Gérer','member',playerAttrs):''}
    ${canTransfer?button('Transférer','transferMember',playerAttrs,'ghost'):''}</div></td></tr>`;
 };
 const vacancyRow=t=>{
  const slotAttrs=`${attrs} data-slot="${escape(t.id)}"`;
  return `<tr class="squad-vacancy" data-dom-key="slot:${escape(t.id)}"><td><span class="available">Place libre</span></td><td>${escape(roleLabel(t.role))}</td><td><div class="actions">
    ${own?button('Prendre ce poste','moveSlot',slotAttrs,'ghost'):button(mySquad()?'Changer':'Rejoindre','join',slotAttrs,'gold')}
    ${manage?button('Affecter','assign',slotAttrs):''}</div></td></tr>`;
 };
 return `<section class="page squad-detail">
  <nav class="squad-detail-nav" aria-label="Retour">${button('← Escouades','operations','','ghost')}</nav>
  <div class="detail-hero" style="--squad-color:${appearance.color}"><div class="squad-emblem">${squadIcon(appearance.icon)}</div>
   <div class="detail-title"><h1>${escape(q.name)}</h1><p>${escape(q.type)} · ${members.length}/${q.slots.length}${op?' · '+escape(op.name):''}</p>
   ${partner?`<p class="squad-voice-link-label">${icon('link')} Associée à ${escape(partner.name)}${voiceLinkInBriefing(op,linked)?' · Liaison en pause':''}</p>`:''}</div>
   <div class="heading-actions">
    ${shared&&own?squadVoiceButton(q):shared&&admin?button(icon('headset')+'Visiter le vocal','voiceVisit',attrs,'ghost'):''}
    ${linkAction?button(icon('link')+(linkAction==='unlink'?'Dissocier les vocaux':'Associer le vocal'),'squadVoiceLink',attrs,'ghost'):''}
    ${manage?button(icon('edit')+'Modifier','edit',attrs):''}</div>
  </div>
  <div class="panel">
   <div class="panel-heading">Composition ${!q.leaderId?'<span class="subtext">Chef : Non attribué</span>':''}</div>
   <table class="data-table squad-composition">
    <thead><tr><th scope="col">Joueurs</th><th scope="col">Poste</th><th scope="col">Actions</th></tr></thead>
    <tbody>${members.map(memberRow).join('')}</tbody>
    ${vacancies.length?`<tbody class="squad-vacancies"><tr><th scope="rowgroup" colspan="3">${vacancies.length} poste${vacancies.length===1?' libre':'s libres'}</th></tr>${vacancies.map(vacancyRow).join('')}</tbody>`:''}
    <tbody data-squad-guests="${id}">${voiceVisitors(q)}</tbody>
   </table>
  </div>
  <div class="setting-actions squad-bottom-actions">
   ${own?button(icon('logout')+'Quitter l’escouade','leave',attrs,'ghost'):''}
   ${manage?button(icon('trash')+'Dissoudre l’escouade','delete',attrs,'danger'):''}
  </div>
 </section>`;
}
function memberRows(){return searchPlayers(state.players,membersQuery).map(p=>{const q=membership(state,p.id);return `<tr><td><div class="member" data-player="${escape(p.id)}">${speaking(p.id)}<span><button class="name-link" data-action="viewProfile" data-player="${escape(p.id)}">${displayName(p)}${squadRank(p.id)}</button> ${p.id===state.currentUserId?'<span class="tag muted">Vous</span>':''}</span></div></td><td>${q?escape(q.name):'<span class="subtext">Non affecté</span>'}</td><td>${p.admin?'<span class="tag">Admin</span> ':''}${p.commander?'<span class="tag">Commandant</span> ':''}${p.squadLeader?'<span class="tag">Squad leader</span> ':''}${q?.leaderId===p.id?'<span class="tag">Chef</span>':isDeputy(q,p.id)?'<span class="tag">Adjoint</span>':!p.admin&&!p.commander&&!p.squadLeader?'<span class="subtext">Membre</span>':''}</td><td>${me().admin?`<div class="actions">${button('Permissions','rights',`data-player="${escape(p.id)}"`,'ghost')}${button('Mot de passe','passwordResetCode',`data-player="${escape(p.id)}" title="Réinitialiser le mot de passe"`,'ghost')}${p.id!==state.currentUserId?button(icon('trash'),'deletePlayer',`data-player="${escape(p.id)}" aria-label="Supprimer ${escape(p.name)}" title="Supprimer le compte"`,'danger'):''}</div>`:''}</td></tr>`;}).join('')||'<tr><td colspan="4" class="subtext">Aucun joueur trouvé.</td></tr>';}
function players(){if(!me().admin)return '';return `<div class="admin-members"><div class="page-heading"><div><h2>Gestion des membres</h2></div><span class="member-total">${state.players.length} membre${state.players.length>1?'s':''}</span></div><label class="search admin-members-search">${icon('search')}<input id="members-search" type="search" aria-label="Rechercher un membre" placeholder="Rechercher un joueur…" value="${escape(membersQuery)}"></label><div class="panel"><table class="data-table"><thead><tr><th>Joueur</th><th>Escouade</th><th>Responsabilités</th><th></th></tr></thead><tbody id="admin-member-rows">${memberRows()}</tbody></table></div><p class="local-warning">${shared?'Les nouveaux membres créent leur compte avec le code de la team.':'Pour ajouter une personne : se déconnecter, puis créer son compte.'}</p></div>`;}
function settingsLinks(){
 const groups=searchSettings(me().admin,settingsQuery);
 if(!groups.length)return '<p class="settings-no-result" role="status">Aucun réglage trouvé.</p>';
 return groups.map(([id,label,children])=>`<section class="settings-nav-group" data-settings-group="${id}">
  <h3>${label}</h3>
  ${children.map(([tab,ic,title])=>`<button type="button" data-action="settingsTab" data-tab="${tab}" class="${settingsTab===tab?'active':''}" aria-current="${settingsTab===tab?'page':'false'}">${icon(ic)}<span>${title}</span></button>`).join('')}
 </section>`).join('');
}
function settingsDirectory(){
 const options=settingsGroups(me().admin).map(([,label,tabs])=>`<optgroup label="${label}">${tabs.map(([id,,title])=>`<option value="${id}" ${settingsTab===id?'selected':''}>${title}</option>`).join('')}</optgroup>`).join('');
 return `<nav class="settings-nav ${searchKey(settingsQuery)?'is-searching':''}" aria-label="Catégories des réglages">
  <label class="search settings-search">${icon('search')}<input id="settings-search" type="search" autocomplete="off" aria-label="Rechercher un réglage" placeholder="Rechercher un réglage" value="${escape(settingsQuery)}"></label>
  <select id="settings-directory-select" aria-label="Catégorie de réglages">${options}</select>
  <div id="settings-results" class="settings-results">${settingsLinks()}</div>
 </nav>`;
}
function filterSettings(value){
 settingsQuery=value;
 const input=$('#settings-search');
 if(input&&input.value!==value)input.value=value;
 $('#settings-results')?.parentElement.classList.toggle('is-searching',!!searchKey(value));
 patchHTML($('#settings-results'),settingsLinks());
}
function openSettingsTab(tab,focus=false){
 if(!settingsTabs(me().admin).some(([id])=>id===tab))return;
 stopCameraPreview();if(micMode==='test')stopMic();
 settingsTab=tab;filterSettings('');render();
 const directory=$('#settings-directory-select');if(directory)directory.value=tab;
 if(focus)$('#settings-section-title')?.focus({preventScroll:true});
 if(['voice','video'].includes(tab))refreshAudioDevices();
 if(tab==='diagnostics')updateDiagnostics();
}
function settings(){
 const tabs=settingsTabs(me().admin);if(!tabs.some(([id])=>id===settingsTab))settingsTab='voice';
 const account=()=>'<div class="panel"><div class="panel-heading">Mon compte</div><div class="panel-body"><div class="account-summary">'+avatar(me())+'<div><strong>'+displayName(me())+'</strong><p class="subtext">'+(shared?'Compte de la team':'Compte sur ce PC')+'</p></div></div><div class="setting-actions">'+button('Personnaliser mon profil','profile')+(shared?button('Compte Discord','discordLink','','ghost'):'')+button('Se déconnecter','logout','','ghost')+'</div></div></div>';
 const content={voice:()=>audioPanel()+processingPanel(),transmission:voiceSettings,video:videoSettings,sounds:notificationSettings,diagnostics:diagnosticsPanel,overlay:overlayPanel,shortcuts:shortcutsPanel,members:players,patchnotes:()=>releaseNotesHtml(appVersion),account,application:()=>experimentPanel()+'<button class="help-link" data-action="tutorial">'+icon('info')+'Revoir le guide rapide</button>',network:networkPanel,updates:updatePanel,backups:()=>'<div class="panel"><div class="panel-heading">Sauvegardes</div><div class="panel-body"><div class="setting-actions">'+button(icon('download')+'Exporter','export')+(me().admin?button(icon('upload')+'Importer','import'):'')+'</div></div></div>'};
 const selectedTab=tabs.find(([id])=>id===settingsTab);
 return `<section class="page settings-page"><div class="page-heading"><h1>Réglages</h1></div>
  <div class="settings-layout">${settingsDirectory()}
   <div class="settings-body" data-settings-page="${settingsTab}"><h2 class="settings-section-title" id="settings-section-title" tabindex="-1">${selectedTab[2]}</h2>${content[settingsTab]()}</div>
  </div>
 </section>`;
}

const modal=$('#modal');
modal.addEventListener('close',()=>queueMicrotask(()=>{if(!state||modal.open)return;if(deferredPageRender)render();else updateVoiceUI();}));
const startupNotices=new StartupNotices({blocked:()=>!state||!!$('#tour')||modal.open,openOverlay:()=>{if(!state)return;settingsTab='overlay';nav('settings');const panel=$('#overlay-settings');panel?.querySelector('input')?.focus({preventScroll:true});panel?.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}});
function showDialog(title,body,submitLabel,onSubmit){
 if(modal.open)modal.close();
 modal.innerHTML=`<form id="dialog-form"><header class="modal-head"><h2>${escape(title)}</h2><button type="button" class="modal-close" data-action="dismiss" aria-label="Fermer">${icon('close')}</button></header><div class="modal-body">${body}<p class="error-text" id="dialog-error" role="alert"></p></div><footer class="modal-foot"><button type="button" class="btn ghost" data-action="dismiss">${submitLabel?"Annuler":"Fermer"}</button>${submitLabel?`<button type="submit" class="btn gold">${escape(submitLabel)}</button>`:''}</footer></form>`;
 $('#dialog-form').addEventListener('submit',async e=>{e.preventDefault();const submit=e.target.querySelector('[type=submit]');if(!submit)return;submit.disabled=true;try{await onSubmit(new FormData(e.target));modal.close();}catch(error){$('#dialog-error').textContent=friendlyError(error);}finally{submit.disabled=false;}});
 modal.showModal();
}
function confirmDialog(title,text,label,fn){showDialog(title,`<p class="dialog-description">${escape(text)}</p>`,label,fn);}
function availableVoicePartners(q,operation){
 return state.squads.filter(other=>other.id!==q.id&&operation.squadIds.includes(other.id)&&!operationVoiceLink(operation,other.id))
  .sort((a,b)=>a.name.localeCompare(b.name,'fr',{numeric:true}));
}
function voiceLinkAction(q){
 if(!shared||!canLinkSquadVoice(state,q))return null;
 const operation=operationForSquad(state,q.id);
 if(!operation||operation.phase==='Terminée')return null;
 if(operationVoiceLink(operation,q.id))return 'unlink';
 return availableVoicePartners(q,operation).length?'link':null;
}
function linkSquadVoiceForm(id){
 const q=squad(id);
 if(voiceLinkAction(q)!=='link')throw new Error('Aucun vocal disponible dans cette opération.');
 const operation=operationForSquad(state,id),targets=availableVoicePartners(q,operation);
 const options=targets.map(target=>`<option value="${escape(target.id)}">${escape(target.name)}</option>`).join('');
 showDialog('Associer le vocal de '+q.name,`<label class="field"><span>Escouade</span><select name="squad" required>${options}</select></label>`,'Associer les vocaux',data=>
  dispatch({type:'linkSquadVoice',squadId:id,targetSquadId:data.get('squad'),operationId:operation.id},'Vocaux associés.'));
}
async function unlinkSquadVoice(id){
 const q=squad(id),operation=operationForSquad(state,id),link=operationVoiceLink(operation,id);
 if(voiceLinkAction(q)!=='unlink'||!link)throw new Error('Cette liaison n’est plus disponible.');
 await dispatch({type:'unlinkSquadVoice',squadId:id,operationId:operation.id,linkId:link.id},'Vocaux dissociés.');
}
const formatSchedule = value => value ? new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeStyle:'short',timeZone:'UTC'}).format(new Date(value+'Z'))+' · Paris' : 'Horaire à définir';
function operationForm(o){
 const mine=mySquad(),eligible=state.squads.filter(q=>me().admin||q.leaderId===state.currentUserId);
 const choices=!o&&eligible.length?`<fieldset class="operation-squad-choices"><legend>Inscrire des escouades</legend><div class="choice-list">${eligible.map(q=>{const op=operationForSquad(state,q.id);return `<label class="check"><input type="checkbox" name="squadIds" value="${escape(q.id)}" ${q.id===mine?.id&&!op?'checked':''}><span>${escape(q.name)}${op?`<small>Déplacer depuis ${escape(op.name)}</small>`:''}</span></label>`;}).join('')}</div></fieldset>`:'';
 showDialog(o?'Modifier l’opération':'Créer une opération',`<label class="field"><span>Nom de l’opération</span><input name="name" required maxlength="60" value="${escape(o?.name||'')}" placeholder="Nom de l’opération"></label><div class="form-row"><label class="field"><span>Type</span><select name="kind">${optionList(OPERATION_TYPES,o?.type)}</select></label><label class="field"><span>Horaire · heure de Paris</span><input name="startsAt" type="datetime-local" value="${escape(o?.startsAt||'')}"></label></div><label class="field"><span>Serveur de jeu</span><input name="server" maxlength="120" value="${escape(o?.server||'')}" placeholder="Nom ou adresse du serveur"></label><label class="field"><span>Description</span><textarea name="description" maxlength="1500" placeholder="Objectif, consignes et informations utiles">${escape(o?.description||'')}</textarea></label>${o?`<label class="field"><span>Phase</span><select name="phase">${optionList(OPERATION_PHASES,o.phase)}</select></label>`:choices}`,o?'Enregistrer':'Créer l’opération',async data=>dispatch({type:o?'operationEdit':'operationCreate',operationId:o?.id,name:data.get('name'),kind:data.get('kind'),startsAt:data.get('startsAt'),server:data.get('server'),description:data.get('description'),phase:data.get('phase'),...(!o?{squadIds:data.getAll('squadIds')}: {})},o?'Opération mise à jour.':'Opération créée.'));
}
function operationVoiceCount(o){
 return voiceUsers.filter(p=>p.channels.some(c=>c.kind==='primary'&&(c.operationId===o.id||o.squadIds.includes(c.squadId)))).length+' en vocal';
}
function operationBanner(group,collapsed,rosterId){
 const o=group.operation,mine=mySquad(),enrolled=!!mine&&o.squadIds.includes(mine.id),leader=mine?.leaderId===state.currentUserId;
 const id=escape(o.id),attrs=mine?`data-id="${id}" data-squad-id="${escape(mine.id)}"`:'';
 const squads=state.squads.filter(q=>o.squadIds.includes(q.id)),slots=squads.flatMap(q=>q.slots);
 const participants=squads.filter(q=>o.briefingSquadIds.includes(q.id)).flatMap(q=>q.slots.filter(t=>t.playerId).map(t=>player(t.playerId)));
 const operation=mine&&operationForSquad(state,mine.id),closed=o.phase==='Terminée',manage=canManageOperation(state,o);
 const controls=leader&&!enrolled&&!closed?
  button('Rejoindre avec ma squad','joinOperation',attrs+(operation?' disabled title="Quitte d’abord ton opération actuelle"':'')):
  enrolled&&canBrief(state,mine)&&!closed?button(o.briefingSquadIds.includes(mine.id)?'Sortir du briefing':'Rassembler ma squad','briefing',attrs,'gold'):'';
 const count=group.squads.length===squads.length?squads.length:group.squads.length+'/'+squads.length;
 const occupied=slots.filter(t=>t.playerId).length,free=slots.length-occupied;
 return `<section class="operation-banner" data-operation="${id}">
  <div class="operation-top">
   <div class="operation-identity">
    <div class="operation-title"><h3><button type="button" class="operation-toggle" data-action="toggleSquadGroup" data-surface="page" data-group="${escape(group.id)}" aria-expanded="${!collapsed}" aria-controls="${escape(rosterId)}">${icon('chevron')}${escape(o.name)}</button></h3>
     <span class="tag" data-operation-phase="${escape(o.phase)}">${escape(o.phase)}</span></div>
    <div class="operation-counts">
     <span>${count} squad${squads.length===1?'':'s'}</span><span>${occupied} joueur${occupied===1?'':'s'}</span>
     ${free?`<span>${free} place${free===1?' libre':'s libres'}</span>`:''}
     ${shared?`<span data-operation-presence="${id}">${operationVoiceCount(o)}</span>`:''}
     ${o.startsAt?`<span>${escape(formatSchedule(o.startsAt))}</span>`:''}
    </div>
   </div>
   ${controls?`<div class="operation-actions">${controls}</div>`:''}
  </div>
  <details class="operation-details" data-operation-details="${id}" ${operationDetails.get(detailsKey(o.id))===true?'open':''}>
   <summary>Détails ${icon('chevron')}</summary>
   <div class="operation-details-body">
    <p class="operation-meta">${escape(o.type)}${o.server?' · '+escape(o.server):''}</p>
    ${o.description?`<p class="operation-description">${escape(o.description)}</p>`:''}
    ${participants.length?`<div class="briefing-roster"><p>Briefing · ${participants.length} joueurs attendus</p><div class="briefing-people">${participants.map(p=>`<button class="person-chip" data-action="viewProfile" data-player="${escape(p.id)}">${speaking(p.id)}${displayName(p)}</button>`).join('')}</div></div>`:''}
    <div class="operation-foot">${manage?button(icon('edit')+'Modifier','editOperation',`data-id="${id}"`,'ghost'):''}${leader&&enrolled?button('Quitter l’opération','leaveOperation',attrs,'ghost'):''}${manage?button(icon('trash')+'Supprimer','deleteOperation',`data-id="${id}"`,'ghost danger'):''}</div>
   </div>
  </details>
 </section>`;
}
async function assignSquadOperation(squadId,operationId){
 const operation=state.operations.find(o=>o.id===operationId);
 await dispatch({type:'operationAssign',squadId,operationId},operation?'Escouade inscrite à '+operation.name+'.':'Escouade sortie de l’opération.');
 if(operation){
  const group='operation:'+operationId;
  const wasCollapsed=groupPreferences.collapsed('page',group);
  if(wasCollapsed)groupPreferences.toggle('page',group);
  const wasCollapsedInSearch=searchCollapsed.delete(group);
  if(wasCollapsed||wasCollapsedInSearch)updateSquadResults();
 }
}
function squadOperationForm(q){
 if(!q||!me().admin)return;
 const current=operationForSquad(state,q.id);
 const options=state.operations.filter(o=>o.phase!=='Terminée'||o.id===current?.id);
 showDialog('Opération de '+q.name,`<label class="field"><span>Opération</span><select name="operation"><option value="">Hors opération</option>${options.map(o=>`<option value="${escape(o.id)}" ${o.id===current?.id?'selected':''}>${escape(o.name)}</option>`).join('')}</select></label>`,'Enregistrer',async data=>{
  const id=data.get('operation')||null;
  if(id!==(current?.id||null))await assignSquadOperation(q.id,id);
 });
}
function profileCard(p,editing=false){const a=profileAppearance(p);return `<section class="profile-card" style="${profileBackground(p)}"><div class="profile-banner">${editing?`<button type="button" data-profile-image="banner" class="profile-image-hit profile-banner-hit" aria-label="Changer la bannière" title="Changer la bannière">${a.banner?`<img src="${escape(a.banner)}" alt="Bannière de ${escape(p.name)}">`:''}<span class="profile-image-overlay">${icon('edit')}Changer la bannière</span></button>${a.banner?'<button type="button" data-profile-remove="banner" class="profile-image-remove" title="Retirer la bannière" aria-label="Retirer la bannière">×</button>':''}`:a.banner?`<img src="${escape(a.banner)}" alt="Bannière de ${escape(p.name)}">`:''}</div><div class="profile-card-body">${editing?`<div class="profile-avatar-editor"><button type="button" data-profile-image="picture" class="profile-image-hit profile-avatar-hit" aria-label="Changer la photo de profil" title="Changer la photo de profil">${avatar(p)}<span class="profile-image-overlay">${icon('edit')}</span></button>${p.picture?'<button type="button" data-profile-remove="picture" class="profile-avatar-remove" aria-label="Retirer la photo de profil" title="Retirer la photo de profil">×</button>':''}</div>`:avatar(p)}<h3 data-player="${escape(p.id)}">${displayName(p)}${squadRank(p.id)}</h3>${gradeNames(p).length?`<div class="profile-grades">${gradeNames(p).map(g=>`<span class="tag">${escape(g)}</span>`).join(' ')}</div>`:''}<div class="profile-specialties"><span>${roleIcons[a.primaryRole]}${escape(roleLabel(a.primaryRole))} · Principal</span>${a.secondaryRole?`<span>${roleIcons[a.secondaryRole]}${escape(roleLabel(a.secondaryRole))} · Secondaire</span>`:''}</div><p class="profile-bio">${escape(p.description||'Aucune description pour le moment.')}</p></div></section>`;}
function profileForm(){
 const appearance=profileAppearance(me());let picture=me().picture||'',banner=appearance.banner,primaryRole=appearance.primaryRole,secondaryRole=appearance.secondaryRole;
 const rolePicker=(kind,value)=>`<div class="profile-role-picker" data-picker="${kind}">${(kind==='secondaryRole'?['',...PROFILE_ROLES]:PROFILE_ROLES).map(role=>`<button type="button" data-profile-select="${kind}" data-role="${escape(role)}" class="${value===role?'active':''}" aria-pressed="${value===role}">${role?roleIcons[role]:icon('close')}<span>${escape(roleLabel(role)||'Aucun')}</span></button>`).join('')}</div>`;
 showDialog('Mon profil',`<div id="profile-live-preview">${profileCard(me(),true)}</div><p class="subtext profile-image-hint">Clique sur ta photo ou ta bannière pour les changer · PNG, JPG ou WebP, 5 Mo maximum.</p><label class="field"><span>Pseudo</span><input name="name" required maxlength="32" value="${escape(me().name)}"></label><label class="field"><span>Description</span><textarea name="description" maxlength="280" placeholder="Quelques mots sur toi, ton style de jeu…">${escape(me().description||'')}</textarea><small>280 caractères maximum.</small></label><div class="profile-gradient-controls"><label class="field"><span>Première couleur</span><span class="profile-color-control"><span class="profile-color-swatch" data-color-swatch="gradientStart" style="background:${appearance.gradient.start}"></span><output data-color-hex="gradientStart">${appearance.gradient.start}</output><input type="color" name="gradientStart" aria-label="Première couleur du dégradé" value="${appearance.gradient.start}"></span></label><label class="field"><span>Seconde couleur</span><span class="profile-color-control"><span class="profile-color-swatch" data-color-swatch="gradientEnd" style="background:${appearance.gradient.end}"></span><output data-color-hex="gradientEnd">${appearance.gradient.end}</output><input type="color" name="gradientEnd" aria-label="Seconde couleur du dégradé" value="${appearance.gradient.end}"></span></label><label class="field"><span>Orientation</span><input type="range" name="gradientAngle" min="0" max="360" value="${appearance.gradient.angle}"></label></div><div class="field"><span>Spécialité principale</span>${rolePicker('primaryRole',primaryRole)}</div><div class="field"><span>Spécialité secondaire</span>${rolePicker('secondaryRole',secondaryRole)}</div><p class="settings-note">Ces spécialités sont affichées sur ton profil. Ton poste dans l’escouade se choisit séparément.</p>`,'Enregistrer',async data=>dispatch({type:'profile',name:data.get('name'),description:data.get('description'),picture,banner,primaryRole,secondaryRole,profileGradient:{start:data.get('gradientStart'),end:data.get('gradientEnd'),angle:Number(data.get('gradientAngle'))}},'Profil enregistré.'));
 const preview=()=>{const form=$('#dialog-form');if(!form)return;const p={...me(),picture,banner,primaryRole,secondaryRole,name:form.elements.name.value,description:form.elements.description.value,profileGradient:{start:form.elements.gradientStart.value,end:form.elements.gradientEnd.value,angle:Number(form.elements.gradientAngle.value)}};$('#profile-live-preview').innerHTML=profileCard(p,true);for(const name of ['gradientStart','gradientEnd']){const color=form.elements[name].value;form.querySelector('[data-color-swatch="'+name+'"]').style.backgroundColor=color;form.querySelector('[data-color-hex="'+name+'"]').value=color;}};
 let imagePicking=false;$('#dialog-form').addEventListener('click',async e=>{const button=e.target.closest('[data-profile-image],[data-profile-remove]');if(!button||imagePicking)return;const kind=button.dataset.profileImage||button.dataset.profileRemove;if(button.dataset.profileRemove){if(kind==='picture')picture='';else banner='';preview();return;}imagePicking=true;button.disabled=true;try{const selected=await window.desktop[kind==='picture'?'choosePicture':'chooseBanner']();if(selected!==null){if(kind==='picture')picture=selected;else banner=selected;preview();}}catch(error){if($('#dialog-error'))$('#dialog-error').textContent=friendlyError(error);}finally{imagePicking=false;button.disabled=false;}});
 $('#dialog-form').addEventListener('input',preview);
 $('#dialog-form').addEventListener('click',e=>{const b=e.target.closest('[data-profile-select]');if(!b)return;const role=b.dataset.role;if(b.dataset.profileSelect==='primaryRole'){primaryRole=role;if(secondaryRole===role)secondaryRole='';}else secondaryRole=role===primaryRole?'':role;for(const btn of $('#dialog-form').querySelectorAll('[data-profile-select]')){const active=btn.dataset.role===(btn.dataset.profileSelect==='primaryRole'?primaryRole:secondaryRole);btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',active);}preview();});
}
function viewProfile(id){if(id===state.currentUserId)return profileForm();const p=player(id),q=membership(state,id);if(!p)return;showDialog('Profil',`<div class="profile-view">${profileCard(p)}</div><p class="subtext profile-squad-label">${q?escape(q.name):'Sans escouade'}</p>`,null,()=>{});}
const optionList=(values,value)=>values.map(t=>`<option value="${escape(t)}" ${t===value?'selected':''}>${escape(t)}</option>`).join('');

function squadForm(q,template,joinOverride){
 if(q&&!canManage(state,q))return toast('La modification est réservée au chef de cette squad ou aux admins.',true);
 const defaults=q||template,source=mySquad(),joinOnCreate=joinOverride??!source;
 let appearance=squadAppearance(defaults);
 let slots=q?structuredClone(q.slots):template?template.roles.map((role,i)=>({id:uid(),role,playerId:i===0&&joinOnCreate?state.currentUserId:null})):[{id:uid(),role:'Infanterie',playerId:joinOnCreate?state.currentUserId:null}];
 const customValues=new Map(slots.filter(t=>roleChoice(t.role)===CUSTOM_ROLE).map(t=>[t.id,t.role]));
 const customSlots=new Set(customValues.keys());
 showDialog(q?'Modifier l’escouade':'Créer une escouade',`${!q&&templates.items.length?`<label class="field"><span>Partir d’un modèle</span><select id="squad-template-select"><option value="">Composition personnalisée</option>${templates.items.map(t=>`<option value="${escape(t.id)}" ${template?.id===t.id?'selected':''}>${escape(t.name)}</option>`).join('')}</select></label>`:''}<label class="field"><span>Nom de l’escouade</span><input name="name" required maxlength="40" placeholder="Ex. INFANTERIE ALPHA" value="${escape(defaults?.name||'')}"></label><div class="form-row"><label class="field"><span>Spécialité</span><select name="kind">${optionList(TYPES,defaults?.type)}</select></label><label class="field"><span>Ambiance du vocal</span><select name="mood">${optionList(MOODS,defaults?.mood)}</select></label></div><div class="appearance-editor"><fieldset><legend>Icône</legend><div class="appearance-icons">${SQUAD_ICONS.map(([id,label])=>`<button type="button" class="appearance-choice ${appearance.icon===id?'selected':''}" data-squad-icon="${id}" aria-label="${label}" aria-pressed="${appearance.icon===id}" title="${label}">${squadIcon(id)}</button>`).join('')}</div></fieldset><fieldset><legend>Couleur du contour</legend><div class="appearance-colors">${SQUAD_COLORS.filter(([color])=>color!=='#e6c34b').map(([color,label])=>`<button type="button" class="appearance-choice ${appearance.color===color?'selected':''}" data-squad-color="${color}" style="--choice-color:${color}" aria-label="${label}" aria-pressed="${appearance.color===color}" title="${label}"><span></span></button>`).join('')}</div></fieldset></div>${!q?`<label class="check"><input type="checkbox" name="joinSquad" ${joinOnCreate?'checked':''}> ${source?'Quitter '+escape(source.name)+' et rejoindre la nouvelle squad':'Rejoindre cette escouade'}</label>`:''}<div class="slot-editor-heading"><span>Postes de l’escouade</span><span id="slot-count"></span></div><div id="slot-editor"></div><button type="button" class="btn ghost" id="add-slot">${icon('plus')}Ajouter une place</button><p class="slot-editor-hint">${q?'Les places occupées restent attribuées à leurs membres.':'Le premier joueur qui rejoint devient chef.'} Choisis « Autre » pour un poste personnalisé.</p><label class="check"><input type="checkbox" name="saveTemplate">Enregistrer aussi cette composition comme modèle sur ce PC</label>`,q?'Enregistrer':'Créer l’escouade',async data=>{
   if(slots.some(t=>!t.role.trim()))throw new Error('Renseigne le nom de chaque poste personnalisé.');
   const cleanSlots=slots.map(t=>({...t,role:t.role.trim()}));
   const action={type:q?'edit':'create',squadId:q?.id,name:data.get('name'),kind:data.get('kind'),mood:data.get('mood'),...appearance};
   if(q)action.slots=cleanSlots;else{action.join=data.has('joinSquad');if(action.join&&source)action.sourceSquadId=source.id;action.role=cleanSlots[0].role;action.roles=cleanSlots.slice(1).map(t=>t.role);}
   if(data.has('saveTemplate'))templates.save({name:action.name,type:action.kind,mood:action.mood,...appearance,roles:cleanSlots.map(t=>t.role)});
   await dispatch(action,q?'Escouade mise à jour.':'Escouade créée.');if(!q){roomMode='voice';if(action.join)nav('mine');else{selected=state.squads.at(-1)?.id;nav('detail');}}
 });
 const templateSelect=$('#squad-template-select');if(templateSelect)templateSelect.onchange=()=>squadForm(null,templates.items.find(t=>t.id===templateSelect.value),modal.querySelector('[name=joinSquad]')?.checked);
 for(const el of modal.querySelectorAll('[data-squad-icon],[data-squad-color]'))el.onclick=()=>{
   const kind=el.dataset.squadIcon?'icon':'color';appearance[kind]=el.dataset.squadIcon||el.dataset.squadColor;
   for(const choice of el.parentElement.children){const active=choice===el;choice.classList.toggle('selected',active);choice.setAttribute('aria-pressed',active);}
 };
 const drawSlots=(focusId,customFocus=false)=>{
   $('#slot-editor').innerHTML=slots.map((t,i)=>{
     const custom=customSlots.has(t.id);
     const occupant=t.playerId?player(t.playerId):null;
     const isLeader=t.playerId&&(q?q.leaderId===t.playerId:t.playerId===state.currentUserId);
     return `<div class="slot-editor"><div class="slot-role-controls"><select aria-label="Poste ${i+1}" data-role-select="${escape(t.id)}">${PREDEFINED_ROLES.map(role=>`<option value="${escape(role)}" ${!custom&&role===t.role?'selected':''}>${escape(roleLabel(role))}</option>`).join('')}<option value="${CUSTOM_ROLE}" ${custom?'selected':''}>Autre</option></select>${custom?`<input aria-label="Poste personnalisé ${i+1}" maxlength="32" required placeholder="Nom du poste" value="${escape(roleLabel(t.role))}" data-slot-role="${escape(t.id)}">`:''}</div><small title="${escape(occupant?.name||'Place libre')}">${occupant?escape(occupant.name)+(isLeader?' · Chef':''):'Place libre'}</small>${!t.playerId?`<button type="button" aria-label="Supprimer la place ${i+1}" data-remove-slot="${escape(t.id)}" ${slots.length<=1?'disabled':''}>${icon('close')}</button>`:'<span class="slot-remove-spacer"></span>'}</div>`;
   }).join('');
   $('#slot-count').textContent=slots.length+' / 16';$('#add-slot').disabled=slots.length>=16;
   if(focusId)$('#slot-editor').querySelector(`[${customFocus?'data-slot-role':'data-role-select'}="${CSS.escape(focusId)}"]`)?.focus();
 };
 $('#slot-editor').addEventListener('change',e=>{
   const id=e.target.dataset.roleSelect;if(!id)return;
   const slot=slots.find(t=>t.id===id),value=e.target.value;
   if(value===CUSTOM_ROLE){customSlots.add(id);slot.role=customValues.get(id)||'';}
   else{customSlots.delete(id);slot.role=value;}
   drawSlots(id,value===CUSTOM_ROLE);
 });
 $('#slot-editor').addEventListener('input',e=>{const id=e.target.dataset.slotRole;if(id){slots.find(t=>t.id===id).role=e.target.value;customValues.set(id,e.target.value);}});
 $('#slot-editor').addEventListener('click',e=>{
   const b=e.target.closest('[data-remove-slot]');if(!b)return;
   const id=b.dataset.removeSlot,index=slots.findIndex(t=>t.id===id);
   if(slots[index]?.playerId||slots.length<=1)return;
   slots=slots.filter(t=>t.id!==id);customSlots.delete(id);customValues.delete(id);
   drawSlots(slots[Math.min(index,slots.length-1)]?.id);
 });
 const joinChoice=modal.querySelector('[name=joinSquad]');if(joinChoice)joinChoice.onchange=()=>{slots.forEach(t=>{if(t.playerId===state.currentUserId)t.playerId=null;});if(joinChoice.checked)slots[0].playerId=state.currentUserId;drawSlots();};
 $('#add-slot').onclick=()=>{if(slots.length>=16)return;const slot={id:uid(),role:'Infanterie',playerId:null};slots.push(slot);drawSlots(slot.id);};
 drawSlots();
}
function assignForm(squadId,slotId){
 const sources=new Map(state.players.map(p=>[p.id,membership(state,p.id)]));
 const available=state.players.filter(p=>{const source=sources.get(p.id);return !source||me().admin&&source.id!==squadId;});
 if(!available.length)return toast('Aucun joueur disponible.',true);
 showDialog('Affecter un joueur',`<label class="field"><span>Rechercher un joueur</span><input id="assign-player-search" type="search" autocomplete="off" placeholder="Pseudo…" aria-label="Rechercher un joueur à affecter"></label><label class="field"><span>Joueur</span><select name="player" size="7"></select></label><p id="assign-empty" class="subtext" hidden>Aucun joueur trouvé.</p>`,'Affecter',data=>{const playerId=data.get('player'),source=sources.get(playerId);return dispatch(source?{type:'transferPlayer',squadId,slotId,playerId,sourceSquadId:source.id}:{type:'assign',squadId,slotId,playerId},source?'Joueur transféré.':'Joueur affecté.');});
 const input=$('#assign-player-search'),select=$('#dialog-form [name=player]'),submit=$('#dialog-form [type=submit]');
 const refresh=()=>{const old=select.value,players=searchPlayers(available,input.value);select.innerHTML=players.map(p=>{const source=sources.get(p.id);return `<option value="${escape(p.id)}">${escape(p.name)}${source?' · '+escape(source.name):''}</option>`;}).join('');if(players.some(p=>p.id===old))select.value=old;else if(players.length)select.value=players[0].id;select.disabled=!players.length;submit.disabled=!players.length;$('#assign-empty').hidden=!!players.length;};const updateLabel=()=>{submit.textContent=sources.get(select.value)?'Transférer':'Affecter';};
 input.oninput=()=>{refresh();updateLabel();};select.onchange=updateLabel;refresh();updateLabel();input.focus();
}
async function dropSquadPlayer(sourceSquadId,playerId,squadId){
 if(!me().admin)return;
 const source=squad(sourceSquadId)?.slots.find(slot=>slot.playerId===playerId);
 const target=squad(squadId),vacancies=target?.slots.filter(slot=>!slot.playerId)||[];
 if(!source||!vacancies.length)throw new Error('La composition a changé. Réessaie depuis les escouades.');
 const transfer=slotId=>dispatch({type:'transferPlayer',squadId,slotId,playerId,sourceSquadId},'Joueur transféré dans '+target.name+'.');
 const sameRole=vacancies.find(slot=>roleLabel(slot.role)===roleLabel(source.role));
 if(sameRole||vacancies.length===1)return transfer((sameRole||vacancies[0]).id);
 const options=vacancies.map((slot,i)=>`<option value="${escape(slot.id)}">${escape(roleLabel(slot.role))} · place ${i+1}</option>`).join('');
 showDialog('Transférer '+player(playerId).name,`<label class="field"><span>Poste dans ${escape(target.name)}</span><select name="slot" required>${options}</select></label>`,'Transférer',data=>transfer(data.get('slot')));
}
function transferMemberForm(q,playerId,guest=false){
 if(!me().admin||!q)return;
 const source=membership(state,playerId);
 const targets=(guest?[q]:state.squads.filter(team=>team.id!==q.id)).filter(team=>team.slots.some(slot=>!slot.playerId));
 if(!targets.length)return toast('Aucun poste libre dans une autre escouade.',true);
 const options=targets.map(team=>`<optgroup label="${escape(team.name)}">${team.slots.filter(slot=>!slot.playerId).map((slot,index)=>`<option value="${escape(slot.id)}">${escape(roleLabel(slot.role))} · place ${index+1}</option>`).join('')}</optgroup>`).join('');
 showDialog((source?'Transférer ':'Affecter ')+player(playerId).name,`<label class="field"><span>Escouade et poste</span><select name="slot" required>${options}</select></label>`,source?'Transférer':'Affecter',data=>{
  const slotId=data.get('slot'),squadId=targets.find(team=>team.slots.some(slot=>slot.id===slotId))?.id;
  return dispatch(source?{type:'transferPlayer',squadId,slotId,playerId,sourceSquadId:source.id}:{type:'assign',squadId,slotId,playerId},source?'Joueur transféré.':'Joueur affecté.');
 });
}
function manageMember(q,id){ const p=player(id);showDialog('Gérer '+p.name,`<p class="dialog-description">${escape(q.name)} · ${escape(roleLabel(q.slots.find(t=>t.playerId===id).role))}</p><label class="field" style="margin-top:20px"><span>Action</span><select name="operation">${q.leaderId!==id?`<option value="leader">Transférer le commandement</option><option value="deputy">${isDeputy(q,id)?'Retirer le rôle adjoint':'Nommer adjoint'}</option><option value="remove">Retirer de l’escouade</option>`:'<option value="none">Chef actuel — choisis un autre membre pour transférer</option>'}</select></label><p class="subtext">Le transfert est immédiat. Le poste occupé reste le même.</p>`,'Appliquer',async data=>{const type=data.get('operation');if(type==='none')return;await dispatch({type,squadId:q.id,playerId:id,...(type==='deputy'?{enabled:!isDeputy(q,id)}:{})},'Composition mise à jour.');});}
async function exportState(){if(window.desktop){if(await window.desktop.export(state))toast('Sauvegarde exportée.');}else{const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='hex-escouades.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}
async function importState(){
 if(!window.desktop)return toast('Import disponible dans l’application Windows.',true);
 const imported=await window.desktop.import();if(!imported)return;validateState(imported);
 confirmDialog('Remplacer la composition ?',`Cette sauvegarde contient ${imported.squads.length} escouade(s) et ${imported.players.length} joueur(s). Elle remplacera les données locales actuelles. Exporte-les d’abord si tu souhaites les conserver.`,'Importer',async()=>{state=await persist(imported);loadError=null;render();toast('Sauvegarde importée.');});
}
function setMonitorVolume(value){const level=splitOutputGain(value/100);if(micMonitor)micMonitor.volume=level.volume;if(micMonitorGraph)micMonitorGraph.gain.gain.value=level.boost;}
function stopMic(){lastMicLevelDb=null;
 micMonitorGraph?.close();micMonitorGraph=null;
 if(micMonitor){micMonitor.pause();micMonitor.srcObject=null;micMonitor.remove();micMonitor=null;}if(voice.monitoring){voice.monitoring=false;voice.applyTransmit();}
 if(frameId)clearInterval(frameId);frameId=null;if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;micMode=null;
 micGraph?.stream.getTracks().forEach(t=>t.stop());micGraph=null;if(audioContext)audioContext.close().catch(()=>{});audioContext=null;
 document.querySelectorAll('.speech-ring').forEach(el=>{el.classList.remove('is-speaking');el.setAttribute('aria-label','Activité vocale indisponible');});
}
async function toggleMic(mode='test'){
 if(micStarting)return;
 if(stream&&micMode===mode){stopMic();render();return;}
 stopMic();micStarting=true;
 if($('#mic-status'))$('#mic-status').textContent='Ouverture du microphone…';
 const accountId=state?.currentUserId;
 try{
  const recovered=await captureMicrophone(state.settings);stream=recovered.stream;
  if(Object.keys(recovered.changes).length)await voice.onDeviceRecovery(recovered.changes);
  if(!state||state.currentUserId!==accountId||mode==='test'&&page!=='settings'){stopMic();return;}
  micMode=mode;
  await refreshAudioDevices();
  micGraph=await microphoneGraph(stream,state.settings.inputVolume);audioContext=micGraph.context;const analyser=micGraph.analyser;
  if(mode==='test'){voice.monitoring=true;await voice.applyTransmit();micMonitor=document.createElement('audio');micMonitor.dataset.micMonitor='true';micMonitorGraph=receivedAudioGraph(audioContext,micGraph.stream.getAudioTracks()[0]);micMonitor.srcObject=micMonitorGraph.stream;setMonitorVolume(state.settings.outputVolume);if(state.settings.output&&micMonitor.setSinkId)await micMonitor.setSinkId(state.settings.output);document.body.append(micMonitor);await micMonitor.play();}
  const samples=new Float32Array(analyser.fftSize),isVoice=createVoiceGate();render();
  const tick=()=>{
   if(!stream)return;analyser.getFloatTimeDomainData(samples);const rms=rmsLevel(samples);lastMicLevelDb=20*Math.log10(Math.max(rms,1e-8));const active=isVoice(rms,performance.now(),thresholdAmplitude(gatePreview??state.settings.vadThresholdDb));
   if(!shared)document.querySelectorAll(`[data-speaker="${CSS.escape(accountId)}"]`).forEach(el=>{el.classList.toggle('is-speaking',active);el.setAttribute('aria-label',active?'Voix détectée au microphone local':'Microphone local silencieux');});
   updateMicMeter(rms,state.settings,gatePreview);
  };tick();frameId=setInterval(tick,50);
 }catch(error){
  stopMic();render();const msg=error.name==='NotAllowedError'?'Accès au microphone refusé. Autorise les applications de bureau dans les réglages microphone de Windows.':error.name==='NotFoundError'?'Aucun microphone détecté. Branche un micro puis réessaie.':error.name==='OverconstrainedError'?'Ce microphone n’est plus disponible. Sélectionne celui par défaut.':'Impossible d’ouvrir le microphone : '+error.message;
  if($('#mic-status'))$('#mic-status').textContent=msg;toast(msg,true);
 }finally{micStarting=false;}
}

document.addEventListener('toggle',e=>{const id=e.target.dataset.operationDetails;if(id&&state)operationDetails.set(detailsKey(id),e.target.open);},true);
document.addEventListener('click',async e=>{
 const target=e.target.closest('[data-nav],[data-action],[data-chat-select],[data-chat-create],[data-chat-delete]');if(!target)return;
 if($('#tour') && !['close','minimize','maximize'].includes(target.dataset.action))return;
  if(target.dataset.chatSelect){openTextChannel(target.dataset.chatSelect);return;}
  if(target.hasAttribute('data-chat-create')){createTextChannel();return;}
  if(target.dataset.chatDelete){deleteTextChannel(target.dataset.chatDelete);return;}
  if(target.dataset.nav){if(target.dataset.nav==='operations')roomMode='voice';nav(target.dataset.nav);return;}
 const action=target.dataset.action,id=target.dataset.id;
 const pending=['join','moveSlot','joinOperation','leaveOperation','briefing','voiceSquad','voiceChannel','voiceBriefing','voiceLobby','voiceVisit','voiceConnect','voiceHome','cameraToggle','screenToggle','refreshDiagnostics','updatesCheck','receptionRepair','receptionAnalyze'].includes(action);
 if(target.dataset.pending==='yes')return;
 if(pending){target.dataset.pending='yes';target.setAttribute('aria-busy','true');target.classList.add('action-pending');}
 try{
  if(action==='squadMenu'){const r=target.getBoundingClientRect();voiceMenu.open(id,r.right,r.bottom,target);return;}
  if(action==='planningWeek'){await planningView.refresh(target.dataset.week);return;}
  if(action==='planningDay'){planningView.selectDay(target.dataset.day);return;}
  if(action==='planningAnswer'){await planningView.answer(target.dataset.day,target.dataset.status);return;}
  if(action==='planningRefresh'){await planningView.refresh();return;}
  if(['minimize','maximize','close'].includes(action)){window.desktop?.[action]();return;}
  if(['mine','operations'].includes(action)){if(action==='operations')roomMode='voice';nav(action);return;}
  if(action==='toggleMembers'){toggleMembersPanel();return;}
  if(action==='memberPanelFilter'){memberPanelFilter=target.dataset.filter;updateMembersPanel();updateSpeakerIndicators($('#members-panel'));return;}
  if(action==='overlayPlace'){overlayInfo=await window.desktop.placeOverlay();refreshOverlayPanel();return;}
  if(action==='overlayPlacementCancel'){overlayInfo=await window.desktop.finishOverlayPlacement(false);refreshOverlayPanel();return;}
  if(action==='toggleTextRail'){textRailCollapsed=!textRailCollapsed;localStorage.setItem('hex-text-rail-collapsed',textRailCollapsed?'yes':'no');refreshRail();return;}
  if(action==='dismiss'){modal.close();return;}
  if(action==='tutorial'){startTour();return;}
  if(action==='logout'){startupNotices.cancel();stopCameraPreview();await voice.disconnect();stopMic();remoteSpeaking.clear();remoteVoiceStates.clear();voiceUsers=[];await window.desktop.logout();state=null;channelsView.reset();planningView.reset();scrollPositions.clear();roomMode='voice';document.body.classList.remove('channel-layout');railWasVisible=false;page='operations';query='';filter='all';await start();return;}
  if(action==='auth-mode'){authMode=authMode==='register'?'login':authMode==='reset'?'login':'register';renderAuth();return;}
  if(action==='show-password'){const input=$('#auth-password');input.type=input.type==='password'?'text':'password';target.textContent=input.type==='password'?'Afficher':'Masquer';return;}
  if(action==='toggleSquadGroup'){
   const {surface,group}=target.dataset;
   if(surface==='page'&&query.trim()){
    if(searchCollapsed.has(group))searchCollapsed.delete(group);else searchCollapsed.add(group);
   }else groupPreferences.toggle(surface,group);
   if(surface==='rail')refreshRail();else updateSquadResults();
   return;
  }
  if(action==='toggleSquadRoster'){if(expandedRosters.has(id))expandedRosters.delete(id);else expandedRosters.add(id);updateSquadResults();return;}
  if(action==='voiceBriefing'){const op=state.operations.find(o=>o.id===target.dataset.briefingOperation),access=briefingAccess(state,op);if(!access.allowed)throw new Error('Ce briefing est réservé aux escouades rassemblées et aux admins.');await connectVoiceTarget(access.visitSquadId);render();return;}
  if(action==='voiceChannel'){const voiceTarget=shared?squadVoiceTarget(id):null;if(!voiceTarget){selected=id;roomMode='voice';nav('detail');return;}if(!squad(id))throw new Error('Escouade introuvable.');await connectVoiceTarget(voiceTarget);render();return;}
  if(action==='squadVoiceLink'){if(voiceLinkAction(squad(id))==='unlink')await unlinkSquadVoice(id);else linkSquadVoiceForm(id);return;}
  if(action==='detail'){selected=id;roomMode='voice';nav('detail');return;}
  if(action==='create'){squadForm();return;}
  if(action==='edit'){squadForm(squad(id));return;}
  if(action==='discordLink'){const status=await window.desktop.discordStatus();if(!status.enabled)throw new Error('Le bot Discord est en cours de configuration.');if(status.linked){showDialog('Compte Discord',`<p class="dialog-description">Compte associé : ${escape(status.discordId)}</p>`,'Dissocier',async()=>{await window.desktop.discordUnlink();toast('Compte Discord dissocié.');});}else{const link=await window.desktop.discordCode();showDialog('Lier mon compte Discord',`<p class="dialog-description">Dans le serveur Discord, envoie cette commande au bot HEXAGONE. Le code est à usage unique et valable 10 minutes.</p><label class="field"><span>Commande Discord</span><input id="discord-link-command" readonly value="/hex-lier ${escape(link.code)}"></label>${button('Copier la commande','copyDiscordCode','','gold')}`,null,()=>{});}return;}
  if(action==='copyDiscordCode'){await window.desktop.copyText($('#discord-link-command').value);toast('Commande copiée.');return;}
  if(action==='profile'){profileForm();return;}
  if(action==='viewProfile'){viewProfile(target.dataset.player);return;}
  if(action==='createOperation'){operationForm();return;}
  if(action==='deletePlayer'){const targetPlayer=player(target.dataset.player);if(!me().admin||!targetPlayer)return;confirmDialog('Supprimer '+targetPlayer.name+' ?', 'Le compte et ses affectations seront supprimés. Les anciens messages resteront affichés comme « Ancien membre ».','Supprimer le compte',()=>dispatch({type:'deletePlayer',playerId:targetPlayer.id},'Compte supprimé.'));return;}
  if(action==='editOperation'){operationForm(state.operations.find(o=>o.id===id));return;}
  if(action==='joinOperation'||action==='leaveOperation'||action==='briefing'){
    const mine=squad(target.dataset.squadId)||mySquad();
   if(!mine)throw new Error('Crée ou rejoins une escouade d’abord.');
    const o=state.operations.find(o=>o.id===id);
    const type=action==='joinOperation'?'operationJoin':action==='leaveOperation'?'operationLeave':o.briefingSquadIds.includes(mine.id)?'briefingLeave':'briefingJoin';
    await dispatch({type,operationId:id,squadId:mine.id},type==='briefingJoin'?shared?'Squad rassemblée : les clients connectés rejoignent le briefing.':'Squad attendue au briefing. Le vocal partagé nécessite le serveur.':type==='briefingLeave'?'Squad retirée de la préparation du briefing.':'Inscription de la squad mise à jour.');return;
  }
  if(action==='deleteOperation'){confirmDialog('Supprimer cette opération ?','Les escouades et leurs membres sont conservés. Leur inscription et la préparation du briefing seront retirées.','Supprimer',()=>dispatch({type:'operationDelete',operationId:id},'Opération supprimée.'));return;}
  if(action==='serverSettings'){configureServerDialog();return;}
  if(action==='invitation'){const result=await window.desktop.invitation();showDialog('Inviter la team',`<p class="dialog-description">Partage ce code avec les joueurs pour créer leur compte sur ce serveur.</p><label class="field"><span>Code de la team</span><input readonly value="${escape(result.joinCode)}"></label>`,null,()=>{});return;}
  if(action==='voiceConnect'){if(voice.enabled)await voice.disconnect();else await connectHome();render();return;}
  if(action==='voiceSquad'){if(!belongsToSquad(state,id))throw new Error('Rejoins d’abord cette escouade.');if(voice.enabled&&voice.primaryRoom?.state==='connected'&&voice.rooms.get('primary')?.channel.squadId===id)await voice.disconnect();else{await connectVoiceTarget(id);}render();return;}
  if(action==='voiceLobby'){await connectVoiceTarget('lobby');render();return;}
  if(action==='locateVoice'){locateVoice();return;}
  if(action==='voiceMute'){voice.setMute(!voice.muted);return;}
  if(action==='voiceDeafen'){voice.setDeafen(!voice.deafened);return;}
  if(action==='voiceAudio'){await voice.startAudio();return;}
  if(action==='voiceVisit'){await connectVoiceTarget(id);render();return;}
  if(action==='voiceHome'){await window.desktop.visitVoice(null);if(voice.enabled)await voice.sync(state.settings);render();return;}
  if(action==='activity'){await toggleMic('activity');return;}
  if(action==='moveSlot'){await dispatch({type:'moveSlot',squadId:id,slotId:target.dataset.slot},'Ton poste a été changé.');return;}
  if(action==='join'){chooseSlot(squad(id),target.dataset.slot);return;}
  if(action==='leave'){confirmDialog('Quitter l’escouade ?','Ta place sera libérée.','Quitter',()=>dispatch({type:'leave',squadId:id},'Tu as quitté l’escouade.'));return;}
  if(action==='delete'){confirmDialog('Dissoudre cette escouade ?',`L’escouade ${squad(id).name} sera supprimée et tous ses membres redeviendront disponibles.`,'Dissoudre',async()=>{await dispatch({type:'delete',squadId:id},'Escouade dissoute.');nav('operations');});return;}
  if(action==='assign'){assignForm(id,target.dataset.slot);return;}
  if(action==='member'){manageMember(squad(id),target.dataset.player);return;}
  if(action==='transferMember'){transferMemberForm(squad(id),target.dataset.player,target.dataset.guest==='true');return;}
  if(action==='messageReaction'){await channelsView.react(target.dataset.message,target.dataset.emoji);modal.close();return;}
  if(action==='messagePins'){await showPinnedMessages();return;}
  if(action==='jumpPin'){modal.close();await channelsView.jumpTo(target.dataset.message);return;}
  if(action==='copyValue'){await window.desktop.copyText(target.dataset.copyValue);toast('Copié.');return;}
  if(action==='passwordResetCode'){if(!me().admin)return;const p=player(target.dataset.player);confirmDialog('Réinitialiser le mot de passe de '+p.name+' ?', 'Un code valable 30 minutes permettra au joueur de choisir un nouveau mot de passe.','Créer le code',async()=>{const value=await window.desktop.passwordResetCode(p.id);setTimeout(()=>showDialog('Code pour '+value.name,`<p class="dialog-description">Transmets ce code au joueur. Il devra cliquer sur « Mot de passe oublié ? » à la connexion. Usage unique, valable 30 minutes.</p><label class="field"><span>Code de récupération</span><input readonly value="${escape(value.code)}" aria-label="Code de récupération"></label>${button('Copier le code','copyValue',`data-copy-value="${escape(value.code)}"`,'gold')}`,null,()=>{}),0);});return;}
  if(action==='forgotPassword'){authMode='reset';renderAuth();return;}
  if(action==='rights'){if(!me().admin)return;const p=player(target.dataset.player);showDialog('Permissions de '+p.name,`<p class="dialog-description">Les grades sont attribués par les admins. Le chef actuel d’une escouade dépend de sa composition.</p><label class="check"><input type="checkbox" name="admin" ${p.admin?'checked':''}>Admin · gérer les escouades et les effectifs</label><label class="check"><input type="checkbox" name="squadLeader" ${p.squadLeader?'checked':''}>Squad leader · grade permanent</label><label class="check"><input type="checkbox" name="commander" ${p.commander?'checked':''}>Commandant · réseau leaders et annonces générales</label>`,'Enregistrer',data=>dispatch({type:'rights',playerId:p.id,admin:data.has('admin'),commander:data.has('commander'),squadLeader:data.has('squadLeader')},'Permissions enregistrées.'));return;}
  if(action==='overlayPreview'){await window.desktop.previewOverlay();return;}
  if(action==='audio'){settingsTab='voice';nav('settings');return;}
  if(action==='settingsTab'){openSettingsTab(target.dataset.tab);return;}
  if(action==='radioShortcut'){await shortcutForm('personal',voice.radioBindings.find(b=>b.id===id));return;}
  if(action==='radioTargets'){radioTargetsForm(voice.radioBindings.find(b=>b.id===id));return;}
  if(action==='removeRadio'){await voice.configureRadioBindings(voice.radioBindings.filter(b=>b.id!==id));render();return;}
  if(action==='shortcut'){await shortcutForm(target.dataset.kind);return;}
  if(action==='customShortcut'){await shortcutForm(null,voice.bindings.find(b=>b.id===id));return;}
  if(action==='removeShortcut'){await voice.configureBindings(voice.bindings.filter(b=>b.id!==id));render();return;}
  if(action==='templates'){templateLibrary();return;}
  if(action==='saveSquadTemplate'){const q=mySquad();if(q){templates.save(q);templateLibrary();toast('Composition enregistrée, sans les joueurs.');}return;}
  if(action==='useTemplate'){squadForm(null,templates.items.find(t=>t.id===id));return;}
  if(action==='removeTemplate'){confirmDialog('Supprimer ce modèle ?','Les escouades existantes sont conservées.','Supprimer',async()=>{templates.remove(id);setTimeout(templateLibrary,0);});return;}
  if(action==='renameTemplate'){const t=templates.items.find(t=>t.id===id);if(t)showDialog('Renommer le modèle',`<label class="field"><span>Nom du modèle</span><input name="name" required maxlength="40" value="${escape(t.name)}"></label>`,'Enregistrer',async data=>{templates.save({...t,name:data.get('name')},id);setTimeout(templateLibrary,0);});return;}
  if(action==='watchMedia'){voice.watchMedia(target.dataset.playerId,target.dataset.source);page='media';render();return;}
  if(action==='stopWatching'){voice.watchMedia(null);nav('mine');return;}
  if(action==='screenToggle'){if(voice.screenEnabled)await voice.stopScreen();else await screenPicker();return;}
  if(action==='cameraToggle'){const enabled=!voice.cameraEnabled;await voice.setCamera(enabled);if(enabled&&![...voice.watching].some(key=>key!==state.currentUserId+':camera')){voice.watchMedia(state.currentUserId,'camera');page='media';render();}return;}
  if(action==='cameraPreview'){await toggleCameraPreview();return;}
  if(action==='receptionAnalyze'){await analyzeReception();return;}
  if(action==='receptionCopy'){if(receptionResult&&receptionScope===serverAddress+'|'+state.currentUserId){await window.desktop.copyText(JSON.stringify(receptionResult.report,null,2));toast('Diagnostic copié.');}return;}
  if(action==='receptionRepair'){await voice.repairParticipant(target.dataset.player);toast('Écoute relancée.');return;}
  if(action==='refreshDiagnostics'){await refreshAudioDevices();updateDiagnostics();return;}
  if(action==='chooseSlot'){chooseSlot(squad(id));return;}
  if(action==='audioDevices'){await refreshAudioDevices();return;}
  if(action==='updateNow'){const result=updateState.phase==='ready'?updateState:await window.desktop.updatesCheck();if(result.phase==='ready'){await voice.disconnect();stopMic();await window.desktop.updatesInstall();}return;}
  if(action==='updatesCheck'){await window.desktop.updatesCheck();return;}
  if(action==='updatesInstall'){await voice.disconnect();stopMic();await window.desktop.updatesInstall();return;}
  if(action==='soundTest'){voice.sounds.configure(state.settings,voice.deafened);await voice.sounds.play('join');if(voice.sounds.error)toast(voice.sounds.error,true);return;}
  if(action==='mic'){await toggleMic('test');return;}
  if(action==='export'){await exportState();return;}
  if(action==='import'){await importState();return;}
 }catch(error){toast(friendlyError(error),true);}finally{if(pending){delete target.dataset.pending;target.removeAttribute('aria-busy');target.classList.remove('action-pending');}}
});
document.addEventListener('keydown',e=>{
 if(e.target.id!=='settings-search'||e.isComposing)return;
 if(e.key==='Escape'){e.preventDefault();filterSettings('');}
 else if(e.key==='Enter'){
  const first=$('#settings-results [data-tab]');
  if(first){e.preventDefault();openSettingsTab(first.dataset.tab,true);}
 }
});
document.addEventListener('input',e=>{if(e.target.id==='settings-search'){filterSettings(e.target.value);return;}if(e.target.id==='member-panel-search'){memberPanelQuery=e.target.value;updateMembersPanel();updateSpeakerIndicators($('#members-panel'));return;}if(e.target.id==='members-search'){membersQuery=e.target.value;patchHTML($('#admin-member-rows'),memberRows());return;}if(e.target.id==='search'){query=e.target.value;searchCollapsed.clear();updateSquadResults();}if(e.target.dataset.setting==='vadThresholdDb'){gatePreview=Number(e.target.value);voice.vadPreview=gatePreview;for(const range of document.querySelectorAll('[data-setting=vadThresholdDb]'))if(range!==e.target)range.value=gatePreview;const out=$('[data-vad-threshold]');if(out)out.textContent=e.target.value+' dB';const marker=$('#mic-threshold');if(marker)marker.style.left=meterPercent(Number(e.target.value))+'%';}if(e.target.dataset.setting){const volume=document.querySelector('[data-volume-for="'+CSS.escape(e.target.dataset.setting)+'"]');if(volume)volume.textContent=e.target.value+' %';const out=e.target.dataset.setting==='squadVolume'?'#squad-output':'#leaders-output';if($(out))$(out).textContent=e.target.value+'%';}});
document.addEventListener('change',async e=>{try{if(e.target.id==='settings-directory-select'){openSettingsTab(e.target.value,true);return;}if(e.target.dataset.channelEar){await dispatch({type:'settings',values:{[e.target.dataset.channelEar]:e.target.value}});return;}if(e.target.id==='camera-select'){stopCameraPreview();const device=e.target.value;if(voice.cameraEnabled)await voice.setCamera(false);voice.cameraDevice=device;localStorage.setItem('hex-camera-device',device);return;}if(e.target.id==='channel-experiment'){channelExperiment=e.target.checked;localStorage.setItem('hex-channel-experiment',channelExperiment?'on':'off');if(!channelExperiment){roomMode='voice';channelsView.reset();}render();if(channelExperiment&&shared)channelsView.refresh(state);return;}if(e.target.hasAttribute('data-voice-mode')){await voice.configure({mode:e.target.value});render();return;}if(e.target.id==='audio-profile'){const value=e.target.value,presets={standard:{noiseSuppression:true,echoCancellation:true,autoGainControl:false},studio:{noiseSuppression:false,echoCancellation:false,autoGainControl:false},custom:{}};await dispatch({type:'settings',values:{audioProfile:value,...presets[value]}});if(stream)await stream.getAudioTracks()[0].applyConstraints(captureOptions(state.settings));return;}if(e.target.dataset.audioToggle){await dispatch({type:'settings',values:{[e.target.dataset.audioToggle]:e.target.checked,audioProfile:'custom'}});if(stream)await stream.getAudioTracks()[0].applyConstraints(captureOptions(state.settings));return;}if(e.target.id==='filter'){filter=e.target.value;updateSquadResults();}if(e.target.dataset.setting){const focusGate=e.target.id==='gate-on-meter'&&document.activeElement===e.target;if(e.target.dataset.setting==='vadThresholdDb'){gatePreview=null;voice.vadPreview=null;}if(micGraph&&e.target.dataset.setting==='inputVolume')micGraph.gain.gain.value=Number(e.target.value)/100;await dispatch({type:'settings',values:{[e.target.dataset.setting]:Number(e.target.value)}});if(focusGate)$('#gate-on-meter')?.focus({preventScroll:true});}if(e.target.id==='ducking')await dispatch({type:'settings',values:{ducking:e.target.checked}});if(e.target.id==='mic-select'){stopMic();await dispatch({type:'settings',values:{mic:e.target.value}});}if(e.target.id==='output-select')await dispatch({type:'settings',values:{output:e.target.value}});if(e.target.id==='notification-sounds')await dispatch({type:'settings',values:{notificationSounds:e.target.checked}});}catch(error){toast(friendlyError(error),true);}});
window.addEventListener('pagehide',()=>{stopMic();stopCameraPreview();});
let authMode='register';
function renderAuth(error=''){playerMenu.close();channelMenu.close();messageMenu.close();if(authMode==='reset')return renderRecovery(error);
 $('#app').innerHTML=`${titlebar()}<main class="auth-shell"><section class="auth-intro"><div class="brand">${brand}<div><div class="brand-name">HEXAGONE</div><div class="brand-sub">WARDOGS COMPANION</div></div></div><div class="auth-message"><span class="eyebrow">Votre espace d’équipe</span><h1>Une équipe.<br>Un seul endroit.</h1><p>Crée ton escouade, choisis ton poste<br>et prépare ta prochaine partie.</p><div class="auth-line"></div><span class="auth-version">${escape(appVersion)} / WINDOWS</span></div></section><section class="auth-right"><div class="auth-top-info"><span data-top-update class="top-update-slot"></span><span class="build-label">HEXAGONE</span></div><form id="auth-form" class="auth-form"><div class="eyebrow">${authMode==='register'?'Première connexion':'Bon retour'}</div><h2>${authMode==='register'?'Créer un compte':'Se connecter'}</h2><p class="auth-subtitle">${authMode==='register'?'Un pseudo, un mot de passe. C’est tout.':'Retrouve tes escouades et tes réglages.'}</p><label class="field"><span>Pseudo</span><input id="auth-name" name="name" autocomplete="username" required minlength="2" maxlength="32" placeholder="Ton pseudo" value="${escape(authMode==='login'?localStorage.getItem('hex-last-name')||'':'')}"></label><label class="field"><span>Mot de passe</span><div class="password-field"><input id="auth-password" name="password" type="password" autocomplete="${authMode==='register'?'new-password':'current-password'}" required ${authMode==='register'?'minlength="8"':''} maxlength="128" placeholder="${authMode==='register'?'8 caractères minimum':'Ton mot de passe'}"><button type="button" data-action="show-password">Afficher</button></div></label>${shared&&authMode==='register'?`<label class="field"><span>Code de la team</span><input name="joinCode" required autocomplete="off" placeholder="Code fourni par un admin"></label>`:''}<label class="check auth-remember"><input type="checkbox" name="remember" id="auth-remember">Rester connecté</label><p class="error-text" id="auth-error" role="alert">${escape(error)}</p><button class="btn gold block auth-submit" type="submit">${authMode==='register'?'Créer mon compte':'Se connecter'} ${icon('arrow')}</button>${authMode==='login'?'<button type="button" class="auth-forgot" data-action="forgotPassword">Mot de passe oublié ?</button>':''}<p class="auth-switch">${authMode==='register'?'Déjà un compte ?':'Pas encore de compte ?'} <button type="button" data-action="auth-mode">${authMode==='register'?'Se connecter':'Créer un compte'}</button></p><p class="auth-local">${shared?'Compte partagé sur le serveur de la team.<br>Le vocal se rejoint après la connexion.':'Mode hors ligne : compte enregistré sur ce PC.'}<br><button type="button" class="server-link" data-action="serverSettings">${shared?escape(serverAddress):'Choisir le serveur de la team'}</button></p></form></section></main>`;
 $('#auth-form').onsubmit=async e=>{
  e.preventDefault();const button=e.target.querySelector('[type=submit]');button.disabled=true;$('#auth-error').textContent='';
  try{const data=new FormData(e.target);const result=await window.desktop[authMode]({name:data.get('name'),password:data.get('password'),joinCode:data.get('joinCode'),remember:data.get('remember')==='on'});$('#auth-password').value='';acceptSession(result);}
  catch(error){$('#auth-error').textContent=friendlyError(error);button.disabled=false;}
 };
}
function acceptSession(result){planningView.reset();settingsQuery='';memberPanelQuery='';memberPanelFilter='all';expandedRosters.clear();searchCollapsed.clear();membersQuery='';query='';filter='all';receptionResult=null;receptionScope=null;remoteVoiceStates=new Map((result.voiceStates||[]).map(v=>[v.userId,v]));voiceUsers=result.voiceUsers||[];onlineIds=result.onlineIds||[];state=result.state;localStorage.setItem('hex-last-name',me().name);render();if(channelExperiment&&shared)channelsView.refresh(state);startupNotices.prepare(serverAddress+'|'+state.currentUserId,appVersion,!!result.tutorialSeen);if(!result.tutorialSeen)startTour();else{if(!openRequestedPlanning()&&page==='planning'&&shared)void planningView.refresh();startupNotices.ready();}}
function renderRecovery(error=''){
 $('#app').innerHTML=`${titlebar()}<main class="recovery-layout"><form id="reset-form" class="auth-form"><div class="eyebrow">Récupération du compte</div><h2>Nouveau mot de passe</h2><p class="auth-subtitle">Demande un code temporaire à un admin de HEXAGONE.</p><label class="field"><span>Pseudo</span><input name="name" required autocomplete="username" maxlength="32" value="${escape(localStorage.getItem('hex-last-name')||'')}"></label><label class="field"><span>Code fourni par l’admin</span><input name="code" required maxlength="100" autocomplete="off"></label><label class="field"><span>Nouveau mot de passe</span><input name="password" type="password" required minlength="8" maxlength="128" autocomplete="new-password"></label><label class="field"><span>Confirmer le mot de passe</span><input name="confirm" type="password" required minlength="8" maxlength="128" autocomplete="new-password"></label><p class="error-text" role="alert" id="reset-error">${escape(error)}</p><button type="submit" class="btn gold block">Enregistrer le mot de passe</button><p class="auth-switch"><button type="button" data-action="auth-mode">Retour à la connexion</button></p></form></main>`;
 $('#reset-form').onsubmit=async e=>{e.preventDefault();const submit=e.target.querySelector('[type=submit]');submit.disabled=true;try{const data=new FormData(e.target);if(data.get('password')!==data.get('confirm'))throw new Error('Les deux mots de passe doivent être identiques.');await window.desktop.resetPassword({name:data.get('name'),code:data.get('code'),password:data.get('password')});localStorage.setItem('hex-last-name',data.get('name').trim());authMode='login';renderAuth();toast('Mot de passe réinitialisé. Connecte-toi avec le nouveau.');}catch(error){$('#reset-error').textContent=friendlyError(error);submit.disabled=false;}};
}
const tourSteps=[
 {page:'operations',target:'[data-nav="operations"]',title:'Escouades et briefing.',text:'Ici, tu retrouves les équipes créées. Clique sur « Créer une escouade » pour choisir son nom et ses postes. Les places libres se rejoignent depuis sa fiche. Le bouton « Créer une opération » définit le serveur et l’horaire. Les squads inscrites apparaissent sous leur salle de briefing.'},
 {page:'mine',target:'[data-nav="mine"]',title:'Ta squad, en un clic.',text:'Retrouve ta composition et ton poste dans « Mon escouade ». Le chef peut modifier les places, nommer un adjoint ou transmettre le commandement.'},
 {page:'operations',target:'.members-toggle',title:'Les membres de la team.',text:'Ce bouton ouvre la liste des membres à droite, avec leur grade et leur présence. Les admins gèrent les permissions et les mots de passe dans Réglages → Membres.'},
 {page:'settings',target:'[data-nav="settings"]',title:'Un dernier réglage avant de jouer.',text:'Choisis ton micro, ton casque, tes volumes et le mode de transmission de la squad ici. Rejoins ensuite le vocal depuis la barre latérale. Tu peux revoir ce guide depuis la barre latérale.'}
];
let tourIndex=0;
function startTour(){stopMic();if(modal.open)modal.close();tourIndex=0;drawTour();}
function drawTour(){
 $('#tour')?.remove();document.querySelectorAll('.tour-highlight').forEach(el=>el.classList.remove('tour-highlight'));
 const steps=tourSteps.filter(s=>s.page!=='players'||me().admin),step=steps[tourIndex];nav(step.page);const target=$(step.target);target.classList.add('tour-highlight');
 const overlay=document.createElement('div');overlay.id='tour';overlay.innerHTML=`<div class="tour-shade"></div><section class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tour-title"><div class="tour-top"><span>GUIDE RAPIDE · ${tourIndex+1} / ${steps.length}</span><button id="tour-skip">Passer</button></div><h2 id="tour-title">${step.title}</h2><p>${step.text}</p><div class="tour-bottom"><div class="tour-dots">${steps.map((_,i)=>`<span class="${i===tourIndex?'active':''}"></span>`).join('')}</div><div>${tourIndex?'<button class="btn ghost" id="tour-prev">Retour</button>':''}<button class="btn gold" id="tour-next">${tourIndex===steps.length-1?'C’est parti':'Suivant'} ${icon('arrow')}</button></div></div><p class="error-text" id="tour-error" role="alert"></p></section>`;document.body.append(overlay);
 const finish=async()=>{try{await window.desktop.tutorialDone();overlay.remove();if(!openRequestedPlanning())nav('operations');startupNotices.ready();}catch(e){$('#tour-error').textContent=friendlyError(e);}};
 $('#tour-skip').onclick=finish;$('#tour-next').onclick=()=>{if(tourIndex===steps.length-1)finish();else{tourIndex++;drawTour();}};if($('#tour-prev'))$('#tour-prev').onclick=()=>{tourIndex--;drawTour();};
 $('#tour-next').focus();
 overlay.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();finish();}if(e.key==='Tab'){const buttons=[...overlay.querySelectorAll('button')];const first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}};
}
function updateSpeakerIndicators(root=document,playerId){
 const self=state.currentUserId;
 const selector=playerId===undefined?'[data-speaker]':'[data-speaker="'+CSS.escape(playerId)+'"]';
 for(const el of root.querySelectorAll(selector)){
  const id=el.dataset.speaker,local=id===self,flags=local?{connected:voice.enabled,muted:voice.effectiveMuted,deafened:voice.deafened}:remoteVoiceStates.get(id),present=local||voiceUsers.some(p=>p.id===id),active=local?voice.enabled&&voice.speaking:networkOnline&&remoteSpeaking.get(id)?.speaking===true;
  const indicator=voiceIndicator(present?flags:{},active),muted=indicator==='muted'||indicator==='deafened';
  if(el.dataset.voiceState!==indicator){el.dataset.voiceState=indicator;el.classList.toggle('is-muted',indicator==='muted');el.classList.toggle('is-deafened',indicator==='deafened');const badge=el.querySelector('.voice-mute-badge');if(badge)badge.innerHTML=muted?icon(indicator==='deafened'?'headset':'mic').replace('</svg>','<path d="M3 3 21 21"/></svg>'):'';}
  if(shared||voice.enabled||muted)el.classList.toggle('is-speaking',indicator==='speaking');
  const label=indicator==='deafened'?'Casque et microphone coupés':indicator==='muted'?'Microphone coupé':indicator==='speaking'?'En train de parler':'Microphone au repos';el.title=label;el.setAttribute('aria-label',label);el.setAttribute('role','img');
 }
}
function updateVoiceOverlay(){
 const overlayState=overlayInfo.settings.enabled?voiceOverlayState(voice,state,remoteSpeaking,remoteVoiceStates,networkOnline,voiceUsers):{connected:false},overlay=JSON.stringify(overlayState);
 const ids=(overlayState.speakers||[]).map(p=>p.id).sort(),profileIds=ids.join('|');if(lastOverlayProfileState!==state.players||profileIds!==lastOverlayProfileIds){lastOverlayProfileState=state.players;lastOverlayProfileIds=profileIds;const profiles=JSON.stringify(ids.map(id=>({id,picture:player(id)?.picture||''})));if(profiles!==lastOverlayProfiles){lastOverlayProfiles=profiles;window.desktop.overlayProfiles(JSON.parse(profiles));}}
 if(overlay!==lastOverlayPayload){lastOverlayPayload=overlay;window.desktop.overlayActivity(overlayState);}
}
function updateVoiceRail(){
 const rail=$('#channel-rail');if(!rail)return;
 let position;
 for(const el of rail.querySelectorAll('[data-rail-briefing],[data-rail-squad]')){
  const html=el.hasAttribute('data-rail-briefing')?railBriefingPeople(el.dataset.railBriefing):railVoicePeople(el.dataset.railSquad);
  if(el.dataset.roster===html)continue;
  if(!position&&rail.scrollTop>0)position=readScroll(rail,{anchorAttribute:'data-scroll-anchor'});
  el.dataset.roster=html;
  animateReorder(el,()=>patchHTML(el,html));
 }
 for(const el of rail.querySelectorAll('[data-briefing-count]'))setText(el,primaryVoicePeople(voiceUsers,{operationId:el.dataset.briefingCount}).length);
 if(position)restoreScroll(rail,position);
}
function updateVoiceUI(){
 if(!state)return;
 updateVoiceOverlay();
 if(modal.open)return;voiceMenu.reconcile();updateMembersPanel();
 updateVoiceRail();
 for(const el of document.querySelectorAll('[data-operation-presence]')){const op=state.operations.find(o=>o.id===el.dataset.operationPresence);if(op)setText(el,operationVoiceCount(op));}
 for(const el of document.querySelectorAll('[data-squad-guests]')){const q=squad(el.dataset.squadGuests);if(q){const html=voiceVisitors(q);if(el.dataset.roster!==html){el.dataset.roster=html;patchHTML(el,html);}}}
  const lobbyList=$('[data-lobby-members]');if(lobbyList){const html=lobbyMembers();if(lobbyList.dataset.roster!==html){lobbyList.dataset.roster=html;patchHTML(lobbyList,html);}}
 updateSpeakerIndicators();
 for(const connect of document.querySelectorAll('[data-action=voiceConnect]')){if(!connect.dataset.iconOnly)setText(connect,voice.connecting?'Connexion…':voice.enabled?'Quitter le vocal':membership(state)?'Rejoindre '+mySquad().name:'Rejoindre l’accueil');connect.disabled=voice.connecting;}
 updateRadioControls();
 for(const mute of document.querySelectorAll('[data-action=voiceMute]')){const muted=voice.effectiveMuted||voice.deafened;mute.classList.toggle('radio-muted',muted);mute.classList.toggle('icon-struck',muted);mute.setAttribute('aria-pressed',muted);mute.setAttribute('aria-label',voice.muted?'Réactiver mon micro':'Couper mon micro');mute.title=voice.deafened?'Micro coupé avec le casque':voice.muted?'Réactiver mon micro':'Couper mon micro';}
 for(const deafen of document.querySelectorAll('[data-action=voiceDeafen]')){deafen.classList.toggle('radio-muted',voice.deafened);deafen.classList.toggle('icon-struck',voice.deafened);deafen.setAttribute('aria-pressed',voice.deafened);deafen.setAttribute('aria-label',voice.deafened?'Réactiver le casque':'Couper le son');deafen.title=voice.deafened?'Réactiver le casque':'Couper le son';}
  updateVoiceDock();updateMediaIndicators();updateVideoRoom(voice,error=>toast(friendlyError(error),true));updateDiagnostics();
 const notice=$('[data-voice-error]');if(notice)setText(notice,voice.error);
}
function manageVoiceGuest(q,p){
 if(!me().admin||!q.slots.some(t=>!t.playerId))return '';
 return button('Affecter à la squad','transferMember',`data-id="${escape(q.id)}" data-player="${escape(p.id)}" data-guest="true"`,'ghost');
}
function voiceVisitors(q){
 if(!shared)return '';
 const members=new Set(q.slots.map(t=>t.playerId));
 const guests=voiceUsers.filter(v=>!members.has(v.id)&&v.channels.some(c=>c.kind==='primary'&&c.squadId===q.id)).map(v=>player(v.id)).filter(Boolean);
 return guests.map(p=>`<tr class="voice-guest-row"><td><div class="member" data-player="${escape(p.id)}">${speaking(p.id)}<button class="name-link" data-action="viewProfile" data-player="${escape(p.id)}">${displayName(p)}</button></div></td><td><span class="subtext">Invité vocal</span></td><td>${manageVoiceGuest(q,p)}</td></tr>`).join('');
}
voice.onDeviceRecovery=async values=>{
 const recovered=await window.desktop.action({type:'settings',values});
 state={...state,settings:recovered.settings};syncSettingsControls();
 toast('Périphérique audio mémorisé indisponible : utilisation du périphérique Windows par défaut.');
};
let voiceRouteTask=null;
function connectVoiceTarget(target){
 if(voiceRouteTask)return voiceRouteTask;
 voice.error='';voice.connecting=true;updateVoiceUI();
 const task=Promise.resolve().then(async()=>{
  if(!shared)throw new Error('Connecte-toi au serveur de la team pour rejoindre un vocal.');
  await window.desktop.visitVoice(target);stopMic();
  if(voice.enabled)await voice.sync(state.settings);else await voice.connect(state.settings);
 }).catch(error=>{if(!voice.error)voice.error=friendlyError(error);throw new Error(voice.error);}).finally(()=>{voiceRouteTask=null;voice.connecting=false;updateVoiceUI();});
 voiceRouteTask=task;return task;
}
async function connectHome(){await connectVoiceTarget(mySquad()?.id||null);}

function configureServerDialog(){
 showDialog('Connexion à la team',`<label class="field"><span>Adresse du serveur HEXAGONE</span><input name="server" type="url" value="${escape(serverAddress||'https://hexagone.lotus-order.fr/api')}" required placeholder="https://…"><small>Les comptes, escouades et opérations de ce serveur sont partagés entre les joueurs.</small></label><button class="btn ghost" type="button" id="use-offline">Continuer hors ligne sur ce PC</button>`,'Se connecter',async data=>{await voice.disconnect();stopMic();const info=await window.desktop.configureServer(data.get('server'));shared=info.shared;serverAddress=info.url;state=null;await start();});
 $('#use-offline').onclick=async()=>{try{await voice.disconnect();stopMic();const info=await window.desktop.configureServer('');shared=false;serverAddress='';state=null;modal.close();await start();}catch(e){$('#dialog-error').textContent=friendlyError(e);}};
}
function networkPanel(){return `<div class="panel"><div class="panel-heading">Serveur de la team</div><div class="panel-body"><p class="settings-note">${shared?escape(serverAddress):'Mode hors ligne · données sur ce PC'}</p>${button('Changer de serveur','serverSettings')}${shared&&me().admin?button('Code de la team','invitation','','ghost'):''}</div></div>`;}

function deviceOptions(devices,selected,label){
 return `<option value="">${label} par défaut de Windows</option>${selected&&!devices.some(d=>d.deviceId===selected)?`<option value="${escape(selected)}" selected>Périphérique enregistré · indisponible</option>`:''}${devices.map(d=>`<option value="${escape(d.deviceId)}" ${selected===d.deviceId?'selected':''}>${escape(d.label)}</option>`).join('')}`;
}
function templateLibrary(){
 const mine=mySquad();
 showDialog('Modèles d’escouades',`<p class="settings-note">Modèles enregistrés sur ce PC.</p>${mine?button('Enregistrer mon escouade actuelle','saveSquadTemplate','','gold'):''}<div>${templates.items.length?templates.items.map(t=>`<div class="template-row"><div><strong>${escape(t.name)}</strong><small>${escape(t.type)} · ${t.roles.length} places<br>${escape(t.roles.map(roleLabel).join(' · '))}</small></div>${button('Utiliser','useTemplate',`data-id="${escape(t.id)}" `,'gold')}${button(icon('edit'),'renameTemplate',`data-id="${escape(t.id)}" aria-label="Renommer ${escape(t.name)}"`,'ghost')}${button(icon('trash'),'removeTemplate',`data-id="${escape(t.id)}" aria-label="Supprimer ${escape(t.name)}"`,'ghost')}</div>`).join(''):'<p class="subtext" style="margin-top:15px">Aucun modèle enregistré. Tu peux aussi cocher « Enregistrer comme modèle » en créant une escouade.</p>'}</div>`,null,()=>{});
}
function diagnosticsPanel(){return `<section class="panel"><div class="panel-heading">Diagnostic vocal ${button('Actualiser','refreshDiagnostics','','ghost')}</div><div class="panel-body"><div id="voice-diagnostics" class="diagnostic-list" aria-live="polite"></div><div class="reception-tools">${button('Analyser la réception','receptionAnalyze','','ghost')}${button('Copier le diagnostic','receptionCopy','disabled','ghost')}<span data-reception-status role="status"></span></div><p class="settings-note">Faites parler les joueurs concernés pendant la mesure. Aucun son n’est enregistré.</p><div data-reception-results></div></div></section>`;}
function updateReceptionUI(){
 const same=receptionScope===serverAddress+'|'+state?.currentUserId;
 const analyze=$('[data-action=receptionAnalyze]'),copy=$('[data-action=receptionCopy]');if(analyze){analyze.disabled=receptionBusy||!voice.enabled;setText(analyze,receptionBusy?'Mesure en cours…':'Analyser la réception');}if(copy)copy.disabled=!same||!receptionResult||receptionBusy;
 const status=$('[data-reception-status]');if(status)setText(status,receptionBusy?'Parlez pendant 2 secondes.':same&&receptionResult?'Mesure terminée · avant Windows et le casque.':'');
 const out=$('[data-reception-results]');if(!out)return;if(out._result===receptionResult&&out._scope===same)return;out._result=receptionResult;out._scope=same;if(!same||!receptionResult){patchHTML(out,'');return;}
 const rows=receptionResult.rows;patchHTML(out,rows.length?`<div class="reception-table-wrap"><table class="data-table reception-table"><thead><tr><th>Joueur / canal</th><th>Signal reçu</th><th>Gain appliqué</th><th>Lecture</th><th></th></tr></thead><tbody>${rows.map(r=>{const issue=r.issues.some(i=>i!=='ducking'),label=r.outputError?'Sortie en erreur':r.playError||r.paused?'Lecture bloquée':r.muted?'Sortie muette':r.context!=='running'?'Moteur audio suspendu':!r.sinkMatches?'Sortie différente':r.ducked?'Squad atténuée':r.issues.includes('network')?'Réseau instable':'Prête';return `<tr><td>${escape(r.name)}<small>${escape(r.channel)}</small></td><td>${r.receivedDb===null?'Silence':r.receivedDb+' dB'}</td><td>×${r.effectiveGain}<small>Joueur : ${r.playerVolume} %</small></td><td class="${issue?'reception-warning':''}">${label}</td><td>${button('Relancer','receptionRepair',`data-player="${escape(r.playerId)}"`,'ghost')}</td></tr>`;}).join('')}</tbody></table></div>`:'<p class="settings-note">Aucune voix reçue. Rejoins un vocal avec les joueurs à tester.</p>');
}
async function analyzeReception(){
 if(receptionBusy)return;if(!voice.enabled)throw new Error('Rejoins un vocal pour mesurer la réception.');receptionBusy=true;const scope=serverAddress+'|'+state.currentUserId,names=new Map(state.players.map(p=>[p.id,p.name]));updateReceptionUI();
 try{const rows=await receptionSnapshot(voice,{name:id=>names.get(id)||'Joueur'});if(!state||scope!==serverAddress+'|'+state.currentUserId)return;receptionScope=scope;const device=outputDevices.find(d=>d.deviceId===voice.settings.output)?.label|| (voice.settings.output?'Sortie sélectionnée':'Sortie Windows par défaut');receptionResult={rows,report:diagnosticReport({version:appVersion,listener:me().name,settings:voice.settings,output:device,rows})};}
 finally{receptionBusy=false;updateReceptionUI();}
}
function updateDiagnostics(){
 if(state)updateReceptionUI();
 const preview=$('#camera-preview');if(cameraPreview&&preview){if(preview.srcObject!==cameraPreview){preview.srcObject=cameraPreview;preview.play().catch(()=>{});}preview.hidden=false;const button=$('[data-action=cameraPreview]');if(button)button.textContent='Arrêter le test caméra';}
 const el=$('#voice-diagnostics');if(!el||!state)return;
 const checks=diagnosticChecks({shared,online:networkOnline,enabled:voice.enabled,connecting:voice.connecting,roomState:voice.primaryRoom?.state,quality:voice.quality,muted:voice.effectiveMuted,deafened:voice.deafened,micLive:(stream||voice.stream)?.getAudioTracks().some(t=>t.readyState==='live'),testing:micMode==='test',detected:voice.voiceDetected||(Number.isFinite(lastMicLevelDb)&&lastMicLevelDb>=state.settings.vadThresholdDb),peakDb:stream?lastMicLevelDb:voice.lastLevelDb,threshold:state.settings.vadThresholdDb,inputVolume:state.settings.inputVolume,outputVolume:state.settings.outputVolume,micAvailable:!state.settings.mic||micDevices.some(d=>d.deviceId===state.settings.mic),outputAvailable:!state.settings.output||outputDevices.some(d=>d.deviceId===state.settings.output),error:voice.error});
 const html=checks.map(([title,status,note])=>`<div class="diagnostic-row"><span class="diagnostic-dot ${status}" aria-label="${status==='ok'?'OK':status==='bad'?'Problème':'À vérifier'}"></span><strong>${escape(title)}</strong><span>${escape(note)}</span></div>`).join('');if(el.dataset.checks!==html){el.dataset.checks=html;el.innerHTML=html;}
}
function videoSettings(){return `<section class="panel"><div class="panel-heading">Vidéo & partage d’écran</div><div class="panel-body"><label class="field"><span>Caméra</span><select id="camera-select">${deviceOptions(cameraDevices.map(d=>({deviceId:d.deviceId,label:d.label||'Caméra'})),voice.cameraDevice,'Caméra')}</select></label><div class="setting-actions">${button('Tester ma caméra','cameraPreview','','ghost')}</div><video class="camera-preview" id="camera-preview" autoplay muted playsinline hidden></video></div></section>`;}
function stopCameraPreview(){cameraPreviewGeneration++;cameraPreview?.getTracks().forEach(t=>t.stop());cameraPreview=null;const el=$('#camera-preview');if(el){el.srcObject=null;el.hidden=true;}const button=$('[data-action=cameraPreview]');if(button)button.textContent='Tester ma caméra';}
async function toggleCameraPreview(){
 if(cameraPreview){stopCameraPreview();return;}if(cameraPreviewStarting)return;cameraPreviewStarting=true;
 const accountId=state?.currentUserId,generation=++cameraPreviewGeneration;try{const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{deviceId:voice.cameraDevice?{exact:voice.cameraDevice}:undefined,width:{ideal:1280},height:{ideal:720}}});
 if(generation!==cameraPreviewGeneration||!state||state.currentUserId!==accountId||page!=='settings'||settingsTab!=='video'){stream.getTracks().forEach(t=>t.stop());return;}
 cameraPreview=stream;const el=$('#camera-preview');el.srcObject=stream;el.hidden=false;await el.play();const button=$('[data-action=cameraPreview]');if(button)button.textContent='Arrêter le test caméra';await refreshAudioDevices();}finally{cameraPreviewStarting=false;}
}
async function screenPicker(){
 if(!voice.enabled||voice.primaryRoom?.state!=='connected')throw new Error('Rejoins un vocal avant de partager ton écran.');
 const room=voice.primaryRoom,sources=await window.desktop.captureSources();if(!sources.length)throw new Error('Aucune fenêtre ou écran disponible.');let selectedSource=null,sourceType='application';
 showDialog('Partager ton écran',`<p class="settings-note">Visible par les joueurs de « ${escape(voice.label)} ». Choisis une application ou un écran entier.</p><div class="capture-tabs" role="tablist" aria-label="Type de partage"><button type="button" id="capture-tab-application" role="tab" data-capture-tab="application" aria-controls="capture-sources" aria-selected="true">${icon('grid')}Applications</button><button type="button" id="capture-tab-screen" role="tab" data-capture-tab="screen" aria-controls="capture-sources" aria-selected="false" tabindex="-1">${icon('screen')}Écran entier</button></div><div id="capture-sources" class="capture-grid" role="tabpanel" aria-labelledby="capture-tab-application"></div><label class="field capture-quality"><span>Qualité du partage</span><select name="screenQuality" id="screen-quality">${SCREEN_QUALITIES.map(q=>`<option value="${q.id}" ${voice.screenQuality===q.id?'selected':''}>${q.label}</option>`).join('')}</select><small>30 images/s ciblées. Source conserve la définition de la fenêtre ou de l’écran ; le débit dépend du PC et de la connexion.</small></label><label class="check"><input type="checkbox" name="shareAudio"><span id="capture-audio-label">Partager le son de l’application</span></label><p class="settings-note" id="capture-audio-help"></p>`,'Partager',async data=>{
  const chosen=sources.find(s=>s.id===selectedSource&&s.type===sourceType);if(!chosen)throw new Error('Choisis une application ou un écran.');if(room!==voice.primaryRoom)throw new Error('Ton vocal a changé. Rouvre le sélecteur.');await voice.startScreen(chosen.id,data.has('shareAudio'),data.get('screenQuality'));voice.screenLabel=(chosen.name||'Partage d’écran')+' · '+(SCREEN_QUALITIES.find(q=>q.id===voice.screenQuality)?.label||'720p');if(![...voice.watching].some(key=>!key.startsWith(state.currentUserId+':'))){voice.watchMedia(state.currentUserId,'screen_share');page='media';render();}toast('Partage d’écran actif dans '+voice.label+'.');
 });
 const grid=modal.querySelector('#capture-sources'),submit=modal.querySelector('[type=submit]'),tabs=[...modal.querySelectorAll('[data-capture-tab]')];
 function showSources(type){
  sourceType=type;selectedSource=null;submit.disabled=true;const audio=modal.querySelector('[name=shareAudio]'),supported=sources.some(s=>s.applicationAudio);audio.checked=false;audio.disabled=type==='application'&&!supported;modal.querySelector('#capture-audio-label').textContent=type==='application'?'Partager le son de l’application':'Partager tous les sons du PC';modal.querySelector('#capture-audio-help').textContent=type==='screen'?'Tous les sons lus sur le PC seront transmis.':supported?'Les autres applications ne seront pas transmises. Plusieurs fenêtres d’un même programme peuvent partager leur son.':'La capture du son d’une application n’est pas disponible sur cette version de Windows. Tu peux partager l’image sans le son.';modal.querySelector('#dialog-error').textContent='';
  for(const tab of tabs){const active=tab.dataset.captureTab===type;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;}
  grid.setAttribute('aria-labelledby','capture-tab-'+type);const visible=sources.filter(s=>s.type===type);
  grid.innerHTML=visible.length?visible.map(s=>`<button type="button" class="capture-source" data-capture-id="${escape(s.id)}" data-capture-type="${escape(type)}" aria-pressed="false"><img src="${escape(s.thumbnail)}" alt=""><span>${escape(s.name)}</span></button>`).join(''):`<p class="capture-empty">${type==='screen'?'Aucun écran disponible.':'Aucune application disponible. Ouvre une fenêtre, puis rouvre le sélecteur.'}</p>`;
  grid.scrollTop=0;
 }
 grid.addEventListener('click',event=>{const source=event.target.closest('[data-capture-id]');if(!source)return;selectedSource=source.dataset.captureId;for(const other of grid.querySelectorAll('[data-capture-id]')){other.classList.toggle('selected',other===source);other.setAttribute('aria-pressed',String(other===source));}submit.disabled=false;});
 for(const tab of tabs){tab.onclick=()=>showSources(tab.dataset.captureTab);tab.onkeydown=event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();const next=event.key==='Home'?tabs[0]:event.key==='End'?tabs[1]:tabs[1-tabs.indexOf(tab)];showSources(next.dataset.captureTab);next.focus();};}
 showSources('application');modal.addEventListener('close',()=>window.desktop.cancelCapture().catch(()=>{}),{once:true});
}

voice.cameraDevice=localStorage.getItem('hex-camera-device')||'';
voice.onShortcut=async action=>{try{if(action==='toggleMute')voice.setMute(!voice.muted);else if(action==='toggleDeafen')voice.setDeafen(!voice.deafened);else if(action==='disconnect')await voice.disconnect();else if(action==='toggleCamera'){const enabled=!voice.cameraEnabled;await voice.setCamera(enabled);if(enabled&&![...voice.watching].some(key=>key!==state.currentUserId+':camera')){voice.watchMedia(state.currentUserId,'camera');page='media';render();}}else if(action==='toggleScreen'){if(voice.screenEnabled)await voice.stopScreen();else await screenPicker();}else if(action==='openVoiceSettings'){settingsTab='voice';nav('settings');}}catch(e){toast(friendlyError(e),true);}};
setInterval(()=>{if(page==='settings'&&settingsTab==='diagnostics')updateDiagnostics();},700);
function volumeField(key,label,max=100){const value=state.settings[key];return `<label class="field volume-field"><span>${label}<output data-volume-for="${key}">${value} %</output></span><input type="range" min="0" max="${max}" value="${value}" data-setting="${key}" aria-label="${label}"></label>`;}
function refreshOverlayPanel(){const panel=$('#overlay-settings');if(panel){const top=readScroll($('.content-scroll'));patchHTML(panel,overlayPanel().replace(/^<section[^>]*>|<\/section>$/g,''));restoreScroll($('.content-scroll'),top);}}
window.desktop.onOverlayChanged(value=>{overlayInfo=value;refreshOverlayPanel();});
function overlayPanel(){const p=overlayInfo.settings;return `<section class="panel" id="overlay-settings" aria-label="Overlay vocal"><div class="panel-heading">Overlay vocal</div><div class="panel-body"><label class="check"><input type="checkbox" data-overlay-setting="enabled" ${overlayInfo.editing?'disabled':''} ${p.enabled?'checked':''}>Afficher qui parle au-dessus du jeu</label><div class="audio-columns"><label class="field"><span>Coin de l’écran</span><select data-overlay-setting="corner" ${overlayInfo.editing?'disabled':''}>${p.position?'<option value="free" selected>Position libre</option>':''}${[['top-left','En haut à gauche'],['top-right','En haut à droite'],['bottom-left','En bas à gauche'],['bottom-right','En bas à droite']].map(([id,label])=>`<option value="${id}" ${p.corner===id?'selected':''}>${label}</option>`).join('')}</select></label><label class="field"><span>Écran</span><select data-overlay-setting="displayId" ${overlayInfo.editing?'disabled':''}><option value="" ${p.displayId===null?'selected':''}>Écran principal</option>${overlayInfo.displays.map(d=>`<option value="${d.id}" ${p.displayId===d.id?'selected':''}>${escape(d.label)}${d.primary?' · principal':''}</option>`).join('')}</select></label></div><div class="button-row">${button('Aperçu pendant 5 secondes','overlayPreview',overlayInfo.editing?'disabled':'','ghost')}${button(overlayInfo.editing?'Annuler le placement':'Déplacer librement',overlayInfo.editing?'overlayPlacementCancel':'overlayPlace','','ghost')}</div><p class="settings-note" data-overlay-position>${overlayInfo.editing?'Glisse l’overlay, puis clique sur Valider.':p.position?'Position libre enregistrée.':''}</p><p class="error-text" data-overlay-error role="alert"></p></div></section>`;}
document.addEventListener('change',async event=>{const input=event.target;if(!input.dataset.overlaySetting)return;if(input.value==='free')return;input.disabled=true;try{const key=input.dataset.overlaySetting,value=key==='enabled'?input.checked:key==='displayId'?input.value?Number(input.value):null:input.value;overlayInfo=await window.desktop.configureOverlay({...overlayInfo.settings,[key]:value,...(key==='corner'?{position:null}:{})});lastOverlayPayload='';updateVoiceUI();const error=document.querySelector('[data-overlay-error]');if(error)error.textContent='';}catch(error){const notice=document.querySelector('[data-overlay-error]');if(notice)setText(notice,friendlyError(error));input.value=overlayInfo.settings[input.dataset.overlaySetting]??'';if(input.type==='checkbox')input.checked=overlayInfo.settings.enabled;}finally{input.disabled=false;}});
function audioPanel(){return `<section class="panel audio-settings"><div class="panel-heading">Voix</div><div class="panel-body"><div class="audio-columns"><div><label class="field"><span>${icon('mic')}Microphone</span><select id="mic-select">${deviceOptions(micDevices,state.settings.mic,'Microphone')}</select></label>${volumeField('inputVolume','Volume du micro',200)}</div><div><label class="field"><span>${icon('headset')}Haut-parleurs / casque</span><select id="output-select">${deviceOptions(outputDevices,state.settings.output,'Sortie audio')}</select></label>${volumeField('outputVolume','Volume des haut-parleurs',300)}</div></div><div class="mic-test-row">${button(stream&&micMode==='test'?'Arrêter le test':'Test du micro','mic','','gold')}<div class="microphone-meter" data-gate-bar role="meter" aria-label="Niveau du microphone" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span id="mic-level"></span><input type="range" id="gate-on-meter" class="gate-on-meter" min="-65" max="-20" step="1" value="${state.settings.vadThresholdDb}" data-setting="vadThresholdDb" aria-label="Gate sur la jauge" title="Cliquer ou glisser pour régler le seuil"><i id="mic-threshold" style="left:${meterPercent(state.settings.vadThresholdDb)}%" aria-hidden="true"></i></div></div><p class="subtext vad-live-level" data-vad-level>Parle normalement pour vérifier la détection.</p><p id="mic-status" class="subtext">${stream?micMode==='activity'?'Détection locale active · aucun son transmis':'Test actif · retour audio dans ta sortie sélectionnée':voice.enabled?'Niveau du microphone en vocal':'Microphone arrêté'}</p><div class="audio-device-actions">${button('Actualiser les périphériques','audioDevices','','ghost')}<span id="audio-device-status" class="subtext">${deviceLoading?'Recherche…':''}</span></div></div></section>`;}
function processingPanel(){return `<section class="panel"><div class="panel-heading">Profil d’entrée audio</div><div class="panel-body"><label class="field"><span>Traitement de la voix</span><select id="audio-profile"><option value="standard" ${state.settings.audioProfile==='standard'?'selected':''}>Standard · réduction du bruit et de l’écho</option><option value="studio" ${state.settings.audioProfile==='studio'?'selected':''}>Studio · aucun traitement</option><option value="custom" ${state.settings.audioProfile==='custom'?'selected':''}>Personnalisé</option></select></label>${audioToggle('noiseSuppression','Suppression du bruit','Réduction du bruit intégrée à WebRTC.')}${audioToggle('echoCancellation','Annulation d’écho','Réduit le retour de tes haut-parleurs dans le micro.')}<details class="advanced-audio"><summary>Paramètres avancés</summary>${audioToggle('autoGainControl','Gain automatique','Ajuste le niveau de capture avant le volume du micro.')}</details></div></section>`;}
function notificationSettings(){return `<section class="panel"><div class="panel-heading">Sons du vocal</div><div class="panel-body"><label class="check"><input id="notification-sounds" type="checkbox" ${state.settings.notificationSounds?'checked':''}>Activer les sons de notification</label>${volumeField('soundsVolume','Volume des notifications')}<p class="settings-note">Connexions, déplacements, partages et mentions.</p>${button('Tester le son','soundTest','','ghost')}</div></section>`;}
function audioToggle(key,label,note){return `<label class="audio-toggle"><span><strong>${label}</strong></span><input type="checkbox" data-audio-toggle="${key}" ${state.settings[key]?'checked':''}><span class="switch-track" aria-hidden="true"></span></label>`;}
async function refreshAudioDevices(){
 if(deviceLoading||!state)return false;deviceLoading=true;const accountId=state.currentUserId;let probe;
 const status=$('#audio-device-status');if(status)setText(status,'Recherche…');
 try{
  let devices=await navigator.mediaDevices.enumerateDevices();
  if(!voice.stream&&!stream&&!devices.some(d=>d.kind==='audioinput'&&d.label)){
   probe=await navigator.mediaDevices.getUserMedia({audio:true,video:false});devices=await navigator.mediaDevices.enumerateDevices();
  }
  if(state?.currentUserId!==accountId)return;
  micDevices=audioDeviceOptions(devices,'audioinput');outputDevices=audioDeviceOptions(devices,'audiooutput');cameraDevices=devices.filter(d=>d.kind==='videoinput'&&d.deviceId);const camera=$('#camera-select');if(camera)camera.innerHTML=deviceOptions(cameraDevices.map(d=>({deviceId:d.deviceId,label:d.label||'Caméra'})),voice.cameraDevice,'Caméra');
  const input=$('#mic-select'),output=$('#output-select');
  if(input)input.innerHTML=deviceOptions(micDevices,state.settings.mic,'Microphone');
  if(output)output.innerHTML=deviceOptions(outputDevices,state.settings.output,'Sortie audio');
  if(status)setText(status,micDevices.length+' micro(s) · '+outputDevices.length+' sortie(s)');return true;
 }catch(e){if(status)setText(status,e.name==='NotAllowedError'?'Autorise l’accès au micro dans Windows.':'Périphériques indisponibles. Réessaie.');}
 finally{probe?.getTracks().forEach(t=>t.stop());deviceLoading=false;}
}
navigator.mediaDevices?.addEventListener('devicechange',async()=>{
 if(!await refreshAudioDevices()||!state)return;
 const values={};if(state.settings.mic&&!micDevices.some(d=>d.deviceId===state.settings.mic))values.mic='';if(state.settings.output&&!outputDevices.some(d=>d.deviceId===state.settings.output))values.output='';
 if(Object.keys(values).length){try{stopMic();await dispatch({type:'settings',values});toast('Périphérique débranché : retour au périphérique Windows par défaut.');}catch(e){toast(friendlyError(e),true);}}
});
function syncSettingsControls(){
 for(const input of document.querySelectorAll('[data-setting]')){const key=input.dataset.setting;if(state.settings[key]!==undefined)input.value=state.settings[key];}
 for(const output of document.querySelectorAll('[data-volume-for]'))output.value=state.settings[output.dataset.volumeFor]+' %';
 for(const output of document.querySelectorAll('[data-vad-threshold]'))output.value=state.settings.vadThresholdDb+' dB';
 const marker=$('#mic-threshold');if(marker)marker.style.left=meterPercent(state.settings.vadThresholdDb)+'%';
 for(const [id,key]of [['mic-select','mic'],['output-select','output'],['audio-profile','audioProfile']]){const input=$('#'+id);if(input)input.value=state.settings[key];}
 for(const input of document.querySelectorAll('[data-channel-ear]'))input.value=state.settings[input.dataset.channelEar]||'both';
 for(const input of document.querySelectorAll('[data-audio-toggle]'))input.checked=state.settings[input.dataset.audioToggle];
 for(const [id,key]of [['ducking','ducking'],['notification-sounds','notificationSounds']]){const input=$('#'+id);if(input)input.checked=state.settings[key];}
 const testButton=$('[data-action=mic]');if(testButton)testButton.textContent=stream&&micMode==='test'?'Arrêter le test':'Test du micro';const testStatus=$('#mic-status');if(testStatus)testStatus.textContent=stream?micMode==='test'?'Test actif · retour audio dans ta sortie sélectionnée':'Détection locale active · aucun son transmis':voice.enabled?'Niveau du microphone en vocal':'Microphone arrêté';
 if(micMonitor){setMonitorVolume(state.settings.outputVolume);if(micMonitor.setSinkId&&micMonitor.sinkId!==state.settings.output)micMonitor.setSinkId(state.settings.output||'').catch(e=>toast(friendlyError(e),true));}
}
document.addEventListener('input',e=>{if(!e.target.dataset.setting)return;const key=e.target.dataset.setting,value=Number(e.target.value);const output=document.querySelector(`[data-volume-for="${key}"]`);if(output)output.value=value+' %';if(key==='inputVolume'&&micGraph)micGraph.gain.gain.value=value/100;if(key==='outputVolume'&&micMonitor)setMonitorVolume(value);if(key==='vadThresholdDb'){gatePreview=value;voice.vadPreview=value;for(const output of document.querySelectorAll('[data-vad-threshold]'))output.value=value+' dB';const marker=$('#mic-threshold');if(marker)marker.style.left=meterPercent(value)+'%';}});

function channelEarField(key,label){return `<label class="field"><span>${label}</span><select data-channel-ear="${key}" aria-label="Écoute ${label}">${[['both','Deux oreilles'],['left','Gauche uniquement'],['right','Droite uniquement']].map(([id,text])=>`<option value="${id}" ${(state.settings[key]||'both')===id?'selected':''}>${text}</option>`).join('')}</select></label>`;}
function voiceSettings(){return `<section class="panel"><div class="panel-heading">Transmission & écoute</div><div class="panel-body"><label class="field"><span>Parler à la squad / au briefing</span><select data-voice-mode aria-label="Mode vocal squad / briefing"><option value="vad" ${voice.mode==='vad'?'selected':''}>Détection de voix</option><option value="ptt" ${voice.mode==='ptt'?'selected':''}>Push-to-talk · maintenir une touche</option></select></label><p class="settings-note">Leaders et opération : push-to-talk.</p><label class="field vad-threshold-field"><span>Seuil de détection <output data-vad-threshold>${state.settings.vadThresholdDb} dB</output></span><input type="range" min="-65" max="-20" step="1" value="${state.settings.vadThresholdDb}" data-setting="vadThresholdDb" aria-label="Seuil de détection"><small>Plus bas : plus sensible.</small></label><div class="audio-columns">${volumeField('squadVolume','Volume squad / briefing')}${volumeField('leadersVolume','Volume leaders / opération')}</div><div class="channel-ears"><h3>Répartition dans le casque</h3>${channelEarField('primaryEar','Squad / briefing')}${channelEarField('leadersEar','Leaders')}${channelEarField('broadcastEar','Opération')}</div><label class="check"><input id="ducking" type="checkbox" ${state.settings.ducking?'checked':''}>Baisser la squad quand les leaders parlent</label></div></section>`;}
function shortcutsPanel(){return `<section class="panel"><div class="panel-heading">Raccourcis personnalisés</div><div class="panel-body">${voice.bindings.length?voice.bindings.map(b=>`<div class="custom-shortcut-row"><strong>${escape(SHORTCUT_ACTIONS.find(([id])=>id===b.action)?.[1])}</strong>${button(escape(b.label||b.key),'customShortcut',`data-id="${b.id}"`,'shortcut-key')}${button(icon('trash'),'removeShortcut',`data-id="${b.id}" aria-label="Supprimer le raccourci ${escape(b.label||b.key)}"`,'ghost')}</div>`).join(''):'<p class="subtext">Ajoute une action, puis choisis sa touche.</p>'}<div class="setting-actions" style="margin-top:16px">${button(icon('plus')+'Ajouter un raccourci','customShortcut','','gold')}</div></div></section>`;}

function chooseSlot(q,slotId){
 if(!q||belongsToSquad(state,q.id))return;
 const free=q.slots.filter(t=>!t.playerId);if(!free.length)return toast('Cette escouade est complète.',true);
 const source=mySquad(),label=source?'Changer d’escouade':'Rejoindre';
 showDialog('Rejoindre '+q.name,`${source?`<p class="dialog-description">Tu quitteras ${escape(source.name)}.</p>`:''}<label class="field"><span>Poste</span><select name="slot" required>${free.map((t,i)=>`<option value="${escape(t.id)}" ${t.id===slotId?'selected':''}>${escape(roleLabel(t.role))} · place ${i+1}</option>`).join('')}</select></label>`,label,async data=>{
  await dispatch({type:'join',squadId:q.id,slotId:data.get('slot'),sourceSquadId:source?.id},'Tu as rejoint '+q.name+'.');
  nav('mine');
 });
}
async function shortcutForm(kind,binding){
 const personal=kind==='personal';let candidate=null;
 await voice.captureShortcut(true);
 showDialog('Choisir un raccourci',`${personal?`<label class="field"><span>Nom de la liaison</span><input id="radio-name" maxlength="48" value="${escape(binding?.name||'Radio '+(voice.radioBindings.length+1))}" required></label>`:!kind?`<label class="field"><span>Action</span><select id="shortcut-action">${SHORTCUT_ACTIONS.map(([id,label])=>`<option value="${id}" ${binding?.action===id?'selected':''}>${escape(label)}</option>`).join('')}</select></label>`:''}<p class="dialog-description">Appuie sur une touche ou une combinaison (Alt + 1, Ctrl + C…). Souris et manette sont aussi acceptées. Valide avec Entrée. Échap annule.</p><label class="field"><span>Touche ou bouton</span><input id="shortcut-capture" readonly placeholder="Touche ou bouton…" autofocus></label><p id="shortcut-hint" class="subtext">Le micro est suspendu pendant la saisie.</p>`,'Enregistrer',async()=>{
  if(!candidate)throw new Error('Appuie sur une touche ou un bouton avant de valider.');
  if(personal){const item={id:binding?.id||'radio_'+uid(),name:$('#radio-name').value.trim(),...candidate,squadIds:binding?.squadIds||[]};await voice.configureRadioBindings(binding?voice.radioBindings.map(b=>b.id===binding.id?item:b):[...voice.radioBindings,item]);}else if(kind){const keys={...voice.keys,[kind]:candidate.key};validateBindings(keys,voice.bindings);await voice.configure({keys,labels:{...voice.keyLabels,[kind]:candidate.label}});}else{const item={id:binding?.id||'custom_'+uid(),action:$('#shortcut-action').value,...candidate};const bindings=binding?voice.bindings.map(b=>b.id===binding.id?item:b):[...voice.bindings,item];await voice.configureBindings(bindings);}render();toast('Raccourci enregistré.');
 });
 const input=$('#shortcut-capture');if(binding){candidate={key:binding.key,label:binding.label};input.value=binding.label;}input.focus();
 const select=value=>{candidate=value;input.value=candidate?.label||'';$('#shortcut-hint').textContent=candidate?'Entrée pour confirmer.':'Ce raccourci n’est pas disponible.';};
 input.onmousedown=e=>{e.preventDefault();e.stopPropagation();input.focus();select(captureMouse(e));};
 for(const type of ['mouseup','auxclick','contextmenu'])input.addEventListener(type,e=>{e.preventDefault();e.stopPropagation();});
 input.onkeydown=e=>{
  if(e.key==='Escape'&&!e.ctrlKey&&!e.altKey&&!e.shiftKey&&!e.metaKey){e.preventDefault();modal.close();return;}
  e.preventDefault();if(e.repeat)return;
  if(e.key==='Enter'&&!e.ctrlKey&&!e.altKey&&!e.shiftKey&&!e.metaKey&&candidate){$('#dialog-form').requestSubmit();return;}
  select(captureKey(e));
 };
 let closed=false;
 const stopCapture=window.desktop.onGamepad(event=>{if(closed)return;const value=captureGamepad(event);if(value)select(value);else if(event.error)$('#shortcut-hint').textContent=event.error;});
 modal.addEventListener('close',()=>{closed=true;stopCapture();window.desktop.gamepadCapture(false).finally(()=>voice.captureShortcut(false)).catch(error=>toast(friendlyError(error),true));},{once:true});
 try{await window.desktop.gamepadCapture(true);}catch(error){if(!closed)$('#shortcut-hint').textContent=friendlyError(error);}

}
function voiceSidebar(){
 return `<section class="voice-sidebar" aria-label="Commandes vocales">
  <div class="voice-dock-heading">
   <span class="voice-connection-icon">${icon('radio')}</span>
   <div class="voice-dock-info">
    <button type="button" class="voice-dock-room" data-action="locateVoice" disabled><span data-voice-label></span>${icon('target')}</button>
    <div class="voice-dock-meta"><span data-voice-status>Vocal déconnecté</span><span class="voice-dock-transmission" data-voice-target hidden></span><span class="voice-ping" data-voice-ping hidden>— ms</span></div>
   </div>
   ${button(icon('headset'),'voiceConnect','data-icon-only="1" aria-label="Rejoindre le vocal"','voice-dock-connect')}
  </div>
  <div class="voice-controls">
   ${button(icon('mic'),'voiceMute','aria-label="Couper mon micro" aria-pressed="false" title="Couper mon micro"')}
   ${button(icon('headset'),'voiceDeafen','aria-label="Couper le son" aria-pressed="false" title="Couper le son"')}
   ${button(icon('camera'),'cameraToggle','aria-label="Activer la caméra" title="Activer la caméra" aria-pressed="false"')}
   ${button(icon('screen'),'screenToggle','aria-label="Partager l’écran" title="Partager l’écran" aria-pressed="false"')}
  </div>
  <button class="own-share-strip" data-own-share data-action="watchMedia" data-player-id="${escape(state.currentUserId)}" data-source="screen_share" hidden>${icon('screen')}<span>Partage d’écran en cours</span></button>
  <p data-voice-error class="error-text" role="status"></p>
 </section>`;
}
function updateMediaBadges(root=document){
 const participants=new Map(voice.mediaParticipants().map(p=>[p.id,p]));
 for(const placeholder of root.querySelectorAll('[data-live-player]')){
  const p=participants.get(placeholder.dataset.livePlayer),html=p?`${p.screen?`<span class="live-badge" data-action="watchMedia" data-player-id="${escape(p.id)}" data-source="screen_share" role="button" tabindex="0" aria-label="Regarder le partage de ${escape(p.name)}" title="Regarder le partage de ${escape(p.name)}">${icon('screen')}En direct</span>`:''}${p.camera?`<span class="camera-badge" data-action="watchMedia" data-player-id="${escape(p.id)}" data-source="camera" role="button" tabindex="0" aria-label="Regarder la caméra de ${escape(p.name)}" title="Regarder la caméra">${icon('camera')}</span>`:''}`:'';
  if(placeholder.dataset.badges!==html){placeholder.dataset.badges=html;placeholder.innerHTML=html;}
 }
}
function updateMediaIndicators(){
 updateMediaBadges();
 const ready=voice.enabled&&voice.primaryRoom?.state==='connected'&&!voice.mediaBusy;
 for(const [action,enabled,on,off]of [['cameraToggle',voice.cameraEnabled,'Couper la caméra','Activer la caméra'],['screenToggle',voice.screenEnabled,'Arrêter le partage','Partager l’écran']])for(const b of document.querySelectorAll('.voice-controls [data-action='+action+']')){b.disabled=!ready;b.classList.toggle('media-active',enabled);b.classList.toggle('icon-struck',action==='cameraToggle'&&!enabled);b.setAttribute('aria-pressed',String(enabled));b.setAttribute('aria-label',enabled?on:off);b.title=enabled?on:off;}
 const own=$('[data-own-share]');if(own){own.hidden=!voice.screenEnabled;const label=own.querySelector('span');if(label)label.textContent=voice.screenLabel||'Partage d’écran en cours';}
}
document.addEventListener('keydown',e=>{const target=e.target.closest('.player-media-badges [data-action=watchMedia]');if(target&&['Enter',' '].includes(e.key)){e.preventDefault();target.click();}});
let lastVisibleBriefing=null;
function voiceRailRow(rail,primary){
 if(!rail||!primary)return null;
 if(primary.operationId)return rail.querySelector('[data-briefing-operation="'+CSS.escape(primary.operationId)+'"]');
 if(primary.squadId)return rail.querySelector('[data-action=voiceChannel][data-id="'+CSS.escape(primary.squadId)+'"]');
 return rail.querySelector('.rail-squad[data-action=voiceLobby]');
}
function revealVoiceRow(rail,row){
 if(!row||!row.getClientRects().length)return;
 const target=row.getBoundingClientRect(),area=rail.getBoundingClientRect();
 const top=area.top+4,bottom=area.top+rail.clientHeight-4;
 if(target.top<top)rail.scrollTop+=target.top-top;
 else if(target.bottom>bottom)rail.scrollTop+=target.bottom-bottom;
}
function locateVoice(){
 const rail=$('#channel-rail'),primary=voice.rooms.get('primary')?.channel;
 const row=voiceRailRow(rail,primary);if(!voice.enabled||!row)return;
 const group=row.closest('[data-rail-group]');
 if(group&&groupPreferences.collapsed('rail',group.dataset.railGroup)){
  groupPreferences.toggle('rail',group.dataset.railGroup);
  refreshRail();
 }
 const current=voiceRailRow(rail,primary);
 revealVoiceRow(rail,current);
 current?.focus({preventScroll:true});
}
function updateSquadVoiceButtons(root,connected=voice.enabled&&!voice.connecting&&voice.primaryRoom?.state==='connected'&&!voice.networkDown){
 for(const b of root.querySelectorAll('[data-squad-connect]')){const q=squad(b.dataset.squadConnect),here=connected&&voice.rooms.get('primary')?.channel.squadId===q?.id;const op=q&&operationForSquad(state,q.id),brief=op?.briefingSquadIds.includes(q.id);const label=here?'Connectée':'Connexion';if(b.dataset.voiceButtonLabel!==label){b.dataset.voiceButtonLabel=label;b.innerHTML=icon('headset')+'<span class="connection-label">'+label+'</span><span class="disconnect-label">Déconnexion</span>';}b.disabled=voice.connecting;b.setAttribute('aria-label',here?'Se déconnecter du vocal':'Rejoindre le vocal');b.classList.toggle('vocal-joined',here);b.title=brief?'Vocal de briefing de '+op.name:'Vocal de '+q.name;}
}
function updateVoiceDock(){
 const entry=voice.rooms.get('primary'),primary=entry?.channel;
 const connected=voice.enabled&&!voice.connecting&&entry?.room.state==='connected'&&!voice.networkDown;
 const rail=$('#channel-rail'),active=connected?voiceRailRow(rail,primary):null;
 const top=$('[data-top-voice-status]');if(top)setText(top,shared?connected?'Vocal connecté':voice.connecting?'Connexion vocale…':'Serveur de la team':'Mode hors ligne');
 const dock=$('.voice-sidebar');
 if(dock){
  dock.classList.toggle('is-connected',connected);
  dock.classList.toggle('is-transmitting',connected&&voice.speaking);
  dock.classList.toggle('voice-reconnecting',voice.enabled&&!connected);
  const label=voice.enabled&&primary?voice.label:mySquad()?.name||'Accueil vocal';
  const locate=dock.querySelector('[data-action=locateVoice]');
  setText(locate.querySelector('[data-voice-label]'),label);
  locate.disabled=!active;
  locate.title=active?'Localiser '+label+' dans les salons':label;
  const ping=dock.querySelector('[data-voice-ping]'),ms=connected?voice.ping.value:null;
  ping.hidden=!connected;setText(ping,ms===null?'— ms':ms+' ms');
  ping.classList.toggle('ping-high',ms!==null&&ms>=150);
  ping.title=ms===null?'Ping vocal en cours de mesure':'Ping vocal aller-retour vers le serveur : '+ms+' ms';
  const status=dock.querySelector('[data-voice-status]'),tx=dock.querySelector('[data-voice-target]');
  setText(status,voice.networkDown?'Connexion interrompue':voice.connecting?'Connexion…':connected?'Voix connectée':'Vocal déconnecté');
  const feedback=connected&&(voice.deafened?'Casque et micro coupés':voice.effectiveMuted?'Micro coupé':voice.speaking?'Tu parles · '+voice.transmitLabel:'');
  status.classList.toggle('voice-status-hidden',!!feedback);
  tx.hidden=!feedback;
  setText(tx,feedback||'');
  tx.title=feedback||'';
  const connect=dock.querySelector('.voice-dock-connect'),voiceIcon=voice.enabled?'logout':'headset';
  if(connect.dataset.voiceIcon!==voiceIcon){connect.dataset.voiceIcon=voiceIcon;connect.innerHTML=icon(voiceIcon);}
  const connectLabel=voice.enabled?'Quitter le vocal':mySquad()?'Rejoindre mon vocal':'Rejoindre l’accueil';
  connect.setAttribute('aria-label',connectLabel);connect.title=connectLabel;
 }
 updateSquadVoiceButtons(document,connected);
 for(const row of rail?.querySelectorAll('.rail-squad')||[]){
  const here=row===active,briefing=row.dataset.briefingOperation,badge=row.querySelector('.rail-status');
  row.classList.toggle('is-connected',here);
  if(here)row.setAttribute('aria-current','location');else row.removeAttribute('aria-current');
  if(briefing)setText(row.querySelector('[data-briefing-status]'),here?'Connecté':row.disabled?'Accès réservé':'Rejoindre');
  if(here&&!badge)row.insertAdjacentHTML('beforeend','<i class="rail-status" aria-hidden="true"></i>');
  if(!here&&badge)badge.remove();
 }
 const activeGroup=active?.closest('[data-rail-group]');
 for(const group of rail?.querySelectorAll('[data-rail-group]')||[]){
  const label=group.querySelector('.rail-category-heading'),collapsed=label.getAttribute('aria-expanded')==='false';
  label.toggleAttribute('data-active-voice',group===activeGroup);
  if(group===activeGroup&&collapsed)label.setAttribute('aria-description','Le vocal actif est dans ce groupe');
  else label.removeAttribute('aria-description');
 }
 const ownBriefing=connected?primary?.operationId:null;
 if(!ownBriefing)lastVisibleBriefing=null;
 else if(lastVisibleBriefing!==ownBriefing){
  lastVisibleBriefing=ownBriefing;
  requestAnimationFrame(()=>{
   const current=voice.rooms.get('primary')?.channel;
   if(voice.enabled&&current?.operationId===ownBriefing)revealVoiceRow(rail,voiceRailRow(rail,current));
  });
 }
 const lobbyConnect=$('.lobby-panel [data-action=voiceLobby]');if(lobbyConnect){const here=connected&&!voice.rooms.get('primary')?.channel.squadId;lobbyConnect.textContent=here?'Accueil rejoint':'Rejoindre l’accueil';lobbyConnect.disabled=voice.connecting||here;}
}
function updateRadioControls(){
 const radio=$('.radio-page');if(!radio)return;
 const activeKinds=new Set(voice.transmittingChannels);
 const readyEntry=kind=>{const entry=voice.rooms.get(kind);return entry?.track&&entry.room.state==='connected';};
 for(const row of radio.querySelectorAll('[data-radio-row]')){
  const kind=row.dataset.radioRow,personal=voice.radioBindings.find(b=>b.id===kind);
  const routes=personal?.squadIds.map(id=>'direct:'+id)||[kind];
  const ready=voice.enabled&&!voice.connecting&&!voice.networkDown&&routes.some(readyEntry);
  const transmitting=ready&&routes.some(id=>activeKinds.has(id))&&(!personal||voice.nativeHeld[kind]||voice.pointerHeld[kind]);
  const noTarget=personal&&!personal.squadIds.some(id=>state.squads.some(q=>q.id===id));
  const status=transmitting?'En émission':noTarget?'À configurer':voice.connecting?'Connexion…':!voice.enabled?'Hors vocal':ready?'Prêt':
   voice.networkDown?'Connexion interrompue':kind==='leaders'?'Accès réservé':kind==='broadcast'?'Hors opération':'Indisponible';
  const btn=row.querySelector('[data-ptt]');
  btn.disabled=!ready;
  btn.classList.toggle('radio-transmitting',!!transmitting);
  btn.setAttribute('aria-pressed',String(!!transmitting));
  row.classList.toggle('is-transmitting',!!transmitting);
  row.classList.toggle('is-radio-ready',!!ready);
  setText(row.querySelector('[data-radio-status]'),status);
  setText(btn,kind==='primary'&&voice.mode==='vad'?'Forcer l’émission':'Maintenir pour parler');
 }
}
function radioTargetsForm(binding){
 if(!binding)return;
 showDialog('Destinataires · '+binding.name,radioTargetsHTML(state,binding,escape),'Enregistrer',async data=>{
  await voice.configureRadioBindings(voice.radioBindings.map(b=>b.id===binding.id?{...b,squadIds:data.getAll('squad')}:b));
  render();toast('Destinataires enregistrés.');
 });
 const input=$('#radio-target-search');if(!input)return;
 input.oninput=()=>{
  const term=searchKey(input.value);
  const rows=[...modal.querySelectorAll('[data-radio-target]')];
  for(const row of rows)row.hidden=!row.dataset.radioTarget.includes(term);
  $('#radio-target-empty').hidden=rows.some(row=>!row.hidden);
 };
}
function communicationPage(){return radioPanel(voice,state,{icon,button,escape});}

async function onSharedEvent(event){
 if(event.type==='planning'){if(state&&page==='planning'&&event.week===planningView.week)void planningView.refresh();return;}
 if(event.type==='sessionExpired'){startupNotices.cancel();stopCameraPreview();await voice.disconnect();channelsView.reset();planningView.reset();state=null;document.body.classList.remove('channel-layout');await start();toast('Session expirée ou compte connecté sur une autre machine.');return;}
 if(channelExperiment&&state&&(event.type==='chat'||event.type==='chatMutation'||event.type==='chatChannels')){if(event.type==='chat'||event.type==='chatMutation')channelsView.event(event);else channelsView.refresh(state);return;}
 if(event.type==='voiceMove'){if(voice.enabled)voice.sync(state.settings).catch(e=>toast(friendlyError(e),true));return;}
 if(event.type==='voiceState'||event.type==='activity'){
  const activity=event.type==='activity'?remoteSpeaking:remoteVoiceStates;
  activity.set(event.userId,event);
  if(state){updateVoiceOverlay();if(!modal.open)updateSpeakerIndicators(document,event.userId);}
  return;
 }
 if(event.type==='network'){networkOnline=event.connected;if(!event.connected){remoteVoiceStates.clear();remoteSpeaking.clear();voice.networkDown=true;voice.applyTransmit();}else if(state&&page==='planning')void planningView.refresh();updateVoiceUI();return;}
 if(event.type==='presence'&&state){
  remoteVoiceStates=new Map(event.voiceStates.map(v=>[v.userId,v]));voiceUsers=event.voiceUsers;onlineIds=event.onlineIds;
  voice.observePresence(voiceUsers,state.currentUserId);updateVoiceUI();return;
 }
 if((event.type==='state'||event.type==='briefings')&&state){
  const briefingUpdate=event.type==='briefings';
  const stateChanged=briefingUpdate?JSON.stringify(state.operations)!==JSON.stringify(event.operations):JSON.stringify(state)!==JSON.stringify(event.state);
  const refreshChat=channelExperiment&&shared&&!briefingUpdate&&chatAccessKey(state)!==chatAccessKey(event.state);
  state=briefingUpdate?{...state,operations:event.operations}:event.state;voice.setRadioSquads(state.squads);remoteVoiceStates=new Map((event.voiceStates||[]).map(v=>[v.userId,v]));voiceUsers=event.voiceUsers||[];onlineIds=event.onlineIds||[];voice.observePresence(voiceUsers,state.currentUserId);
  if(stateChanged&&!modal.open)render();
  else{if(stateChanged)deferredPageRender=true;updateVoiceUI();}
  if(refreshChat)void channelsView.refresh(state);
  if(voice.enabled&&(stateChanged||voice.networkDown))voice.sync(state.settings).then(()=>{voice.networkDown=false;voice.applyTransmit();}).catch(e=>{voice.error=friendlyError(e);updateVoiceUI();});
 }
}
window.desktop?.onNetwork(onSharedEvent);
window.desktop?.onPlanning(()=>receivePlanningLink().catch(error=>toast(friendlyError(error),true)));
let draggedVoicePlayer=null;
const voiceDropTarget=event=>event.target.closest('.rail-squad[data-action="voiceChannel"],.rail-squad[data-action="voiceLobby"],.rail-squad[data-action="voiceBriefing"]');
const clearVoiceDrop=()=>document.querySelectorAll('.voice-drop-target').forEach(el=>el.classList.remove('voice-drop-target'));
document.addEventListener('dragstart',event=>{const row=event.target.closest('.rail-person[draggable="true"]');if(!row||!state||!me().admin)return;draggedVoicePlayer=row.dataset.player;event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('application/x-hex-voice-player',draggedVoicePlayer);});
document.addEventListener('dragover',event=>{if(!draggedVoicePlayer||!state||!me().admin)return;const row=voiceDropTarget(event);clearVoiceDrop();if(row){event.preventDefault();event.dataTransfer.dropEffect='move';row.classList.add('voice-drop-target');}});
document.addEventListener('dragleave',event=>{const row=voiceDropTarget(event);if(row&&!row.contains(event.relatedTarget))row.classList.remove('voice-drop-target');});
document.addEventListener('dragend',()=>{draggedVoicePlayer=null;clearVoiceDrop();});
document.addEventListener('drop',async event=>{const row=voiceDropTarget(event),playerId=draggedVoicePlayer;draggedVoicePlayer=null;clearVoiceDrop();if(!row||!playerId||!state||!me().admin)return;event.preventDefault();try{const op=row.dataset.briefingOperation&&state.operations.find(o=>o.id===row.dataset.briefingOperation),access=op&&briefingAccess(state,op);if(row.dataset.briefingOperation&&!access?.visible)throw new Error('Ce briefing est terminé.');await window.desktop.moveVoice({playerId,squadId:row.dataset.id||access?.targetSquadId||'lobby'});toast('Déplacement vocal effectué.');}catch(e){toast(friendlyError(e),true);}});
document.addEventListener('hex:stream-menu',()=>{channelMenu.close();playerMenu.close();messageMenu.close();});
for(const type of ['keydown','keyup'])document.addEventListener(type,event=>{
 const btn=event.target.closest('[data-ptt]');
 if(!btn||![' ','Enter'].includes(event.key))return;
 event.preventDefault();
 if(type==='keyup')voice.setPointer(btn.dataset.ptt,false);
 else if(!event.repeat&&!btn.disabled)voice.setPointer(btn.dataset.ptt,true);
});
document.addEventListener('focusout',event=>{
 const btn=event.target.closest('[data-ptt]');
 if(btn&&voice.pointerHeld[btn.dataset.ptt])voice.setPointer(btn.dataset.ptt,false);
});
document.addEventListener('pointerdown',event=>{const b=event.target.closest('[data-ptt]');if(!b||b.disabled)return;b.setPointerCapture(event.pointerId);voice.setPointer(b.dataset.ptt,true);});
for(const type of ['pointerup','pointercancel'])document.addEventListener(type,event=>{const b=event.target.closest('[data-ptt]');if(b)voice.setPointer(b.dataset.ptt,false);else voice.releasePointers();});
window.addEventListener('blur',()=>voice.releasePointers());
window.addEventListener('focus',()=>channelsView.readVisible());
document.addEventListener('visibilitychange',()=>channelsView.readVisible());
window.addEventListener('pagehide',()=>voice.disconnect());
document.addEventListener('fullscreenchange',()=>{updateVoiceUI();if(!document.fullscreenElement&&deferredVideoRender){deferredVideoRender=false;render();}});


function updateMessage(){return ({store:'Les mises à jour sont gérées par le Microsoft Store.',available:'La version '+updateState.version+' est disponible.',checking:'Recherche de mises à jour…',downloading:'Téléchargement de la version '+updateState.version+' · '+updateState.percent+' %',ready:'Version '+updateState.version+' prête. Elle sera installée au prochain lancement.',installing:'Installation de la mise à jour… HEXAGONE va redémarrer.',current:'HEXAGONE est à jour.',portable:'Installe HEXAGONE depuis le site pour activer les mises à jour automatiques.',error:'La mise à jour n’a pas pu être effectuée. La version actuelle reste disponible.'})[updateState.phase]||'';}
function updatePanel(){return `<section class="panel"><div class="panel-heading">Application · ${escape(appVersion)}</div><div class="panel-body" id="updates-panel-body">${updatePanelBody()}</div></section>`;}
function updatePanelBody(){if(updateState.phase==='store')return `<p class="settings-note" data-update-status>${updateState.preview?'Préparation Microsoft Store — pas encore publiée.':escape(updateMessage())}</p><div class="setting-actions">${button('Ouvrir Microsoft Store','updatesCheck',updateState.preview?'disabled':'','ghost')}</div>`;return `<p class="settings-note" data-update-status>${escape(updateMessage())}</p>${updateState.installed?`<div class="setting-actions">${button('Vérifier les mises à jour','updatesCheck',['checking','downloading','installing'].includes(updateState.phase)?'disabled':'','ghost')}${updateState.phase==='ready'?button('Installer et redémarrer','updatesInstall','','gold'):''}</div><p class="subtext">Vérification au lancement et toutes les minutes pendant l’utilisation. Une mise à jour ne coupe pas ton vocal sans action de ta part. Tes comptes et réglages sont conservés.</p>`:''}`;}
function renderUpdateStartup(){
 $('#app').innerHTML=`${titlebar()}<main class="update-layout"><div class="brand">${brand}<div><div class="brand-name">HEXAGONE</div><div class="brand-sub">WARDOGS COMPANION</div></div></div><h1>${updateState.phase==='checking'?'Préparation d’HEXAGONE':'Mise à jour d’HEXAGONE'}</h1><p role="status">${escape(updateMessage())}</p><div class="update-progress" role="progressbar" aria-label="Mise à jour" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${updateState.percent||0}"><span style="width:${updateState.phase==='checking'?12:updateState.percent||0}%"></span></div><small>Tes comptes et tes réglages restent en place.</small></main>`;
}
function updateTopButton(){const el=$('[data-top-update]');if(!el)return;const visible=updateState.installed&&updateState.version&&['available','downloading','ready','error'].includes(updateState.phase);el.innerHTML=visible?`<button class="btn gold top-update-button" data-action="updateNow" ${updateState.phase==='downloading'?'disabled':''} title="Installer HEXAGONE ${escape(updateState.version)} et redémarrer">${icon('download')}${updateState.phase==='downloading'?'Téléchargement · '+updateState.percent+' %':'Mise à jour disponible'}</button>`:'';}
window.desktop?.onUpdate(value=>{updateState=value;if(value.startup&&['checking','downloading','installing','ready'].includes(value.phase))renderUpdateStartup();else{const el=$('#updates-panel-body');if(el)el.innerHTML=updatePanelBody();updateTopButton();}});

async function start(){
 try{if(!window.desktop)throw new Error('Ouvre HEXAGONE.exe pour accéder à tes comptes.');const info=await window.desktop.networkInfo();overlayInfo=await window.desktop.overlaySettings();appVersion=info.version||appVersion;shared=info.shared;serverAddress=info.url;updateState=await window.desktop.updatesStatus();if(updateState.startup&&updateState.installed)renderUpdateStartup();await window.desktop.updatesReady();const status=await window.desktop.authStatus();authMode=status.needsRegistration?'register':'login';const resumed=await window.desktop.resumeSession();await receivePlanningLink();if(resumed)acceptSession(resumed);else renderAuth();}
 catch(error){renderAuth(friendlyError(error));$('#auth-form [type=submit]').disabled=true;}
}
start();

// Pointer interaction on the meter is independent of the experimental channel layout.
let gateDrag=null;
function moveGate(event){
 if(!gateDrag)return;const rect=gateDrag.bar.getBoundingClientRect(),db=Math.max(-65,Math.min(-20,Math.round((event.clientX-rect.left)/rect.width*72-72)));
 gateDrag.input.value=db;gateDrag.input.dispatchEvent(new Event('input',{bubbles:true}));
}
document.addEventListener('pointerdown',event=>{
 const bar=event.target.closest('[data-gate-bar]');if(!bar||event.button!==0)return;
 const input=bar.querySelector('#gate-on-meter');if(!input)return;event.preventDefault();gateDrag={bar,input,id:event.pointerId};bar.setPointerCapture(event.pointerId);input.focus({preventScroll:true});moveGate(event);
});
document.addEventListener('pointermove',event=>{if(gateDrag&&event.pointerId===gateDrag.id)moveGate(event);});
document.addEventListener('pointerup',event=>{if(!gateDrag||event.pointerId!==gateDrag.id)return;moveGate(event);const input=gateDrag.input;gateDrag=null;input.dispatchEvent(new Event('change',{bubbles:true}));});
function cancelGateDrag(){gateDrag=null;gatePreview=null;voice.vadPreview=null;if(state){for(const range of document.querySelectorAll('[data-setting=vadThresholdDb]'))range.value=state.settings.vadThresholdDb;const marker=$('#mic-threshold');if(marker)marker.style.left=meterPercent(state.settings.vadThresholdDb)+'%';const out=$('[data-vad-threshold]');if(out)out.textContent=state.settings.vadThresholdDb+' dB';}}
document.addEventListener('pointercancel',cancelGateDrag);
window.addEventListener('blur',()=>{if(gateDrag)cancelGateDrag();});
