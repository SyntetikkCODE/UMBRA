import {ticketPanelMessage} from './ticket-panel.mjs';
import {createExtras} from './extras.mjs';
import {patchHTML} from './assets/dom-patch.mjs';
import {accent,richText,richTitle,previewAuthor,previewImage,previewButtons,wholeMessage} from './preview.mjs';
import {icons} from './assets/icons.mjs';
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),ic=n=>icons[n]||icons.settings;
export const modulePages=['welcome','autoroles','voice','permissions','tickets','statistics','messages'];
export const moduleCards=[{id:'welcome',title:'Accueil & départs',icon:'users',description:'Messages de bienvenue et de départ personnalisés.'},{id:'autoroles',title:'Rôles automatiques',icon:'shield',description:'Rôles d’arrivée, temporaires et présence en vocal.'},{id:'voice',title:'Vocaux temporaires',icon:'headset',description:'Un vocal personnel en rejoignant un générateur.'},{id:'permissions',title:'Permissions du bot',icon:'lock',description:'Les rôles autorisés à utiliser les outils du bot.'},{id:'tickets',title:'Tickets',icon:'box',description:'Demandes privées, validation, fermeture et archives.'},{id:'statistics',title:'Statistiques',icon:'grid',description:'Des compteurs visibles dans les salons du serveur.'},{id:'messages',title:'Messages interactifs',icon:'info',description:'Embeds, images, liens et boutons de rôles.'}].map(m=>({...m,active:true}));
const drafts=new Map();let selectedMessageId=null,snapshot=null,catalog=null,request=null,reload=null,notify=null,render=null,saving=false;
let ticketQuery='',ticketFilter='all';
const at=(obj,path)=>path?path.split('.').reduce((v,k)=>v?.[k],obj):obj,set=(obj,path,value)=>{const keys=path.split('.'),key=keys.pop();at(obj,keys.join('.'))[key]=value;};
function value(section){let d=drafts.get(section);if(!d||!d.dirty&&d.revision!==snapshot.revision){d={value:structuredClone(snapshot.settings[section]),revision:snapshot.revision,dirty:false};drafts.set(section,d);}return d.value;}
function input(section,path,label,{type='text',max=100,min=0,help='',placeholder=''}={}){const v=at(value(section),path),key=section+'-'+path.replaceAll('.','-');return `<label class="module-field" for="${key}"><span>${e(label)}</span><input id="${key}" type="${type}" data-section="${section}" data-path="${path}" value="${e(v)}" ${type==='number'?`min="${min}" max="${max}"`:`maxlength="${max}"`} placeholder="${e(placeholder)}">${help?`<small>${e(help)}</small>`:''}</label>`;}
function textarea(section,path,label,max=2000,help=''){return `<label class="module-field"><span>${e(label)}</span><textarea rows="4" maxlength="${max}" data-section="${section}" data-path="${path}">${e(at(value(section),path))}</textarea>${help?`<small>${e(help)}</small>`:''}</label>`;}
function toggle(section,path,label,help=''){return `<label class="toggle-row module-toggle"><span><strong>${e(label)}</strong>${help?`<small>${e(help)}</small>`:''}</span><input type="checkbox" role="switch" data-section="${section}" data-path="${path}" ${at(value(section),path)?'checked':''}></label>`;}
function select(section,path,label,items,{empty='Choisir…'}={}){const selected=at(value(section),path);return `<label class="module-field"><span>${e(label)}</span><select data-section="${section}" data-path="${path}">${empty?`<option value="">${e(empty)}</option>`:''}${items.map(o=>`<option value="${e(o.id)}" ${String(selected)===String(o.id)?'selected':''}>${e(o.name)}</option>`).join('')}</select></label>`;}
const channels=(section,path,label,types)=>select(section,path,label,catalog.channels.filter(c=>types.includes(c.type)).map(c=>({...c,name:(c.type===4?'▸ ':c.type===2?'◖ ':'# ')+c.name})));
const role=(section,path,label,grant=false)=>select(section,path,label,catalog.roles.filter(r=>!grant||r.grantable).map(r=>({...r,name:'@'+r.name})));
function roles(section,path,label,{grant=false}={}){const selected=at(value(section),path)||[],options=[...catalog.roles.filter(r=>!grant||r.grantable||selected.includes(r.id)),...selected.filter(id=>!catalog.roles.some(r=>r.id===id)).map(id=>({id,name:'Rôle supprimé'}))];return `<div class="module-field"><span>${e(label)}</span><details class="multi-picker"><summary>${selected.length?selected.length+' rôle(s) sélectionné(s)':'Choisir des rôles'}</summary><div class="multi-options"><input type="search" class="role-filter" placeholder="Rechercher un rôle" aria-label="Rechercher dans ${e(label)}">${options.map(r=>`<label class="multi-option" data-role-name="${e(r.name.toLowerCase())}"><input type="checkbox" data-section="${section}" data-array="${path}" value="${e(r.id)}" ${selected.includes(r.id)?'checked':''}><span${accent(r.color)}>@${e(r.name)}</span></label>`).join('')||'<p class="muted">Aucun rôle disponible. Vérifie les accès du bot.</p>'}</div></details><div class="selected-roles">${selected.map(id=>`<span class="badge"${accent(catalog.roles.find(r=>r.id===id)?.color)}>@${e(catalog.roles.find(r=>r.id===id)?.name||'Rôle supprimé')}</span>`).join('')}</div></div>`;}
function channelMulti(section,path,label){const selected=at(value(section),path)||[];return `<label class="module-field"><span>${e(label)}</span><select multiple size="4" data-section="${section}" data-multiple="${path}">${catalog.channels.filter(c=>[2,13].includes(c.type)).map(c=>`<option value="${e(c.id)}" ${selected.includes(c.id)?'selected':''}>${e(c.name)}</option>`).join('')}</select><small>Ctrl + clic pour en choisir plusieurs.</small></label>`;}
const remove=(section,path,index)=>`<button type="button" class="icon-button danger" data-module-remove="${section}" data-path="${path}" data-index="${index}" title="Supprimer" aria-label="Supprimer">${ic('close')}</button>`;
const add=(section,list,label)=>`<button type="button" class="button secondary" data-module-add="${section}" data-list="${list}">${ic('plus')}${e(label)}</button>`;
function form(section,title,body){const draft=drafts.get(section),enabled=section==='permissions'||value(section).enabled;return `<form class="module-form panel" data-module-form="${section}" data-dom-key="module-${section}"><header class="panel-heading"><h2>${e(title)}</h2>${section!=='permissions'?toggle(section,'enabled','Activer'):''}</header>${enabled?`<div class="module-body">${body}</div>`:''}${enabled||draft?.dirty?`<div class="form-footer"><span class="module-dirty" data-dirty="${section}">${draft?.dirty?'Modifications non enregistrées.':'Réglages enregistrés.'}</span><div class="button-row"><button type="button" class="button secondary" data-module-reset="${section}">Recharger</button><button class="button primary" ${saving?'disabled':''}>Enregistrer</button></div></div>`:''}</form>`;}
const sub=(title,body)=>`<section class="module-subsection"><h3>${e(title)}</h3>${body}</section>`;
function greeting(section){value(section);return form(section,section==='welcome'?'Message de bienvenue':'Message de départ',`<div class="module-editor-columns"><div>${channels(section,'channelId','Salon du message',[0,5])}${input(section,'title','Titre',{max:256})}${textarea(section,'message','Message',4000,'Variables : {user.mention}, {user.name}, {user.username}, {server.name}, {count}.')}${emojiField(section,'message','Insérer un emoji',true)}${toggle(section,'mention','Mentionner le nouveau membre')}${input(section,'color','Couleur de l’embed',{type:'color'})}${imageField(section,'imageUrl','Image de bienvenue / départ')}</div><aside class="preview-wrap"><p class="eyebrow">APERÇU</p><div class="discord-preview"><div class="preview-author"><img src="assets/logo.png" alt="" width="28" height="28"><strong>HEXAGONE</strong><span>APP</span></div><div class="preview-embed"${accent(value(section).color)}><button type="button" class="preview-edit" data-preview-edit="${section}:title" data-preview="${section}:title">${greetingTitle(section)}</button><div class="preview-edit preview-message preview-rich" data-preview-edit="${section}:message" data-greeting-rich="${section}">${greetingText(section)}</div><button type="button" class="preview-image-button" data-preview-image="${section}:imageUrl">${previewImage(value(section).imageUrl)||'<span>＋ Ajouter une image</span>'}</button><button type="button" class="preview-color-button" data-preview-edit="${section}:color">Couleur de l’embed</button></div><p class="help-text">Les variables sont remplacées lors de l’arrivée ou du départ.</p></div></aside></div>`);}
function autoRoles(){const s='autoroles',v=value(s),modes=[{id:'allow',name:'Autoriser uniquement la sélection'},{id:'deny',name:'Exclure la sélection'}];return form(s,'Rôles automatiques',sub('À l’arrivée',roles(s,'arrivalRoleIds','Rôles permanents',{grant:true}))+sub('Rôles temporaires',`<div class="module-list">${v.temporary.map((r,i)=>`<div class="module-list-row" data-dom-key="temporary-${r.roleId||i}">${role(s,`temporary.${i}.roleId`,'Rôle',true)}${input(s,`temporary.${i}.durationMinutes`,'Durée en minutes',{type:'number',min:1,max:43200})}${remove(s,'temporary',i)}</div>`).join('')}</div>${add(s,'temporary','Ajouter un rôle temporaire')}`)+sub('Présence en vocal',`<div class="module-grid-two">${role(s,'voice.roleId','Rôle attribué pendant le vocal',true)}<p class="help-text">Retiré au départ. Choisis un rôle dédié, distinct des rôles permanents.</p>${select(s,'voice.roleMode','Filtre des rôles',modes,{empty:''})}${roles(s,'voice.roleIds','Rôles concernés')}${select(s,'voice.channelMode','Filtre des salons',modes,{empty:''})}${channelMulti(s,'voice.channelIds','Salons concernés')}</div>`));}
function voice(){return advancedVoice();}

