import {attendanceLabel} from './attendance.mjs';
import {roleLabel} from '../src/roles.mjs';
import {squadTypeLabel} from './roster.mjs';
const row=component=>({type:1,components:[component]}),clean=s=>String(s||'').replace(/@/g,'＠').replace(/[\\`*_~|>\[\]]/g,'\\$&');
export function recruitment(night,snapshot,actor,draft={}){
 if(!actor.canLead)throw new Error('Le rôle Discord Squad Lead est requis.');
 const links=new Map(snapshot.links.map(l=>[l.discordId,l.playerId]));
 const leaderId=links.get(actor.discordId),visible=snapshot.visiblePlan;
 const actualLeader=visible?.assignments.find(a=>a.leader&&a.playerId===leaderId&&
  snapshot.protectedSquadIds?.includes(a.squadId)&&night.squads.some(q=>q.id===a.squadId));
 const draftSquad=night.squads.find(q=>q.leaderDiscordId===actor.discordId);
 const direct=!!actualLeader&&(!draftSquad||snapshot.protectedSquadIds.includes(draftSquad.id));
 const squad=direct?visible.squads.find(q=>q.id===actualLeader.squadId):draftSquad;
 if(!squad)throw new Error('Crée d’abord ta squad pour choisir ses joueurs.');
 if(!direct&&snapshot.protectedSquadIds?.includes(squad.id)){
  throw new Error('Seul le chef actuel de cette squad dans HEXAGONE peut affecter les joueurs.');
 }
 const assignments=(direct?visible.assignments:night.plan.assignments).filter(a=>a.squadId===squad.id);
 const used=new Set([...night.plan.assignments,...(visible?.assignments||[])].map(a=>a.discordId));
 const occupied=new Set(snapshot.occupiedTemporaryIds),names=new Map(snapshot.players.map(p=>[p.id,p.name]));
 const candidates=night.signups.filter(p=>!p.late&&!used.has(p.discordId)&&links.has(p.discordId)&&!occupied.has(links.get(p.discordId))&&!night.squads.some(q=>q.leaderDiscordId===p.discordId)).map(p=>({...p,name:names.get(links.get(p.discordId))||'Joueur'})).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
 const slots=(direct?squad.slots:squad.slots.slice(1)).filter(t=>!assignments.some(a=>a.slotId===t.id)),members=assignments.filter(a=>!a.leader),pages=Math.max(1,Math.ceil(candidates.length/25)),page=Math.max(0,Math.min(pages-1,draft.page||0));
 const prefix='hex:'+night.day+':players-',select=(id,placeholder,values)=>row({type:3,custom_id:prefix+id,placeholder,options:values,min_values:1,max_values:1}),button=(id,label,style=2,disabled=false)=>({type:2,custom_id:prefix+id,label,style,disabled}),components=[];
 if(slots.length)components.push(select('slot','Poste à attribuer',slots.map((t,i)=>({label:roleLabel(t.role)+' · place '+(squad.slots.indexOf(t)+1),value:t.id,default:t.id===draft.slotId}))));
 if(candidates.length)components.push(select('candidate','Joueur en attente',candidates.slice(page*25,page*25+25).map(p=>({label:((p.delayed?'[RETARD] ':'')+p.name).slice(0,100),description:(squadTypeLabel(p.type)+' · '+roleLabel(p.role)+(p.delayed?' · '+attendanceLabel(p):'')).slice(0,100),value:p.discordId,default:p.discordId===draft.discordId}))));
 components.push({type:1,components:[button('assign','Ajouter à ma squad',1,!slots.some(t=>t.id===draft.slotId)||!candidates.some(p=>p.discordId===draft.discordId)),button('prev','◀',2,page===0),button('next','▶',2,page===pages-1),button('refresh','Actualiser')]});
 const removals=members.map(member=>({member,value:direct?member.slotId+':'+member.playerId:member.slotId}));
 if(removals.length)components.push(select('remove','Retirer un joueur',removals.map(({member:a,value})=>({label:((night.signups.find(p=>p.discordId===a.discordId)?.delayed?'[RETARD] ':'')+(names.get(a.playerId)||'Joueur')).slice(0,100),description:roleLabel(a.role),value}))));
 return {squad,slots,candidates,page,direct,removals,payload:{flags:64,allowed_mentions:{parse:[]},content:'',embeds:[{title:clean(squad.name),description:'Choisis un poste et un joueur, puis ajoute-le à ta squad.\n'+candidates.length+' joueur(s) disponible(s) · page '+(page+1)+'/'+pages,fields:memberFields(assignments,names,night.signups),color:0x6486ae}],components}};
}

function memberFields(assignments,names,signups){const fields=[];let value='';for(const a of assignments){const attendance=attendanceLabel(signups.find(p=>p.discordId===a.discordId)),line='• '+(a.leader?'**[CHEF]** ':'')+clean(names.get(a.playerId))+' · '+clean(roleLabel(a.role))+(attendance?' · **['+attendance+']**':'');if(value.length+line.length+1>1024){fields.push({name:fields.length?'JOUEURS · suite':'JOUEURS',value});value='';}value+=(value?'\n':'')+line;}fields.push({name:fields.length?'JOUEURS · suite':'JOUEURS',value:value||'Aucun joueur.'});return fields;}
