import {PLANNING_STATUSES,planningCalendar,shiftDay} from '../src/planning-dates.mjs';

const error=(status,message)=>Object.assign(new Error(message),{status});

export class Planning {
 constructor(accounts,discord,{now=()=>new Date(),isTryhard}={}){
  Object.assign(this,{accounts,discord,now,isTryhard});
 }

 async access(id){
  const link=this.discord.status(id).discordId;
  let canRespond=false,roleUnavailable=false;
  if(link&&this.isTryhard){
   try{canRespond=await this.isTryhard(link)===true;}
   catch{roleUnavailable=true;}
  }
  // An account can be unlinked while Discord is answering.
  if(this.discord.status(id).discordId!==link)throw error(409,'Le compte Discord a changé. Actualise le planning.');
  const member=this.accounts.session(id).state.players.find(p=>p.id===id);
  const staff=!!(member.admin||member.commander);
  return {canView:staff||canRespond,canRespond,linked:!!link,roleUnavailable};
 }

 snapshot(id,week,access,calendar){
  const players=this.accounts.db.state.players;
  const saved=this.accounts.db.planning?.[week]||{};
  const days=Array.from({length:7},(_,i)=>shiftDay(week,i));
  const rows=access.canView?players.filter(p=>saved[p.id]).map(p=>({id:p.id,name:p.name,answers:saved[p.id]}))
   .sort((a,b)=>a.name.localeCompare(b.name,'fr',{numeric:true})):undefined;
  return {...access,week,weeks:[calendar.current,calendar.next],today:calendar.today,days,answers:saved[id]||{},rows};
 }

 async read(id,requested){
  const access=await this.access(id),calendar=planningCalendar(this.now());
  const week=[calendar.current,calendar.next].includes(requested)?requested:calendar.defaultWeek;
  return this.snapshot(id,week,access,calendar);
 }

 async write(id,{week,day,status}={}){
  if(status!==null&&!PLANNING_STATUSES.includes(status))throw error(400,'Disponibilité invalide.');
  const eligibilityLink=this.discord.status(id).discordId;
  const access=await this.access(id);
  if(!access.canRespond)throw error(access.roleUnavailable?503:403,access.roleUnavailable?'Vérification du rôle Tryhard indisponible.':'Le rôle Discord Tryhard et un compte lié sont requis.');
  return this.accounts.serialized(async()=>{
   if(this.discord.status(id).discordId!==eligibilityLink)throw error(409,'Le compte Discord a changé. Actualise le planning.');
   const calendar=planningCalendar(this.now());
   if(![calendar.current,calendar.next].includes(week)||typeof day!=='string'||!Array.from({length:7},(_,i)=>shiftDay(week,i)).includes(day))throw error(400,'Jour hors planning.');
   const db=structuredClone(this.accounts.db);
   db.planning||={};
   db.planning[week]||={};
   const answers=db.planning[week][id]||={};
   if(status===null)delete answers[day];else answers[day]=status;
   if(!Object.keys(answers).length)delete db.planning[week][id];
   for(const key of Object.keys(db.planning))if(key<shiftDay(calendar.current,-56))delete db.planning[key];
   await this.accounts.commit(db);
   return this.snapshot(id,week,access,calendar);
  });
 }
}
