import {operationForSquad} from './model.mjs';
import {searchKey} from './player-search.mjs';

const networks=[
 ['primary','squad','Push To Talk','Squad et briefing'],
 ['leaders','radio','Leaders','Chefs, adjoints et commandants'],
 ['broadcast','users','Opération','Toute l’opération']
];

export function radioPanel(voice,state,{icon,button,escape}){
 const status=id=>`<span class="radio-state" data-radio-status="${escape(id)}"></span>`;
 const ptt=id=>`<button type="button" class="btn radio-ptt" data-ptt="${escape(id)}" aria-pressed="false">Maintenir pour parler</button>`;
 return `<section class="page radio-page">
  <div class="page-heading"><h1>Radio</h1>${button(voice.enabled?'Quitter le vocal':'Rejoindre le vocal','voiceConnect','','gold')}</div>
  <div class="radio-networks" aria-label="Communications">
   ${networks.map(([kind,ic,title,note])=>`<section class="panel radio-network-row" data-radio-row="${kind}">
    <header class="radio-row-title"><strong>${icon(ic)}${title}</strong>${status(kind)}<small>${note}</small></header>
    ${button(escape(voice.keyLabel(kind)),'shortcut',`data-kind="${kind}" aria-label="Modifier le raccourci ${title}"`,'shortcut-key')}
    ${ptt(kind)}
   </section>`).join('')}
  </div>
  <section class="panel radio-personal">
   <div class="panel-heading"><h2>Liaisons personnelles</h2>${button(icon('plus')+'Ajouter une liaison','radioShortcut','','gold')}</div>
   ${voice.radioBindings.length?voice.radioBindings.map(b=>{
    const targets=b.squadIds.map(id=>state.squads.find(q=>q.id===id)).filter(Boolean);
    const missing=b.squadIds.length-targets.length,id=escape(b.id),name=escape(b.name);
    return `<div class="personal-radio-row" data-radio-row="${id}" data-radio-binding="${id}" data-dom-key="radio:${id}">
     <div class="radio-row-title"><strong>${name}</strong>${status(b.id)}
      ${missing?`<small>${missing} escouade${missing===1?' indisponible':'s indisponibles'}</small>`:''}</div>
     <div class="radio-recipient-summary">
      ${targets.length?`<div class="radio-recipient-tags">${targets.map(q=>`<span>${escape(q.name)}</span>`).join('')}</div>`:''}
      ${button(targets.length?'Destinataires':'Choisir les escouades','radioTargets',`data-id="${id}" aria-label="Destinataires de ${name}"`,'ghost radio-targets')}
     </div>
     <div class="radio-row-actions">
      ${button(escape(b.label||b.key),'radioShortcut',`data-id="${id}" aria-label="Modifier ${name}"`,'shortcut-key')}
      ${ptt(b.id)}
      ${button(icon('trash'),'removeRadio',`data-id="${id}" aria-label="Supprimer ${name}"`,'ghost')}
     </div>
    </div>`;
   }).join(''):'<p class="radio-empty">Ajoute une liaison pour appeler les escouades de ton choix.</p>'}
  </section>
  ${voice.error?`<div class="notice">${escape(voice.error)}</div>`:''}
 </section>`;
}

export function radioTargetsHTML(state,binding,escape){
 const squads=[...state.squads].sort((a,b)=>a.name.localeCompare(b.name,'fr',{numeric:true}));
 if(!squads.length)return '<p class="subtext">Aucune escouade disponible.</p>';
 return `<label class="field"><span>Rechercher une escouade</span><input id="radio-target-search" type="search" autocomplete="off"></label>
  <div class="radio-target-list">
   ${squads.map(q=>{
    const operation=operationForSquad(state,q.id)?.name;
    return `<label class="check" data-radio-target="${escape(searchKey([q.name,q.type,operation].join(' ')))}">
     <input type="checkbox" name="squad" value="${escape(q.id)}" ${binding.squadIds.includes(q.id)?'checked':''}>
     <span>${escape(q.name)}</span><small>${escape(operation||q.type)}</small>
    </label>`;
   }).join('')}
  </div>
  <p class="subtext" id="radio-target-empty" hidden>Aucune escouade trouvée.</p>`;
}
