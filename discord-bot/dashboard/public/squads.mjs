import {icons} from './assets/icons.mjs';
import {PREDEFINED_ROLES,roleLabel} from './assets/roles.mjs';
import {patchHTML} from './assets/dom-patch.mjs';

const escape = text => String(text ?? '').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
const searchText = text => String(text).normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('fr');
const kinds = [['Infanterie','Infanterie'],['Appui','Tank'],['Logistique','FOB / Logistique'],['Reconnaissance','Recon']];
const formationOf = squad => squad.formation || 'temporary';
const deputies = squad => squad.deputyIds || (squad.deputyId?[squad.deputyId]:[]);
const roleOptions = role => [...new Set([...(role?[role]:[]), ...PREDEFINED_ROLES])].map(value =>
 `<option value="${escape(value)}" ${value===role?'selected':''}>${escape(roleLabel(value))}</option>`).join('');
const rank = (squad,playerId) => squad.leaderId===playerId?'Chef':deputies(squad).includes(playerId)?'Adjoint':'';
const places = squad => squad.slots.filter(slot=>!slot.playerId);
const squadById = id => state.squads.find(squad=>squad.id===id);
const playerById = id => state.players.find(player=>player.id===id);
const memberOf = (playerId,formation) => state.squads.find(squad=>formationOf(squad)===formation&&squad.slots.some(slot=>slot.playerId===playerId));
const signupOf = id => overview?.signups.find(signup=>signup.playerId===id);
const botSquad = id => overview?.botSquadIds?.includes(id);
const alphabetic = (a,b) => a.name.localeCompare(b.name,'fr',{numeric:true});
const playerMatches = (player,query) => {
 const signup=signupOf(player.id);
 return searchText([player.name,signup?.type,signup?roleLabel(signup.role):'',signup?.attendance].join(' ')).includes(searchText(query.trim()));
};

let state,overview,api,refresh,toast,render,busy=false,loading=false,error='';
let formation='temporary',activeId=null,showSetup=false,pool='waiting',poolQuery='',assignmentQuery='';

export function squadsView(options){
 ({api,refresh,toast,render,overview}=options);
 if(!state&&!loading&&!error)refreshSquads();
 if(!state)return `<section class="page-view"><h1>Escouades</h1><p class="muted">${escape(error||'Chargement des escouades…')}</p>${error?'<button class="button secondary" data-squad-refresh>Réessayer</button>':''}</section>`;
 const squads=state.squads.filter(squad=>formationOf(squad)===formation)
  .sort((a,b)=>Number(!!botSquad(b.id))-Number(!!botSquad(a.id))||alphabetic(a,b));
 const active=squads.find(squad=>squad.id===activeId)||squads[0];
 activeId=active?.id||null;
 const count=(form)=>state.squads.filter(squad=>formationOf(squad)===form).length;
 return `<section class="page-view squad-workspace">
  <header class="page-heading"><h1>Escouades</h1><button class="button primary" data-squad-create>${icons.plus} Créer une escouade</button></header>
  <div class="squad-board">
   ${playerPool()}
   <div class="squad-board-groups">
    <div class="squad-filters" aria-label="Type d’escouade">
     ${[['temporary','Temporaires'],['fixed','Fixes']].map(([id,label])=>`<button type="button" class="button secondary compact" data-squad-filter="${id}" aria-pressed="${formation===id}">${label} <small>${count(id)}</small></button>`).join('')}
    </div>
    ${squads.length?`<div class="squad-card-grid">${squads.map(squadCard).join('')}</div>
     ${squadDetail(active)}`:'<p class="empty-squads muted">Aucune escouade dans cette catégorie.</p>'}
   </div>
  </div>
 </section>`;
}

function signupLine(signup){
 if(!signup)return '';
 return `<small>${escape([signup.type,roleLabel(signup.role),signup.attendance].filter(Boolean).join(' · '))}</small>`;
}