function permissions(){const s='permissions';value(s);return form(s,'Permissions du bot',`<p class="help-text">Les administrateurs Discord gardent tous les accès. Le tableau de bord reste réservé aux admins HEXAGONE.</p><div class="module-grid-two">${[['admin','Administration du bot','Toutes les commandes du bot, dont le verrouillage des squads.'],['tickets','Gestion des tickets','Valider, refuser, fermer les demandes et rejoindre le fil staff.'],['messages','Publication des messages','Utiliser /hex-message pour publier un message préparé.'],['voice','Gestion des vocaux','Gérer les salons temporaires des autres joueurs.'],['roles','Gestion des rôles','Ajouter ou retirer les rôles autorisés avec /hex-role.']].map(([key,title,desc])=>sub(title,roles(s,key,'Rôles autorisés')+`<p class="help-text">${desc}</p>`)).join('')}</div>`);}
function ticketSettings(){const s='tickets';value(s);const v=snapshot.runtime.tickets;return form(s,'Tickets privés',`<div class="module-grid-two">${channels(s,'categoryId','Catégorie des tickets',[4])}${channels(s,'logChannelId','Journal et validation',[0])}${roles(s,'staffRoleIds','Rôles qui voient les tickets')}${roles(s,'moderatorRoleIds','Modérateurs des tickets')}</div>${sub('Ouverture',`<div class="module-grid-two">${toggle(s,'validation','Validation avant création')}${toggle(s,'askReason','Demander un motif à l’ouverture')}${toggle(s,'mentionStaff','Mentionner le staff à l’ouverture')}${input(s,'maxOpen','Tickets ouverts par membre',{type:'number',min:1,max:10})}${input(s,'channelTemplate','Nom du ticket',{max:90,help:'Exemple : ticket-{user.name}'})}</div>${ticketText('welcomeMessage','Accueil dans le ticket','Fermer le ticket',4)}`)}${sub('Fermeture & confidentialité',`<div class="module-grid-two">${toggle(s,'askCloseReason','Demander un motif de fermeture')}${toggle(s,'privateStaffThread','Fil privé pour le staff')}${toggle(s,'saveTranscript','Sauvegarder la conversation')}${toggle(s,'deleteOnClose','Supprimer le salon après fermeture')}</div><p class="help-text">Les sauvegardes sont téléchargeables ici par les admins HEXAGONE. Les pièces jointes restent des liens Discord.</p>`)}${sub('Panneau d’ouverture',`${channels(s,'panelChannelId','Salon du panneau',[0,5])}${ticketPanelEditor()}<button type="button" class="button secondary" data-module-action="publishTickets">Publier / actualiser le panneau</button><p class="help-text">Enregistre les réglages avant de publier.</p>`)}`);}
function statistics(){const s='statistics',v=value(s);return form(s,'Compteurs du serveur',`<p class="help-text">Les compteurs sont des salons vocaux non rejoignables. Actualisation toutes les cinq minutes.</p><div class="module-list">${v.counters.map((c,i)=>`<section class="module-item" data-dom-key="counter-${c.id}"><header><h3>Compteur ${i+1}</h3>${remove(s,'counters',i)}</header><div class="module-grid-two">${select(s,`counters.${i}.type`,'Statistique',[{id:'members',name:'Tous les membres'},{id:'humans',name:'Membres sans les bots'},{id:'bots',name:'Bots'},{id:'voice',name:'Membres en vocal'},{id:'role',name:'Membres avec un rôle'}],{empty:''})}${input(s,`counters.${i}.template`,'Nom du compteur',{max:90,help:'Exemple : Membres : {count}'})}${channels(s,`counters.${i}.categoryId`,'Catégorie',[4])}${role(s,`counters.${i}.roleId`,'Rôle à compter')}${channels(s,`counters.${i}.channelId`,'Vocal existant (facultatif)',[2])}</div></section>`).join('')}</div><div class="button-row">${add(s,'counters','Ajouter un compteur')}<button type="button" class="button secondary" data-module-action="refreshStats">Actualiser les compteurs</button></div><p class="help-text">Retirer un compteur arrête sa mise à jour ; son salon reste en place.</p>`);}
function greetingSample(text){
 return text.replace(/\{user\.mention\}/g,'@Membre').replace(/\{user(?:\.[a-z]+)?\}/g,'Membre').replace(/\{server\.name\}/g,()=>catalog.guild?.name||'HEXAGONE').replace(/\{count\}/g,String(catalog.guild?.members ?? '—'));
 }
