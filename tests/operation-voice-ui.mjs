import {testBriefingRail} from './briefing-rail-ui.mjs';
import {dismissStartup} from './startup-test-helper.mjs';
import {testSquadTools} from './squad-tools-ui.mjs';
import assert from 'node:assert/strict';import {_electron as electron} from 'playwright';import fs from 'node:fs/promises';import path from 'node:path';import {spawn} from 'node:child_process';import {randomBytes} from 'node:crypto';import {RoomServiceClient} from 'livekit-server-sdk';import {startApi} from '../server/api.mjs';
const root=path.resolve(import.meta.dirname,'..'),dir=await fs.mkdtemp(path.join(root,'artifacts/operation-voice-')),apps=[],key='test',secret=randomBytes(32).toString('hex'),yaml=path.join(dir,'livekit.yaml');let api;
await fs.writeFile(yaml,`port: 19906\nbind_addresses: ["127.0.0.1"]\nrtc:\n  tcp_port: 19907\n  udp_port: 19908\n  node_ip: 127.0.0.1\n  use_external_ip: false\n  enable_loopback_candidate: true\nkeys:\n  ${key}: ${secret}\n`);
const wav=path.join(dir,'quiet.wav'),rate=48000,n=rate*30,bytes=Buffer.alloc(44+n*2);bytes.write('RIFF');bytes.writeUInt32LE(bytes.length-8,4);bytes.write('WAVEfmt ',8);bytes.writeUInt32LE(16,16);bytes.writeUInt16LE(1,20);bytes.writeUInt16LE(1,22);bytes.writeUInt32LE(rate,24);bytes.writeUInt32LE(rate*2,28);bytes.writeUInt16LE(2,32);bytes.writeUInt16LE(16,34);bytes.write('data',36);bytes.writeUInt32LE(n*2,40);for(let i=0;i<n;i++)bytes.writeInt16LE(Math.round(Math.sin(i/rate*440*2*Math.PI)*1800),44+i*2);await fs.writeFile(wav,bytes);
const engine=spawn(process.env.HEX_LIVEKIT_EXE||path.resolve('../umbra/runtime/livekit-server.exe'),['--config',yaml],{windowsHide:true,stdio:'ignore'}),pause=ms=>new Promise(r=>setTimeout(r,ms));
async function until(fn,label){for(let i=0;i<100;i++){if(await fn())return;await pause(150);}throw Error(label);}
async function client(name){const profile=path.join(dir,name);await fs.mkdir(profile);await fs.writeFile(path.join(profile,'connection.json'),JSON.stringify({url:'http://127.0.0.1:'+api.port,audioPreferences:{notificationSounds:false,audioProfile:'studio',noiseSuppression:false,echoCancellation:false,autoGainControl:false}}));const env={...process.env,HEX_DATA_DIR:profile,HEX_TEST_DISPLAY:'right',HEX_SERVER_URL:'http://127.0.0.1:'+api.port};delete env.ELECTRON_RUN_AS_NODE;delete env.HEX_OFFLINE;
 const exe=process.env.HEX_TEST_EXE,app=await electron.launch({...(exe?{executablePath:exe}:{}),args:[...(!exe?[root]:[]),'--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+wav],env});apps.push(app);const page=await app.firstWindow();page.on('pageerror',error=>errors.push(error.message));await page.locator('#auth-form').waitFor();if(await page.getByRole('heading',{name:'Se connecter',exact:true}).count())await page.locator('[data-action=auth-mode]').click();await page.locator('#auth-name').fill(name);await page.locator('#auth-password').fill('test-password');await page.locator('[name=joinCode]').fill('HEXAGONE');await page.locator('#auth-form [type=submit]').click();await page.locator('#tour-skip').click();await dismissStartup(page);await page.evaluate(()=>{const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){this.muted=true;return play.call(this);};});return {app,page,profile};}
const errors=[];
async function action(client,value){return client.page.evaluate(value=>window.desktop.action(value),value);}
async function start(client,kind){await client.page.evaluate(async kind=>{const {voice}=await import('./src/app.mjs');voice.setPointer(kind,true);await voice.txQueue;},kind);}
async function stop(client){await client.page.evaluate(async()=>{const {voice}=await import('./src/app.mjs');voice.releasePointers();await voice.txQueue;});await pause(300);}
async function level(client,kind,id){return client.page.evaluate(async({kind,id})=>{const {voice}=await import('./src/app.mjs'),received=[...voice.rooms.get(kind)?.received?.values()||[]].find(r=>r.element.dataset.voiceParticipant===id);if(!received)return 0;window.__radioProbes??=new Map();const key=kind+':'+id;let probe=window.__radioProbes.get(key);if(!probe||probe.id!==received.graph.stream.id){await probe?.context.close();const context=new AudioContext();await context.resume();const analyser=context.createAnalyser();analyser.fftSize=4096;context.createMediaStreamSource(received.graph.stream).connect(analyser);const silent=context.createGain();silent.gain.value=0;analyser.connect(silent);silent.connect(context.destination);probe={context,analyser,id:received.graph.stream.id};window.__radioProbes.set(key,probe);}const samples=new Float32Array(4096);probe.analyser.getFloatTimeDomainData(samples);return Math.sqrt(samples.reduce((sum,x)=>sum+x*x,0)/samples.length)*received.element.volume;},{kind,id});}
async function hears(client,kind,id){await until(async()=>await level(client,kind,id)>.001,'Audio received '+kind);}
async function silence(client,kind,id){await pause(400);assert.ok(await level(client,kind,id)<.0005,'No cross-operation audio');}
async function testLinkedVoice({a,b,c,qa,qc,one}){
 const rail=(client,id)=>client.page.locator('.rail-squad[data-id="'+id+'"]');
 const route=client=>client.page.evaluate(async()=>{
  const {voice}=await import('./src/app.mjs'),primary=voice.rooms.get('primary');
  if(voice.connecting||primary?.room.state!=='connected')return null;
  return {
   channel:primary.channel,sid:primary.room.localParticipant.sid,
   leaders:voice.rooms.get('leaders')?.room.localParticipant.sid,
   broadcast:voice.rooms.get('broadcast')?.room.localParticipant.sid
  };
 });
 const radio=(routes)=>routes.map(({leaders,broadcast})=>({leaders,broadcast}));
 const baseline=radio(await Promise.all([a,b,c].map(route)));
 await rail(b,qa.id).click({button:'right'});
 assert.equal(await b.page.locator('[data-voice-menu=link]').count(),0);
 await b.page.keyboard.press('Escape');

 await rail(c,qc.id).click({button:'right'});
 await c.page.locator('[data-voice-menu=link]').click();
 await c.page.locator('#dialog-form [name=squad]').selectOption(qa.id);
 await c.page.locator('#dialog-form [type=submit]').click();
 await c.page.locator('#modal').waitFor({state:'hidden'});
 const shared=async()=>{
  const rooms=await Promise.all([a,b,c].map(route));
  return rooms.every(r=>r?.channel.voiceLinkId&&r.channel.room===rooms[0]?.channel.room);
 };
 await until(shared,'All three players move to the linked voice room');
 const linked=await Promise.all([a,b,c].map(route));
 assert.deepEqual(linked.map(r=>r.channel.squadId),[qa.id,qa.id,qc.id]);
 assert.deepEqual(radio(linked),baseline);
 const group=a.page.locator('[data-voice-link]');
 assert.equal(await group.locator('.rail-voice-link-title').innerText(),'Team Linked');
 assert.deepEqual((await group.locator('.rail-squad[data-id]').evaluateAll(rows=>rows.map(row=>row.dataset.id))).sort(),[qa.id,qc.id].sort());
 await until(()=>group.locator('[data-rail-squad="'+qc.id+'"] .rail-person').count().then(n=>n===1),'Connected members still appear below their own squad');
 await a.page.locator('[data-nav=mine]').click();
 assert.match(await a.page.locator('.squad-voice-link-label').innerText(),/Associée à CHARLIE/);
 assert.match(await a.page.locator('[data-action=squadVoiceLink]').innerText(),/Dissocier les vocaux/);
 await a.page.screenshot({path:path.join(dir,'linked-squads.png')});

 await rail(b,qc.id).click();
 await until(shared,'Clicking the partner row keeps access to the shared vocal');
 assert.equal((await route(b)).sid,linked[1].sid);
 await start(b,'primary');await hears(c,'primary',b.id);await stop(b);
 await start(c,'primary');await hears(b,'primary',c.id);await stop(c);

 await action(c,{type:'briefingJoin',operationId:one.id,squadId:qc.id});
 await until(async()=>{const routes=await Promise.all([a,b,c].map(route));return routes[2]?.channel.operationId===one.id&&routes[0]?.channel.squadId===qa.id&&!routes[0]?.channel.voiceLinkId;},'The other squad returns to its own vocal during the briefing');
 assert.equal(await group.locator('.rail-voice-link-title').innerText(),'Team Linked · En pause (briefing)');
 await action(c,{type:'briefingLeave',operationId:one.id,squadId:qc.id});
 await until(shared,'Returning from the briefing resumes the shared voice');

 await rail(c,qc.id).click({button:'right'});
 await c.page.locator('[data-voice-menu=unlink]').click();
 await until(async()=>{
  const [alpha,member,charlie]=await Promise.all([a,b,c].map(route));
  return alpha&&member&&charlie&&!alpha.channel.voiceLinkId&&!charlie.channel.voiceLinkId&&alpha.channel.room===member.channel.room&&alpha.channel.room!==charlie.channel.room;
 },'Unlinking restores both squads without manual reconnection');
 assert.deepEqual(radio(await Promise.all([a,b,c].map(route))),baseline);
 assert.equal(await group.count(),0);
 await start(c,'primary');await silence(b,'primary',c.id);await stop(c);
 await start(c,'leaders');await hears(a,'leaders',c.id);await stop(c);
 console.log('LINKED VOICE PASS: two-way audio, grouped rail, briefing pause, unlink and unchanged leaders / operation sessions.');
}
try{
 const rtc=new RoomServiceClient('http://127.0.0.1:19906',key,secret);await until(async()=>{try{await rtc.listRooms();return true;}catch{return false;}},'LiveKit ready');api=await startApi({dataDir:path.join(dir,'server'),port:0,bind:'127.0.0.1',joinCode:'HEXAGONE',apiKey:key,apiSecret:secret,livekitUrl:'http://127.0.0.1:19906',publicVoiceUrl:'ws://127.0.0.1:19906'});
 const a=await client('OperationAlpha'),b=await client('OperationBravo'),c=await client('OperationCharlie');for(const client of [a,b,c])client.id=(await client.page.evaluate(()=>window.desktop.load())).state.currentUserId;
 const first=await action(a,{type:'create',name:'ALPHA',kind:'Infanterie',mood:'Tactique',role:'Medic',roles:['Infanterie']}),qa=first.squads.find(q=>q.leaderId===a.id);await action(b,{type:'join',squadId:qa.id,slotId:qa.slots[1].id});const third=await action(c,{type:'create',name:'CHARLIE',kind:'Infanterie',mood:'Tactique',role:'Medic',roles:[]}),qc=third.squads.find(q=>q.leaderId===c.id);
 const one=(await action(a,{type:'operationCreate',name:'OP ONE',kind:'Match',server:'',description:'',startsAt:''})).operations.at(-1),two=(await action(c,{type:'operationCreate',name:'OP TWO',kind:'Match',server:'',description:'',startsAt:''})).operations.at(-1);
 await a.page.locator('[data-nav=settings]').click();await a.page.locator('[data-action=settingsTab][data-tab=overlay]').click();await a.page.locator('[data-overlay-setting=enabled]').check();
 for(const client of [a,b,c]){await client.page.locator('.sidebar [data-action=voiceConnect]').click();await client.page.waitForFunction(()=>document.querySelector('[data-voice-status]').textContent==='Voix connectée');await client.page.evaluate(async()=>{const {voice}=await import('./src/app.mjs');await voice.configure({mode:'ptt'});});}
 const overlay=a.app.windows().find(p=>p!==a.page);await until(()=>overlay.locator('.speaker').count().then(n=>n===2),'Local channel roster');
 await a.page.locator('[data-nav=operations]').click();await until(()=>a.page.locator('[data-operation-presence="'+one.id+'"]').textContent().then(t=>t==='2 en vocal'),'Operation count includes its squad rooms');await a.page.evaluate(id=>{window.__stableVoiceRow=document.querySelector('.rail-person[data-player="'+id+'"]');window.__stableMain=document.querySelector('.content-scroll');},b.id);await start(b,'broadcast');await hears(a,'broadcast',b.id);assert.equal(await a.page.evaluate(id=>window.__stableVoiceRow===document.querySelector('.rail-person[data-player="'+id+'"]')&&window.__stableMain===document.querySelector('.content-scroll'),b.id),true,'Voice activity preserves roster and page nodes');await a.page.locator('[data-nav=settings]').click();await silence(c,'broadcast',b.id);await stop(b);await silence(a,'broadcast',b.id);
 await start(c,'broadcast');await silence(a,'broadcast',c.id);await silence(b,'broadcast',c.id);await stop(c);
 await start(c,'leaders');await hears(a,'leaders',c.id);await silence(b,'leaders',c.id);await until(()=>overlay.locator('.overlay-group-heading').allTextContents().then(names=>names.includes('CHARLIE')),'Foreign squad heading');assert.equal(await overlay.locator('#channel').textContent(),'ALPHA');assert.equal(await overlay.locator('.speaker[data-group-id=primary]').count(),2);assert.equal(await overlay.locator('.speaker.is-speaking .speaker-name').textContent(),'OperationCharlie');await overlay.screenshot({path:path.join(dir,'foreign-leader.png'),omitBackground:true});await stop(c);await until(()=>overlay.locator('.overlay-group-heading').count().then(n=>n===0),'Foreign group removed after speech');assert.equal(await overlay.locator('.speaker').count(),2);
 await a.page.locator('[data-nav=command]').click();assert.deepEqual((await a.page.locator('.radio-network-row strong').allTextContents()).map(text=>text.trim()),['Push To Talk','Leaders','Opération']);await a.page.locator('[data-nav=settings]').click();await a.page.locator('[data-action=settingsTab][data-tab=voice]').click();const text=await a.page.locator('.settings-body').textContent();for(const removed of ['Le test te permet','Krisp n’est pas inclus','Fond transparent, clics','Le test caméra reste local','Chaque partage te demande'])assert.ok(!text.includes(removed),removed);await a.page.screenshot({path:path.join(dir,'voice-settings.png')});await a.page.locator('[data-action=settingsTab][data-tab=network]').click();await a.page.locator('[data-action=invitation]').click();assert.equal(await a.page.locator('#modal input').inputValue(),'HEXAGONE');await a.page.locator('#modal [data-action=dismiss]').first().click();
 await action(c,{type:'operationLeave',operationId:two.id,squadId:qc.id});await action(c,{type:'operationJoin',operationId:one.id,squadId:qc.id});await until(async()=>{const rooms=[];for(const client of [a,b,c])rooms.push(await client.page.evaluate(async()=>{const {voice}=await import('./src/app.mjs'),r=voice.rooms.get('broadcast');return !voice.connecting&&!voice.networkDown&&r?.track&&r.room.state==='connected'?r.channel.room:null;}));return rooms.every(r=>r&&r===rooms[0]);},'Joined operation has a common radio room');await start(c,'broadcast');await hears(a,'broadcast',c.id);await hears(b,'broadcast',c.id);await stop(c);await start(b,'broadcast');await hears(c,'broadcast',b.id);await stop(b);
 await testLinkedVoice({a,b,c,qa,qc,one});
 await action(c,{type:'operationLeave',operationId:one.id,squadId:qc.id});await until(()=>c.page.evaluate(async()=>{const {voice}=await import('./src/app.mjs');return !voice.rooms.has('broadcast')&&voice.enabled;}),'No operation removes only operation radio');await c.page.locator('[data-nav=command]').click();assert.equal(await c.page.locator('[data-ptt=broadcast]').isDisabled(),true);await start(c,'broadcast');assert.notEqual(await c.page.evaluate(async()=>{const {voice}=await import('./src/app.mjs');return voice.transmitting;}),'broadcast');await stop(c);
 for(const client of [a,b,c])assert.equal(await client.page.evaluate(async()=>{const {voice}=await import('./src/app.mjs');return voice.primaryRoom.state;}),'connected');await testBriefingRail({a,b,c,qa,qc,one,action,until,dir});await testSquadTools({a,b,c,qa,qc,one,two,action,until,dir});assert.deepEqual(errors,[]);console.log('OPERATION VOICE + SQUAD TOOLS PASS: 3 local clients / 2 operations; ordinary member transmits within operation only; foreign leader grouped by actual squad; join and leave change radio without losing primary voice; labels, concise settings and HEXAGONE invitation. '+dir);
}finally{for(const app of apps.reverse())await app.close().catch(()=>{});if(api)await api.close();engine.kill();}
