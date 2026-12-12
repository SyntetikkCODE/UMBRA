import {roleLabel} from '../src/roles.mjs';
const row=component=>({type:1,components:[component]}),clean=s=>String(s||'').replace(/@/g,'＠').replace(/[\\`*_~|>\[\]]/g,'\\$&');
export function recruitment(night,snapshot,actor,draft={}){
 if(!actor.canLead)throw new Error('Le rôle Discord Squad Lead est requis.');
 const squad=night.squads.find(q=>q.leaderDiscordId===actor.discordId);if(!squad)throw new Error('Crée d’abord ta squad pour choisir ses joueurs.');
 if(snapshot.protectedSquadIds?.includes(squad.id))throw new Error('Cette squad a été reprise dans HEXAGONE. Modifie ses joueurs dans l’app.');
 const assignments=night.plan.assignments.filter(a=>a.squadId===squad.id),used=new Set([...night.plan.assignments,...(snapshot.visiblePlan?.assignments||[])].map(a=>a.discordId)),links=new Map(snapshot.links.map(l=>[l.discordId,l.playerId])),occupied=new Set(snapshot.occupiedTemporaryIds),names=new Map(snapshot.players.map(p=>[p.id,p.name]));
 const candidates=night.signups.filter(p=>!p.late&&!used.has(p.discordId)&&links.has(p.discordId)&&!occupied.has(links.get(p.discordId))&&!night.squads.some(q=>q.leaderDiscordId===p.discordId)).map(p=>({...p,name:names.get(links.get(p.discordId))||'Joueur'})).sort((a,b)=>a.name.localeCompare(b.name,'fr'));
 const slots=squad.slots.slice(1).filter(t=>!assignments.some(a=>a.slotId===t.id)),members=assignments.filter(a=>!a.leader),pages=Math.max(1,Math.ceil(candidates.length/25)),page=Math.max(0,Math.min(pages-1,draft.page||0));
 const prefix='hex:'+night.day+':players-',select=(id,placeholder,values)=>row({type:3,custom_id:prefix+id,placeholder,options:values,min_values:1,max_values:1}),button=(id,label,style=2,disabled=false)=>({type:2,custom_id:prefix+id,label,style,disabled}),components=[];
 if(slots.length)components.push(select('slot','Poste à attribuer',slots.map((t,i)=>({label:roleLabel(t.role)+' · place '+(squad.slots.indexOf(t)+1),value:t.id,default:t.id===draft.slotId}))));
 if(candidates.length)components.push(select('candidate','Joueur en attente',candidates.slice(page*25,page*25+25).map(p=>({label:p.name.slice(0,100),description:(p.type+' · '+roleLabel(p.role)).slice(0,100),value:p.discordId,default:p.discordId===draft.discordId}))));
 components.push({type:1,components:[button('assign','Ajouter à ma squad',1,!slots.some(t=>t.id===draft.slotId)||!candidates.some(p=>p.discordId===draft.discordId)),button('prev','◀',2,page===0),button('next','▶',2,page===pages-1),button('refresh','Actualiser')]});
 if(members.length)components.push(select('remove','Retirer un joueur',members.map(a=>({label:(names.get(a.playerId)||'Joueur').slice(0,100),description:roleLabel(a.role),value:a.slotId}))));
 return {squad,slots,candidates,page,payload:{flags:64,allowed_mentions:{parse:[]},content:'',embeds:[{title:clean(squad.name),description:'Choisis un poste et un joueur, puis ajoute-le à ta squad.\n'+candidates.length+' joueur(s) disponible(s) · page '+(page+1)+'/'+pages,fields:[{name:'JOUEURS',value:assignments.map(a=>'• '+(a.leader?'**[CHEF]** ':'')+clean(names.get(a.playerId))+' · '+clean(roleLabel(a.role))).join('\n').slice(0,1024)||'Aucun joueur.'}],color:0x6486ae}],components}};
}
