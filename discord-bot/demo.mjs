import {createNight,changeNight,reconcileNight} from './roster.mjs';import {hexagoneBatch} from './hexagone-batch.mjs';
const day='2026-12-10',now=new Date('2026-12-10T12:00:00Z');
const ids=['leader','medic','driver'],context={links:new Map(ids.map(id=>[id,'simulation-'+id])),eligibleLeaders:new Set(['leader'])};
let night=createNight(day);
for(const [id,type,role]of [['medic','INFANTERIE','Medic'],['driver','TANK','Driver']])night=changeNight(night,{type:'signup',squadType:type,role},{discordId:id},now);
night=reconcileNight(night,context,now);console.log('Simulation locale : '+night.plan.waiting.length+' joueurs en attente avant la création des squads.');
night=changeNight(night,{type:'createSquad',name:'INFANTERIE',squadType:'INFANTERIE',leaderRole:'Infanterie',roles:['Medic','Medic']},{discordId:'leader',canLead:true},now);
night=reconcileNight(night,context,now);const batch=hexagoneBatch(night,now);
console.log(JSON.stringify({mode:'simulation, aucun accès réseau',squads:batch.squads.map(q=>({name:q.name,players:q.slots.filter(t=>t.playerId).length,free:q.slots.filter(t=>!t.playerId).map(t=>t.role)})),waiting:night.plan.waiting},null,2));
