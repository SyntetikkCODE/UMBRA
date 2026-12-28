import {attendanceLabel} from './attendance.mjs';
import {PREDEFINED_ROLES,roleLabel} from '../src/roles.mjs';
import {formatComposition} from './composition.mjs';
import {SQUAD_TYPES,squadTypeLabel} from './roster.mjs';import {nightPhase} from './schedule.mjs';
const row=component=>({type:1,components:[component]});
const button=(id,label,style=2,disabled=false)=>({type:2,custom_id:id,label,style,disabled});
const options=values=>values.map(value=>({label:squadTypeLabel(roleLabel(value)),value}));
const clean=value=>String(value??'').replace(/[\\`*_~|>\[\]]/g,'\\$&').replace(/@/g,'＠');
const marker=day=>'HEXAGONE · soirée '+day+' · verrouillage 20 h 30 (Paris)';
const roleSymbol=(role,emojis)=>/^<:[a-zA-Z0-9_]{2,32}:\d{16,22}>$/.test(emojis[role]||'')?emojis[role]:'['+roleLabel(role)+']';
function waitingFields(night,plan,names,emojis){
 const assigned=new Set(plan.assignments.map(a=>a.discordId)),reasons=new Map((night.plan?.waiting||[]).map(w=>[w.discordId,w.reason]));
 const waiting=night.signups.filter(p=>!assigned.has(p.discordId)).sort((a,b)=>a.joinedAt.localeCompare(b.joinedAt)||a.discordId.localeCompare(b.discordId));
 const title='EN ATTENTE · '+waiting.length,fields=[];let value='';
 for(const p of waiting){
  const name=names.has(p.discordId)?clean(names.get(p.discordId)).slice(0,100):/^\d{16,22}$/.test(p.discordId)?'<@'+p.discordId+'>':'Inscrit';
  const reason=p.late?' · après 20 h 30':reasons.get(p.discordId)==='already-temporary'?' · déjà dans une escouade':reasons.get(p.discordId)==='unlinked'?' · compte à lier':reasons.get(p.discordId)==='no-compatible-slot'?' · aucun poste '+clean(roleLabel(p.role))+' libre':'';
  const line='• '+roleSymbol(p.role,emojis)+' '+name+' · '+squadTypeLabel(p.type)+reason+(p.delayed?' · **['+attendanceLabel(p)+']**':'');
  if(value.length+line.length+1>1024){fields.push({name:fields.length?title+' · suite':title,value,inline:false});value='';}
  value+=(value?'\n':'')+line;
 }
 fields.push({name:fields.length?title+' · suite':title,value:value||'Aucun joueur en attente.',inline:false});return fields;
}
function squadFields(squad,plan,names,emojis,signups=[]){
 const assigned=new Map(plan.assignments.filter(a=>a.squadId===squad.id).map(a=>[a.slotId,a]));
 const lines=squad.slots.map((slot,i)=>{const a=assigned.get(slot.id);return '• '+(a?.leader?'**[CHEF]** ':'')+roleSymbol(slot.role,emojis)+' '+(a?clean(names.get(a.discordId)||'Inscrit').slice(0,100)+(signups.find(p=>p.discordId===a.discordId)?.delayed?' · **['+attendanceLabel(signups.find(p=>p.discordId===a.discordId))+']**':''):'Place disponible');});
 const title=clean(squad.name).slice(0,180)+' · '+assigned.size+'/'+squad.slots.length,fields=[];let value='**JOUEURS**';
 for(const line of lines){if(value.length+line.length+1>1024){fields.push({name:fields.length?title+' · suite':title,value,inline:false});value='**JOUEURS · suite**';}value+='\n'+line;}
 fields.push({name:fields.length?title+' · suite':title,value,inline:false});return fields;
}
export function dailyMessage(night,now=new Date(),{names=new Map(),emojis={},notify=false}={}){
 const phase=nightPhase(night.day,now),expired=phase==='past',locked=!!night.frozenAt||phase==='locked'||expired,plan=night.visiblePlan||night.appliedPlan||{squads:[],assignments:[]};
 const summary=SQUAD_TYPES.map(type=>squadTypeLabel(type)+' **'+night.signups.filter(p=>p.type===type&&!p.late).length+'**').join(' · ');
 const description=(locked?'Squads figées · les changements se font dans HEXAGONE.':'Inscris-toi pour ce soir. Les Squad Leads choisissent leurs joueurs jusqu’à **20 h 30**.')+(night.operation?'\n**'+clean(night.operation.name)+'** · départ à **21 h**.':'')+'\n'+summary;
 const pages=[[]];let size=0;for(const field of [...waitingFields(night,plan,names,emojis),...plan.squads.flatMap(q=>squadFields(q,plan,names,emojis,night.signups))]){const length=field.name.length+field.value.length;if(size+length>5400||pages.at(-1).length>=25){pages.push([]);size=0;}pages.at(-1).push(field);size+=length;}
 const index=Math.max(0,Math.min(pages.length-1,Number.isSafeInteger(night.displayPage)?night.displayPage:0));
 const components=[{type:1,components:[button('hex:'+night.day+':signup',locked?'Présence tardive':'Participer / Modifier',1,expired),button('hex:'+night.day+':withdraw','Me retirer',2,expired),button('hex:'+night.day+':squad','Créer / Modifier ma squad',2,locked),button('hex:'+night.day+':status','Mon affectation',2,expired),button('hex:'+night.day+':link-form','Lier mon compte',2,expired)]}];
 if(pages.length>1)components.push({type:1,components:[button('hex:'+night.day+':page-prev','◀',2,index===0||expired),button('hex:'+night.day+':page-next','▶',2,index===pages.length-1||expired)]});
 components.push({type:1,components:[button('hex:'+night.day+':players','Gérer mes joueurs',1,locked),button('hex:'+night.day+':signup-delayed','En retard',2,expired)]});
 return {content:'@everyone',allowed_mentions:{parse:notify?['everyone']:[],users:[],roles:[],replied_user:false},embeds:[{title:'Qui joue ce soir ?',description:description+(pages.length>1?'\nPage '+(index+1)+'/'+pages.length:''),color:0x6486ae,fields:pages[index],footer:{text:marker(night.day)}}],components};
}
export function squadModal(day,draft){
 const select=(id,values,current)=>({type:3,custom_id:id,options:options(values).map(o=>({...o,default:o.value===current})),min_values:1,max_values:1});
 return {custom_id:'hex:'+day+':squad-submit',title:draft.id?'Modifier ma squad':'Créer ma squad',components:[
  {type:18,label:'Nom de la squad',component:{type:4,custom_id:'name',style:1,max_length:40,required:false,...(draft.name?{value:draft.name}:{})}},
  {type:18,label:'Type de squad',component:select('squadType',SQUAD_TYPES,draft.type)},
  {type:18,label:'Ton poste de chef',component:select('leaderRole',PREDEFINED_ROLES,draft.leaderRole)},
  {type:18,label:'Places en plus du chef',description:'Un rôle et une quantité par ligne. Maximum : 15 places + toi.',component:{type:4,custom_id:'composition',style:2,max_length:1500,required:false,placeholder:'Builders 5\nPilote 3',value:draft.composition??formatComposition(draft.roles||[])}}
 ]};
}
export function signupModal(day,{delayed=false,signup}={}){const select=(id,values,current)=>({type:3,custom_id:id,options:options(values).map(o=>({...o,default:o.value===current})),min_values:1,max_values:1}),components=[{type:18,label:'Type de squad',component:select('squadType',SQUAD_TYPES,signup?.type)},{type:18,label:'Ton rôle',component:select('role',PREDEFINED_ROLES,signup?.role)},{type:18,label:'Disponibilité à 21 h',component:{type:3,custom_id:'attendance',options:[{label:'Présent à 21 h',value:'on-time',default:!delayed},{label:'En retard · arrivée après 21 h',value:'delayed',default:delayed}],min_values:1,max_values:1}}];if(delayed)components.push({type:18,label:'Heure d’arrivée (Paris, facultatif)',component:{type:4,custom_id:'arrivalTime',style:1,max_length:8,required:false,placeholder:'21:30',...(signup?.arrivalTime?{value:signup.arrivalTime}:{})}});return {custom_id:'hex:'+day+':'+(delayed?'signup-delayed-submit':'signup-submit'),title:delayed?'Game de ce soir · En retard':'Game de ce soir',components};}

export function squadDraftMessage(day,draft){
 const roles=draft.roles||[],disabled=!draft.type||!draft.leaderRole||roles.length>15;
 const select=(key,placeholder,values,selected)=>row({type:3,custom_id:'hex:'+day+':draft-'+key,placeholder,options:options(values).map(option=>({...option,default:option.value===selected})),min_values:1,max_values:1});
 return {flags:64,allowed_mentions:{parse:[]},embeds:[{title:clean(draft.name||'Préparer ma squad'),description:'Chef : '+(draft.leaderRole?clean(roleLabel(draft.leaderRole)):'choisis ton poste')+'\n'+(roles.length?roles.map((r,i)=>(i+2)+'. '+clean(roleLabel(r))).join('\n'):'Ajoute les postes souhaités.'),footer:{text:(roles.length+1)+'/16 places · ton poste est inclus'},color:0x6486ae}],components:[select('type','Type de squad',SQUAD_TYPES,draft.type),select('leader','Ton poste de Squad Lead',PREDEFINED_ROLES,draft.leaderRole),{...select('add','Ajouter un poste',PREDEFINED_ROLES),components:select('add','Ajouter un poste',PREDEFINED_ROLES).components.map(c=>({...c,disabled:roles.length>=15}))},{type:1,components:[button('hex:'+day+':draft-name','Nom'),button('hex:'+day+':draft-publish','Ouvrir la squad',1,disabled),button('hex:'+day+':draft-remove','Retirer le dernier poste',2,!roles.length),button('hex:'+day+':draft-cancel','Annuler')]}]};
}
export function squadMessage(squad,plan,names=new Map()){
 const assigned=new Map(plan.assignments.filter(a=>a.squadId===squad.id).map(a=>[a.slotId,a]));
 return {allowed_mentions:{parse:[]},embeds:[{title:clean(squad.name),description:squadTypeLabel(squad.type)+' · Chef : '+clean(names.get(squad.leaderDiscordId)||'Squad Lead'),color:0x6486ae,fields:squad.slots.map((slot,i)=>({name:(i===0?'Chef · ':'')+roleLabel(slot.role),value:assigned.has(slot.id)?clean(names.get(assigned.get(slot.id).discordId)||'Inscrit'):'Place disponible',inline:true}))}]};
}
