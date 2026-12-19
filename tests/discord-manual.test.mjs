import test from 'node:test';import assert from 'node:assert/strict';import {createNight,changeNight,reconcileNight} from '../discord-bot/roster.mjs';import {recruitment} from '../discord-bot/recruitment.mjs';
const day='2026-12-12',open=new Date('2026-12-12T12:00:00Z'),actor={discordId:'lead',canLead:true};
function fixture(){let night=changeNight(createNight(day),{type:'createSquad',name:'MANUAL',squadType:'FOB',leaderRole:'Builders',roles:['Medic','Medic']},actor,open);for(let i=0;i<32;i++)night=changeNight(night,{type:'signup',squadType:'INFANTERIE',role:'Infanterie'},{discordId:'p'+i},open);const links=new Map(['lead',...night.signups.filter(p=>p.discordId!=='lead').map(p=>p.discordId)].map(id=>[id,'hex-'+id]));const context={links,eligibleLeaders:new Set(['lead'])};night=reconcileNight(night,context,open);return {night,context,snapshot:{links:[...links].map(([discordId,playerId])=>({discordId,playerId})),players:[...links].map(([id,p])=>({id:p,name:id})),occupiedTemporaryIds:[],protectedSquadIds:[],visiblePlan:night.plan}};}
test('Recruitment paginates all candidates, shows preferences, and permits only the squad owner with the Discord lead role',()=>{
 const f=fixture(),first=recruitment(f.night,f.snapshot,actor),last=recruitment(f.night,f.snapshot,actor,{page:1});assert.equal(first.candidates.length,32);assert.equal(first.payload.components[1].components[0].options.length,25);assert.equal(last.payload.components[1].components[0].options.length,7);assert.throws(()=>recruitment(f.night,f.snapshot,{...actor,canLead:false}),/Squad Lead/);const protectedSnapshot={...f.snapshot,protectedSquadIds:[first.squad.id]};assert.equal(recruitment(f.night,protectedSnapshot,actor).direct,true);assert.throws(()=>recruitment(f.night,{...protectedSnapshot,visiblePlan:{...f.night.plan,assignments:[]}},actor),/chef actuel/);
});
test('Two leaders cannot select the same person or an occupied slot; withdrawing or removing a member requeues without automatic refill',()=>{
 let {night,context}=fixture();const q=night.squads[0],slot=q.slots[1];night=changeNight(night,{type:'selectPlayer',squadId:q.id,slotId:slot.id,discordId:'p0'},actor,open);night=reconcileNight(night,context,open);assert.equal(night.plan.assignments.find(a=>a.discordId==='p0').role,'Medic');assert.throws(()=>changeNight(night,{type:'selectPlayer',squadId:q.id,slotId:q.slots[2].id,discordId:'p0'},actor,open),/disponible/);assert.throws(()=>changeNight(night,{type:'selectPlayer',squadId:q.id,slotId:slot.id,discordId:'p1'},actor,open),/disponible/);
 night=changeNight(night,{type:'unselectPlayer',squadId:q.id,slotId:slot.id},actor,open);night=reconcileNight(night,context,open);assert.equal(night.plan.assignments.length,1);assert.equal(night.plan.waiting.length,32);assert.throws(()=>changeNight(night,{type:'selectPlayer',squadId:q.id,slotId:slot.id,discordId:'p0'},actor,new Date('2026-12-12T19:30:00Z')),/figées/);
});
test('Legacy confirmed app placements are kept on upgrade, but queued unconfirmed automatic placements are discarded',()=>{
 let {night,context}=fixture();const q=night.squads[0],assignment={discordId:'p0',playerId:'hex-p0',squadId:q.id,slotId:q.slots[1].id,role:'Medic',leader:false};night.plan.assignments.push(assignment);night.plan.waiting=night.plan.waiting.filter(w=>w.discordId!=='p0');delete night.selections;assert.equal(reconcileNight(night,context,open).plan.assignments.length,1);night.appliedPlan=structuredClone(night.plan);const upgraded=reconcileNight(night,context,open);assert.ok(upgraded.plan.assignments.some(a=>a.discordId==='p0'));assert.equal(upgraded.selections.length,1);
});

test('Automatic allocation skips a protected squad even when its original leader has no temporary squad',()=>{
 const {night,context}=fixture();
 const squadId=night.squads[0].id;
 const next=reconcileNight(night,{...context,protectedSquadIds:new Set([squadId])},open);
 assert.ok(!next.plan.squads.some(q=>q.id===squadId));
 assert.equal(next.plan.assignments.length,0);
});
