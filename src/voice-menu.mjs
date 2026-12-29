import {escapeText} from './message-format.mjs';
export class VoiceMenu{
 constructor(options){this.options=options;document.addEventListener('contextmenu',e=>{const row=e.target.closest('.rail-squad[data-id]');if(!row)return;e.preventDefault();this.open(row.dataset.id,e.clientX,e.clientY,row);});document.addEventListener('pointerdown',e=>{if(this.element&&!this.element.contains(e.target))this.close();});document.addEventListener('scroll',e=>{
  if(!this.element||!this.anchor||this.element.contains(e.target))return;
  const rect=this.anchor.getBoundingClientRect();
  if(Math.abs(rect.top-this.anchorRect.top)>1||Math.abs(rect.left-this.anchorRect.left)>1)this.close();
 },true);window.addEventListener('blur',()=>this.close());document.addEventListener('keydown',e=>{if(this.element&&e.key==='Escape'){e.preventDefault();this.close(true);return;}if(!this.element&&(e.key==='ContextMenu'||e.key==='F10'&&e.shiftKey)){const row=document.activeElement?.closest('.rail-squad[data-id]');if(row){e.preventDefault();const r=row.getBoundingClientRect();this.open(row.dataset.id,r.right,r.top,row);}}});}
 close(restore=false){const anchor=this.anchor;this.element?.remove();this.element=null;this.anchor=null;this.id=null;if(restore&&anchor?.isConnected)anchor.focus({preventScroll:true});}
 reconcile(){if(this.id&&!this.options.squad(this.id))this.close();}
 open(id,x,y,anchor){
  const q=this.options.squad(id);
  if(!q)return;
  this.options.beforeOpen();this.close();this.id=id;this.anchor=anchor;this.anchorRect=anchor?.getBoundingClientRect();
  const menu=document.createElement('div');
  const voiceLinkAction=this.options.voiceLinkAction?.(q);
  menu.className='channel-context-menu voice-context-menu';
  menu.setAttribute('role','menu');menu.setAttribute('aria-label','Options de '+q.name);
  menu.innerHTML=`<div class="channel-menu-title">${escapeText(q.name)}</div>
   <button role="menuitem" data-voice-menu="open">Ouvrir l’escouade</button>
   <button role="menuitem" data-voice-menu="edit" ${this.options.canEdit(q)?'':'disabled'}>Modifier l’escouade</button>
   ${this.options.canAssign?.(q)?'<button role="menuitem" data-voice-menu="assign">Changer d’opération</button>':''}
   ${voiceLinkAction==='link'?'<button role="menuitem" data-voice-menu="link">Associer le vocal…</button>':''}
   ${voiceLinkAction==='unlink'?'<button role="menuitem" data-voice-menu="unlink">Dissocier les vocaux</button>':''}`;
  document.body.append(menu);this.element=menu;
  const rect=menu.getBoundingClientRect();
  menu.style.left=Math.max(8,Math.min(x,innerWidth-rect.width-8))+'px';
  menu.style.top=Math.max(38,Math.min(y,innerHeight-rect.height-8))+'px';
  menu.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
  menu.onclick=async e=>{
   const b=e.target.closest('[data-voice-menu]');if(!b||b.disabled)return;
   this.close();try{await this.options[b.dataset.voiceMenu](id);}catch(error){this.options.error(error);}
  };
 }
}
