import {patchHTML} from './assets/dom-patch.mjs';
import {escapeHTML as escape,previewButton} from './preview.mjs';
import {messageButtonRows,setMessageButtonRows,MAX_BUTTON_ROWS,MAX_BUTTONS_PER_ROW} from './message-button-rows.mjs';

export const buttonEditorSection = 'messageButton';

const styles = [[1,'Bleu'],[2,'Gris'],[3,'Vert'],[4,'Rouge']];
const actions = [
 {id:'role',name:'Ajouter / retirer des rôles'},
 {id:'link',name:'Ouvrir un lien'},
 {id:'ticket',name:'Ouvrir un ticket'}
];
const newButton = () => ({label:'',emoji:'',action:'role',style:1,roleIds:[],url:''});

function moveControl(action,group,position,label,icon,disabled){
 return `<button type="button" class="button secondary compact button-order" data-button-layout="${action}"
  data-group="${group}" data-position="${position}" aria-label="${label}" title="${label}" ${disabled?'disabled':''}>${icon}</button>`;
}

export function buttonGroups(message,catalog){
 const rows=messageButtonRows(message);
 const groups=rows.map((row,group)=>`<section class="message-button-group">
  <header>
   <div><h4>Groupe ${group+1}</h4><small>${row.length} / ${MAX_BUTTONS_PER_ROW}</small></div>
   <div class="button-group-actions">
    ${moveControl('group-up',group,0,'Monter le groupe','↑',group===0)}
    ${moveControl('group-down',group,0,'Descendre le groupe','↓',group===rows.length-1)}
   </div>
  </header>
  <div class="button-group-items">${row.map((button,position)=>`<div class="message-button-item">
   ${previewButton(button,catalog)}
   <div class="button-group-actions">
    <button type="button" class="button secondary compact" data-button-layout="edit" data-group="${group}" data-position="${position}" aria-label="Modifier ${escape(button.label)}">Modifier</button>
    ${moveControl('button-left',group,position,'Reculer le bouton','←',position===0)}
    ${moveControl('button-right',group,position,'Avancer le bouton','→',position===row.length-1)}
    ${moveControl('button-remove',group,position,'Retirer le bouton','×',false)}
   </div>
  </div>`).join('')}</div>
  ${row.length<MAX_BUTTONS_PER_ROW?`<button type="button" class="button secondary compact" data-button-layout="add" data-group="${group}">＋ Ajouter un bouton</button>`:''}
 </section>`).join('');
 const addGroup=rows.length<MAX_BUTTON_ROWS?`<button type="button" class="button secondary" data-button-layout="add" data-group="${rows.length}">＋ Nouveau groupe</button>`:'';
 return `<div class="message-button-groups">${groups}${addGroup}</div>`;
}

