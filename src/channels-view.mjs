// Isolated presentation: disabling it keeps classic pages and server data intact.
import {defaultAvatar} from './default-avatar.mjs';
import {formatMessage,EMOJIS,escapeText as escape} from './message-format.mjs';
import {readScroll,restoreScroll} from './scroll-position.mjs';
import {primaryRoleIcon} from './profile-appearance.mjs';
import {searchKey} from './player-search.mjs';
import {setText} from './dom-patch.mjs';
const chatDate=new Intl.DateTimeFormat('fr-FR',{dateStyle:'long'});
const chatTime=new Intl.DateTimeFormat('fr-FR',{timeStyle:'short'});
const MAX_FILE=25*1024*1024;
export class ChannelsView {
 channelRequest=0;
 constructor(bridge,changed,error,ping=()=>{},visible=()=>true){this.bridge=bridge;this.changed=changed;this.error=error;this.ping=ping;this.visible=visible;this.reset();}
 reset(){for(const url of this.media?.values()||[])URL.revokeObjectURL(url);this.observer?.disconnect();this.generation=(this.generation||0)+1;this.userId=null;this.channels=[];this.selected=null;this.messages=[];this.drafts=new Map();this.replyDrafts=new Map();this.overrides=new Map();this.deletedIds=new Set();this.files=new Map();this.media=new Map();this.mediaSizes=new Map();this.mediaPending=new Set();this.unread=new Map();this.mentions=new Map();this.seen=new Set();this.hasMore=false;this.loading=false;this.sending=false;this.uploading=0;this.loadError='';this.restoreFocus=null;this.openAtBottom=null;this.scrolls=new Map();this.histories=new Map();this.newBelow=0;this.formatted=new Map();this.formatRoster='';this.formatPlayers=null;this.popup=null;this.lastBadge=null;this.reportBadge();}
 async refresh(state){
  if(this.userId!==state.currentUserId){this.reset();this.userId=state.currentUserId;}this.state=state;const token=this.generation,request=++this.channelRequest;
  try{const result=await this.bridge.chat('channels');if(token!==this.generation||request!==this.channelRequest)return;this.channels=result.channels.filter(c=>!c.id.startsWith('squad:'));const selected=this.channels.find(c=>c.id===this.selected);if(!selected){this.selectPending('general');}
   for(const map of [this.files,this.histories,this.scrolls])for(const id of map.keys())if(!this.channels.some(c=>c.id===id))map.delete(id);
   for(const map of [this.unread,this.mentions])for(const id of map.keys())if(!this.channels.some(c=>c.id===id))map.delete(id);
   this.loadError='';this.reportBadge();this.changed();await this.load();
  }catch(e){if(token!==this.generation||request!==this.channelRequest)return;this.loadError=e.message;this.changed();}
 }
 reportBadge(){const value={unread:Math.min(9999,[...this.unread.values()].reduce((a,b)=>a+b,0)),mentions:Math.min(9999,[...this.mentions.values()].reduce((a,b)=>a+b,0))},key=JSON.stringify(value);if(this.lastBadge!==key){this.lastBadge=key;this.bridge.notificationBadge?.(value).catch(()=>{});}}
 readVisible(){if(this.visible()&&document.hasFocus()&&(this.unread.has(this.selected)||this.mentions.has(this.selected))){this.unread.delete(this.selected);this.mentions.delete(this.selected);this.reportBadge();this.changed();}}
 selectPending(id){if(this.selected!==id){if(this.selected&&this.messages.length){this.histories.delete(this.selected);this.histories.set(this.selected,{messages:this.messages,hasMore:this.hasMore});while(this.histories.size>20)this.histories.delete(this.histories.keys().next().value);}const saved=this.histories.get(id);this.messages=(saved?.messages||[]).filter(m=>!this.deletedIds.has(m.id)).map(m=>this.overrides.get(m.id)||m);this.hasMore=saved?.hasMore||false;this.popup=null;for(const url of this.media.values())URL.revokeObjectURL(url);this.media.clear();this.mediaSizes.clear();}this.selected=id;}
 badge(id){const count=this.mentions.get(id)||0;return count?`<small class="chat-mention-count" aria-label="${count} mention${count>1?'s':''} non lue${count>1?'s':''}">${count}</small>`:this.unread.has(id)?'<i class="chat-unread-dot" aria-label="Messages non lus"></i>':'';}
 choose(id){if(!this.channels.some(c=>c.id===id))return;this.selectPending(id);this.newBelow=0;this.openAtBottom=id;this.scrolls.delete(id);this.unread.delete(id);this.mentions.delete(id);this.reportBadge();this.changed();this.load();}
 async load(older=false){const channel=this.selected,token=this.generation;if(!channel)return;this.loading=true;this.loadError='';this.changed();
  try{const result=await this.bridge.chat('messages',{channelId:channel,...(older&&this.messages.length?{before:this.messages[0].sequence}:{})});if(token!==this.generation||channel!==this.selected)return;this.messages=[...new Map([...(older?result.messages:[]),...this.messages,...(!older?result.messages:[])].map(m=>[m.id,m])).values()].filter(m=>!this.deletedIds.has(m.id)).map(m=>(this.overrides.get(m.id)?.version||0)>=(m.version||0)?this.overrides.get(m.id)||m:m).sort((a,b)=>a.sequence-b.sequence);this.hasMore=result.hasMore;
  }catch(e){if(token===this.generation&&channel===this.selected)this.loadError=e.message;}finally{if(token===this.generation&&channel===this.selected){this.loading=false;this.changed();}}
 }
 async send(){
  const channel=this.selected,token=this.generation,draft=this.drafts.get(channel)||'',text=draft.trim();
  const files=this.files.get(channel)||[],replyId=this.replyDrafts.get(channel)?.id;
  if(this.sending||this.uploading||!text&&!files.length)return;
  this.sending=true;this.popup=null;this.changed();
  try{
   const result=await this.bridge.chat('send',{channelId:channel,text,attachments:files.map(f=>f.id),replyToId:replyId});
   if(token!==this.generation)return;
   if(this.drafts.get(channel)===draft)this.drafts.delete(channel);
   if(this.replyDrafts.get(channel)?.id===replyId)this.replyDrafts.delete(channel);
   if(files.length){
    const sent=new Set(files.map(f=>f.id)),remaining=(this.files.get(channel)||[]).filter(f=>!sent.has(f.id));
    if(remaining.length)this.files.set(channel,remaining);else this.files.delete(channel);
   }
   if(channel===this.selected&&!this.messages.some(m=>m.id===result.message.id))this.messages.push(result.message);
  }catch(e){if(token===this.generation)this.error(e);}
  finally{if(token===this.generation){this.sending=false;this.changed();}}
 }
 event(event){if(event.type==='chatMutation'){this.mutation(event);return;}if(event.type!=='chat'||this.seen.has(event.message.id))return;this.seen.add(event.message.id);if(this.seen.size>1000)this.seen.delete(this.seen.values().next().value);const m=event.message,isOwn=m.authorId===this.userId,mention=!isOwn&&(m.everyone||(m.mentions||[]).includes(this.userId));if(!isOwn&&(!this.visible()||this.selected!==event.channelId||!document.hasFocus())){this.unread.set(event.channelId,(this.unread.get(event.channelId)||0)+1);if(mention)this.mentions.set(event.channelId,(this.mentions.get(event.channelId)||0)+1);}if(mention)this.ping(m);if(event.channelId===this.selected&&!this.messages.some(row=>row.id===m.id)){
   const log=document.querySelector('#chat-messages');
   if(!isOwn&&log?.dataset.chatChannel===this.selected&&log.scrollHeight-log.scrollTop-log.clientHeight>=60)this.newBelow++;
   this.messages.push(m);this.messages=this.messages.slice(-500);
  }this.reportBadge();this.changed();}
 mutation(event){
  if(event.deleted){this.deletedIds.add(event.messageId);if(this.deletedIds.size>1000)this.deletedIds.delete(this.deletedIds.values().next().value);const old=this.messages.find(m=>m.id===event.messageId);for(const a of old?.attachments||[]){if(this.media.has(a.id))URL.revokeObjectURL(this.media.get(a.id));this.media.delete(a.id);this.mediaSizes.delete(a.id);}this.messages=this.messages.filter(m=>m.id!==event.messageId);this.overrides.delete(event.messageId);for(const m of this.messages)if(m.replyToId===event.messageId)m.reply={id:event.messageId,deleted:true};if(this.replyDrafts.get(event.channelId)?.id===event.messageId)this.replyDrafts.delete(event.channelId);}
  else if(event.message&&!this.deletedIds.has(event.message.id)){const m=event.message,old=this.overrides.get(m.id)||this.messages.find(row=>row.id===m.id);if((old?.version||0)>(m.version||0))return;this.overrides.set(m.id,m);if(this.overrides.size>1000)this.overrides.delete(this.overrides.keys().next().value);if(event.channelId===this.selected)this.messages=this.messages.map(row=>row.id===m.id?m:row);}
  this.changed();
 }
 replyTo(id){const m=this.messages.find(m=>m.id===id);if(!m)return;this.replyDrafts.set(this.selected,{id:m.id,authorId:m.authorId,text:m.text.slice(0,120)});this.changed();document.querySelector('#chat-compose')?.focus();}
 async react(id,emoji){const m=this.messages.find(m=>m.id===id);if(!m)return;const active=!(m.reactions||[]).find(r=>r.emoji===emoji)?.userIds.includes(this.userId);this.mutation(await this.bridge.chat('react',{channelId:this.selected,messageId:id,emoji,active}));}
 async pin(id){const m=this.messages.find(m=>m.id===id);if(!m)return;this.mutation(await this.bridge.chat('pin',{channelId:this.selected,messageId:id,active:!m.pinned}));}
 async jumpTo(id){const channel=this.selected,token=this.generation;let m=this.messages.find(m=>m.id===id);if(!m){m=(await this.bridge.chat('message',{channelId:channel,messageId:id})).message;if(token!==this.generation||channel!==this.selected||this.deletedIds.has(id))return;this.messages.push(this.overrides.get(id)||m);this.messages.sort((a,b)=>a.sequence-b.sequence);this.changed();}const row=[...document.querySelectorAll('[data-message]')].find(el=>el.dataset.message===id);row?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});row?.classList.add('message-jump');setTimeout(()=>row?.classList.remove('message-jump'),1800);}
 replyHtml(m){if(!m.reply)return '';const p=this.state.players.find(p=>p.id===m.reply.authorId);return m.reply.deleted||this.deletedIds.has(m.reply.id)?'<div class="chat-reply-link deleted">Message supprimé</div>':`<button type="button" class="chat-reply-link" data-reply-jump="${escape(m.reply.id)}"><strong>↪ ${escape(p?.name||'Ancien membre')}</strong><span>${escape(m.reply.text||'Pièce jointe')}</span></button>`;}
 reactionsHtml(m){return (m.reactions||[]).length?`<div class="chat-reactions">${m.reactions.map(r=>`<button type="button" data-react-message="${escape(m.id)}" data-react-emoji="${escape(r.emoji)}" class="${r.userIds.includes(this.userId)?'active':''}" aria-pressed="${r.userIds.includes(this.userId)}" title="${escape(r.userIds.map(id=>this.state.players.find(p=>p.id===id)?.name||'Ancien membre').join(', '))}">${escape(r.emoji)} <span>${r.userIds.length}</span></button>`).join('')}</div>`:'';}
 replyDraftHtml(){const m=this.replyDrafts.get(this.selected);if(!m)return '';const p=this.state.players.find(p=>p.id===m.authorId);return `<div class="chat-reply-draft"><strong>Répondre à ${escape(p?.name||'Ancien membre')}</strong><span>${escape(m.text||'Pièce jointe')}</span><button type="button" data-cancel-reply aria-label="Annuler la réponse">×</button></div>`;}
 saveFocus(){const input=document.querySelector('#chat-compose'),log=document.querySelector('#chat-messages');this.restoreFocus=input&&document.activeElement===input?{channel:log?.dataset.chatChannel,start:input.selectionStart,end:input.selectionEnd}:null;if(log?.querySelector('[data-message]'))this.scrolls.set(log.dataset.chatChannel,readScroll(log,{followBottom:true,anchorAttribute:'data-message'}));}
 insert(text,start,end){const input=document.querySelector('#chat-compose');if(!input||input.disabled)return;input.focus();input.setRangeText(text,start??input.selectionStart,end??input.selectionEnd,'end');this.drafts.set(this.selected,input.value);this.popup=null;this.updateComposer();this.renderPopup();}
 candidates(query=''){const channel=this.channels.find(c=>c.id===this.selected),squad=this.state.squads.find(q=>q.id===channel?.squadId);return [{id:'everyone',name:'everyone'},...this.state.players.filter(p=>channel?.scope!=='squad'||p.admin||squad?.slots.some(t=>t.playerId===p.id))].filter(p=>searchKey(p.name).includes(searchKey(query))).slice(0,8);}
 mentionQuery(){const input=document.querySelector('#chat-compose');if(!input)return null;const before=input.value.slice(0,input.selectionStart),match=/(?:^|\s)@([^@\n]{0,40})$/.exec(before);return match?{query:match[1],start:before.length-match[1].length-1,end:input.selectionStart}:null;}
 updateComposer(){const input=document.querySelector('#chat-compose'),submit=document.querySelector('#chat-form [type=submit]');if(submit&&input)submit.disabled=input.disabled||this.uploading>0||this.sending||!input.value.trim()&&!(this.files.get(this.selected)||[]).length;}
 renderPopup(){const box=document.querySelector('#chat-popup');if(!box)return;const mention=this.mentionQuery();if(mention&&this.popup!=='emoji'&&this.popup!=='format'){this.popup='mention';const options=this.candidates(mention.query);box.innerHTML=options.map(p=>`<button type="button" data-insert-mention="${escape(p.name)}"><span>${p.id==='everyone'?'':primaryRoleIcon(p)}@${escape(p.name)}</span><small>${p.id==='everyone'?'Tous les lecteurs du salon':'Mentionner ce joueur'}</small></button>`).join('');}
  else if(this.popup==='emoji'){box.innerHTML=`<div class="emoji-top"><strong>Emojis</strong><input id="emoji-search" aria-label="Rechercher les emojis" placeholder="Visages, gestes, tactique…"></div><div id="emoji-list">${this.emojiList('')}</div>`;box.querySelector('#emoji-search').oninput=e=>box.querySelector('#emoji-list').innerHTML=this.emojiList(e.target.value);}
  else if(this.popup==='format')box.innerHTML=`<div class="format-guide"><strong>Mise en forme</strong><p>**gras** · *italique* · __souligné__ · ~~barré~~</p><p>||spoiler|| · \`code\` · blocs avec trois accents graves</p><p># Titre · ## Sous-titre · ### Petit titre · -# Texte discret</p><p>- Liste · 1. Liste numérotée · &gt; Citation · &gt;&gt;&gt; Citation multiligne</p><p>[texte](https://adresse) · @pseudo · @everyone</p></div>`;
  else box.innerHTML='';box.hidden=!box.innerHTML;
 }
 emojiList(query){return Object.entries(EMOJIS).filter(([category,values])=>!query||category.toLocaleLowerCase().includes(query.toLocaleLowerCase())||values.includes(query)).map(([category,values])=>`<h3>${escape(category)}</h3><div class="emoji-grid">${values.map(value=>`<button type="button" data-emoji="${escape(value)}" aria-label="${escape(value)}">${value}</button>`).join('')}</div>`).join('')||'<p>Aucun emoji dans cette catégorie.</p>';}
 async addFiles(incoming){const channel=this.selected,token=this.generation,c=this.channels.find(c=>c.id===channel);if(!c?.canWrite||this.uploading||this.sending)return;const list=Array.from(incoming);if(list.length+(this.files.get(channel)||[]).length>4){this.error(new Error('4 pièces jointes maximum par message.'));return;}
  this.uploading=list.length;this.popup=null;this.changed();try{for(const file of list){if(file.size>MAX_FILE||!file.size)throw new Error('Chaque fichier doit faire entre 1 octet et 25 Mo.');const result=await this.bridge.chat('upload',{channelId:channel,name:file.name,bytes:new Uint8Array(await file.arrayBuffer())});if(token!==this.generation)return;this.files.set(channel,[...(this.files.get(channel)||[]),result.attachment]);}}
  catch(e){if(token===this.generation)this.error(e);}finally{if(token===this.generation){this.uploading=0;this.changed();}}
 }
 async removeFile(id){
  if(this.sending)return;
  const channel=this.selected,token=this.generation;
  try{await this.bridge.chat('discard',{id});if(token!==this.generation)return;this.files.set(channel,(this.files.get(channel)||[]).filter(f=>f.id!==id));this.changed();}
  catch(e){if(token===this.generation)this.error(e);}
 }
 async loadMedia(id){if(this.media.has(id))return this.media.get(id);const token=this.generation,result=await this.bridge.chat('attachment',{id});if(token!==this.generation)return null;const url=URL.createObjectURL(new Blob([result.bytes],{type:result.type}));this.media.set(id,url);this.mediaSizes.set(id,result.bytes.byteLength);while([...this.mediaSizes.values()].reduce((sum,size)=>sum+size,0)>100*1024*1024&&this.media.size>1){const oldest=this.media.keys().next().value;URL.revokeObjectURL(this.media.get(oldest));this.media.delete(oldest);this.mediaSizes.delete(oldest);}return url;}
 async mountMedia(el){const id=el.dataset.mediaId;if(this.mediaPending.has(id))return;this.mediaPending.add(id);const token=this.generation;try{const url=await this.loadMedia(id);if(!url||token!==this.generation)return;if(!el.isConnected)el=document.querySelector('[data-media-id="'+id+'"]');if(!el)return;const type=el.dataset.mediaType;el.querySelector('.media-preview').innerHTML=type.startsWith('image/')?`<img src="${url}" alt="${escape(el.dataset.mediaName)}" data-media-open="${id}">`:`<video src="${url}" controls preload="metadata" playsinline></video>`;el.querySelector('[data-media-load]')?.remove();}
  catch(e){if(el.isConnected){el.querySelector('.media-preview').textContent=e.message;el.querySelector('[data-media-load]')?.removeAttribute('disabled');}}finally{if(token===this.generation)this.mediaPending.delete(id);}}
 openMedia(id){const url=this.media.get(id);if(!url)return;const dialog=document.createElement('dialog');dialog.className='chat-media-dialog';dialog.innerHTML=`<button class="btn ghost" aria-label="Fermer">Fermer</button><img src="${url}" alt="Pièce jointe">`;document.body.append(dialog);dialog.querySelector('button').onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();dialog.showModal();}
 updateLatestControl(log){
  const button=document.querySelector('[data-chat-latest]');if(!button)return;
  const nearBottom=log.scrollHeight-log.scrollTop-log.clientHeight<60;
  if(nearBottom)this.newBelow=0;
  button.hidden=nearBottom||!this.messages.length;
  const label=this.newBelow===0?'Derniers messages':this.newBelow===1?'1 nouveau message':this.newBelow+' nouveaux messages';
  setText(button.querySelector('span'),label);
 }
 mount(){
  this.observer?.disconnect();const input=document.querySelector('#chat-compose'),form=document.querySelector('#chat-form');
  if(input){const draft=this.drafts.get(this.selected)||'';if(input.value!==draft)input.value=draft;input.oninput=()=>{this.drafts.set(this.selected,input.value);this.updateComposer();this.renderPopup();};input.onkeydown=e=>{if(e.key==='Escape'){this.popup=null;document.querySelector('#chat-popup').hidden=true;return;}if((e.key==='Tab'||e.key==='Enter')&&!e.shiftKey&&!e.isComposing&&this.popup==='mention'){const candidate=document.querySelector('[data-insert-mention]');if(candidate){e.preventDefault();candidate.click();return;}}if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!this.sending&&!this.uploading&&(input.value.trim()||(this.files.get(this.selected)||[]).length))form.requestSubmit();}};input.onpaste=e=>{if(e.clipboardData.files.length){e.preventDefault();this.addFiles(e.clipboardData.files);}};if(this.restoreFocus?.channel===this.selected){input.focus({preventScroll:true});input.setSelectionRange(this.restoreFocus.start,this.restoreFocus.end);}}
  if(form)form.onsubmit=e=>{e.preventDefault();this.send();};const log=document.querySelector('#chat-messages');if(log){const position=this.scrolls.get(this.selected);if(this.openAtBottom===this.selected||!position){log.scrollTop=log.scrollHeight;this.scrolls.set(this.selected,readScroll(log,{followBottom:true,anchorAttribute:'data-message'}));if(!this.loading)this.openAtBottom=null;}else restoreScroll(log,position);
   log.onscroll=()=>this.updateLatestControl(log);
   this.updateLatestControl(log);
  }
  const page=document.querySelector('.chat-page');if(!page)return;page.ondragover=e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();page.classList.add('drag-files');}};page.ondragleave=e=>{if(!page.contains(e.relatedTarget))page.classList.remove('drag-files');};page.ondrop=e=>{e.preventDefault();page.classList.remove('drag-files');this.addFiles(e.dataTransfer.files);};
  page.onclick=e=>{const target=e.target.closest('[data-emoji],[data-insert-mention],[data-chat-tool],[data-file-remove],[data-chat-latest],[data-media-load],[data-media-open],[data-media-save],[data-chat-link],[data-react-message],[data-reply-jump],[data-cancel-reply],.chat-spoiler');if(!target)return;
   if(target.hasAttribute('data-cancel-reply')){this.replyDrafts.delete(this.selected);this.changed();}
   else if(target.dataset.reactMessage)this.react(target.dataset.reactMessage,target.dataset.reactEmoji).catch(this.error);
   else if(target.dataset.replyJump)this.jumpTo(target.dataset.replyJump).catch(this.error);
   else if(target.hasAttribute('data-emoji'))this.insert(target.dataset.emoji+' ');
   else if(target.hasAttribute('data-insert-mention')){const q=this.mentionQuery();this.insert('@'+target.dataset.insertMention+' ',q?.start,q?.end);}
   else if(target.dataset.chatTool==='attach')page.querySelector('#chat-file-input').click();
   else if(target.dataset.chatTool){this.popup=this.popup===target.dataset.chatTool?null:target.dataset.chatTool;this.renderPopup();}
   else if(target.dataset.fileRemove)this.removeFile(target.dataset.fileRemove);
   else if(target.hasAttribute('data-chat-latest')){
    log.scrollTop=log.scrollHeight;
    this.scrolls.set(this.selected,readScroll(log,{followBottom:true,anchorAttribute:'data-message'}));
    this.updateLatestControl(log);
    log.focus({preventScroll:true});
   }
   else if(target.dataset.mediaLoad){target.disabled=true;this.mountMedia(target.closest('[data-media-id]'));}
   else if(target.dataset.mediaOpen)this.openMedia(target.dataset.mediaOpen);
   else if(target.dataset.mediaSave)this.bridge.chat('saveAttachment',{id:target.dataset.mediaSave}).catch(this.error);
   else if(target.hasAttribute('data-chat-link')){e.preventDefault();this.bridge.chat('openLink',{url:target.href}).catch(this.error);}
   else if(target.classList.contains('chat-spoiler'))target.classList.toggle('revealed');
  };page.onkeydown=e=>{if(e.target.classList.contains('chat-spoiler')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.classList.toggle('revealed');}};
  const fileInput=page.querySelector('#chat-file-input'),older=document.querySelector('[data-chat-older]');if(fileInput)fileInput.onchange=e=>this.addFiles(e.target.files);if(older)older.onclick=()=>this.load(true);
  this.observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){this.observer.unobserve(entry.target);this.mountMedia(entry.target);}},{root:log,rootMargin:'100px'});
  for(const el of page.querySelectorAll('[data-media-id]')){if(this.media.has(el.dataset.mediaId))this.mountMedia(el);else if(el.dataset.mediaType.startsWith('image/'))this.observer.observe(el);}this.renderPopup();
 }
 attachmentHtml(a){return `<div class="chat-attachment" data-media-id="${escape(a.id)}" data-media-type="${escape(a.type)}" data-media-name="${escape(a.name)}"><div class="media-preview"><button class="btn ghost" data-media-load="${escape(a.id)}" type="button">${a.type.startsWith('video/')?'Charger la vidéo':'Charger l’image'}</button></div><div class="media-meta"><span>${escape(a.name)} · ${(a.size/1024/1024).toFixed(1)} Mo</span><button type="button" data-media-save="${escape(a.id)}" title="Enregistrer le fichier">↓</button></div></div>`;}
 messageBody(message,players){
  if(this.formatPlayers!==players){
   this.formatPlayers=players;
   const roster=JSON.stringify(players.map(p=>[p.id,p.name,p.primaryRole]));
   if(this.formatRoster!==roster){this.formatRoster=roster;this.formatted.clear();}
  }
  const cached=this.formatted.get(message.id);
  if(cached?.text===message.text)return cached.html;
  const html=formatMessage(message.text,players).html;
  this.formatted.set(message.id,{text:message.text,html});
  if(this.formatted.size>600)this.formatted.delete(this.formatted.keys().next().value);
  return html;
 }
 messageList(state){
  let day='';
  const players=new Map(state.players.map(p=>[p.id,p]));
  return this.messages.map(m=>{
   const date=new Date(m.createdAt),validDate=Number.isFinite(date.getTime()),nextDay=validDate?chatDate.format(date):'';
   const section=nextDay&&day!==nextDay?`<div class="chat-day" data-dom-key="chat-day:${escape(nextDay)}">${escape(nextDay)}</div>`:'';
   day=nextDay;
   const p=players.get(m.authorId),mentioned=m.authorId!==state.currentUserId&&(m.everyone||(m.mentions||[]).includes(state.currentUserId));
   return `${section}<article class="chat-message ${mentioned?'is-mentioned':''}" data-message="${escape(m.id)}" tabindex="0">
    <span class="chat-avatar" data-player="${escape(m.authorId)}">${p?.picture?`<img src="${escape(p.picture)}" alt="">`:defaultAvatar(m.authorId)}</span>
    <div><div class="chat-message-meta"><strong><button type="button" class="chat-author" data-action="viewProfile" data-player="${escape(m.authorId)}">${primaryRoleIcon(p)}${escape(p?.name||'Ancien membre')}</button></strong>
     ${validDate?`<time datetime="${escape(m.createdAt)}" title="${escape(nextDay)}">${chatTime.format(date)}</time>`:''}
     ${m.pinned?'<span class="message-pinned" title="Message épinglé">📌</span>':''}</div>
     ${this.replyHtml(m)}<div class="chat-body">${this.messageBody(m,state.players)}</div>
     ${(m.attachments||[]).map(a=>this.attachmentHtml(a)).join('')}${this.reactionsHtml(m)}</div>
   </article>`;
  }).join('');
 }
 render({state,icon,shared}){
  this.state=state;if(!shared)return `<section class="page chat-empty"><h1>Salons textuels</h1><p class="subtext">Connecte-toi au serveur de la team pour échanger avec les joueurs.</p></section>`;if(this.visible()&&document.hasFocus()){this.unread.delete(this.selected);this.mentions.delete(this.selected);this.reportBadge();}
  const c=this.channels.find(c=>c.id===this.selected),files=this.files.get(this.selected)||[];
  return `<section class="page chat-page">
   <header class="chat-header"><span class="chat-hash" aria-hidden="true">#</span>
    <div><h1>${escape(c?.name||'Salons textuels')}</h1>${c?.description?`<p class="subtext">${escape(c.description)}</p>`:''}</div>
    <button type="button" class="btn ghost" data-action="messagePins" title="Messages épinglés">${icon('pin')}Épinglés</button>
    ${c?.canDelete?`<button type="button" class="btn ghost" data-chat-delete="${escape(c.id)}" aria-label="Supprimer ce salon">${icon('trash')}</button>`:''}
   </header>
   <div class="chat-history">
    <div class="chat-log" id="chat-messages" data-chat-channel="${escape(this.selected)}" role="log" aria-label="Messages" tabindex="0">
     ${this.hasMore?'<button type="button" class="btn ghost chat-older" data-chat-older>Messages précédents</button>':''}
     ${this.messages.length?this.messageList(state):`<div class="chat-welcome"><h2>${this.loading?'Chargement des messages…':'Aucun message'}</h2></div>`}
    </div>
    <button type="button" class="btn chat-latest" data-chat-latest hidden><span>Derniers messages</span>${icon('chevron')}</button>
   </div>
   ${this.loadError?`<p class="error-text chat-error" role="status">${escape(this.loadError)}</p>`:''}
   <div class="chat-compose-wrap">${this.replyDraftHtml()}<div id="chat-popup" class="chat-popup" hidden></div>
    ${files.length||this.uploading?`<div class="chat-files">${files.map(f=>`<span>${escape(f.name)}<button type="button" data-file-remove="${escape(f.id)}" aria-label="Retirer ${escape(f.name)}" ${this.sending?'disabled':''}>×</button></span>`).join('')}${this.uploading?'<span>Envoi des fichiers…</span>':''}</div>`:''}
    <form id="chat-form" class="chat-composer ${c?.canWrite?'':'read-only'}">
     <button type="button" class="chat-tool" data-chat-tool="attach" aria-label="Ajouter une pièce jointe" title="Ajouter une pièce jointe · 25 Mo maximum" ${!c?.canWrite||this.uploading||this.sending?'disabled':''}>+</button>
     <input id="chat-file-input" type="file" accept="image/png,image/jpeg,image/gif,image/webp,video/mp4,video/webm,.mp4,.webm" multiple hidden>
     <textarea id="chat-compose" aria-label="Message" maxlength="2000" rows="2" placeholder="${c?.canWrite?'Écrire dans #'+escape(c.name):'Salon en lecture seule'}" ${!c?.canWrite?'disabled':''}>${escape(this.drafts.get(this.selected)||'')}</textarea>
     <div class="chat-tools"><button type="button" class="chat-tool" data-chat-tool="emoji" aria-label="Choisir un emoji" title="Choisir un emoji" ${!c?.canWrite?'disabled':''}>☺</button>
      <button type="button" class="chat-tool" data-chat-tool="format" aria-label="Aide à la mise en forme" title="Aide à la mise en forme">Aa</button></div>
     <button class="btn gold" type="submit" ${!c?.canWrite||this.sending||this.uploading||!(this.drafts.get(this.selected)||'').trim()&&!files.length?'disabled':''}>${this.sending?'Envoi…':'Envoyer'}</button>
    </form>
   </div>
  </section>`;
 }
}