function playerPool(){
 const available=state.players.filter(player=>!memberOf(player.id,formation)).sort(alphabetic);
 const waiting=available.filter(player=>signupOf(player.id));
 const entries=(pool==='waiting'?waiting:available).filter(player=>playerMatches(player,poolQuery));
 const unlinked=overview?.signups.filter(signup=>!signup.playerId).length||0;
 return `<aside class="squad-pool panel">
  <h2>Joueurs</h2>
  <div class="squad-filters" aria-label="Liste des joueurs">
   <button type="button" class="button secondary compact" data-squad-pool="waiting" aria-pressed="${pool==='waiting'}">Inscrits en attente <small>${waiting.length}</small></button>
   <button type="button" class="button secondary compact" data-squad-pool="all" aria-pressed="${pool==='all'}">Disponibles <small>${available.length}</small></button>
  </div>
  <input id="squad-player-search" type="search" placeholder="Rechercher un joueur" value="${escape(poolQuery)}" aria-label="Rechercher un joueur">
  <div class="squad-pool-list">${entries.map(player=>`<div class="draggable-player" data-dom-key="pool-${escape(player.id)}" draggable="true" data-drag-player="${escape(player.id)}">
   ${icons.users}<div><strong>${escape(player.name)}</strong>${signupLine(signupOf(player.id))}</div>
  </div>`).join('')||'<p class="muted">Aucun joueur à afficher.</p>'}</div>
  ${pool==='waiting'&&unlinked?`<p class="muted squad-unlinked">${unlinked} inscription${unlinked===1?'':'s'} sans compte HEXAGONE lié</p>`:''}
 </aside>`;
}

function squadCard(squad){
 const remaining=places(squad).length,active=squad.id===activeId;
 return `<button type="button" class="squad-select-card" data-dom-key="summary-${escape(squad.id)}" data-squad-open="${escape(squad.id)}" data-drop-team="${escape(squad.id)}" aria-pressed="${active}">
  <span><strong>${escape(squad.name)}</strong><small>${escape(kinds.find(([id])=>id===squad.type)?.[1]||squad.type)}${botSquad(squad.id)?' · Discord':''}</small></span>
  <span class="badge ${remaining?'blue':''}">${squad.slots.length-remaining}/${squad.slots.length}</span>
 </button>`;
}

function squadDetail(squad){
 const id=escape(squad.id),free=places(squad).length;
 const operation=state.operations.find(op=>op.squadIds.includes(squad.id)&&op.phase!=='Terminée');
 return `<article class="panel squad-admin-card" data-dom-key="detail-${id}">
  <header class="squad-detail-head">
   <div><h2>${escape(squad.name)}</h2><p class="muted">${free?`${free} place${free===1?'':'s'} libre${free===1?'':'s'}`:'Complet'}${operation?' · '+escape(operation.name):''}</p></div>
   <button type="button" class="button secondary compact" data-squad-setup aria-pressed="${showSetup}">${icons.settings} Réglages</button>
  </header>
  ${showSetup?setup(squad):`<div class="squad-slot-list">${squad.slots.map(slot=>slotRow(squad,slot)).join('')}</div>`}
 </article>`;
}

function slotRow(squad,slot){
 const id=escape(squad.id),slotId=escape(slot.id),player=slot.playerId?playerById(slot.playerId):null;
 const title=slot.playerId?rank(squad,slot.playerId):'';
 return `<div class="admin-slot ${player?'occupied':''}" data-drop-squad="${id}" data-drop-slot="${slotId}" data-dom-key="slot-${slotId}">
  <span class="squad-slot-role">${escape(roleLabel(slot.role))}</span>
  ${player?`<div class="draggable-player assigned" draggable="true" data-drag-player="${escape(player.id)}" data-source-squad="${id}">
    <span>${escape(player.name)}</span>${title?`<small class="badge ${title==='Chef'?'blue':''}">${title}</small>`:''}
   </div><button type="button" class="icon-button danger" data-squad-remove="${id}" data-player="${escape(player.id)}" aria-label="Retirer ${escape(player.name)}" title="Retirer le joueur">${icons.close}</button>`
   :`<button type="button" class="button secondary compact squad-assign" data-squad-assign="${id}" data-slot="${slotId}">${icons.plus} Affecter un joueur</button>`}
 </div>`;
}