function greetingText(section){return richText(greetingSample(value(section).message),catalog);}
function greetingTitle(section){return richTitle(greetingSample(value(section).title),catalog);}
function ticketPanelEditor(){
 const s='tickets',embed=value(s).panelEmbed;
 return `<div class="module-editor-columns ticket-editor">
  <div>
   ${toggle(s,'panelEmbed.enabled','Afficher dans un embed')}
   ${embed.enabled?input(s,'panelEmbed.title','Titre de l’embed',{max:256}):''}
   ${textarea(s,'panelText',embed.enabled?'Description de l’embed':'Message du panneau',embed.enabled?4096:2000)}
   ${emojiField(s,'panelText','Insérer un emoji',true)}
   ${embed.enabled?`<div class="module-grid-two">
    ${input(s,'panelEmbed.color','Couleur de l’embed',{type:'color'})}
    ${imageField(s,'panelEmbed.imageUrl','Image de l’embed')}
   </div>` : extras.imageUpload(s,'panelText',true)}
  </div>
  <aside class="discord-preview"><p class="eyebrow">APERÇU</p><div data-ticket-panel-preview>${wholeMessage(ticketPanelMessage(value(s)),catalog)}</div></aside>
 </div>`;
}
function ticketText(path,label,button,style){
 return `<div class="module-editor-columns ticket-editor"><div>${textarea('tickets',path,label)}${emojiField('tickets',path,'Insérer un emoji',true)}${extras.imageUpload('tickets',path,true)}</div><aside class="discord-preview"><p class="eyebrow">APERÇU</p>${previewAuthor}<div class="preview-rich" data-ticket-preview="${path}">${richText(at(value('tickets'),path),catalog,{imageLinks:true})}</div>${previewButtons([{label:button,style}],catalog)}</aside></div>`;
}
function paintAccents(){
 for(const el of document.querySelectorAll('[data-preview-accent]')){
  el.style.setProperty('--preview-accent',el.dataset.previewAccent);
 }
}
document.addEventListener('hex:render',paintAccents);
function updatePreview(section,path){
 if(section==='messages'){
  const item=value(section).items.find(m=>m.id===selectedMessageId);
  patchHTML(document.querySelector('[data-message-preview]'),item?wholeMessage(item,catalog):'');
  if(path.endsWith('.name')||path.endsWith('.channelId')){
   const row=document.querySelector('[data-message-select][aria-current="true"]');
   if(row&&item){
    row.querySelector('strong').textContent=item.name||'Sans titre';
    row.querySelector('.message-channel').textContent=messageChannel(item);
   }
  }
 }else if(section==='welcome'||section==='goodbye'){
  patchHTML(document.querySelector('[data-preview="'+section+':title"]'),greetingTitle(section));
  patchHTML(document.querySelector('[data-greeting-rich="'+section+'"]'),greetingText(section));
  const image=document.querySelector('[data-preview-image="'+section+':imageUrl"]');
  if(path==='imageUrl'&&image)patchHTML(image,previewImage(value(section).imageUrl)||'<span>＋ Ajouter une image</span>');
 }else if(section==='tickets'&&(path==='panelText'||path.startsWith('panelEmbed.'))){
  patchHTML(document.querySelector('[data-ticket-panel-preview]'),wholeMessage(ticketPanelMessage(value(section)),catalog));
 }else if(section==='tickets'&&path==='welcomeMessage'){
  patchHTML(document.querySelector('[data-ticket-preview="'+path+'"]'),richText(at(value(section),path),catalog,{imageLinks:true}));
 }
 paintAccents();
}
function messageChannel(message){
 const channel=catalog.channels.find(c=>c.id===message.channelId);
 return channel?'# '+channel.name:'Aucun salon';
}
function messageButton(button,i,j){
 const s='messages',p=`items.${i}.buttons.${j}`;
 return `<div class="button-editor module-item" data-dom-key="button-${i}-${j}">
 <div class="module-grid-two">
 ${input(s,p+'.label','Texte du bouton',{max:80})}
 ${select(s,p+'.action','Action',[{id:'role',name:'Ajouter / retirer des rôles'},{id:'link',name:'Ouvrir un lien'},{id:'ticket',name:'Ouvrir un ticket'}],{empty:''})}
 ${button.action!=='link'?select(s,p+'.style','Couleur',[{id:'1',name:'Bleu'},{id:'2',name:'Gris'},{id:'3',name:'Vert'},{id:'4',name:'Rouge'}],{empty:''}):input(s,p+'.url','Lien HTTPS',{type:'url',max:1000})}
 </div>
 ${emojiField(s,p+'.emoji','Choisir un emoji')}
 ${button.action==='role'?roles(s,p+'.roleIds','Rôles du bouton',{grant:true}):''}
 ${remove(s,`items.${i}.buttons`,j)}</div>`;
}
function messageEditor(){
 const s='messages',v=value(s),published=new Set(snapshot.runtime.publishedMessages.map(m=>m.id));
 const item=v.items.find(m=>m.id===selectedMessageId)||v.items[0];
 selectedMessageId=item?.id||null;
 let editor='<div class="message-empty"><h3>Aucun message enregistré</h3><p class="muted">Crée un message pour rédiger son contenu et ajouter des boutons.</p></div>';
 if(item){
  const i=v.items.indexOf(item),p='items.'+i;
  for(const button of item.buttons)button.roleIds ??= button.roleId?[button.roleId]:[];
  editor=`<article class="message-editor" data-dom-key="editor-${item.id}">
   <div class="module-grid-two">${input(s,p+'.name','Nom du brouillon',{max:60})}${channels(s,p+'.channelId','Salon de publication',[0,5])}</div>
   <div class="message-compose"><div>
    ${textarea(s,p+'.content','Texte du message')}${emojiField(s,p+'.content','Insérer un emoji',true)}
    <details class="message-embed-settings" open><summary>Embed et images</summary>
     ${input(s,p+'.title','Titre',{max:256})}
     ${textarea(s,p+'.description','Description',4000)}${emojiField(s,p+'.description','Insérer un emoji',true)}
     <div class="module-grid-two">${input(s,p+'.color','Couleur',{type:'color'})}${input(s,p+'.footer','Pied de page',{max:2048})}</div>
     ${imageField(s,p+'.imageUrl','Grande image')}${imageField(s,p+'.thumbnailUrl','Vignette')}
    </details>
   </div><aside class="message-preview"><p class="eyebrow">APERÇU</p><div class="discord-preview" data-message-preview>${wholeMessage(item,catalog)}</div></aside></div>
   ${sub('Boutons',`<div class="module-list">${item.buttons.map((b,j)=>messageButton(b,i,j)).join('')}</div>
    <div class="button-row">${add(s,p+'.buttons','Ajouter un bouton')}</div>`)}
   <div class="button-row">
    <button type="button" class="button secondary" data-module-action="publishMessage" data-id="${e(item.id)}">${published.has(item.id)?'Actualiser sur Discord':'Publier sur Discord'}</button>
    <button type="button" class="button secondary" data-module-duplicate="${e(item.id)}">Dupliquer</button>
    ${remove(s,'items',i)}
   </div></article>`;
 }
 const library=`<aside class="message-library"><div class="message-library-header"><h3>Messages enregistrés</h3>${add(s,'items','Nouveau message')}</div>
  ${v.items.map(m=>`<button type="button" class="message-library-item" data-message-select="${e(m.id)}" aria-current="${m.id===selectedMessageId}">
   <strong>${e(m.name||'Sans titre')}</strong><span class="message-channel">${e(messageChannel(m))}</span><small>${published.has(m.id)?'Publié':'Brouillon'}</small>
  </button>`).join('')}</aside>`;
 return form(s,'Messages & boutons',`<div class="message-workspace">${editor}${library}</div>`);
}
function readiness(){const cap=catalog.capabilities,notes=[];if(!cap.members)notes.push('Server Members Intent requis pour les arrivées, départs et comptes détaillés.');if(!cap.messageContent)notes.push('Message Content Intent requis pour les archives de tickets.');if(!cap.manageRoles)notes.push('Permission Gérer les rôles manquante.');if(!cap.manageChannels)notes.push('Permission Gérer les salons manquante.');if(!cap.moveMembers)notes.push('Permission Déplacer les membres manquante pour les vocaux temporaires.');return `<div class="module-readiness"><span class="badge ${snapshot.runtime.gateway==='online'?'blue':''}">Discord : ${e(({online:'connecté',connecting:'connexion…',blocked:'accès à vérifier',offline:'déconnecté'})[snapshot.runtime.gateway]||snapshot.runtime.gateway)}</span>${notes.length?`<details><summary>Accès à vérifier (${notes.length})</summary><ul>${notes.map(n=>`<li>${e(n)}</li>`).join('')}</ul><a href="https://discord.com/developers/applications" target="_blank" rel="noopener" class="text-link">Portail développeur Discord</a><button type="button" class="button secondary compact" data-module-action="reconnect">Recharger les accès</button></details>`:''}</div>`;}
export function moduleContent(page,{community,resourceCatalog,api,onReload,onToast,onRender}){snapshot=community;catalog=resourceCatalog;request=api;reload=onReload;notify=onToast;render=onRender;if(!snapshot||!catalog)return '<div class="loading-card">Chargement des modules…</div>';const title=moduleCards.find(m=>m.id===page)?.title;return `<section id="module-page-${page}" class="page-view"><div class="page-heading"><div><p class="eyebrow">CONFIGURATION DU SERVEUR</p><h1>${e(title)}</h1></div></div>${readiness()}${({welcome:()=>greeting('welcome')+greeting('goodbye'),autoroles:autoRoles,voice,permissions,tickets:()=>ticketSettings()+ticketHistory(),statistics,messages:messageEditor})[page]()}</section>`;}
function mark(section){const draft=drafts.get(section);draft.dirty=true;const node=document.querySelector('[data-dirty="'+section+'"]');if(node)node.textContent='Modifications non enregistrées.';}
function update(event){const node=event.target,section=node.dataset.section;if(!section)return;const d=value(section);if(node.dataset.path){const path=node.dataset.path,v=node.type==='checkbox'?node.checked:node.type==='number'||path.endsWith('.style')?Number(node.value):node.value;set(d,path,v);mark(section);const preview=document.querySelector('[data-preview="'+section+':'+path+'"]');if(preview)preview.textContent=v;updatePreview(section,path);if(path==='enabled'||path.endsWith('.enabled')||path.endsWith('.panel')||node.type==='select-one'&&path.endsWith('.action'))render();}
 if(node.dataset.array){const path=node.dataset.array,items=at(d,path);set(d,path,node.checked?[...items,node.value]:items.filter(v=>v!==node.value));mark(section);const summary=node.closest('details')?.querySelector('summary');if(summary)summary.textContent=at(d,path).length+' rôle(s) sélectionné(s)';render();}
 if(node.dataset.multiple){set(d,node.dataset.multiple,[...node.selectedOptions].map(o=>o.value));mark(section);}}
