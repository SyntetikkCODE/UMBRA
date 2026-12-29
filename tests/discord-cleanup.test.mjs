import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {Accounts} from '../src/accounts.mjs';import {DiscordIntegration} from '../server/discord-integration.mjs';import {RosterStore} from '../discord-bot/store.mjs';import {publishDaily} from '../discord-bot/daily.mjs';import {startApi} from '../server/api.mjs';import {HexagoneClient} from '../discord-bot/clients.mjs';
const day='2026-12-13',clock=new Date('2026-12-13T09:00:00Z');
async function setup(t){const base=path.resolve(os.tmpdir()),dir=await fs.mkdtemp(path.join(base,'hex-daily-reset-'));t.after(async()=>{assert.ok(dir.startsWith(base+path.sep)&&path.basename(dir).startsWith('hex-daily-reset-'));await fs.rm(dir,{recursive:true,force:true});});const accounts=new Accounts(dir);await accounts.open();const id=(await accounts.register({name:'CleanupAdmin',password:'test-password'})).state.currentUserId;return {dir,accounts,id};}
const create=(s,name,formation='temporary')=>s.accounts.action({type:'create',name,formation,join:false,role:'Medic',roles:['Infanterie'],kind:'Infanterie',mood:'Tactique'},s.id);
test('Daily reset deletes all previous squads including former fixed squads, preserves current-evening squads and archives removed state',async t=>{
 const s=await setup(t);await create(s,'FIXE','fixed');await create(s,'MANUELLE');await create(s,'BOT HIER');await create(s,'BOT AUJOURD’HUI');const [fixed,manual,old,today]=s.accounts.db.state.squads;await s.accounts.action({type:'assign',squadId:fixed.id,slotId:fixed.slots[0].id,playerId:s.id},s.id);await s.accounts.action({type:'operationCreate',name:'ANCIENNE OP',kind:'Match',server:'',description:'',startsAt:'',squadIds:[manual.id,old.id,fixed.id]},s.id);
 s.accounts.db.discordIntegration={version:1,links:[],codes:[],nights:{'2026-12-12':{squadIds:[old.id],fingerprints:{}},[day]:{squadIds:[today.id],fingerprints:{}}}};await s.accounts.commit(s.accounts.db);
 const operationId=s.accounts.db.state.operations[0].id;
 await s.accounts.action({type:'linkSquadVoice',squadId:manual.id,targetSquadId:old.id,operationId},s.id);
 s.accounts.db.state.squads[0].formation='fixed';await s.accounts.commit(s.accounts.db);
 const accounts=new Accounts(s.dir);await accounts.open();s.accounts=accounts;
 const before=structuredClone(accounts.db),api=new DiscordIntegration(accounts,{now:()=>clock}),result=await api.resetDay({day});assert.equal(result.removed,3);assert.deepEqual(accounts.db.state.squads.map(q=>q.id),[today.id]);assert.deepEqual(accounts.db.state.operations[0].squadIds,[]);assert.deepEqual(s.accounts.db.accounts,before.accounts);assert.deepEqual(s.accounts.db.state.players,before.state.players);assert.equal(s.accounts.db.discordIntegration.dailyResets[day].squads.length,3);
 assert.equal(accounts.db.state.operations[0].voiceLinks,undefined);
 await create(s,'APRÈS LE MESSAGE');const after=structuredClone(s.accounts.db);assert.equal((await api.resetDay({day})).changed,false);assert.deepEqual(s.accounts.db,after);const reopened=new Accounts(s.dir);await reopened.open();assert.equal((await new DiscordIntegration(reopened,{now:()=>clock}).resetDay({day})).changed,false);
});
test('Daily reset archives a past bot operation even if its squads are gone, and preserves staff and current operations',async t=>{
 const s=await setup(t),yesterday='2026-12-12',discordId='100000000000000001';
 let now=new Date('2026-12-12T19:30:00Z');
 const integration=new DiscordIntegration(s.accounts,{now:()=>now});
 const {code}=await integration.startLink(s.id);await integration.claimLink({discordId,code});
 const {operation}=await integration.finalize({day:yesterday,signups:[{discordId,role:'Medic'}]});
 const squad=s.accounts.db.state.squads[0];
 await s.accounts.action({type:'delete',squadId:squad.id},s.id);
 const previous=structuredClone(s.accounts.db.state.operations.find(o=>o.id===operation.id));
 const draft={type:'operationCreate',kind:'Match',description:'',server:'',squadIds:[]};
 await s.accounts.action({...draft,name:operation.name,startsAt:operation.startsAt},s.id);
 await s.accounts.action({...draft,name:'CE SOIR',startsAt:day+'T21:00'},s.id);
 const preserved=s.accounts.db.state.operations.filter(o=>o.id!==operation.id);
 s.accounts.db.discordIntegration.nights[day]={squadIds:[],fingerprints:{},operationId:preserved.at(-1).id};
 await s.accounts.commit(s.accounts.db);

 now=clock;
 const result=await integration.resetDay({day});
 assert.equal(result.removed,0);
 assert.equal(result.removedOperations,1);
 assert.deepEqual(s.accounts.db.state.operations,preserved);
 assert.deepEqual(s.accounts.db.discordIntegration.dailyResets[day].operations,[previous]);
 const reopened=new Accounts(s.dir);await reopened.open();
 assert.equal((await new DiscordIntegration(reopened,{now:()=>clock}).resetDay({day})).removedOperations,0);
 assert.deepEqual(reopened.db.state.operations,preserved);
});
test('Reset obeys Paris time and rechecks the day inside the serialized transaction',async t=>{
 const s=await setup(t);await create(s,'À GARDER');const before=structuredClone(s.accounts.db);for(const now of [new Date('2026-12-13T08:59:59Z'),new Date('2026-12-13T19:30:00Z'),new Date('2026-12-14T09:00:00Z')])await assert.rejects(new DiscordIntegration(s.accounts,{now:()=>now}).resetDay({day}),/10 h/);assert.deepEqual(s.accounts.db,before);
});
test('Cleanup runs before posting, failure does not mark a message sent, retry/restart cannot delete newly created squads',async t=>{
 const s=await setup(t);await create(s,'HIER');const integration=new DiscordIntegration(s.accounts,{now:()=>clock}),store=new RosterStore(path.join(s.dir,'bot'));await store.open();let fail=true,posts=0,resets=0;
 const adapters={beforePublish:async d=>{resets++;if(fail)throw Error('API unavailable');await integration.resetDay({day:d});},publish:async()=>{posts++;assert.equal(s.accounts.db.state.squads.length,0);return 'daily-id';},findExisting:async()=>null};
 await assert.rejects(publishDaily(store,adapters,clock),/unavailable/);assert.equal(posts,0);assert.equal(store.get(day).publication,undefined);fail=false;assert.equal((await publishDaily(store,adapters,clock)).status,'sent');await create(s,'CE SOIR');const restarted=new RosterStore(path.join(s.dir,'bot'));await restarted.open();assert.equal((await publishDaily(restarted,adapters,clock)).status,'already-sent');assert.equal(s.accounts.db.state.squads.length,1);assert.equal(posts,1);assert.equal(resets,2);
});
test('An already-sent or recovered daily message never triggers a retrospective cleanup',async t=>{
 const s=await setup(t),store=new RosterStore(path.join(s.dir,'bot'));await store.open();await store.update(day,n=>({...n,publication:{status:'uncertain'}}));let resets=0;assert.equal((await publishDaily(store,{beforePublish:async()=>resets++,publish:async()=>{throw Error('Do not repost');},findExisting:async()=> 'existing'},clock)).status,'recovered');assert.equal(resets,0);
});
test('Cleanup endpoint is local-bot-only and removes squad state through the existing notification/reconciliation path',async t=>{
 const s=await setup(t),secret='f'.repeat(64),api=await startApi({dataDir:s.dir,port:0,joinCode:'test',apiKey:'test',apiSecret:'a'.repeat(64),livekitUrl:'http://127.0.0.1:65530',publicVoiceUrl:'ws://127.0.0.1:65530',discord:{secret},discordClock:()=>clock});t.after(()=>api.close());await api.accounts.action({type:'create',name:'OLD',join:false,role:'Medic',roles:[],kind:'Infanterie',mood:'Tactique'},s.id);const base='http://127.0.0.1:'+api.port,client=new HexagoneClient(base,secret);const ordinary=await api.issue(s.id);assert.equal((await fetch(base+'/integrations/discord/bot/daily-reset',{method:'POST',headers:{Authorization:'Bearer '+ordinary.token,'Content-Type':'application/json'},body:JSON.stringify({day})})).status,403);assert.equal((await client.resetDay(day)).removed,1);assert.equal(api.accounts.db.state.squads.length,0);
});