function setup(squad){
 const id=escape(squad.id);
 const members=squad.slots.filter(slot=>slot.playerId).map(slot=>playerById(slot.playerId)).filter(Boolean).sort(alphabetic);
 return `<div class="squad-setup">
  <div class="squad-setup-grid">
   <label>Opération<select data-squad-operation="${id}"><option value="">Hors opération</option>${state.operations.filter(op=>op.phase!=='Terminée').map(op=>`<option value="${escape(op.id)}" ${op.squadIds.includes(squad.id)?'selected':''}>${escape(op.name)}</option>`).join('')}</select></label>
   <label>Chef<select data-squad-leader="${id}"><option value="" ${squad.leaderId?'disabled':''}>Sans chef</option>${members.map(player=>`<option value="${escape(player.id)}" ${player.id===squad.leaderId?'selected':''}>${escape(player.name)}</option>`).join('')}</select></label>
  </div>
  <div class="squad-deputies"><span>Adjoints</span><div class="choice-chips">
   ${members.filter(player=>player.id!==squad.leaderId).map(player=>`<label><input type="checkbox" data-squad-deputy="${id}" value="${escape(player.id)}" ${deputies(squad).includes(player.id)?'checked':''}>${escape(player.name)}</label>`).join('')||'<small class="muted">Aucun membre éligible.</small>'}
  </div></div>
  <h3>Postes</h3>
  <div class="squad-slot-list">${squad.slots.map(slot=>`<div class="squad-setup-slot"><select data-slot-role="${escape(slot.id)}" data-squad="${id}" aria-label="Poste">${roleOptions(slot.role)}</select>
    <span>${escape(playerById(slot.playerId)?.name||'Place libre')}</span>
    ${!slot.playerId&&squad.slots.length>1?`<button type="button" class="icon-button danger" data-slot-delete="${escape(slot.id)}" data-squad="${id}" aria-label="Retirer le poste">${icons.close}</button>`:''}</div>`).join('')}</div>
  <div class="button-row squad-setup-actions">
   ${squad.slots.length<16?`<button type="button" class="button secondary compact" data-squad-add-slot="${id}">${icons.plus} Ajouter un poste</button>`:''}
   <button type="button" class="button secondary compact" data-squad-edit="${id}">Nom et type</button>
   <button type="button" class="button secondary compact danger" data-squad-delete="${id}">Supprimer l’escouade</button>
  </div>
 </div>`;
}

export async function refreshSquads(){
 if(loading)return;
 loading=true;
 try{state=await api('squads');error='';}
 catch(err){error=err.message;toast(error,true);}
 finally{loading=false;render();}
}

async function act(action){
 if(busy)return false;
 busy=true;
 try{
  state=await api('squads',{revision:state.revision,action});
  if(action.type==='create'){
   formation=action.formation;
   activeId=state.squads.at(-1)?.id;
   showSetup=false;
  }
  toast(action.type==='move'?'Joueur affecté.':'Escouade mise à jour.');
  render();
  await refresh();
  return true;
 }catch(err){
  toast(err.message,true);
  await refreshSquads();
  const status=document.querySelector('dialog[open] [data-squad-dialog-status]');
  if(status)status.textContent=err.message;
  return false;
 }finally{busy=false;}
}

function openDialog(id,title,detail,body){
 document.getElementById(id)?.remove();
 const dialog=document.createElement('dialog');
 dialog.id=id;
 dialog.className='admin-dialog';
 dialog.setAttribute('aria-labelledby',id+'-title');
 dialog.innerHTML=`<header><div><h2 id="${id}-title">${escape(title)}</h2>${detail?`<p class="muted">${escape(detail)}</p>`:''}</div>
 <button type="button" class="icon-button" data-close-dialog aria-label="Fermer">${icons.close}</button></header>${body}`;
 document.body.append(dialog);
 dialog.querySelector('[data-close-dialog]').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>dialog.remove());
 dialog.showModal();
 return dialog;
}

function assignment(squad,slot){
 assignmentQuery='';
 const dialog=openDialog('squad-assignment','Affecter un joueur',squad.name+' · '+roleLabel(slot.role),`
  <input type="search" class="assign-search" id="assign-search" aria-label="Rechercher un compte" placeholder="Pseudo ou rôle">
  <p class="form-error" data-squad-dialog-status role="alert"></p><div class="assignment-list"></div>`);
 const renderList=()=>{
  const squadsFormation=formationOf(squad);
  const items=state.players.filter(player=>playerMatches(player,assignmentQuery)).sort(alphabetic);
  const grouped=[[],[],[]];
  for(const player of items){
   const current=memberOf(player.id,squadsFormation),signup=signupOf(player.id);
   grouped[current?2:signup?0:1].push({player,current,signup});
  }
  patchHTML(dialog.querySelector('.assignment-list'),grouped.map((entries,index)=>entries.length?`<section><h3>${['Inscrits en attente','Autres joueurs disponibles','Déjà affectés'][index]}</h3>
   ${entries.map(({player,current,signup})=>`<button type="button" class="assignment-choice" data-assign-player="${escape(player.id)}">
   <span><strong>${escape(player.name)}</strong>${signupLine(signup)}</span>${current?`<small class="badge">${escape(current.name)}</small>`:''}</button>`).join('')}</section>`:'').join('')||'<p class="muted">Aucun résultat.</p>');
 };
 dialog.querySelector('input').addEventListener('input',event=>{assignmentQuery=event.target.value;renderList();});
 dialog.addEventListener('click',async event=>{
  const button=event.target.closest('[data-assign-player]');
  if(!button||busy)return;
  button.disabled=true;
  const ok=await act({type:'move',squadId:squad.id,slotId:slot.id,playerId:button.dataset.assignPlayer});
  if(ok)dialog.close();
  else if(!places(squadById(squad.id)||{slots:[]}).some(place=>place.id===slot.id))dialog.close();
  else {button.disabled=false;renderList();}
 });
 renderList();
 dialog.querySelector('input').focus();
}

