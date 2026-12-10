import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {parseComposition,formatComposition} from '../discord-bot/composition.mjs';
import {dailyMessage,squadModal} from '../discord-bot/messages.mjs';
import {RosterStore} from '../discord-bot/store.mjs';import {Publisher} from '../discord-bot/publisher.mjs';
import {createNight,changeNight,reconcileNight,acknowledgePlan} from '../discord-bot/roster.mjs';
const day='2026-12-10',open=new Date('2026-12-10T12:00:00Z');
async function setup(t){const base=path.resolve(os.tmpdir()),dir=await fs.mkdtemp(path.join(base,'hex-panel-'));t.after(async()=>{assert.ok(dir.startsWith(base+path.sep)&&path.basename(dir).startsWith('hex-panel-'));await fs.rm(dir,{recursive:true,force:true});});const store=new RosterStore(dir);await store.open();return store;}
function populated(){let n=changeNight(createNight(day),{type:'createSquad',name:'FOB',squadType:'FOB',leaderRole:'Builders',roles:parseComposition('Builders 5\nPilote 3')},{discordId:'lead',canLead:true},open);n=reconcileNight(n,{links:new Map([['lead','hex-lead']]),eligibleLeaders:new Set(['lead'])},open);return acknowledgePlan(n,n.revision,open);}

test('Pending players appear first with their requested type and role until their placement is confirmed',()=>{
 let n=populated();n=changeNight(n,{type:'signup',squadType:'INFANTERIE',role:'Recon'},{discordId:'waiting'},open);n=changeNight(n,{type:'signup',squadType:'TANK',role:'Medic'},{discordId:'other'},open);
 const names=new Map([['waiting','Player waiting'],['other','Tank medic'],['lead','FOB chief']]),payload=dailyMessage(n,open,{names}),first=payload.embeds[0].fields[0];assert.equal(first.name,'EN ATTENTE · 2');assert.match(first.value,/\[Breacher\] Player waiting · INFANTERIE/);assert.match(first.value,/Tank medic · TANK/);assert.ok(!first.value.includes('FOB chief'));assert.match(payload.embeds[0].fields[1].name,/FOB/);assert.deepEqual(payload.allowed_mentions.parse,[]);
 n.plan={...n.plan,waiting:[]};assert.match(dailyMessage(n,open,{names}).embeds[0].fields[0].value,/Player waiting/);
});
test('Earlier signups automatically fill newly created and enlarged squads without moving compatible players',()=>{
 let n=createNight(day);const ids=['medic','breacher','builder','tank','fob-lead','inf-lead'],context={links:new Map(ids.map(id=>[id,'hex-'+id])),eligibleLeaders:new Set(['fob-lead','inf-lead'])},act=(action,id)=>n=changeNight(n,action,{discordId:id,canLead:true},open),sync=()=>{n=reconcileNight(n,context,open);n=acknowledgePlan(n,n.revision,open);};
 for(const [id,type,role]of [['medic','INFANTERIE','Medic'],['breacher','INFANTERIE','Recon'],['builder','INFANTERIE','Builders'],['tank','TANK','Medic']])act({type:'signup',squadType:type,role},id);sync();assert.equal(n.appliedPlan.waiting.length,4);
 act({type:'createSquad',name:'FOB',squadType:'FOB',leaderRole:'Builders',roles:['Medic']},'fob-lead');sync();assert.equal(n.appliedPlan.waiting.length,4);
 act({type:'createSquad',name:'INF',squadType:'INFANTERIE',leaderRole:'Infanterie',roles:parseComposition('Medic 1\nBreacher 1')},'inf-lead');sync();const assigned=n.appliedPlan.assignments.filter(a=>['medic','breacher'].includes(a.discordId));assert.equal(assigned.length,2);const q=n.squads.find(q=>q.leaderDiscordId==='inf-lead');assert.ok(assigned.every(a=>a.squadId===q.id));
 act({type:'editSquad',squadId:q.id,name:q.name,squadType:q.type,leaderRole:'Infanterie',roles:parseComposition('Medic 1\nBreacher 1\nBuilders 1')},'inf-lead');sync();for(const a of assigned)assert.deepEqual(n.appliedPlan.assignments.find(p=>p.discordId===a.discordId),a);assert.equal(n.appliedPlan.assignments.find(a=>a.discordId==='builder').squadId,q.id);assert.deepEqual(n.appliedPlan.waiting.map(w=>w.discordId),['tank']);assert.equal(dailyMessage(n,open).embeds[0].fields[0].name,'EN ATTENTE · 1');
});
test('A long waiting list remains complete across panel pages and never enables personal pings',()=>{
 const n=createNight(day);n.signups=Array.from({length:160},(_,i)=>({discordId:String(100000000000000000n+BigInt(i)),type:'INFANTERIE',role:'Recon',joinedAt:open.toISOString(),late:false}));let count=0;
 for(let page=0;page<50;page++){n.displayPage=page;const p=dailyMessage(n,open),e=p.embeds[0];let size=e.title.length+e.description.length+e.footer.text.length;for(const f of e.fields){assert.ok(f.value.length<=1024);size+=f.name.length+f.value.length;count+=(f.value.match(/<@/g)||[]).length;}assert.ok(size<=6000);assert.deepEqual(p.allowed_mentions.users,[]);if(!p.components[1]||p.components[1].components[1].disabled)break;}assert.equal(count,160);
});

