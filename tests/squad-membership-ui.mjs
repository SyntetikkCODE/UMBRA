import {_electron as electron} from 'playwright';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {spawn} from 'node:child_process';import {randomBytes} from 'node:crypto';import {RoomServiceClient} from 'livekit-server-sdk';import {startApi} from '../server/api.mjs';import {dismissStartup} from './startup-test-helper.mjs';
const root=path.resolve(import.meta.dirname,'..'),dir=await fs.mkdtemp(path.join(root,'artifacts/squad-membership-')),apps=[],errors=[],key='test',secret=randomBytes(32).toString('hex'),pause=ms=>new Promise(r=>setTimeout(r,ms));let api;
const yaml=path.join(dir,'livekit.yaml');await fs.writeFile(yaml,`port: 20216\nbind_addresses: ["127.0.0.1"]\nrtc:\n  tcp_port: 20217\n  udp_port: 20218\n  node_ip: 127.0.0.1\n  use_external_ip: false\n  enable_loopback_candidate: true\nkeys:\n  ${key}: ${secret}\n`);
const engine=spawn(process.env.HEX_LIVEKIT_EXE||path.resolve('../umbra/runtime/livekit-server.exe'),['--config',yaml],{windowsHide:true,stdio:'ignore'});
async function until(fn,label,ms=20000){for(let end=Date.now()+ms;Date.now()<end;){if(await fn())return;await pause(100);}throw Error(label);}
async function client(name){const profile=path.join(dir,name);await fs.mkdir(profile);await fs.writeFile(path.join(profile,'connection.json'),JSON.stringify({url:'http://127.0.0.1:'+api.port,audioPreferences:{notificationSounds:false,squadVolume:0,leadersVolume:0}}));const env={...process.env,HEX_DATA_DIR:profile,HEX_SERVER_URL:'http://127.0.0.1:'+api.port,HEX_TEST_DISPLAY:'right'};delete env.ELECTRON_RUN_AS_NODE;delete env.HEX_OFFLINE;const exe=process.env.HEX_TEST_EXE,app=await electron.launch({...(exe?{executablePath:exe}:{}),args:[...(!exe?[root]:[]),'--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'],env});apps.push(app);const page=await app.firstWindow();page.on('pageerror',e=>errors.push(e.message));await page.locator('#auth-form').waitFor();if(await page.getByRole('heading',{name:'Se connecter',exact:true}).count())await page.locator('[data-action=auth-mode]').click();await page.locator('#auth-name').fill(name);await page.locator('#auth-password').fill('test-password');await page.locator('[name=joinCode]').fill('test');await page.locator('#auth-form [type=submit]').click();await page.locator('#tour-skip').click();await dismissStartup(page);const id=(await page.evaluate(()=>window.desktop.load())).state.currentUserId;await page.evaluate(()=>{const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){this.muted=true;return play.call(this);};});return {app,page,id};}
const action=(c,value)=>c.page.evaluate(value=>window.desktop.action(value),value);
const create=(name,join=false)=>({type:'create',name,join,role:'Infanterie',roles:['Medic'],kind:'Infanterie',mood:'Tactique'});
const route=c=>c.page.evaluate(async()=>{const {voice}=await import('./src/app.mjs');return {connecting:voice.connecting,enabled:voice.enabled,primary:voice.rooms.get('primary')?.channel,sid:voice.primaryRoom?.localParticipant.sid,connected:voice.primaryRoom?.state==='connected',broadcast:voice.rooms.get('broadcast')?.channel.operationId,primaryCount:[...voice.rooms.keys()].filter(k=>k==='primary').length};});
async function at(c,q,operation=null){await until(async()=>{const r=await route(c);return r.connected&&!r.connecting&&r.primary.squadId===q&&r.primary.operationId===operation;},'Expected vocal '+q+' briefing '+operation);}
try{
 const rtc=new RoomServiceClient('http://127.0.0.1:20216',key,secret);await until(async()=>{try{await rtc.listRooms();return true;}catch{return false;}},'RTC ready');api=await startApi({dataDir:path.join(dir,'server'),port:0,joinCode:'test',apiKey:key,apiSecret:secret,livekitUrl:'http://127.0.0.1:20216',publicVoiceUrl:'ws://127.0.0.1:20216'});
 const a=await client('SquadAdmin'),b=await client('SquadMember');
 const state=await action(a,create('ALPHA',true)),alpha=state.squads.at(-1);
 await action(a,{type:'assign',squadId:alpha.id,slotId:alpha.slots[1].id,playerId:b.id});
 const bravo=(await action(a,create('BRAVO'))).squads.at(-1);
 const side=b.page.locator('[data-rail-group=squads]');
 await until(()=>side.locator('.rail-squad[data-id]').count().then(n=>n===2),'Two squads in a single voice group');
 assert.match(await side.locator('.rail-category-heading').innerText(),/SQUAD/);
 assert.equal(await b.page.locator('[data-formation-group]').count(),1);
 assert.equal(await side.locator('[data-chat-select^="squad:"]').count(),0);
 await b.page.locator('.rail-squad[data-id="'+alpha.id+'"]').click();await at(b,alpha.id);
 await b.page.locator('[data-nav=operations]').click();
 await b.page.locator('#search').fill('BRAVO');
 await b.page.locator('[data-squad="'+bravo.id+'"] [data-action=detail]').click();
 assert.equal(await b.page.locator('.detail-title h1').innerText(),'BRAVO');
 await b.page.locator('.squad-detail-nav [data-action=operations]').click();
 assert.equal(await b.page.locator('#search').inputValue(),'BRAVO');
 await b.page.locator('[data-squad="'+bravo.id+'"] [data-action=chooseSlot]').click();
 assert.match(await b.page.locator('#modal').innerText(),/Tu quitteras ALPHA/);
 await b.page.locator('#dialog-form [type=submit]').click();
 await b.page.locator('#modal').waitFor({state:'hidden'});
 await at(b,bravo.id);
 assert.equal(await b.page.locator('.detail-title h1').innerText(),'BRAVO');
 assert.equal(api.accounts.db.state.squads[0].slots[1].playerId,null);

 await a.page.locator('[data-nav=operations]').click();
 await a.page.locator('[data-squad="'+bravo.id+'"] [data-action=detail]').click();
 await a.page.locator('[data-action=transferMember][data-player="'+b.id+'"]').click();
 await a.page.locator('#dialog-form [name=slot]').selectOption(alpha.slots[1].id);
 await a.page.locator('#dialog-form [type=submit]').click();
 await a.page.locator('#modal').waitFor({state:'hidden'});
 await at(b,alpha.id);
 assert.equal(api.accounts.db.state.squads[0].slots[1].playerId,b.id);
 assert.equal(api.accounts.db.state.squads[1].slots[0].playerId,null);

 const memberDrag=q=>a.page.locator('[data-squad-transfer-source="'+q.id+'"][data-squad-transfer-player="'+b.id+'"]');
 await a.page.locator('[data-nav=operations]').click();
 assert.equal(await b.page.locator('[data-squad-transfer-player]').count(),0);
 await memberDrag(alpha).dragTo(a.page.locator('.squad-card[data-squad="'+bravo.id+'"]'));
 await at(b,bravo.id);
 assert.equal(api.accounts.db.state.squads.find(q=>q.id===bravo.id).slots[1].playerId,b.id,'Drop picks the matching role');
 await a.page.locator('[data-squad="'+bravo.id+'"] [data-action=detail]').click();
 await memberDrag(bravo).dragTo(a.page.locator('.rail-squad[data-id="'+alpha.id+'"]'));
 await at(b,alpha.id);

 await a.page.locator('[data-nav=operations]').click();
 await a.page.locator('[data-action=create]').click();
 assert.equal(await a.page.locator('[name=formation]').count(),0);
 assert.equal(await a.page.locator('[name=joinSquad]').isChecked(),false);
 await a.page.locator('#modal [name=name]').fill('CHARLIE');
 await a.page.locator('#dialog-form [type=submit]').click();
 await a.page.locator('#modal').waitFor({state:'hidden'});
 assert.equal(await a.page.locator('.detail-title h1').innerText(),'CHARLIE');
 const charlie=api.accounts.db.state.squads.at(-1);
 assert.ok(charlie.slots.every(slot=>slot.playerId===null));
 assert.equal(api.accounts.db.state.squads[0].leaderId,a.id);
 await a.page.locator('[data-action=voiceVisit]').click();await at(a,charlie.id);
 await until(()=>a.page.locator('[data-squad-guests] .voice-guest-row').count().then(n=>n===1),'Admin visible as a voice guest');
 await a.page.locator('[data-squad-guests] [data-action=transferMember]').click();
 await a.page.locator('#dialog-form [type=submit]').click();
 await a.page.locator('#modal').waitFor({state:'hidden'});
 assert.equal(api.accounts.db.state.squads.at(-1).leaderId,a.id);
 assert.equal(api.accounts.db.state.squads[0].leaderId,b.id);
 const delta=(await action(a,{...create('DELTA'),role:'Driver',roles:['Medic','Recon']})).squads.at(-1);
 await a.page.locator('[data-nav=operations]').click();
 await a.page.locator('[data-squad-transfer-source="'+charlie.id+'"]').dragTo(a.page.locator('.squad-card[data-squad="'+delta.id+'"]'));
 await a.page.locator('#dialog-form [name=slot]').selectOption(delta.slots[2].id);
 await a.page.locator('#dialog-form [type=submit]').click();
 await a.page.locator('#modal').waitFor({state:'hidden'});
 assert.equal(api.accounts.db.state.squads.find(q=>q.id===delta.id).slots[2].playerId,a.id);
 assert.deepEqual(errors,[]);
 await a.page.screenshot({path:path.join(dir,'result.png')});
 console.log('SQUAD UI PASS: common category, search restored, player and admin transfers, vocal routing and visible voice guests. '+dir);
}catch(error){for(const [i,app]of apps.entries())try{const page=await app.firstWindow();await page.screenshot({path:path.join(dir,'failure-'+i+'.png')});console.log('CLIENT',i,'TOAST',await page.locator('#toast').textContent());}catch{}throw error;}finally{for(const app of apps.reverse())await app.close().catch(()=>{});if(api)await api.close();engine.kill();}
