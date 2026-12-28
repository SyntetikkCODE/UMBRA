import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {planningCalendar} from '../src/planning-dates.mjs';
import links from '../src/planning-link.cjs';
import {startApi} from '../server/api.mjs';
import {WeeklyPlanning} from '../discord-bot/planning.mjs';
import {RosterStore} from '../discord-bot/store.mjs';
import {serveInteractions} from '../discord-bot/http.mjs';

const now=()=>new Date('2027-03-28T12:01:00Z');
const week='2027-03-29',role='123456789012345679',member='123456789012345680',outside='123456789012345681';
const secret='b'.repeat(64);

test('Planning rolls into next week at 14:00 on both summer and winter Sundays',()=>{
 assert.equal(planningCalendar(new Date('2027-03-28T11:59:59Z')).reminder,false);
 assert.equal(planningCalendar(now()).defaultWeek,week);
 assert.equal(planningCalendar(new Date('2026-12-27T12:59:59Z')).reminder,false);
 assert.equal(planningCalendar(new Date('2026-12-27T13:00:00Z')).defaultWeek,'2026-12-28');
 assert.equal(planningCalendar(new Date('2027-03-29T00:00:00Z')).reminder,false);
 assert.deepEqual(links.planningLink('hexagone://planning?week='+week),{week});
 for(const url of ['hexagone://unrelated','hexagone://planning?week=2027-03-28','hexagone://planning?week=2027-02-31','hexagone://planning?room=abc','hexagone://planning@other'])assert.equal(links.planningLink(url),null);
});

test('The Sunday bot reminder pings only the Tryhard role and survives a restart or an uncertain send',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'hex-planning-bot-'));
 t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const store=new RosterStore(dir);
 await store.open();
 const sent=[];
 const discord={
  get:async route=>route.endsWith('/roles')?[{id:role,name:'〉ᴛʀʏʜᴀʀᴅ'}]:sent,
  post:async(_route,payload)=>{sent.push({id:'123456789012345682',author:{id:'bot'},...payload});throw Error('Discord timed out after publishing');}
 };
 let clock=new Date('2027-03-28T11:59:59Z');
 const dependencies={discord,publisher:{identity:async()=>'bot'},config:{guildId:'guild',channelId:'channel'},now:()=>clock};
 const bot=new WeeklyPlanning({store,...dependencies});
 await bot.tick();
 assert.equal(sent.length,0);
 clock=now();
 await assert.rejects(bot.tick(),/timed out/);
 const restartedStore=new RosterStore(dir);
 await restartedStore.open();
 const restarted=new WeeklyPlanning({store:restartedStore,...dependencies});
 await Promise.all([restarted.tick(),restarted.tick()]);
 await restarted.tick();
 assert.equal(sent.length,1);
 assert.deepEqual(sent[0].allowed_mentions,{parse:[],roles:[role]});
 assert.equal(sent[0].components[0].components[0].url,'https://hexagone.lotus-order.fr/bot/planning/?week='+week);
 assert.equal(restartedStore.get('2027-03-28').planningMessageId,sent[0].id);
});

test('Planning accepts only linked Tryhard responses, exposes results to staff and persists independently from squads',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'hex-planning-api-'));
 const bot=await serveInteractions({port:0,integrationSecret:secret,planning:{eligible:async id=>id===member}});
 const config={dataDir:dir,port:0,joinCode:'planning-test',apiKey:'testing',apiSecret:'a'.repeat(64),
  livekitUrl:'http://127.0.0.1:65530',publicVoiceUrl:'ws://127.0.0.1:65530',planningClock:now,
  discord:{secret,planningBotPort:bot.port}};
 let api=await startApi(config);
 t.after(async()=>{await api?.close();await bot.close();await fs.rm(dir,{recursive:true,force:true});});
 const request=async(route,token,body)=>{
  const res=await fetch('http://127.0.0.1:'+api.port+'/'+route,{method:body===undefined?'GET':'POST',
   headers:{Authorization:'Bearer '+(token||''),'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
  return {status:res.status,data:await res.json()};
 };
 const signup=async name=>(await request('auth/register',null,{name,password:'planning-password',joinCode:'planning-test'})).data;
 const staff=await signup('Staff'),allowed=await signup('Tryhard'),denied=await signup('Occasionnel');
 for(const [user,discordId]of [[allowed,member],[denied,outside]]){
  const {code}=await api.discord.startLink(user.state.currentUserId);
  await api.discord.claimLink({discordId,code});
 }
 assert.equal((await request('planning')).status,401);
 const data=(await request('planning',allowed.token)).data;
 assert.equal(data.canRespond,true);
 assert.equal(data.week,week);
 assert.equal(data.days.length,7);
 const answer={week,day:week,status:'available'};
 assert.equal((await request('planning',denied.token,answer)).status,403);
 assert.equal((await request('planning',staff.token,answer)).status,403);
 assert.equal((await request('planning',allowed.token,{...answer,day:'2027-04-05'})).status,400);
 assert.equal((await request('planning',allowed.token,{...answer,status:'unknown'})).status,400);
 await Promise.all([request('planning',allowed.token,answer),request('planning',allowed.token,{...answer,day:'2027-03-30',status:'maybe'})]);
 assert.deepEqual((await request('planning',staff.token)).data.rows,[{id:allowed.state.currentUserId,name:'Tryhard',answers:{[week]:'available','2027-03-30':'maybe'}}]);
 assert.equal((await request('planning',denied.token)).data.rows,undefined);
 assert.equal((await request('planning',allowed.token,{...answer,status:null})).status,200);
 const bridge=await fetch('http://127.0.0.1:'+bot.port+'/bot/planning/?week='+week);
 assert.match(await bridge.text(),/hexagone:\/\/planning\?week=2027-03-29/);
 assert.equal((await fetch('http://127.0.0.1:'+bot.port+'/internal/planning-role?member='+member)).status,403);
 await api.close();
 api=null;
 api=await startApi(config);
 const {data:session}=await request('auth/login',null,{name:'Tryhard',password:'planning-password'});
 assert.deepEqual((await request('planning',session.token)).data.answers,{'2027-03-30':'maybe'});
 await api.discord.unlink(allowed.state.currentUserId);
 assert.equal((await request('planning',session.token,answer)).status,403);
});