function squadForm(squad){
 const roleRows=`<div class="squad-template-row">
  <label>Poste<select name="role">${roleOptions('Infanterie')}</select></label>
  <label>Places<input type="number" name="count" min="1" max="16" value="4" required></label>
 </div>`;
 const dialog=openDialog('squad-dialog',squad?'Modifier l’escouade':'Créer une escouade','',`<form id="squad-editor">
  <label>Nom<input name="name" required maxlength="40" value="${escape(squad?.name||'')}"></label>
  <div class="module-grid-two">
   <label>Catégorie<select name="formation"><option value="temporary" ${squad?.formation!=='fixed'?'selected':''}>Temporaire</option><option value="fixed" ${squad?.formation==='fixed'?'selected':''}>Fixe</option></select></label>
   <label>Type<select name="kind">${kinds.map(([id,label])=>`<option value="${id}" ${squad?.type===id?'selected':''}>${label}</option>`).join('')}</select></label>
  </div>
  ${squad?'':`<div class="squad-template">${roleRows}</div><button type="button" class="button secondary compact" data-template-add>${icons.plus} Ajouter un rôle</button>`}
  <p class="form-error" data-squad-dialog-status role="alert"></p>
  <footer><button class="button primary">${squad?'Enregistrer':'Créer'}</button></footer>
 </form>`);
 const template=dialog.querySelector('.squad-template');
 dialog.addEventListener('click',event=>{
  if(event.target.closest('[data-template-add]')&&template.children.length<16)template.insertAdjacentHTML('beforeend',`<div class="squad-template-row">
   <label>Poste<select name="role">${roleOptions('Medic')}</select></label><label>Places<input type="number" name="count" min="1" max="16" value="1" required></label>
   <button type="button" class="icon-button danger" data-template-remove aria-label="Retirer ce rôle">${icons.close}</button></div>`);
  event.target.closest('[data-template-remove]')?.closest('.squad-template-row').remove();
 });
 dialog.querySelector('form').addEventListener('submit',async event=>{
  event.preventDefault();
  if(busy)return;
  const form=new FormData(event.target);
  const name=form.get('name').trim(),category=form.get('formation'),kind=form.get('kind');
  const error=dialog.querySelector('[data-squad-dialog-status]');
  if(!name){error.textContent='Donne un nom à l’escouade.';return;}
  if(squad){
   if(await act({type:'edit',squadId:squad.id,name,formation:category,kind,mood:squad.mood})){
    formation=category;
    activeId=squad.id;
    dialog.close();
    render();
   }
   return;
  }
  const counts=form.getAll('count').map(Number);
  if(counts.reduce((sum,n)=>sum+n,0)>16){error.textContent='La limite est de 16 postes par escouade.';return;}
  const [role,...roles]=form.getAll('role').flatMap((role,index)=>Array.from({length:counts[index]},()=>role));
  if(await act({type:'create',name,formation:category,kind,mood:'Tactique',role,roles}))dialog.close();
 });
}

