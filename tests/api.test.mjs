import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import http from 'node:http';
import {once} from 'node:events';
import WebSocket from 'ws';
import {startApi} from '../server/api.mjs';
test('API partagée : identité explicite et aucun périphérique audio d’un autre PC dans le snapshot',async()=>{
 const root=path.resolve(import.meta.dirname,'../artifacts');await fs.mkdir(root,{recursive:true});const dir=await fs.mkdtemp(path.join(root,'api-test-'));
 const api=await startApi({dataDir:dir,port:0,apiKey:'test',apiSecret:'0'.repeat(64),livekitUrl:'http://127.0.0.1:65530',publicVoiceUrl:'ws://127.0.0.1:65530',joinCode:'test-code'});
 try{
  const user=await api.accounts.register({name:'Player',password:'password-123'});api.accounts.db.state.settings.mic='device-of-another-PC';
  const session=await api.issue(user.state.currentUserId);const response=await fetch('http://127.0.0.1:'+api.port+'/state',{headers:{Authorization:'Bearer '+session.token}});const data=await response.json();
  assert.equal(data.state.settings.mic,'');assert.equal(data.state.currentUserId,user.state.currentUserId);assert.ok(!JSON.stringify(data).includes('hash'));assert.ok(!JSON.stringify(data).includes('device-of-another-PC'));
  const denied=await fetch('http://127.0.0.1:'+api.port+'/state');assert.equal(denied.status,401);
 }finally{await api.close();}
});
test('Media grants allow camera and screen only in the authorized primary room, never leader or broadcast networks',async()=>{
 const dir=await fs.mkdtemp(path.resolve(import.meta.dirname,'../artifacts/media-grants-'));
 const api=await startApi({dataDir:dir,port:0,apiKey:'test',apiSecret:'0'.repeat(64),livekitUrl:'http://127.0.0.1:65530',publicVoiceUrl:'ws://127.0.0.1:65530',joinCode:'test-code'});
 try{const result=await api.accounts.register({name:'MediaGrantTest',password:'test-password'}),id=result.state.currentUserId;await api.accounts.action({type:'create',name:'Test',kind:'Infanterie',mood:'Tactique',role:'Medic',roles:[]},id);await api.accounts.action({type:'rights',playerId:id,admin:true,commander:true},id);await api.accounts.action({type:'operationCreate',name:'Media Operation',kind:'Match',server:'',description:'',startsAt:''},id);const session=await api.issue(id),response=await fetch('http://127.0.0.1:'+api.port+'/voice/plan',{headers:{Authorization:'Bearer '+session.token}}),plan=await response.json();assert.equal(response.status,200);assert.equal(plan.channels.length,4);for(const c of plan.channels){const jwt=JSON.parse(Buffer.from(c.token.split('.')[1],'base64url'));assert.equal(jwt.video.room,c.room);assert.deepEqual(jwt.video.canPublishSources,c.kind==='primary'?['microphone','camera','screen_share','screen_share_audio']:['microphone']);}}
 finally{await api.close();}
});