test('Bulk composition counts are additional to the chief and use the current role labels',()=>{
 const roles=parseComposition('- Builders 5\n- Pilote 3');assert.equal(roles.length,8);assert.equal(roles.filter(r=>r==='Builders').length,5);assert.equal(formatComposition(roles),'Builders 5\nPilote 3');
 assert.deepEqual(parseComposition('Recon 2\nBreacher 1\nEntry Frag 1'),['Sniper','Sniper','Recon','Infanterie']);assert.deepEqual(parseComposition('builder 1\nBuilders 1'),['Builders','Builders']);assert.deepEqual(parseComposition(''),[]);
 for(const value of ['Medic 0','Medic -1','Medic 1.5','Inconnu 2','Medic 16','Medic 10\nBuilders 6'])assert.throws(()=>parseComposition(value));assert.equal(parseComposition('Medic 15').length,15);
});
test('The squad form pre-fills quantities and keeps the chief separate',()=>{
 const n=populated(),q=n.squads[0],form=squadModal(day,{id:q.id,name:q.name,type:q.type,leaderRole:q.slots[0].role,roles:q.slots.slice(1).map(s=>s.role)});
 assert.equal(form.components.length,4);assert.match(form.components[3].label,/plus du chef/);assert.equal(form.components[3].component.value,'Builders 5\nPilote 3');assert.equal(form.components[1].component.options.find(o=>o.default).value,'FOB');assert.equal(form.components[2].component.options.find(o=>o.default).value,'Builders');
});
test('One panel lists occupied and empty slots vertically and uses only trusted role emojis',()=>{
 const n=populated(),payload=dailyMessage(n,open,{names:new Map([['lead','Syntetikk']]),emojis:{Builders:'<:hex_builders:123456789012345678>'}}),fields=payload.embeds[0].fields;
 assert.equal(fields.length,2);assert.equal(fields[0].name,'EN ATTENTE · 0');const lines=fields[1].value.split('\n');assert.equal(lines.length,10);assert.match(lines[1],/\[CHEF\].*<:hex_builders:.*Syntetikk/);assert.equal(lines.filter(l=>l.includes('Place disponible')).length,8);assert.equal(fields[0].inline,false);assert.ok(!payload.embeds[0].description.includes('Réglages'));assert.deepEqual(payload.allowed_mentions.parse,[]);
 assert.deepEqual(dailyMessage(n,open,{notify:true}).allowed_mentions,{parse:['everyone'],users:[],roles:[],replied_user:false});assert.equal(payload.content,'@everyone');
});
test('Large panels stay within Discord limits and pagination never drops a slot',()=>{
 const n=createNight(day);n.appliedPlan={squads:[],assignments:[],waiting:[]};for(let q=0;q<35;q++)n.appliedPlan.squads.push({id:'s'+q,name:'Squad '+q,slots:Array.from({length:16},(_,i)=>({id:q+'-'+i,role:'Builders'}))});let slots=0,pages=0;
 for(let page=0;page<100;page++){n.displayPage=page;const payload=dailyMessage(n,open,{emojis:{Builders:'<:hex_builders:123456789012345678>'}}),embed=payload.embeds[0];assert.ok(embed.fields.length<=25);let size=embed.title.length+embed.description.length+embed.footer.text.length;for(const f of embed.fields){assert.ok(f.value.length<=1024&&f.name.length<=256);size+=f.name.length+f.value.length;slots+=(f.value.match(/Place disponible/g)||[]).length;}assert.ok(size<=6000);pages++;if(payload.components[1].components[1].disabled)break;}
 assert.equal(slots,35*16);assert.ok(pages>1&&pages<100);
});
test('Daily publication pings once, while refreshes and restart recovery remain silent',async t=>{
 const store=await setup(t);await store.update(day,()=>populated());const sent=[],patched=[],discord={post:async(route,payload)=>{sent.push(payload);return {id:'daily'};},patch:async(route,payload)=>patched.push(payload)},config={channelId:'channel'},publisher=new Publisher(discord,store,config,{now:()=>open});
 await publisher.daily();await publisher.refresh(store.get(day),new Map([['lead','Leader']]));await publisher.refresh(store.get(day),new Map([['lead','Leader']]));const restarted=new RosterStore(path.dirname(store.file));await restarted.open();await new Publisher(discord,restarted,config,{now:()=>open}).daily();assert.equal(sent.length,1);assert.deepEqual(sent[0].allowed_mentions.parse,['everyone']);assert.equal(patched.length,1);assert.deepEqual(patched[0].allowed_mentions.parse,[]);assert.equal(patched[0].embeds[0].fields.length,2);
});
test('Legacy squad cards are archived and removed only after the combined panel is confirmed',async t=>{
 const store=await setup(t),n=populated(),id=n.squads[0].id;n.publication={status:'sent',messageId:'daily'};n.squadMessages={[id]:{messageId:'old',status:'sent'}};await store.update(day,()=>n);let panelUpdated=false,deleted=false;
 const message={id:'old',author:{id:'bot'},embeds:[{footer:{text:'HEXAGONE · '+day+' · squad '+id}}]},discord={patch:async()=>{panelUpdated=true;},get:async route=>route==='/users/@me'?{id:'bot'}:message,request:async(method,route)=>{assert.equal(method,'DELETE');assert.ok(panelUpdated);assert.deepEqual(store.get(day).archivedSquadMessages[id],message);deleted=true;}};
 const p=new Publisher(discord,store,{channelId:'channel'},{now:()=>open});await p.refresh(store.get(day),new Map());assert.equal(deleted,true);assert.equal(store.get(day).squadMessages[id].migrated,true);deleted=false;await p.refresh(store.get(day),new Map());assert.equal(deleted,false);
});