document.addEventListener('click',event=>{
 const button=event.target.closest('[data-squad-refresh],[data-squad-create],[data-squad-open],[data-squad-assign],[data-squad-filter],[data-squad-pool],[data-squad-setup],[data-squad-edit],[data-squad-delete],[data-squad-add-slot],[data-squad-remove],[data-slot-delete]');
 if(!button||busy)return;
 const d=button.dataset;
 if(d.squadRefresh!==undefined)refreshSquads();
 else if(d.squadCreate!==undefined)squadForm();
 else if(d.squadFilter){formation=d.squadFilter;activeId=null;showSetup=false;render();}
 else if(d.squadPool){pool=d.squadPool;render();}
 else if(d.squadOpen){activeId=d.squadOpen;showSetup=false;render();}
 else if(d.squadSetup!==undefined){showSetup=!showSetup;render();}
 else if(d.squadAssign){const squad=squadById(d.squadAssign);assignment(squad,squad.slots.find(slot=>slot.id===d.slot));}
 else if(d.squadEdit)squadForm(squadById(d.squadEdit));
 else if(d.squadDelete){if(confirm('Supprimer cette escouade ?'))act({type:'delete',squadId:d.squadDelete});}
 else if(d.squadAddSlot)act({type:'addSlot',squadId:d.squadAddSlot,role:'Infanterie'});
 else if(d.squadRemove)act({type:'unassign',squadId:d.squadRemove,playerId:d.player});
 else if(d.slotDelete)act({type:'removeSlot',squadId:d.squad,slotId:d.slotDelete});
});

document.addEventListener('change',event=>{
 const field=event.target,d=field.dataset;
 if(d.slotRole)act({type:'slotRole',squadId:d.squad,slotId:d.slotRole,role:field.value});
 else if(d.squadLeader&&field.value)act({type:'leader',squadId:d.squadLeader,playerId:field.value});
 else if(d.squadDeputy)act({type:'deputy',squadId:d.squadDeputy,playerId:field.value,enabled:field.checked});
 else if(d.squadOperation)act({type:'operationAssign',squadId:d.squadOperation,operationId:field.value||null});
});

document.addEventListener('input',event=>{
 if(event.target.id==='squad-player-search'){poolQuery=event.target.value;render();}
});

const dragType='application/x-hex-player';
document.addEventListener('dragstart',event=>{
 const player=event.target.closest('[data-drag-player]');
 if(!player)return;
 event.dataTransfer.setData(dragType,JSON.stringify({playerId:player.dataset.dragPlayer,sourceSquadId:player.dataset.sourceSquad||null}));
 event.dataTransfer.effectAllowed='move';
});
document.addEventListener('dragover',event=>{
 const slot=event.target.closest('[data-drop-slot]:not(.occupied),[data-drop-team]');
 if(slot&&event.dataTransfer.types.includes(dragType)){event.preventDefault();slot.classList.add('drag-over');}
});
document.addEventListener('dragleave',event=>event.target.closest('.drag-over')?.classList.remove('drag-over'));
document.addEventListener('drop',event=>{
 const slot=event.target.closest('[data-drop-slot]:not(.occupied),[data-drop-team]');
 if(!slot||!event.dataTransfer.types.includes(dragType))return;
 event.preventDefault();
 slot.classList.remove('drag-over');
 try{
  const {playerId,sourceSquadId}=JSON.parse(event.dataTransfer.getData(dragType));
  if(slot.dataset.dropTeam){
   const squad=squadById(slot.dataset.dropTeam);
   const empty=places(squad);
   if(!empty.length){toast('Cette escouade est complète.',true);return;}
   const dialog=openDialog('squad-move','Déplacer le joueur',playerById(playerId)?.name+' · '+squad.name,`<form>
    <label>Poste<select name="slot">${empty.map(place=>`<option value="${escape(place.id)}">${escape(roleLabel(place.role))}</option>`).join('')}</select></label>
    <p class="form-error" data-squad-dialog-status role="alert"></p><footer><button class="button primary">Affecter</button></footer>
   </form>`);
   dialog.querySelector('form').onsubmit=async submit=>{
    submit.preventDefault();
    const slotId=new FormData(submit.target).get('slot');
    if(await act({type:'move',squadId:squad.id,slotId,playerId,sourceSquadId})){
     activeId=squad.id;
     showSetup=false;
     dialog.close();
     render();
    }
   };
   return;
  }
  act({type:'move',squadId:slot.dataset.dropSquad,slotId:slot.dataset.dropSlot,playerId,sourceSquadId});
 }catch{}
});

setInterval(()=>{
 if(!document.hidden&&document.querySelector('.squad-workspace')&&!document.querySelector('dialog[open]')
  &&!document.activeElement?.matches('input,select,textarea')&&!busy&&!loading)refreshSquads();
},15000);
