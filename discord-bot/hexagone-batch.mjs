import {APP_SQUAD_TYPES,validatePlan} from './roster.mjs';import {canSynchronize} from './schedule.mjs';
// Request preparation only. A future scoped HEXAGONE endpoint must independently
// enforce the cutoff, verified account links and ownership in its transaction.
export function hexagoneBatch(night,now=new Date()){
 if(night.frozenAt||!canSynchronize(night.day,now))throw new Error('La synchronisation HEXAGONE est fermée.');
 const plan=validatePlan(night.plan),assignments=new Map(plan.assignments.map(a=>[a.slotId,a]));
 return {source:'discord-night',day:night.day,revision:night.revision,squads:plan.squads.map(q=>{const type=APP_SQUAD_TYPES[q.type],leader=plan.assignments.find(a=>a.squadId===q.id&&a.leader);return {id:q.id,name:q.name,formation:'temporary',type:type.kind,icon:type.icon,mood:'Tactique',leaderId:leader.playerId,deputyId:null,deputyIds:[],createdBy:leader.playerId,slots:q.slots.map(slot=>({id:slot.id,role:slot.role,playerId:assignments.get(slot.id)?.playerId||null}))};})};
}
