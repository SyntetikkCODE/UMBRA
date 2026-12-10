import {PREDEFINED_ROLES,roleLabel} from '../src/roles.mjs';
import {SQUAD_TYPES} from './roster.mjs';import {nightPhase} from './schedule.mjs';
const row=component=>({type:1,components:[component]});
const button=(id,label,style=2,disabled=false)=>({type:2,custom_id:id,label,style,disabled});
const options=values=>values.map(value=>({label:roleLabel(value),value}));
const clean=value=>String(value??'').replace(/[\\`*_~|>\[\]]/g,'\\$&').replace(/@/g,'＠');
export function dailyMessage(night,now=new Date()){
 const phase=nightPhase(night.day,now),expired=phase==='past',locked=!!night.frozenAt||phase==='locked'||expired,counts=new Map(SQUAD_TYPES.map(type=>[type,night.signups.filter(p=>p.type===type&&!p.late).length]));
 return {allowed_mentions:{parse:[]},embeds:[{title:'Qui joue ce soir ?',description:locked?'Les squads sont figées dans HEXAGONE. Les ajouts se font maintenant dans l’app.':'Première visite ? Clique sur « Lier mon compte » et colle le code ou la commande copiée dans HEXAGONE → Réglages → Mon compte → Compte Discord.\nChoisis ensuite ton type de squad et ton rôle. Les Squad Leads peuvent ouvrir leur squad.',color:0x6486ae,fields:SQUAD_TYPES.map(type=>({name:type,value:counts.get(type)+' inscrit'+(counts.get(type)>1?'s':''),inline:true})),footer:{text:'HEXAGONE · soirée '+night.day+' · verrouillage 20 h 30 (Paris)'}}],components:[{type:1,components:[button('hex:'+night.day+':signup',locked?'Présence tardive':'Participer / Modifier',1,expired),button('hex:'+night.day+':withdraw','Me retirer',2,expired),button('hex:'+night.day+':squad','Créer ma squad',2,locked),button('hex:'+night.day+':status','Mon affectation',2,expired),button('hex:'+night.day+':link-form','Lier mon compte',2,expired)]}]};
}
export function signupModal(day){return {custom_id:'hex:'+day+':signup-submit',title:'Game de ce soir',components:[{type:18,label:'Type de squad',component:{type:3,custom_id:'squadType',options:options(SQUAD_TYPES),min_values:1,max_values:1}},{type:18,label:'Ton rôle',component:{type:3,custom_id:'role',options:options(PREDEFINED_ROLES),min_values:1,max_values:1}}]};}
export function squadDraftMessage(day,draft){
 const roles=draft.roles||[],disabled=!draft.type||!draft.leaderRole||roles.length>15;
 const select=(key,placeholder,values,selected)=>row({type:3,custom_id:'hex:'+day+':draft-'+key,placeholder,options:options(values).map(option=>({...option,default:option.value===selected})),min_values:1,max_values:1});
 return {flags:64,allowed_mentions:{parse:[]},embeds:[{title:clean(draft.name||'Préparer ma squad'),description:'Chef : '+(draft.leaderRole?clean(roleLabel(draft.leaderRole)):'choisis ton poste')+'\n'+(roles.length?roles.map((r,i)=>(i+2)+'. '+clean(roleLabel(r))).join('\n'):'Ajoute les postes souhaités.'),footer:{text:(roles.length+1)+'/16 places · ton poste est inclus'},color:0x6486ae}],components:[select('type','Type de squad',SQUAD_TYPES,draft.type),select('leader','Ton poste de Squad Lead',PREDEFINED_ROLES,draft.leaderRole),{...select('add','Ajouter un poste',PREDEFINED_ROLES),components:select('add','Ajouter un poste',PREDEFINED_ROLES).components.map(c=>({...c,disabled:roles.length>=15}))},{type:1,components:[button('hex:'+day+':draft-name','Nom'),button('hex:'+day+':draft-publish','Ouvrir la squad',1,disabled),button('hex:'+day+':draft-remove','Retirer le dernier poste',2,!roles.length),button('hex:'+day+':draft-cancel','Annuler')]}]};
}
export function squadMessage(squad,plan,names=new Map()){
 const assigned=new Map(plan.assignments.filter(a=>a.squadId===squad.id).map(a=>[a.slotId,a]));
 return {allowed_mentions:{parse:[]},embeds:[{title:clean(squad.name),description:squad.type+' · Chef : '+clean(names.get(squad.leaderDiscordId)||'Squad Lead'),color:0x6486ae,fields:squad.slots.map((slot,i)=>({name:(i===0?'Chef · ':'')+roleLabel(slot.role),value:assigned.has(slot.id)?clean(names.get(assigned.get(slot.id).discordId)||'Inscrit'):'Place disponible',inline:true}))}]};
}
