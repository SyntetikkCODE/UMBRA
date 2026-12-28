import {attendanceLabel} from './attendance.mjs';
import {recruitment} from './recruitment.mjs';
import {parseComposition} from './composition.mjs';
import {PREDEFINED_ROLES,roleLabel} from '../src/roles.mjs';
import {changeNight,reconcileNight,acknowledgePlan,SQUAD_TYPES,squadTypeLabel,validatePlan} from './roster.mjs';
import {parisClock,nightPhase} from './schedule.mjs';import {signupModal,squadDraftMessage,squadModal} from './messages.mjs';
const snowflake=id=>typeof id==='string'&&/^\d{16,22}$/.test(id);
const ephemeral=content=>({flags:64,allowed_mentions:{parse:[]},content});
const clean=s=>String(s||'').replace(/@/g,'＠').replace(/[\\`*_~|>\[\]]/g,'\\$&');
function fields(components){const result=new Map();function visit(node){if(node.custom_id){const value=node.values?.[0]??node.value;if(value!==undefined){if(result.has(node.custom_id))throw new Error('Champ en double.');result.set(node.custom_id,value);}}for(const child of node.components||[])visit(child);if(node.component)visit(node.component);}for(const node of components||[])visit(node);return result;}

export class Controller{
 constructor({config,store,discord,hexagone,publisher,now=()=>new Date(),onError=()=>{}}){Object.assign(this,{config,store,discord,hexagone,publisher,now,onError});this.queue=Promise.resolve();this.drafts=new Map();this.recruitment=new Map();this.displayPlans=new Map();this.seen=new Map();this.roles=new Map();}
 enqueue(fn){const task=this.queue.catch(()=>{}).then(fn);this.queue=task;return task;}
 actor(interaction){
  if(interaction.application_id!==this.config.applicationId||interaction.guild_id!==this.config.guildId||!snowflake(interaction.member?.user?.id))throw new Error('Cette interaction n’est pas autorisée ici.');
  const member=interaction.member,roles=Array.isArray(member.roles)?member.roles:[],permissions=/^\d+$/.test(member.permissions||'')?BigInt(member.permissions):0n;
  const value={discordId:member.user.id,canLead:roles.includes(this.config.squadLeadRoleId),staff:!!(permissions&8n)||roles.some(id=>(this.adminRoles?.()||this.config.staffRoleIds||[]).includes(id))};this.roles.set(value.discordId,{canLead:value.canLead,at:this.now().getTime()});return value;
 }
 dispatch(interaction){
  try{
   const actor=this.actor(interaction),day=parisClock(this.now()).day;
   if(!snowflake(interaction.id)||typeof interaction.token!=='string')throw new Error('Interaction invalide.');
   for(const [id,at]of this.seen)if(this.now().getTime()-at>300000)this.seen.delete(id);if(this.seen.has(interaction.id))return {response:{type:5,data:{flags:64}}};this.seen.set(interaction.id,this.now().getTime());
   let action,code;
   if(interaction.type===2){const command=interaction.data?.name;if(command==='hex-lier'){code=interaction.data.options?.find(o=>o.name==='code')?.value;action='link';}else action=({'hex-dispo':'signup','hex-squad':'squad','hex-retirer':'withdraw','hex-figer':'freeze','hex-joueurs':'players'})[command];}
   else{const match=/^hex:(\d{4}-\d{2}-\d{2}):([a-z-]+)$/.exec(interaction.data?.custom_id||'');if(!match||match[1]!==day)throw new Error('Cette soirée est terminée. Utilise le message du jour.');action=match[2];}
   if(!action)throw new Error('Commande inconnue.');
   if(action==='players'||action.startsWith('players-'))return {response:action==='players'?{type:5,data:{flags:64}}:{type:6},run:()=>this.enqueue(async()=>{try{await this.managePlayers(action,interaction,actor,day);}catch(error){this.onError(error);await this.discord.editReply(interaction,{...ephemeral(error.message),embeds:[],components:[]}).catch(()=>{});}})};
   if(action==='link-form')return {response:{type:9,data:{custom_id:'hex:'+day+':link-submit',title:'Lier mon compte HEXAGONE',components:[{type:10,content:'Dans **HEXAGONE → Réglages → Mon compte → Compte Discord**, copie la commande, puis colle-la ci-dessous. Le code est valable **10 minutes** et ne doit pas être publié dans le salon.'},{type:18,label:'Code ou commande copiée dans HEXAGONE',component:{type:4,custom_id:'code',style:1,min_length:24,max_length:100,required:true}}]}}};
   if(action==='link-submit'){code=String(fields(interaction.data.components).get('code')||'').trim().replace(/^\/hex-lier\s+/i,'');action='link';}
   if(action==='signup'||action==='signup-delayed'){const signup=this.store.get(day).signups.find(p=>p.discordId===actor.discordId);return {response:{type:9,data:signupModal(day,{delayed:action==='signup-delayed'||signup?.delayed===true,signup})}};}
   if(action==='squad'){
    if(!actor.canLead)throw new Error('Le rôle Discord Squad Lead est requis.');if(this.store.get(day).frozenAt||nightPhase(day,this.now())==='locked')throw new Error('Les squads sont figées. Utilise HEXAGONE.');
    const own=this.store.get(day).squads.find(q=>q.leaderDiscordId===actor.discordId),draft=own?{id:own.id,name:own.name,type:own.type,leaderRole:own.slots[0].role,roles:own.slots.slice(1).map(t=>t.role)}:{name:'',type:null,leaderRole:null,roles:[]};const saved=own?draft:this.drafts.get(day+'|'+actor.discordId)||draft;this.drafts.set(day+'|'+actor.discordId,saved);return {response:{type:9,data:squadModal(day,saved)}};
   }
   if(action==='squad-submit'){if(!actor.canLead)throw new Error('Le rôle Discord Squad Lead est requis.');const input=fields(interaction.data.components),old=this.drafts.get(day+'|'+actor.discordId)||{};this.drafts.set(day+'|'+actor.discordId,{...old,name:String(input.get('name')||'').trim(),type:input.get('squadType'),leaderRole:input.get('leaderRole'),composition:String(input.get('composition')||'')});}
   if(action==='page-prev'||action==='page-next')return {response:{type:6},run:()=>this.enqueue(async()=>{try{await this.store.update(day,n=>({...n,displayPage:Math.max(0,(n.displayPage||0)+(action==='page-next'?1:-1))}));await this.synchronize(day);}catch(error){this.onError(error);}})};
   if(action.startsWith('draft-')){
    if(!actor.canLead)throw new Error('Le rôle Discord Squad Lead est requis.');const draft=this.drafts.get(day+'|'+actor.discordId);if(!draft)throw new Error('Rouvre « Créer ma squad » pour reprendre la composition.');
    if(action==='draft-name')return {response:{type:9,data:{custom_id:'hex:'+day+':draft-name-submit',title:'Nom de ma squad',components:[{type:18,label:'Nom',component:{type:4,custom_id:'name',style:1,min_length:1,max_length:40,required:true,value:draft.name}}]}}};
    if(action==='draft-cancel'){this.drafts.delete(day+'|'+actor.discordId);return {response:{type:7,data:{...ephemeral('Composition annulée.'),embeds:[],components:[]}}};}
    if(action!=='draft-publish'){
     const value=interaction.data.values?.[0];if(action==='draft-type'&&SQUAD_TYPES.includes(value))draft.type=value;
     else if(action==='draft-leader'&&PREDEFINED_ROLES.includes(value))draft.leaderRole=value;
     else if(action==='draft-add'&&PREDEFINED_ROLES.includes(value)&&draft.roles.length<15)draft.roles.push(value);
     else if(action==='draft-remove')draft.roles.pop();else if(action==='draft-name-submit')draft.name=String(fields(interaction.data.components).get('name')||'').trim().slice(0,40);else throw new Error('Choix de poste invalide.');
     return {response:{type:7,data:squadDraftMessage(day,draft)}};
    }
   }
   const update=action==='draft-publish',response=update?{type:6}:{type:5,data:{flags:64}};
   return {response,run:()=>this.enqueue(async()=>{
    try{
     if(action==='link'){await this.hexagone.claim(actor.discordId,code);await this.discord.editReply(interaction,{...ephemeral('Compte HEXAGONE associé. Tu peux maintenant participer à la soirée.'),embeds:[],components:[]});await this.synchronize(day);return;}
     if(action==='status'){await this.synchronize(day);await this.discord.editReply(interaction,ephemeral(this.status(day,actor.discordId)));return;}
     const snapshot=await this.hexagone.snapshot();if(!snapshot.links.some(l=>l.discordId===actor.discordId))throw new Error('Lie d’abord ton compte : dans HEXAGONE → Réglages → Mon compte → Compte Discord, copie la commande /hex-lier.');
     let command;if(action==='signup-submit'||action==='signup-delayed-submit'){const data=fields(interaction.data.components),status=data.get('attendance');if(status!==undefined&&!['delayed','on-time'].includes(status))throw new Error('Disponibilité invalide.');command={type:'signup',squadType:data.get('squadType'),role:data.get('role'),...(status!==undefined||action==='signup-delayed-submit'?{delayed:status==='delayed'||status===undefined&&action==='signup-delayed-submit'}:{}),arrivalTime:data.get('arrivalTime')};}
     else if(action==='draft-publish'||action==='squad-submit'){const draft=this.drafts.get(day+'|'+actor.discordId);command={type:draft.id?'editSquad':'createSquad',squadId:draft.id,name:(draft.name||squadTypeLabel(draft.type)+' | '+snapshot.players.find(p=>p.id===snapshot.links.find(l=>l.discordId===actor.discordId)?.playerId)?.name).slice(0,40),squadType:draft.type,leaderRole:draft.leaderRole,roles:action==='squad-submit'?parseComposition(draft.composition):draft.roles};}
     else if(['withdraw','freeze'].includes(action))command={type:action};else throw new Error('Action inconnue.');
     await this.store.update(day,n=>{if(n.processedInteractions?.includes(interaction.id))return n;const next=changeNight(n,command,actor,this.now());next.processedInteractions=[...(n.processedInteractions||[]),interaction.id].slice(-1000);return next;});
     let syncError;try{await this.synchronize(day);}catch(error){syncError=error;this.onError(error);}
     const text=command.type==='withdraw'?'Disponibilité retirée.':command.type==='freeze'?'Choix des joueurs fermé.':this.status(day,actor.discordId);
     await this.discord.editReply(interaction,{...ephemeral(text+(syncError?'\nSynchronisation en attente : '+syncError.message:'')),embeds:[],components:[]});if(update||action==='squad-submit')this.drafts.delete(day+'|'+actor.discordId);
    }catch(error){this.onError(error);await this.discord.editReply(interaction,{...ephemeral(error.message),embeds:[],components:[]}).catch(()=>{});}
   })};
  }catch(error){return {response:{type:4,data:ephemeral(error.message)}};}
 }
 status(day,id){const n=this.store.get(day),attendance=attendanceLabel(n.signups.find(p=>p.discordId===id)),notice=attendance?' · **['+attendance+']**':'',visible=this.displayPlans.get(day)||n.appliedPlan||n.plan,assigned=visible.assignments.find(a=>a.discordId===id),q=visible.squads.find(q=>q.id===assigned?.squadId);if(assigned)return 'Affectation : **'+clean(q.name)+'** · '+roleLabel(assigned.role)+notice+(n.frozenAt?'\nLes squads sont figées ; les changements se font dans HEXAGONE.':'');const signup=n.signups.find(p=>p.discordId===id);if(!signup)return 'Tu n’es pas inscrit pour cette soirée.';if(signup.late||n.frozenAt)return 'Présence enregistrée après le verrouillage. Rejoins les joueurs ou le staff dans HEXAGONE pour ton affectation.'+notice;const waiting=n.plan.waiting.find(p=>p.discordId===id);return (waiting?.reason==='already-temporary'?'Tu as déjà une escouade dans HEXAGONE. Demande au staff de modifier ton affectation.':'Inscription enregistrée : '+squadTypeLabel(signup.type)+' · '+roleLabel(signup.role)+'. En attente d’être sélectionné par un Squad Leader.')+notice;}
 async managePlayers(action,interaction,actor,day){
  if(!actor.canLead)throw new Error('Le rôle Discord Squad Lead est requis.');
  if(nightPhase(day,this.now())!=='open'||this.store.get(day).frozenAt){
   throw new Error('Le recrutement Discord est fermé. Dans HEXAGONE, ouvre l’escouade du soir depuis « Escouades », puis clique sur « Affecter » à côté d’une place libre. Seul le chef de cette escouade ou un admin peut le faire.');
  }
  await this.synchronize(day);const snapshot=await this.hexagone.snapshot(),night=this.store.get(day),key=day+'|'+actor.discordId,draft=this.recruitment.get(key)||{},view=recruitment(night,snapshot,actor,draft),value=interaction.data?.values?.[0];
  if(action==='players-slot'){if(!view.slots.some(t=>t.id===value))throw new Error('Poste indisponible.');draft.slotId=value;}
  else if(action==='players-candidate'){if(!view.candidates.some(p=>p.discordId===value))throw new Error('Joueur indisponible.');draft.discordId=value;}
  else if(action==='players-prev'||action==='players-next'){draft.page=view.page+(action==='players-next'?1:-1);draft.discordId=null;}
  else if(action==='players-assign'||action==='players-remove'){
   if(action==='players-assign'&&(!view.slots.some(t=>t.id===draft.slotId)||!view.candidates.some(p=>p.discordId===draft.discordId)))throw new Error('Choisis un poste libre et un joueur disponible.');
   if(view.direct){
    const request={day,squadId:view.squad.id,leaderDiscordId:actor.discordId};
    if(action==='players-assign'){
     await this.hexagone.recruitProtected({...request,slotId:draft.slotId,memberDiscordId:draft.discordId});
    }else{
     const removal=view.removals.find(option=>option.value===value)?.member;
     if(!removal)throw new Error('Ce joueur a changé de poste. Actualise la liste.');
     await this.hexagone.recruitProtected({...request,slotId:removal.slotId,removePlayerId:removal.playerId});
    }
   }else{
    await this.store.update(day,n=>changeNight(n,{type:action==='players-assign'?'selectPlayer':'unselectPlayer',squadId:view.squad.id,slotId:action==='players-assign'?draft.slotId:value,discordId:draft.discordId},actor,this.now()));
   }
   draft.slotId=null;draft.discordId=null;await this.synchronize(day);
  }
  this.recruitment.set(key,draft);const fresh=await this.hexagone.snapshot();await this.discord.editReply(interaction,recruitment(this.store.get(day),fresh,actor,draft).payload);
 }
 async eligible(night){const ids=new Set();for(const q of night.squads){let entry=this.roles.get(q.leaderDiscordId);if(!entry||this.now().getTime()-entry.at>30000){try{const member=await this.discord.get('/guilds/'+this.config.guildId+'/members/'+q.leaderDiscordId);entry={canLead:member.roles.includes(this.config.squadLeadRoleId),at:this.now().getTime()};}catch(error){if(error.status!==404)throw error;entry={canLead:false,at:this.now().getTime()};}this.roles.set(q.leaderDiscordId,entry);}if(entry.canLead)ids.add(q.leaderDiscordId);}return ids;}
 async synchronize(day){
  const snapshot=await this.hexagone.snapshot();let night=this.store.get(day);const eligible=await this.eligible(night),links=new Map(snapshot.links.map(l=>[l.discordId,l.playerId])),context={links,eligibleLeaders:eligible,occupiedTemporaryIds:new Set(snapshot.occupiedTemporaryIds),protectedSquadIds:new Set(snapshot.protectedSquadIds)};
  night=await this.store.update(day,n=>{if(snapshot.applied&&snapshot.applied.revision>(n.appliedRevision??-1)){if(snapshot.applied.revision>n.revision)throw new Error('La sauvegarde du bot est plus ancienne que la répartition HEXAGONE. Le staff doit vérifier la reprise.');validatePlan(snapshot.applied.plan);n.appliedPlan=snapshot.applied.plan;n.appliedRevision=snapshot.applied.revision;if(n.frozenAt)n.plan=snapshot.applied.plan;}return reconcileNight(n,context,this.now());});
  if(!night.frozenAt&&nightPhase(day,this.now())==='open'&&night.appliedRevision!==night.revision){const result=await this.hexagone.sync({day,revision:night.revision,plan:night.plan,eligibleLeaderIds:[...eligible]});night=await this.store.update(day,n=>{const acceptedAt=result.appliedAt?new Date(result.appliedAt):this.now();const accepted=acknowledgePlan(n,night.revision,acceptedAt);return reconcileNight(accepted,context,this.now());});}
  if(nightPhase(day,this.now())==='locked'&&!night.operationFinalized){const result=await this.hexagone.finalize(day,night.signups.filter(p=>!p.late).map(({discordId,role})=>({discordId,role})));night=await this.store.update(day,n=>({...n,operationFinalized:true,operation:result.operation}));}
  const display=await this.hexagone.snapshot(),players=new Map(display.players.map(p=>[p.id,p.name])),names=new Map([...display.players.map(p=>['hex:'+p.id,p.name]),...display.links.map(l=>[l.discordId,players.get(l.playerId)])]);this.displayPlans.set(day,display.visiblePlan||night.appliedPlan||night.plan);await this.publisher.refresh({...night,visiblePlan:display.visiblePlan},names);return night;
 }
 tick(){return this.enqueue(async()=>{const day=parisClock(this.now()).day;if(this.config.dailyEnabled)await this.publisher.daily();await this.synchronize(day);});}
}
