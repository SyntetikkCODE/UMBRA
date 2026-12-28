import {VoiceControls} from './voice-controls.mjs';import {voiceOptions,voiceBits} from './voice-options.mjs';
import fs from 'node:fs/promises';import path from 'node:path';import {randomUUID} from 'node:crypto';
import {CommunityStore} from './store.mjs';import {CommunityGateway} from './gateway.mjs';import {snowflake,fail,normalizeSection,revision,substitute,messagePayload,buttonRoleIds,noMentions,riskyMask,permissionBits as P} from './config.mjs';
import {TicketModule} from './tickets.mjs';
const memberId=i=>i.member?.user?.id,cleanName=s=>String(s).replace(/[\r\n]/g,' ').slice(0,100),safeText=s=>String(s||'').replace(/@/g,'＠');
const ephemeral=content=>({flags:64,content,allowed_mentions:noMentions});
const row=buttons=>({type:1,components:buttons.map(([label,action,style=2])=>({type:2,label,style,custom_id:action}))});
export const COMMUNITY_COMMANDS=[{name:'hex-admin',description:'Commandes et accès du bot HEXAGONE'},{name:'hex-ticket',description:'Ouvrir un ticket privé'},{name:'hex-vocal',description:'Gérer mon salon vocal temporaire'},{name:'hex-message',description:'Publier un message préparé',options:[{type:3,name:'nom',description:'Nom du message enregistré dans le tableau de bord',required:true}]},{name:'hex-role',description:'Staff : ajouter ou retirer un rôle autorisé',options:[{type:6,name:'joueur',description:'Membre concerné',required:true},{type:8,name:'role',description:'Rôle sans permission sensible',required:true},{type:3,name:'action',description:'Modification',required:true,choices:[{name:'Ajouter',value:'add'},{name:'Retirer',value:'remove'}]}]}];
export class Community{
 constructor({config,discord,now=Date.now,onError=()=>{},Gateway=CommunityGateway}){Object.assign(this,{config,discord,now,onError,Gateway});this.store=new CommunityStore(config.dataDir,config.staffRoleIds||[]);this.queue=Promise.resolve();this.voices=new Map();this.voiceReady=false;this.seen=new Map();this.cache=null;this.cacheAt=0;this.lastStats=0;this.gateway=null;this.ticketModule=new TicketModule(this);this.voiceControls=new VoiceControls(this);this.lastHub=new Map();this.roomCleanup=new Map();}
 get settings(){return this.store.db.settings;}
 enqueue(fn){const job=this.queue.catch(()=>{}).then(fn);this.queue=job;return job;}
 async open(){await this.store.open();return this;}
 async start(){clearInterval(this.timer);this.gateway?.close();this.voiceReady=false;const catalog=await this.catalog(true);const intents=1|128|(catalog.capabilities.members?2:0);this.gateway=new this.Gateway({token:this.discord.token,intents,onDisconnect:()=>{this.voiceReady=false;},onEvent:(type,data)=>this.event(type,data),onError:message=>{this.onError(message);this.enqueue(()=>this.store.event('gateway.error',message)).catch(()=>{});}});this.gateway.connect();this.timer=setInterval(()=>this.enqueue(()=>this.tick()).catch(()=>this.onError('Cycle des modules interrompu.')),15000);this.timer.unref();}
 async close(){clearInterval(this.timer);for(const timer of this.roomCleanup.values())clearTimeout(timer);this.roomCleanup.clear();this.gateway?.close();await this.queue.catch(()=>{});}
 async catalog(force=false){if(!force&&this.cache&&this.now()-this.cacheAt<60000)return this.cache;const g=this.config.guildId,[server,roles,channels,me,application,emojis]=await Promise.all([this.discord.get('/guilds/'+g+'?with_counts=true'),this.discord.get('/guilds/'+g+'/roles'),this.discord.get('/guilds/'+g+'/channels'),this.discord.get('/guilds/'+g+'/members/'+this.config.applicationId),this.discord.get('/applications/@me'),this.discord.get('/guilds/'+g+'/emojis')]);const roleSet=new Set([g,...me.roles]),permissions=roles.filter(r=>roleSet.has(r.id)).reduce((n,r)=>n|BigInt(r.permissions||0),0n),top=Math.max(0,...roles.filter(r=>roleSet.has(r.id)).map(r=>r.position)),has=bit=>!!(permissions&8n)||!!(permissions&bit),flags=application.flags||0;
  this.botPermissions=permissions;this.botMember=me;this.rawChannels=channels;this.rawRoles=roles;const reserved=new Set([...Object.values(this.settings.permissions).flat(),...this.settings.tickets.staffRoleIds,...this.settings.tickets.moderatorRoleIds,...(this.config.staffRoleIds||[]),this.config.squadLeadRoleId]);const canGrant=r=>has(P.manageRoles)&&!r.managed&&r.id!==g&&r.position<top&&!(BigInt(r.permissions||0)&riskyMask)&&!reserved.has(r.id);
  const capabilities={members:!!(flags&((1<<14)|(1<<15))),messageContent:!!(flags&((1<<18)|(1<<19))),manageRoles:has(P.manageRoles),manageChannels:has(P.manageChannels),moveMembers:has(P.move),privateThreads:has(P.threads),view:has(P.view),send:has(P.send)};
  this.cache={emojis:emojis.map(e=>({id:e.id,name:e.name,animated:!!e.animated,url:'https://cdn.discordapp.com/emojis/'+e.id+(e.animated?'.gif':'.png')})),guild:{id:g,name:server.name,members:server.approximate_member_count??null},roles:roles.filter(r=>r.id!==g).sort((a,b)=>b.position-a.position).map(r=>({id:r.id,name:r.name,color:r.colors?.primary_color??r.color,managed:!!r.managed,grantable:canGrant(r),manageable:has(P.manageRoles)&&!r.managed&&r.position<top,risky:!!(BigInt(r.permissions||0)&riskyMask)})),channels:channels.sort((a,b)=>(a.position||0)-(b.position||0)).map(c=>({id:c.id,name:c.name,type:c.type,parentId:c.parent_id||null})),capabilities};this.cacheAt=this.now();return this.cache;
 }
 channelPermissions(id){const channel=this.rawChannels.find(c=>c.id===id);let bits=this.botPermissions;if(bits&8n)return ~0n;const roles=new Set(this.botMember.roles),overwrites=channel?.permission_overwrites||[],everyone=overwrites.find(o=>o.id===this.config.guildId);if(everyone)bits=(bits&~BigInt(everyone.deny||0))|BigInt(everyone.allow||0);let deny=0n,allow=0n;for(const o of overwrites)if(o.type===0&&roles.has(o.id)){deny|=BigInt(o.deny||0);allow|=BigInt(o.allow||0);}bits=(bits&~deny)|allow;const own=overwrites.find(o=>o.type===1&&o.id===this.config.applicationId);if(own)bits=(bits&~BigInt(own.deny||0))|BigInt(own.allow||0);return bits;}
 async validate(section,value){const cat=await this.catalog(true),channels=new Map(cat.channels.map(c=>[c.id,c])),roles=new Map(cat.roles.map(r=>[r.id,r])),channel=(id,types,label,write=false)=>{const c=channels.get(id);if(!c||!types.includes(c.type))fail(label+' : choisis un salon du serveur.');if(write&&((this.channelPermissions(id)&(P.view|P.send|P.embed))!==(P.view|P.send|P.embed)))fail(label+' : le bot doit voir le salon et y envoyer des messages et embeds.');},role=(id,grant=false)=>{if(!roles.has(id)||grant&&!roles.get(id).grantable)fail('Rôle indisponible : vérifie la hiérarchie et les permissions du bot.');},need=(yes,label)=>{if(!yes)fail(label);};
  if(['welcome','goodbye'].includes(section)&&value.enabled){need(cat.capabilities.members,'Active Server Members Intent dans le portail développeur Discord.');channel(value.channelId,[0,5],'Salon du message',true);}
  if(section==='permissions')Object.values(value).flat().forEach(r=>role(r));
  if(section==='autoroles'){if(value.voice.roleId&&value.voice.roleIds.includes(value.voice.roleId))fail('Le rôle vocal ne peut pas servir de filtre à sa propre attribution.');value.arrivalRoleIds.forEach(r=>role(r,true));value.temporary.forEach(r=>role(r.roleId,true));if(value.voice.roleId)role(value.voice.roleId,true);value.voice.roleIds.forEach(r=>role(r));value.voice.channelIds.forEach(c=>channel(c,[2,13],'Filtre vocal'));if(value.enabled){need(cat.capabilities.manageRoles,'Il manque Gérer les rôles au bot.');if(value.arrivalRoleIds.length||value.temporary.length)need(cat.capabilities.members,'Active Server Members Intent dans le portail développeur Discord.');}}
  if(section==='voice'){for(const original of value.hubs){const h=voiceOptions(original);for(const id of [...h.accessRoleIds,...h.moderatorRoleIds,...h.untouchableRoleIds,...h.controlRoleIds])role(id);channel(h.channelId,[2],'Générateur');channel(h.categoryId,[4],'Catégorie');}if(value.enabled){need(cat.capabilities.manageRoles,'Le bot doit gérer les permissions des salons.');for(const original of value.hubs){const h=voiceOptions(original);for(const [permission,on]of Object.entries(h.ownerPermissions))if(on&&!(this.botPermissions&8n)&&!(this.botPermissions&voiceBits[permission]))fail('Permission du bot manquante pour le propriétaire : '+permission);}need(cat.capabilities.manageChannels&&cat.capabilities.moveMembers,'Le bot doit gérer les salons et déplacer les membres.');need(value.hubs.length,'Ajoute au moins un générateur.');}}
  if(section==='tickets'){for(const r of [...value.staffRoleIds,...value.moderatorRoleIds])role(r);if(value.enabled){need(cat.capabilities.manageChannels,'Le bot doit pouvoir gérer les salons.');channel(value.categoryId,[4],'Catégorie des tickets');if(value.logChannelId)channel(value.logChannelId,[0],'Journal des tickets',true);if(value.panelChannelId)channel(value.panelChannelId,[0,5],'Panneau des tickets',true);need(!value.validation||value.logChannelId,'Choisis un salon pour valider les demandes.');need(value.staffRoleIds.length||value.moderatorRoleIds.length||this.settings.permissions.tickets.length||this.settings.permissions.admin.length,'Choisis au moins un rôle staff pour les tickets.');need(!value.saveTranscript||cat.capabilities.messageContent,'Active Message Content Intent avant la sauvegarde des conversations.');need(!value.privateStaffThread||cat.capabilities.privateThreads,'Le bot doit pouvoir gérer les fils pour créer un fil privé.');}}
  if(section==='statistics'){if(new Set(value.counters.map(c=>c.id)).size!==value.counters.length)fail('Identifiant de compteur dupliqué.');for(const c of value.counters){channel(c.categoryId,[4],'Catégorie du compteur');if(c.channelId)channel(c.channelId,[2],'Compteur');if(c.type==='role')role(c.roleId);}if(value.enabled){need(cat.capabilities.manageChannels,'Le bot doit pouvoir gérer les salons.');if(value.counters.some(c=>['humans','bots','role'].includes(c.type)))need(cat.capabilities.members,'Active Server Members Intent pour compter les membres par rôle ou type.');}}
  if(section==='messages'){const keys=new Set();for(const m of value.items){if(keys.has(m.id))fail('Identifiant de message dupliqué.');keys.add(m.id);if(m.channelId)channel(m.channelId,[0,5],'Salon du message',true);if(!m.content&&!m.title&&!m.description&&!m.imageUrl&&!m.thumbnailUrl&&!m.footer)fail('Ajoute un texte ou un embed au message.');for(const b of m.buttons)if(b.action==='role'){const ids=buttonRoleIds(b);if(!ids.length)fail('Choisis au moins un rôle pour chaque bouton de rôle.');ids.forEach(id=>role(id,true));}else if(b.action==='ticket'&&!this.settings.tickets.enabled)fail('Active les tickets avant d’ajouter leur bouton.');const payload=messagePayload(m);if(JSON.stringify(payload.embeds).length>6000)fail('L’embed est trop long.');}}
 }
 state(){return {settings:structuredClone(this.settings),revision:revision(this.settings),runtime:{gateway:this.gateway?.status||'offline',voiceKnown:this.voiceReady,rooms:Object.entries(this.store.db.rooms).map(([id,r])=>({id,ownerId:r.ownerId,name:r.name})),tickets:Object.values(this.store.db.tickets).map(t=>({id:t.id,number:t.number,name:t.name,reason:t.reason,closedBy:t.closedBy,closeReason:t.closeReason,userId:t.userId,channelId:t.channelId,status:t.status,createdAt:t.createdAt,closedAt:t.closedAt,hasTranscript:!!t.transcriptFile})),events:this.store.db.events.slice(0,50),publishedMessages:Object.entries(this.store.db.messages).map(([id,m])=>({id,channelId:m.channelId,messageId:m.messageId})),counters:this.store.db.counterChannels||{}}};}
 saveSection(section,input,user,authorize){return this.enqueue(async()=>{if(!await authorize())throw Object.assign(Error('Session expirée.'),{status:401});if(input.revision!==revision(this.settings))throw Object.assign(Error('Les modules ont changé. Actualise la page.'),{status:409});const value=normalizeSection(section,input.value);await this.validate(section,value);if(!await authorize())throw Object.assign(Error('Session expirée.'),{status:401});const previous=this.settings[section];this.settings[section]=value;try{await this.store.save();}catch(error){this.settings[section]=previous;throw error;}await this.store.event('settings.'+section,user.name);this.cacheAt=0;if(this.gateway&&(this.gateway.intents&2)!==((await this.catalog()).capabilities.members?2:0))await this.start();return this.state();});}
 can(member,scope){const bits=BigInt(member.permissions||0),roles=member.roles||[];return !!(bits&8n)||roles.some(r=>this.settings.permissions.admin.includes(r)||this.settings.permissions[scope]?.includes(r));}
 async currentMember(userId){const member=await this.discord.get('/guilds/'+this.config.guildId+'/members/'+userId);const cat=await this.catalog(),roles=new Set([this.config.guildId,...member.roles]);member.permissions=this.rawRoles.filter(r=>roles.has(r.id)).reduce((n,r)=>n|BigInt(r.permissions||0),0n).toString();return member;}
 async roleChange(userId,roleId,add,tracked=false){const cat=await this.catalog(true),r=cat.roles.find(r=>r.id===roleId);if(!r&&!add&&tracked)return;if(!r||!(r.grantable||!add&&tracked&&r.manageable))fail('Ce rôle ne peut pas être attribué par le bot.');await this.discord.request(add?'PUT':'DELETE','/guilds/'+this.config.guildId+'/members/'+userId+'/roles/'+roleId);}
 async event(type,d){if(d.guild_id&&d.guild_id!==this.config.guildId||type==='GUILD_CREATE'&&d.id!==this.config.guildId)return;return this.enqueue(async()=>{if(type==='RESUMED'){this.voiceReady=true;return;}if(type==='GUILD_CREATE'){this.voices=new Map((d.voice_states||[]).filter(v=>v.channel_id).map(v=>[v.user_id,v]));this.voiceReady=true;this.cacheAt=0;return;}if(type==='GUILD_DELETE'){if(d.id===this.config.guildId)this.voiceReady=false;return;}
  if(type==='GUILD_MEMBER_ADD')await this.arrival(d);if(type==='GUILD_MEMBER_REMOVE'){await this.greeting('goodbye',d.user);this.store.db.timers=this.store.db.timers.filter(t=>t.userId!==d.user.id);this.store.db.voiceGrants=this.store.db.voiceGrants.filter(t=>t.userId!==d.user.id);await this.store.save();this.cacheAt=0;}
  if(type==='GUILD_MEMBER_UPDATE'&&this.voices.has(d.user.id))await this.voiceRole(d.user.id,d);
  if(type==='VOICE_STATE_UPDATE'){
   const previousId=this.voices.get(d.user_id)?.channel_id;
   if(d.channel_id)this.voices.set(d.user_id,d);
   else this.voices.delete(d.user_id);
   if(previousId!==d.channel_id){
    this.scheduleRoomCleanup(previousId);
    if(this.store.db.rooms[previousId]?.ownerId===d.user_id)await this.reassignRoomOwner(previousId);
    if(d.channel_id&&this.store.db.rooms[d.channel_id])await this.voiceControls.admit(d);
    try{await this.maybeCreateRoom(d);}
    catch{await this.store.event('voice.error','Création ou déplacement de vocal impossible.');}
    await this.voiceRole(d.user_id,d.member);
   }
  }
  if(type==='CHANNEL_DELETE'){delete this.store.db.rooms[d.id];await this.store.save();this.cacheAt=0;}
 });}
 async greeting(kind,user){const s=this.settings[kind];if(!s.enabled||!user||user.bot)return;const cat=await this.catalog(),context={user,server:cat.guild,count:cat.guild.members||0},avatar=user.avatar?'https://cdn.discordapp.com/avatars/'+user.id+'/'+user.avatar+'.png?size=128':null;await this.discord.post('/channels/'+s.channelId+'/messages',{content:kind==='welcome'&&s.mention?'<@'+user.id+'>':'',embeds:[{title:substitute(s.title,context),description:substitute(s.message,context),color:parseInt(s.color.slice(1),16),...(avatar?{thumbnail:{url:avatar}}:{}),...(s.imageUrl?{image:{url:s.imageUrl}}:{})}],allowed_mentions:{parse:[],users:kind==='welcome'&&s.mention?[user.id]:[]}});}
 async arrival(d){if(d.user.bot)return;const marker=d.user.id+':'+d.joined_at;if(this.store.db.welcomes[marker])return;this.store.db.welcomes[marker]=this.now();const entries=Object.entries(this.store.db.welcomes).sort((a,b)=>b[1]-a[1]).slice(0,2000);this.store.db.welcomes=Object.fromEntries(entries);await this.store.save();this.cacheAt=0;try{await this.greeting('welcome',d.user);}catch{await this.store.event('welcome.error','Message d’accueil non envoyé. Vérifie le salon.');}if(!this.settings.autoroles.enabled)return;for(const roleId of this.settings.autoroles.arrivalRoleIds)if(!d.roles.includes(roleId))await this.roleChange(d.user.id,roleId,true);for(const r of this.settings.autoroles.temporary)if(!d.roles.includes(r.roleId)){const timer={userId:d.user.id,roleId:r.roleId,expires:this.now()+r.durationMinutes*60000,pending:true};this.store.db.timers.push(timer);await this.store.save();await this.roleChange(d.user.id,r.roleId,true);timer.pending=false;await this.store.save();}}
 async voiceRole(userId,known){const cfg=this.settings.autoroles.voice,grants=this.store.db.voiceGrants,existing=grants.find(g=>g.userId===userId);if(!this.settings.autoroles.enabled||!cfg.roleId){if(existing)await this.removeVoiceGrant(existing);return;}const voice=this.voices.get(userId),member=known||await this.currentMember(userId),roleMatch=cfg.roleIds.some(id=>member.roles.includes(id)),channelMatch=cfg.channelIds.includes(voice?.channel_id),qualifies=!!voice?.channel_id&&(cfg.roleMode==='allow'?roleMatch:!roleMatch)&&(cfg.channelMode==='allow'?channelMatch:!channelMatch);if(existing&&(!qualifies||existing.roleId!==cfg.roleId))await this.removeVoiceGrant(existing);if(qualifies&&existing&&!member.roles.includes(cfg.roleId))await this.roleChange(userId,cfg.roleId,true);if(qualifies&&!this.store.db.voiceGrants.some(g=>g.userId===userId)&&!member.roles.includes(cfg.roleId)){const grant={userId,roleId:cfg.roleId};this.store.db.voiceGrants.push(grant);await this.store.save();await this.roleChange(userId,cfg.roleId,true);}}
 async removeVoiceGrant(grant){try{await this.roleChange(grant.userId,grant.roleId,false,true);}catch(error){if(error.status!==404)throw error;}this.store.db.voiceGrants=this.store.db.voiceGrants.filter(g=>g!==grant);await this.store.save();}
 roomOverwrites(room){return this.voiceControls.overwrites(room);}
 async recoverRooms(){const pending=this.store.db.pendingRooms||={};if(!Object.keys(pending).length)return;const channels=await this.discord.get('/guilds/'+this.config.guildId+'/channels');for(const [userId,r]of Object.entries(pending)){const found=channels.filter(c=>c.type===2&&c.name===r.name&&c.parent_id===r.categoryId&&c.permission_overwrites?.some(o=>o.type===1&&o.id===userId));if(found.length===1){this.store.db.rooms[found[0].id]=r;delete pending[userId];await this.store.save();}else if(found.length===0&&this.now()-r.createdAt>60000){delete pending[userId];await this.store.save();}}}
 async maybeCreateRoom(d){if(!this.voiceReady||!this.settings.voice.enabled||!d.channel_id||d.member?.user?.bot)return;const original=this.settings.voice.hubs.find(h=>h.enabled&&h.channelId===d.channel_id),hub=original?voiceOptions(original):null;if(!hub)return;
  await this.recoverRooms();
  const existing=Object.entries(this.store.db.rooms).find(([,r])=>r.ownerId===d.user_id);
  if(existing){
   await this.discord.patch('/guilds/'+this.config.guildId+'/members/'+d.user_id,{channel_id:existing[0]});
   return;
  }
  if(this.lastHub.has(d.user_id)&&this.now()-this.lastHub.get(d.user_id)<15000)return;
  this.lastHub.set(d.user_id,this.now());
  if(this.store.db.pendingRooms?.[d.user_id])fail('La création de ton précédent vocal est en cours de vérification.');const categoryId=await this.voiceControls.category(hub);await this.catalog(true);const user=d.member?.user||{id:d.user_id,username:'Membre'},name=cleanName(substitute(hub.nameTemplate,{user})),room={ownerId:d.user_id,name,hubId:hub.id,categoryId,createdAt:this.now(),limit:hub.limit,locked:false,hidden:false,options:structuredClone(hub),baseOverwrites:structuredClone(this.rawChannels.find(c=>c.id===(hub.permissionSource==='hub'?hub.channelId:hub.categoryId))?.permission_overwrites||[]),...(hub.saveConfig?structuredClone(this.store.db.voiceSaved?.[hub.id+'|'+d.user_id]||{}):{})};this.store.db.pendingRooms||={};this.store.db.pendingRooms[d.user_id]=room;await this.store.save();let channel;try{channel=await this.discord.post('/guilds/'+this.config.guildId+'/channels',{name:room.name,type:2,parent_id:categoryId,user_limit:room.limit??hub.limit,permission_overwrites:this.roomOverwrites(room)});}catch(error){if(error.status){delete this.store.db.pendingRooms[d.user_id];await this.store.save();}throw error;}this.store.db.rooms[channel.id]=room;delete this.store.db.pendingRooms[d.user_id];await this.store.save();await this.discord.patch('/guilds/'+this.config.guildId+'/members/'+d.user_id,{channel_id:channel.id});await this.ensureVoicePanel(channel.id);await this.store.event('voice.created',name);}
 async voicePanel(channelId,ping=false){return this.voiceControls.panel(channelId,ping);}
 async ensureVoicePanel(id){
  const room=this.store.db.rooms[id];
  if(!room||!this.voiceControls.options(room).panel||room.panelId&&!room.ownerPanelPending)return;
  try{
   await this.voicePanel(id,!room.ownerPanelPending);
   if(room.ownerPanelPending||room.panelFailure){
    delete room.ownerPanelPending;
    delete room.panelFailure;
    await this.store.save();
   }
  }
  catch(error){
   if(!room.panelFailure){
    room.panelFailure=true;
    await this.store.event('voice.panel.error','Impossible d’envoyer le panneau du vocal'+(error.status?' (Discord '+error.status+')':'')+'.');
   }
  }
 }
 async reassignRoomOwner(id){
  const room=this.store.db.rooms[id];
  if(!this.voiceReady||!room||this.voices.get(room.ownerId)?.channel_id===id)return;
  const owners=new Set(Object.values(this.store.db.rooms).map(room=>room.ownerId));
  try{
   let successor;
   for(const [userId,voice] of this.voices){
    if(voice.channel_id!==id||userId===this.config.applicationId)continue;
    const user=voice.member?.user||(await this.currentMember(userId)).user;
    if(!user||user.bot)continue;
    successor??=userId;
    if(!owners.has(userId)){successor=userId;break;}
   }
   if(successor)await this.voiceControls.changeOwner(id,successor);
  }catch{
   this.onError('Impossible de transférer le salon vocal '+id+'.');
  }
 }
 roomOccupied(id){return [...this.voices.values()].some(voice=>voice.channel_id===id);}
 async cleanRoom(id){
  if(!this.voiceReady||this.gateway&&this.gateway.status!=='online'||!this.store.db.rooms[id]||this.roomOccupied(id))return;
  try{await this.discord.request('DELETE','/channels/'+id);}
  catch(error){if(error.status!==404)throw error;}
  delete this.store.db.rooms[id];
  await this.store.save();
 }
 scheduleRoomCleanup(id){
  if(!id||!this.store.db.rooms[id]||this.roomOccupied(id)||this.roomCleanup.has(id))return;
  const timer=setTimeout(()=>{
   this.roomCleanup.delete(id);
   this.enqueue(()=>this.cleanRoom(id)).catch(()=>this.onError('Impossible de fermer un vocal vide.'));
  },3000);
  timer.unref();
  this.roomCleanup.set(id,timer);
 }
 async manageRoom(i,action,values={}){return this.voiceControls.manage(i,action,values);}
 async members(){const rows=[];let after='0';for(let page=0;page<10;page++){const list=await this.discord.get('/guilds/'+this.config.guildId+'/members?limit=1000&after='+after);rows.push(...list);if(list.length<1000)return rows;after=list.at(-1).user.id;}fail('Le comptage détaillé est limité à 10 000 membres.');}
 counterOverwrites(parent){const rows=structuredClone(this.rawChannels.find(c=>c.id===parent)?.permission_overwrites||[]);if(!rows.some(o=>o.id===this.config.guildId))rows.unshift({id:this.config.guildId,type:0,allow:'0',deny:'0'});for(const row of rows){row.allow=(BigInt(row.allow||0)&~P.connect).toString();row.deny=(BigInt(row.deny||0)|P.connect).toString();}return rows;}
 async statistics(){if(!this.settings.statistics.enabled||this.now()-this.lastStats<300000)return;const cat=await this.catalog(true),counters=this.settings.statistics.counters,needsMembers=counters.some(c=>['humans','bots','role'].includes(c.type)),members=needsMembers?await this.members():[],handles=this.store.db.counterChannels||={};for(const c of counters){let count;if(c.type==='voice'){if(!this.voiceReady)continue;count=this.voices.size;}else if(c.type==='members')count=cat.guild.members;else count=members.filter(m=>c.type==='bots'?m.user.bot:c.type==='humans'?!m.user.bot:m.roles.includes(c.roleId)).length;if(count===null||count===undefined)continue;const name=cleanName(substitute(c.template,{count})),channelId=handles[c.id]||c.channelId;if(channelId){const channel=cat.channels.find(n=>n.id===channelId);if(channel&&c.channelId&&!handles[c.id]){await this.discord.patch('/channels/'+channelId,{permission_overwrites:this.counterOverwrites(channelId)});handles[c.id]=channelId;await this.store.save();}if(!channel){delete handles[c.id];await this.store.save();if(c.channelId)continue;}else if(channel.name!==name)await this.discord.patch('/channels/'+channelId,{name});if(channel)continue;}const created=await this.discord.post('/guilds/'+this.config.guildId+'/channels',{name,type:2,parent_id:c.categoryId,permission_overwrites:this.counterOverwrites(c.categoryId)});handles[c.id]=created.id;await this.store.save();this.cacheAt=0;}this.lastStats=this.now();}
 async tick(){try{await this.ticketModule.recover();}catch{}try{await this.recoverRooms();}catch{}for(const t of [...this.store.db.timers])if(t.expires<=this.now()){try{await this.roleChange(t.userId,t.roleId,false,true);}catch(error){if(error.status!==404)continue;}this.store.db.timers=this.store.db.timers.filter(n=>n!==t);await this.store.save();}if(this.voiceReady&&(!this.gateway||this.gateway.status==='online')){for(const [id,room] of Object.entries(this.store.db.rooms)){
   if(this.roomOccupied(id)){
    await this.reassignRoomOwner(id);
    await this.ensureVoicePanel(id);
   }else if(this.now()-room.createdAt>=30000)await this.cleanRoom(id).catch(()=>this.onError('Impossible de fermer un vocal vide.'));
  }for(const grant of [...this.store.db.voiceGrants])if(!this.voices.has(grant.userId)||!this.settings.autoroles.enabled||grant.roleId!==this.settings.autoroles.voice.roleId)await this.removeVoiceGrant(grant);}await this.statistics();}
 async publishMessage(id){if(!this.settings.messages.enabled)fail('Active le module Messages.');const item=this.settings.messages.items.find(m=>m.id===id);if(!item?.channelId)fail('Choisis un message et son salon.');await this.validate('messages',this.settings.messages);const existing=this.store.db.messages[id],snapshot={...structuredClone(item),id:randomUUID()},payload=messagePayload(snapshot,{publishedId:snapshot.id});if(existing?.channelId===item.channelId){await this.discord.patch('/channels/'+item.channelId+'/messages/'+existing.messageId,payload);this.store.db.messages[id]={channelId:item.channelId,messageId:existing.messageId,snapshot};}else{if(existing)fail('Ce message est déjà publié dans un autre salon. Duplique son brouillon pour le publier ailleurs.');const sent=await this.discord.post('/channels/'+item.channelId+'/messages',payload);this.store.db.messages[id]={channelId:item.channelId,messageId:sent.id,snapshot};}await this.store.save();return this.store.db.messages[id];}
 async messageClick(i,id,index){if(!this.settings.messages.enabled)fail('Ce module est désactivé.');const record=Object.entries(this.store.db.messages).find(([key,m])=>this.settings.messages.items.some(item=>item.id===key)&&m.snapshot.id===id&&m.messageId===i.message?.id&&m.channelId===i.channel_id)?.[1],button=record?.snapshot.buttons[index];if(!button)fail('Ce bouton n’est plus disponible.');if(button.action==='ticket')return this.ticketModule.open(i,'');if(button.action!=='role')fail('Action inconnue.');const userId=memberId(i);
  const roles=buttonRoleIds(button);
  const catalog=await this.catalog(true);
  if(!roles.length||roles.some(id=>!catalog.roles.some(role=>role.id===id&&role.grantable)))fail('Un rôle de ce bouton ne peut plus être attribué.');
  const member=await this.currentMember(userId);
  const add=roles.some(id=>!member.roles.includes(id));
  const affected=roles.filter(id=>member.roles.includes(id)!==add);
  const changed=[];
  try{
   for(const roleId of affected){
    await this.roleChange(userId,roleId,add);
    changed.push(roleId);
   }
  }catch(error){
   for(const roleId of changed.reverse())await this.roleChange(userId,roleId,!add).catch(()=>{});
   throw error;
  }
  return add?(roles.length===1?'Rôle ajouté.':'Rôles ajoutés.'):(roles.length===1?'Rôle retiré.':'Rôles retirés.');}
 async action(input,user,authorize){return this.enqueue(async()=>{if(!await authorize())throw Object.assign(Error('Session expirée.'),{status:401});let result;if(input.action==='publishMessage'){result=await this.publishMessage(input.id);await this.store.event('message.published',user.name);}else if(input.action==='publishTickets'){result=await this.ticketModule.publishPanel();await this.store.event('tickets.panel',user.name);}else if(input.action==='reconnect'){await this.start();result={ok:true};}else if(input.action==='refreshStats'){this.lastStats=0;await this.statistics();result={ok:true};}else if(input.action==='createHub'){const cat=await this.catalog(true);if(!cat.capabilities.manageChannels||!cat.channels.some(c=>c.id===input.categoryId&&c.type===4))fail('Catégorie ou permission indisponible.');result=await this.discord.post('/guilds/'+this.config.guildId+'/channels',{name:'➕ Créer mon vocal',type:2,parent_id:input.categoryId});this.cacheAt=0;await this.store.event('voice.hub',user.name);}else fail('Action inconnue.');return {result,state:this.state()};});}
 modal(id,title,label){return {type:9,data:{custom_id:id,title,components:[{type:18,label,component:{type:4,custom_id:'value',style:label.startsWith('Motif')?2:1,required:true,max_length:label.startsWith('Motif')?1000:100}}]}};}
 dispatch(i){const custom=i.data?.custom_id||'',command=i.data?.name;if(!custom.startsWith('hexmod:')&&!COMMUNITY_COMMANDS.some(c=>c.name===command))return null;
  if(i.application_id!==this.config.applicationId||i.guild_id!==this.config.guildId||!snowflake(memberId(i)))return {response:{type:4,data:ephemeral('Cette action est réservée au serveur HEXAGONE.')}};
  for(const [id,at]of this.seen)if(this.now()-at>300000)this.seen.delete(id);if(this.seen.has(i.id))return {response:{type:5,data:ephemeral('Traitement en cours.')}};this.seen.set(i.id,this.now());const parts=custom.split(':'),values={};for(const node of i.data?.components||[])for(const field of node.component?[node.component]:node.components||[])if(field.custom_id)values[field.custom_id]=field.values??field.value;
  const messageTicket=parts[1]==='message'&&this.settings.messages.enabled&&Object.entries(this.store.db.messages).some(([key,m])=>this.settings.messages.items.some(item=>item.id===key)&&m.snapshot.id===parts[2]&&m.messageId===i.message?.id&&m.channelId===i.channel_id&&m.snapshot.buttons[Number(parts[3])]?.action==='ticket');if(command==='hex-ticket'||custom==='hexmod:ticket:open'||messageTicket){if(!this.settings.tickets.enabled)return {response:{type:4,data:ephemeral('Les tickets sont désactivés.')}};if(this.settings.tickets.askReason)return {response:this.modal('hexmod:ticket:submit','Ouvrir un ticket','Motif de la demande')};}
  if(parts[1]==='voice'&&!parts[2].startsWith('submit-')){const modal=this.voiceControls.modal(i,parts[2]);if(modal)return {response:modal};}
  if(parts[1]==='voice'&&['rename','limit','transfer'].includes(parts[2]))return {response:this.modal('hexmod:voice:submit-'+parts[2],'Modifier mon vocal',({rename:'Nouveau nom',limit:'Nombre de places (0 = illimité)',transfer:'Identifiant Discord du nouveau propriétaire'})[parts[2]])};
  if(parts[1]==='ticket'&&parts[2]==='close'&&this.settings.tickets.askCloseReason)return {response:this.modal('hexmod:ticket:close-submit:'+parts[3],'Fermer le ticket','Motif de fermeture')};
  return {response:{type:5,data:ephemeral('')},run:()=>this.enqueue(async()=>{try{let content;if(command==='hex-admin'){const m=await this.currentMember(memberId(i));content='**HEXAGONE**\n'+['admin','tickets','messages','voice','roles'].filter(scope=>this.can(m,scope)).join(' · ')+'\n/hex-ticket · /hex-vocal · /hex-message\nTableau de bord : '+(this.config.dashboard?.url||'non configuré');}
   else if(command==='hex-vocal'){const channelId=this.voices.get(memberId(i))?.channel_id;if(!this.store.db.rooms[channelId])fail('Rejoins ton vocal temporaire.');if(!this.voiceControls.options(this.store.db.rooms[channelId]).panel)fail('Le panneau est désactivé pour ce générateur.');await this.voicePanel(channelId);content='Les commandes sont dans le chat de ton vocal.';}
   else if(command==='hex-message'){const member=await this.currentMember(memberId(i));if(!this.can(member,'messages'))fail('Tu ne peux pas publier de message.');const name=i.data.options?.find(o=>o.name==='nom')?.value,item=this.settings.messages.items.find(m=>m.name===name);if(!item)fail('Message inconnu.');await this.publishMessage(item.id);content='Message publié.';}
   else if(command==='hex-role'){const member=await this.currentMember(memberId(i));if(!this.can(member,'roles'))fail('Tu ne peux pas gérer les rôles.');const options=Object.fromEntries((i.data.options||[]).map(o=>[o.name,o.value]));if(!snowflake(options.joueur)||!snowflake(options.role)||!['add','remove'].includes(options.action))fail('Commande invalide.');await this.roleChange(options.joueur,options.role,options.action==='add');content='Rôle mis à jour.';}else if(command==='hex-ticket'||parts[1]==='ticket')content=await this.ticketModule.handle(i,command==='hex-ticket'?'open':parts[2],parts[3],values.value||'');
   else if(parts[1]==='voice')content=await this.manageRoom(i,parts[2].replace('submit-',''),values);
   else if(parts[1]==='message')content=await this.messageClick(i,parts[2],Number(parts[3]));else fail('Action inconnue.');await this.discord.editReply(i,ephemeral(content));
  }catch(error){await this.discord.editReply(i,ephemeral(error.status===400?error.message:'Action impossible. Vérifie les accès du bot ou réessaie.')).catch(()=>{});await this.store.event('action.error',error.status===400?error.message:'Discord a refusé une action.');}})};
 }
}
