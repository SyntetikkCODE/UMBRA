import {messageButtonRows,MAX_BUTTON_ROWS,MAX_BUTTONS_PER_ROW} from './message-button-rows.mjs';
import {defaultPanelEmbed} from './ticket-panel.mjs';
import {normalizeVoiceOptions} from './voice-options.mjs';
import {createHash,randomUUID} from 'node:crypto';
export const snowflake=id=>typeof id==='string'&&/^\d{16,22}$/.test(id);
export const fail=message=>{throw Object.assign(new Error(message),{status:400});};
const text=(value,max,label,empty=true)=>{if(typeof value!=='string'||value.length>max||!empty&&!value.trim())fail(label+' invalide.');return value.trim();};
const id=(value,label,empty=true)=>{if(value===''&&empty)return '';if(!snowflake(value))fail(label+' invalide.');return value;};
const ids=(value,label)=>{if(!Array.isArray(value)||value.length>20||new Set(value).size!==value.length)fail(label+' invalide.');return value.map(v=>id(v,label,false));};
const bool=value=>{if(typeof value!=='boolean')fail('Activation invalide.');return value;};
const number=(value,min,max,label)=>{if(!Number.isInteger(value)||value<min||value>max)fail(label+' invalide.');return value;};
const url=value=>{if(!value)return '';let u;try{u=new URL(value);}catch{fail('Lien d’image invalide.');}if(u.protocol!=='https:'||u.username||u.password||value.length>1000)fail('Utilise une image accessible en HTTPS.');return u.href;};
const array=(value,max,label)=>{if(!Array.isArray(value)||value.length>max)fail(label+' invalide.');return value;};
const color=value=>{if(typeof value!=='string'||!/^#[a-f0-9]{6}$/i.test(value))fail('Couleur invalide.');return value;};
const key=value=>{if(typeof value!=='string'||!/^[-a-zA-Z0-9_]{1,60}$/.test(value))fail('Identifiant invalide.');return value;};
export const freshSettings=(staff=[])=>({
 welcome:{enabled:false,channelId:'',title:'Bienvenue !',message:'Bienvenue {user.mention} sur {server.name} !',mention:true,color:'#487ce0',imageUrl:''},
 goodbye:{enabled:false,channelId:'',title:'À bientôt',message:'{user.name} a quitté le serveur.',mention:false,color:'#ed6b78',imageUrl:''},
 autoroles:{enabled:false,arrivalRoleIds:[],temporary:[],voice:{roleId:'',roleMode:'deny',roleIds:[],channelMode:'deny',channelIds:[]}},
 voice:{enabled:false,hubs:[]},
 permissions:{admin:[...staff],tickets:[],messages:[],voice:[],roles:[]},
 tickets:{enabled:false,categoryId:'',logChannelId:'',staffRoleIds:[],moderatorRoleIds:[],validation:false,askReason:true,askCloseReason:true,mentionStaff:false,maxOpen:1,channelTemplate:'ticket-{user.name}',welcomeMessage:'Décris ta demande, le staff te répondra ici.',privateStaffThread:false,saveTranscript:false,deleteOnClose:false,panelChannelId:'',panelEmbed:{...defaultPanelEmbed},panelText:'Besoin d’aide ? Ouvre un ticket pour contacter le staff.'},
 statistics:{enabled:false,counters:[]},messages:{enabled:false,items:[]}
});
export function normalizeSection(section,v){if(!v||typeof v!=='object'||Array.isArray(v))fail('Configuration invalide.');
 if(['welcome','goodbye'].includes(section))return {enabled:bool(v.enabled),channelId:id(v.channelId,'Salon'),title:text(v.title,256,'Titre'),message:text(v.message,4000,'Message',false),mention:bool(v.mention),color:color(v.color),imageUrl:url(v.imageUrl)};
 if(section==='permissions')return Object.fromEntries(['admin','tickets','messages','voice','roles'].map(k=>[k,ids(v[k],'Rôles autorisés')]));
 if(section==='autoroles'){const a=ids(v.arrivalRoleIds,'Rôles d’arrivée'),temporary=array(v.temporary,10,'Rôles temporaires').map(r=>({roleId:id(r.roleId,'Rôle',false),durationMinutes:number(r.durationMinutes,1,43200,'Durée')})),voice=v.voice||{};if(new Set(temporary.map(r=>r.roleId)).size!==temporary.length||temporary.some(r=>a.includes(r.roleId))||voice.roleId&&(a.includes(voice.roleId)||temporary.some(r=>r.roleId===voice.roleId)))fail('Utilise des rôles distincts pour les attributions permanentes, temporaires et vocales.');for(const mode of [voice.roleMode,voice.channelMode])if(!['allow','deny'].includes(mode))fail('Filtre invalide.');return {enabled:bool(v.enabled),arrivalRoleIds:a,temporary,voice:{roleId:id(voice.roleId,'Rôle vocal'),roleMode:voice.roleMode,roleIds:ids(voice.roleIds,'Filtre de rôles'),channelMode:voice.channelMode,channelIds:ids(voice.channelIds,'Filtre de salons')}};}
 if(section==='voice'){const hubs=array(v.hubs,10,'Générateurs').map(h=>({...normalizeVoiceOptions(h),id:key(h.id||randomUUID()),enabled:bool(h.enabled),channelId:id(h.channelId,'Générateur',false),categoryId:id(h.categoryId,'Catégorie',false),nameTemplate:text(h.nameTemplate,90,'Nom du vocal',false),limit:number(h.limit,0,99,'Limite de joueurs')}));if(new Set(hubs.map(h=>h.channelId)).size!==hubs.length)fail('Un générateur est présent deux fois.');return {enabled:bool(v.enabled),hubs};}
 if(section==='tickets'){const panelEmbed=normalizePanelEmbed(v.panelEmbed);return {enabled:bool(v.enabled),categoryId:id(v.categoryId,'Catégorie'),logChannelId:id(v.logChannelId,'Salon du journal'),staffRoleIds:ids(v.staffRoleIds,'Rôles qui voient les tickets'),moderatorRoleIds:ids(v.moderatorRoleIds,'Modérateurs des tickets'),validation:bool(v.validation),askReason:bool(v.askReason),askCloseReason:bool(v.askCloseReason),mentionStaff:bool(v.mentionStaff),maxOpen:number(v.maxOpen,1,10,'Tickets par membre'),channelTemplate:text(v.channelTemplate,90,'Nom du ticket',false),welcomeMessage:text(v.welcomeMessage,2000,'Accueil du ticket',false),privateStaffThread:bool(v.privateStaffThread),saveTranscript:bool(v.saveTranscript),deleteOnClose:bool(v.deleteOnClose),panelChannelId:id(v.panelChannelId,'Salon du panneau'),panelText:text(v.panelText,panelEmbed.enabled?4096:2000,'Message du panneau',panelEmbed.enabled&&!!(panelEmbed.title||panelEmbed.imageUrl)),panelEmbed};}
 if(section==='statistics'){const counters=array(v.counters,10,'Compteurs').map(c=>{if(!['members','humans','bots','voice','role'].includes(c.type))fail('Type de compteur invalide.');return {id:key(c.id||randomUUID()),channelId:id(c.channelId,'Compteur'),categoryId:id(c.categoryId,'Catégorie',false),type:c.type,roleId:id(c.roleId,'Rôle'),template:text(c.template,90,'Nom du compteur',false)};});if(counters.some(c=>!c.template.includes('{count}')||c.type==='role'&&!c.roleId))fail('Le compteur attend {count} et un rôle si nécessaire.');return {enabled:bool(v.enabled),counters};}
 if(section==='messages'){return {enabled:bool(v.enabled),items:array(v.items,25,'Messages').map(m=>({id:key(m.id||randomUUID()),name:text(m.name,60,'Nom',false),channelId:id(m.channelId,'Salon'),content:text(m.content,2000,'Texte'),title:text(m.title,256,'Titre'),description:text(m.description,4000,'Description'),color:color(m.color),imageUrl:url(m.imageUrl),thumbnailUrl:url(m.thumbnailUrl),footer:text(m.footer,2048,'Pied de page'),buttonRows:normalizeButtonRows(m),buttons:array(m.buttons,MAX_BUTTON_ROWS*MAX_BUTTONS_PER_ROW,'Boutons').map(b=>{if(!['role','link','ticket'].includes(b.action))fail('Action de bouton invalide.');if(![1,2,3,4].includes(b.style))fail('Style de bouton invalide.');return {label:text(b.label,80,'Libellé',false),emoji:text(b.emoji||'',50,'Emoji'),action:b.action,style:b.style,roleIds:b.action==='role'?buttonRoleIds(b):[],url:b.action==='link'?url(b.url):''};})}))};}
 fail('Module inconnu.');
}
export function buttonRoleIds(button){
 const roles = button.roleIds ?? (button.roleId ? [button.roleId] : []);
 return ids(roles,'Rôles du bouton');
}
function normalizeButtonRows(message){
 const count=array(message.buttons,MAX_BUTTON_ROWS*MAX_BUTTONS_PER_ROW,'Boutons').length;
 if(message.buttonRows===undefined)return messageButtonRows(message).map(row=>row.length);
 const rows=array(message.buttonRows,MAX_BUTTON_ROWS,'Groupes de boutons').map(size=>number(size,1,MAX_BUTTONS_PER_ROW,'Boutons dans le groupe'));
 if(rows.reduce((total,size)=>total+size,0)!==count)fail('Chaque bouton doit appartenir à un groupe.');
 return rows;
}

function normalizePanelEmbed(input){
 if(input===undefined)return {...defaultPanelEmbed};
 if(!input||typeof input!=='object'||Array.isArray(input))fail('Format du panneau invalide.');
 return {
  enabled:bool(input.enabled),
  title:text(input.title,256,'Titre du panneau'),
  color:color(input.color),
  imageUrl:url(input.imageUrl)
 };
}
export const revision=settings=>createHash('sha256').update(JSON.stringify(settings)).digest('hex');
export const noMentions={parse:[]};
export const permissionBits={administrator:8n,manageChannels:16n,manageGuild:32n,view:1024n,send:2048n,embed:16384n,attach:32768n,history:65536n,connect:1048576n,move:16777216n,manageRoles:268435456n,threads:17179869184n};
export const riskyMask=8n|16n|32n|2n|4n|268435456n|536870912n|1099511627776n|134217728n|131072n|4194304n|8388608n|16777216n|17179869184n;
export function substitute(template,{user={},server={},count=0}={}){const values={'user.mention':user.id?'<@'+user.id+'>':'Un membre','user.username':user.username||user.name||'Membre','user.globalname':user.global_name||user.username||user.name||'Membre','user.name':user.global_name||user.username||user.name||'Membre',user:user.global_name||user.username||user.name||'Membre','server.name':server.name||'HEXAGONE',count:String(count)};return template.replace(/\{(user(?:\.(?:mention|username|globalname|name))?|server\.name|count)\}/g,(_,k)=>values[k]);}
export function messagePayload(item,{publishedId=item.id}={}){const embeds=[];if(item.title||item.description||item.imageUrl||item.thumbnailUrl||item.footer)embeds.push({...(item.title?{title:item.title}:{}),...(item.description?{description:item.description}:{}),color:parseInt(item.color.slice(1),16),...(item.imageUrl?{image:{url:item.imageUrl}}:{}),...(item.thumbnailUrl?{thumbnail:{url:item.thumbnailUrl}}:{}),...(item.footer?{footer:{text:item.footer}}:{})});const buttons=item.buttons.map((b,i)=>({type:2,style:b.action==='link'?5:b.style,label:b.label,...(b.emoji?{emoji:/^\d{16,22}$/.test(b.emoji)?{id:b.emoji}:{name:b.emoji}}:{}),...(b.action==='link'?{url:b.url}:{custom_id:'hexmod:message:'+publishedId+':'+i})})),components=messageButtonRows({...item,buttons}).map(row=>({type:1,components:row}));return {content:item.content||'',embeds,components,allowed_mentions:noMentions};}