test('voice destination API: members can enter lobby and return home, only admins can visit other squads',async()=>{
 const dir=await fs.mkdtemp(path.resolve(import.meta.dirname,'../artifacts/click-voice-'));
 const api=await startApi({dataDir:dir,port:0,apiKey:'test',apiSecret:'0'.repeat(64),livekitUrl:'http://127.0.0.1:65530',publicVoiceUrl:'ws://127.0.0.1:65530',joinCode:'test-code'});
 try{
  const admin=(await api.accounts.register({name:'ClickAdmin',password:'test-password'})).state.currentUserId,member=(await api.accounts.register({name:'ClickMember',password:'test-password'})).state.currentUserId,other=(await api.accounts.register({name:'ClickOther',password:'test-password'})).state.currentUserId;
  const tokens=new Map();for(const id of [admin,member,other])tokens.set(id,(await api.issue(id)).token);
  const request=async(id,route,body)=>{const r=await fetch('http://127.0.0.1:'+api.port+'/'+route,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+tokens.get(id),'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});return {status:r.status,data:await r.json()};};
  const create=await request(member,'action',{type:'create',name:'CLICK',role:'Medic',roles:[],kind:'Infanterie',mood:'Tactique'}),q=create.data.state.squads[0],own=(await request(member,'voice/plan')).data.channels[0];
  assert.equal((await request(other,'voice/visit',{squadId:q.id})).status,400);
  assert.equal((await request(member,'voice/visit',{squadId:'lobby'})).status,200);
  const lobby=(await request(member,'voice/plan')).data.channels[0];assert.equal(lobby.label,'Accueil');assert.equal(lobby.room,(await request(other,'voice/plan')).data.channels[0].room);
  assert.equal((await request(member,'voice/visit',{squadId:null})).status,200);assert.equal((await request(member,'voice/plan')).data.channels[0].room,own.room);
  assert.equal((await request(admin,'voice/visit',{squadId:q.id})).status,200);assert.equal((await request(admin,'voice/plan')).data.channels[0].room,own.room);
  await request(member,'voice/visit',{squadId:'lobby'});const op=(await request(member,'action',{type:'operationCreate',name:'CLICK BRIEF',kind:'Match',server:'',description:'',startsAt:''})).data.state.operations[0];assert.equal((await request(member,'action',{type:'briefingJoin',operationId:op.id,squadId:q.id})).status,200);assert.match((await request(member,'voice/plan')).data.channels[0].label,/Briefing/);
  await request(other,'voice/visit',{squadId:'lobby'});assert.equal((await request(other,'action',{type:'create',name:'OTHER',role:'Recon',roles:[],kind:'Infanterie',mood:'Tactique'})).status,200);assert.equal((await request(other,'voice/plan')).data.channels[0].label,'OTHER');
  const state=api.accounts.db.state;assert.equal(state.squads.find(t=>t.id===q.id).slots[0].playerId,member);
 }finally{await api.close();}
});

test('A briefing change publishes the new routing while LiveKit is still removing old participants',async()=>{
 const dir=await fs.mkdtemp(path.resolve(import.meta.dirname,'../artifacts/briefing-routing-'));
 const removals=[];
 let hold=false,listCalls=0,participantLists=0,listedRooms=[];
 const livekit=http.createServer(async(req,res)=>{
  const body=await Array.fromAsync(req);
  const reply=(value={})=>{res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(value));};
  if(req.url.endsWith('/ListRooms')){listCalls++;return reply({rooms:listedRooms});}
  if(req.url.endsWith('/ListParticipants')){participantLists++;return reply({participants:[]});}
  if(req.url.endsWith('/RemoveParticipant')&&hold){removals.push({...JSON.parse(Buffer.concat(body)),release:reply});return;}
  reply();
 });
 livekit.listen(0,'127.0.0.1');await once(livekit,'listening');
 const api=await startApi({dataDir:dir,port:0,joinCode:'test-code',apiKey:'test',apiSecret:'0'.repeat(64),livekitUrl:'http://127.0.0.1:'+livekit.address().port});
 const tokens=new Map(),events=[];
 let ws,action;
 try{
  const add=async name=>{const user=await api.accounts.register({name,password:'test-password',joinCode:'test-code'}),id=user.state.currentUserId;tokens.set(id,(await api.issue(id)).token);return id;};
  const leader=await add('BriefingLeader'),peer=await add('BriefingMember'),other=await add('BriefingOther');
  const base='http://127.0.0.1:'+api.port;
  const request=async(id,route,body)=>{
   const response=await fetch(base+'/'+route,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+tokens.get(id),'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(4500)});
   const data=await response.json();assert.equal(response.status,200,JSON.stringify(data));return data;
  };
  const create=(id,name,roles)=>request(id,'action',{type:'create',name,role:'Medic',roles,kind:'Infanterie',mood:'Tactique'});
  const first=(await create(leader,'ALPHA',['Medic'])).state.squads[0];
  await request(peer,'action',{type:'join',squadId:first.id,slotId:first.slots[1].id});
  const second=(await create(other,'BRAVO',[])).state.squads.find(q=>q.leaderId===other);
  const op=(await request(leader,'action',{type:'operationCreate',name:'Test',kind:'Match',description:'',server:'',startsAt:'',squadIds:[first.id,second.id]})).state.operations[0];
  const plan=async id=>(await request(id,'voice/plan')).channels[0];
  const old=await plan(peer),independent=await plan(other);
  await plan(leader);
  ws=new WebSocket(base.replace('http','ws')+'/events?presence=1',{headers:{Authorization:'Bearer '+tokens.get(peer)}});
  ws.on('message',raw=>events.push(JSON.parse(raw)));await once(ws,'open');
  const until=async predicate=>{
   const deadline=Date.now()+2000;
   while(!predicate()&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,15));
   assert.ok(predicate());
  };
  hold=true;
  action=request(leader,'action',{type:'briefingJoin',squadId:first.id,operationId:op.id});
  await until(()=>removals.length===2&&events.some(e=>e.type==='briefings'&&e.operations[0]?.briefingSquadIds.includes(first.id)&&!e.state));
  assert.ok(removals.every(r=>r.room===old.room));
  const briefing=await plan(peer);
  assert.equal(briefing.operationId,op.id);
  assert.notEqual(briefing.room,old.room);
  assert.equal((await plan(other)).room,independent.room);
  hold=false;
  for(const entry of removals.splice(0))entry.release();
  await action;

  await request(other,'action',{type:'briefingJoin',squadId:second.id,operationId:op.id});
  assert.equal((await plan(other)).room,briefing.room);
  await request(leader,'action',{type:'briefingLeave',squadId:first.id,operationId:op.id});
  const remaining=await plan(other);
  assert.equal(remaining.operationId,op.id);
  assert.notEqual(remaining.room,briefing.room,'Old grants cannot access the remaining participants');
  assert.equal((await plan(peer)).room,old.room);

  listedRooms=[{name:remaining.room,numParticipants:0}];
  const before=listCalls;
  await Promise.all(Array.from({length:15},()=>request(other,'voice/presence',{})));
  assert.ok(listCalls-before<=1);
  assert.equal(participantLists,0);
 }finally{
  hold=false;
  for(const entry of removals)entry.release();
  await action?.catch(()=>{});
  ws?.terminate();await api.close();
  await new Promise(resolve=>livekit.close(resolve));
 }
});

test('Presence events omit profile images on new clients and preserve legacy snapshots',async()=>{
 const dir=await fs.mkdtemp(path.resolve(import.meta.dirname,'../artifacts/presence-events-'));
 const api=await startApi({dataDir:dir,port:0,joinCode:'test-code',apiKey:'test',apiSecret:'0'.repeat(64),livekitUrl:'http://127.0.0.1:65530'});
 const clients=[];
 try{
  const first=(await api.accounts.register({name:'PresenceOne',password:'test-password'})).state.currentUserId;
  const second=(await api.accounts.register({name:'PresenceTwo',password:'test-password',joinCode:'test-code'})).state.currentUserId;
  api.accounts.db.state.players[0].banner='data:image/png;base64,'+'A'.repeat(400000);
  const address='ws://127.0.0.1:'+api.port+'/events';
  const connect=async(id,suffix)=>{
   const {token}=await api.issue(id);
   const ws=new WebSocket(address+suffix,{headers:{Authorization:'Bearer '+token}});
   clients.push(ws);return ws;
  };
  const compact=await connect(first,'?presence=1');
  const [initial]=await once(compact,'message');
  assert.equal(JSON.parse(initial).type,'state');
  assert.ok(initial.length>400000);
  const pending=once(compact,'message');
  const legacy=await connect(second,'');
  const [[delta],[snapshot]]=await Promise.all([pending,once(legacy,'message')]);
  const presence=JSON.parse(delta),full=JSON.parse(snapshot);
  assert.equal(presence.type,'presence');
  assert.equal(full.type,'state');
  assert.equal(presence.revision,full.revision);
  assert.deepEqual(presence.onlineIds,[first,second]);
  assert.equal(full.state.players[0].banner,api.accounts.db.state.players[0].banner);
  assert.ok(delta.length<500,'Online changes do not resend profile images');
 }finally{
  for(const client of clients)client.terminate();
  await api.close();
 }
});