document.addEventListener('input',event=>{if(event.target.matches('.role-filter')){const query=event.target.value.toLocaleLowerCase('fr');for(const label of event.target.parentElement.querySelectorAll('.multi-option'))label.hidden=!label.dataset.roleName.includes(query);}else if(!['checkbox','select-one','select-multiple'].includes(event.target.type))update(event);});
document.addEventListener('change',event=>{if(['checkbox','select-one','select-multiple'].includes(event.target.type))update(event);});
document.addEventListener('submit',async event=>{const section=event.target.dataset.moduleForm;if(!section)return;event.preventDefault();if(saving)return;const draft=drafts.get(section);saving=true;render();try{await request('modules/save',{section,value:draft.value,revision:draft.revision});drafts.delete(section);await reload();notify('Réglages enregistrés.');}catch(error){notify(error.message,true);}finally{saving=false;render();}});
const newItem=list=>list==='temporary'?{roleId:'',durationMinutes:60}:list==='hubs'?{id:crypto.randomUUID(),enabled:true,channelId:'',categoryId:'',nameTemplate:'Salon de {user.name}',limit:0,...hubDefaults()}:list==='counters'?{id:crypto.randomUUID(),type:'members',channelId:'',categoryId:'',roleId:'',template:'Membres : {count}'}:list==='items'?{id:crypto.randomUUID(),name:'Nouveau message',channelId:'',content:'',title:'HEXAGONE',description:'Ton message ici.',color:'#487ce0',imageUrl:'',thumbnailUrl:'',footer:'',buttons:[]}:{label:'Mon rôle',emoji:'',action:'role',style:1,roleIds:[],url:''};
document.addEventListener('click',async event=>{const selection=event.target.closest('[data-message-select]');if(selection){selectedMessageId=selection.dataset.messageSelect;render();return;}const node=event.target.closest('[data-module-add],[data-module-remove],[data-module-reset],[data-module-action],[data-module-duplicate]');if(!node)return;if(node.dataset.moduleAdd){const s=node.dataset.moduleAdd,list=node.dataset.list;const item=newItem(list);at(value(s),list).push(item);if(list==='items')selectedMessageId=item.id;mark(s);render();}if(node.dataset.moduleRemove){const s=node.dataset.moduleRemove;at(value(s),node.dataset.path).splice(Number(node.dataset.index),1);mark(s);render();}if(node.dataset.moduleReset){drafts.delete(node.dataset.moduleReset);render();}if(node.dataset.moduleDuplicate){const v=value('messages'),source=v.items.find(m=>m.id===node.dataset.moduleDuplicate);const copy={...structuredClone(source),id:crypto.randomUUID(),name:(source.name+' (copie)').slice(0,60)};v.items.push(copy);selectedMessageId=copy.id;mark('messages');render();}
 if(node.dataset.moduleAction){if(saving)return;if(node.dataset.moduleAction!=='createHub'&&[...drafts.values()].some(d=>d.dirty)){notify('Enregistre ou recharge tes modifications avant cette action.',true);return;}const body={action:node.dataset.moduleAction,id:node.dataset.id};if(body.action==='createHub'){const category=value('voice').hubs.find(h=>h.categoryId)?.categoryId;if(!category){notify('Choisis une catégorie dans le formulaire du générateur.',true);return;}body.categoryId=category;}saving=true;node.disabled=true;try{const result=await request('modules/action',body);if(body.action==='createHub'){const draft=value('voice'),hub=draft.hubs.find(h=>h.categoryId===body.categoryId&&!h.channelId);if(hub){hub.channelId=result.result.id;mark('voice');}}await reload();notify(body.action==='createHub'?'Générateur créé. Sélectionne-le dans la liste des vocaux.':'Action effectuée.');}catch(error){notify(error.message,true);}finally{saving=false;node.disabled=false;render();}}});

const extras=createExtras({e,ic,value,input,textarea,toggle,roles,channels,select,form,sub,remove,add,mark,render:()=>render(),notify:(...a)=>notify(...a),request:(...a)=>request(...a),getCatalog:()=>catalog,getSnapshot:()=>snapshot});
function imageField(...args){return extras.imageField(...args);}function emojiField(...args){return extras.emojiField(...args);}function advancedVoice(){return extras.advancedVoice();}function ticketHistory(){return extras.ticketHistory();}function hubDefaults(){return extras.hubDefaults();}