export function createMessageButtonEditor({getMessage,getCatalog,input,select,roles,emoji,mark,render}){
 let edit=null;
 let dialog=null;
 let trigger=null;
 const values=()=>edit?.button;

 function close(){
  if(!dialog?.open)return;
  dialog.close();
  edit=null;
  if(trigger?.isConnected)trigger.focus();
  trigger=null;
 }

 function sync(){
  if(!edit || !dialog?.open)return;
  if(!document.querySelector('.message-editor')||getMessage()!==edit.message){close();return;}
  const {button,group,position,message}=edit;
  const rows=messageButtonRows(message),catalog=getCatalog();
  const options=rows.flatMap((row,index)=>row.length<MAX_BUTTONS_PER_ROW||index===group&&position!==null
    ? [{id:String(index),name:'Groupe '+(index+1)}] : []);
  if(rows.length<MAX_BUTTON_ROWS)options.push({id:String(rows.length),name:'Nouveau groupe'});
  patchHTML(dialog.querySelector('[data-button-editor-body]'),`
   <div class="button-editor-preview" data-button-editor-preview>${previewButton(button,catalog)}</div>
   ${input(buttonEditorSection,'label','Libellé',{max:80})}
   ${emoji(buttonEditorSection,'emoji','Choisir un emoji')}
   ${button.action!=='link'?`<fieldset class="button-style-options"><legend>Couleur</legend>
     ${styles.map(([value,name])=>`<button type="button" class="preview-discord-button" data-tone="${value}" data-button-style="${value}" aria-pressed="${button.style===value}">${name}</button>`).join('')}
   </fieldset>`:''}
   ${select(buttonEditorSection,'action','Action',actions,{empty:''})}
   ${button.action==='link'?input(buttonEditorSection,'url','Lien HTTPS',{type:'url',max:1000}):''}
   ${button.action==='role'?roles(buttonEditorSection,'roleIds','Rôles',{grant:true}):''}
   <label class="module-field"><span>Groupe</span><select data-button-group-select aria-label="Groupe">
     ${options.map(option=>`<option value="${option.id}" ${String(edit.destination)===option.id?'selected':''}>${option.name}</option>`).join('')}
   </select></label>
  `);
 }

 function repaint(){
  if(edit && dialog?.open)patchHTML(dialog.querySelector('[data-button-editor-preview]'),previewButton(edit.button,getCatalog()));
 }

 function open(message,group,position,from){
  const original=position===null?newButton():messageButtonRows(message)[group]?.[position];
  if(!original)return;
  const button=structuredClone(original);
  button.roleIds??=button.roleId?[button.roleId]:[];
  edit={message,group,position,destination:group,button};
  trigger=from;
  dialog=document.createElement('dialog');
  dialog.className='admin-dialog message-button-dialog';
  dialog.setAttribute('aria-labelledby','message-button-dialog-title');
  dialog.innerHTML=`<form>
   <header><h2 id="message-button-dialog-title">${position===null?'Ajouter un bouton':'Modifier le bouton'}</h2></header>
   <div data-button-editor-body></div>
   <p class="muted" role="status" data-button-editor-status></p>
   <footer><button type="button" class="button secondary" data-button-cancel>Annuler</button>
    <button class="button primary">Appliquer</button></footer>
  </form>`;
  dialog.addEventListener('close',event=>event.target.remove());
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  dialog.querySelector('[data-button-cancel]').onclick=close;
  dialog.addEventListener('click',event=>{
   const style=event.target.closest('[data-button-style]');
   if(style){edit.button.style=Number(style.dataset.buttonStyle);sync();}
  });
  dialog.addEventListener('change',event=>{
   if(event.target.matches('[data-button-group-select]'))edit.destination=Number(event.target.value);
  });
  dialog.querySelector('form').addEventListener('submit',event=>{
   event.preventDefault();
   const {message,button,group,position,destination}=edit;
   const status=dialog.querySelector('[data-button-editor-status]');
   button.label=button.label.trim();
   if(!button.label){status.textContent='Saisis le libellé du bouton.';return;}
   if(button.action==='role'&&!button.roleIds.length){status.textContent='Choisis au moins un rôle.';return;}
   if(button.action==='ticket'&&!getCatalog().ticketsEnabled){status.textContent='Active le module Tickets avant d’ajouter ce bouton.';return;}
   if(button.action==='link'){
    try{
     const url=new URL(button.url);
     if(url.protocol!=='https:'||url.username||url.password)throw Error();
     button.url=url.href;
    }catch{status.textContent='Saisis un lien HTTPS valide.';return;}
   }
   const rows=messageButtonRows(message);
   if(position!==null&&destination===group)rows[group][position]=button;
   else{
    if(position!==null)rows[group].splice(position,1);
    (rows[destination]??=[]).push(button);
   }
   setMessageButtonRows(message,rows);
   mark('messages');
   close();
   render();
  });
  document.body.append(dialog);
  dialog.showModal();
  sync();
  dialog.querySelector('input').focus();
 }

 document.addEventListener('click',event=>{
  const control=event.target.closest('[data-button-layout]');
  if(!control||control.disabled)return;
  const message=getMessage();
  if(!message)return;
  const {buttonLayout:action,group:groupText,position:positionText}=control.dataset;
  const group=Number(groupText),position=Number(positionText);
  if(action==='edit'||action==='add'){open(message,group,action==='edit'?position:null,control);return;}
  const rows=messageButtonRows(message);
  if(action==='group-up'||action==='group-down'){
   const next=group+(action==='group-up'?-1:1);
   [rows[group],rows[next]]=[rows[next],rows[group]];
  }else if(action==='button-remove')rows[group].splice(position,1);
  else{
   const row=rows[group],next=position+(action==='button-left'?-1:1);
   [row[position],row[next]]=[row[next],row[position]];
  }
  setMessageButtonRows(message,rows);
  mark('messages');
  render();
 });
 return {sync,values,repaint};
}
