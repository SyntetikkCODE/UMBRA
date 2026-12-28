import {_electron as electron} from 'playwright';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {spawn} from 'node:child_process';import {randomBytes} from 'node:crypto';import {RoomServiceClient} from 'livekit-server-sdk';import {startApi} from '../server/api.mjs';import {dismissStartup} from './startup-test-helper.mjs';
const root=path.resolve(import.meta.dirname,'..'),dir=await fs.mkdtemp(path.join(root,'artifacts/squad-groups-')),apps=[],errors=[],key='test',secret=randomBytes(32).toString('hex'),pause=ms=>new Promise(r=>setTimeout(r,ms));let api;
const yaml=path.join(dir,'livekit.yaml');await fs.writeFile(yaml,`port: 20116\nbind_addresses: ["127.0.0.1"]\nrtc:\n  tcp_port: 20117\n  udp_port: 20118\n  node_ip: 127.0.0.1\n  use_external_ip: false\n  enable_loopback_candidate: true\nkeys:\n  ${key}: ${secret}\n`);
const engine=spawn(process.env.HEX_LIVEKIT_EXE||path.resolve('../umbra/runtime/livekit-server.exe'),['--config',yaml],{windowsHide:true,stdio:'ignore'});
async function until(fn,label,ms=20000){for(let end=Date.now()+ms;Date.now()<end;){if(await fn())return;await pause(100);}throw Error(label);}
async function client(name){const profile=path.join(dir,name);await fs.mkdir(profile);await fs.writeFile(path.join(profile,'connection.json'),JSON.stringify({url:'http://127.0.0.1:'+api.port,audioPreferences:{notificationSounds:false,squadVolume:0,leadersVolume:0}}));const env={...process.env,HEX_DATA_DIR:profile,HEX_SERVER_URL:'http://127.0.0.1:'+api.port,HEX_TEST_DISPLAY:'right'};delete env.ELECTRON_RUN_AS_NODE;delete env.HEX_OFFLINE;const exe=process.env.HEX_TEST_EXE,app=await electron.launch({...(exe?{executablePath:exe}:{}),args:[...(!exe?[root]:[]),'--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'],env});apps.push(app);const page=await app.firstWindow();page.on('pageerror',e=>errors.push(e.message));await page.locator('#auth-form').waitFor();if(await page.getByRole('heading',{name:'Se connecter',exact:true}).count())await page.locator('[data-action=auth-mode]').click();await page.locator('#auth-name').fill(name);await page.locator('#auth-password').fill('test-password');await page.locator('[name=joinCode]').fill('test');await page.locator('#auth-form [type=submit]').click();await page.locator('#tour-skip').click();await dismissStartup(page);const id=(await page.evaluate(()=>window.desktop.load())).state.currentUserId;await page.evaluate(()=>{const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){this.muted=true;return play.call(this);};});return {app,page,id};}
const action=(c,value)=>c.page.evaluate(value=>window.desktop.action(value),value);
const create=(name,join=false,icon='users')=>({type:'create',name,join,icon,role:'Infanterie',roles:['Medic'],kind:'Infanterie',mood:'Tactique'});
try{
 const rtc=new RoomServiceClient('http://127.0.0.1:20116',key,secret);await until(async()=>{try{await rtc.listRooms();return true;}catch{return false;}},'RTC ready');api=await startApi({dataDir:path.join(dir,'server'),port:0,joinCode:'test',apiKey:key,apiSecret:secret,livekitUrl:'http://127.0.0.1:20116',publicVoiceUrl:'ws://127.0.0.1:20116'});
 const a=await client('CategoryAdmin'),b=await client('CategoryDeputy'),other=(await api.accounts.register({name:'CategoryLeader',password:'test-password'})).state.currentUserId;
 let s=await action(a,create('ALPHA',false,'shield'));const alpha=s.squads.at(-1);
 s=await action(a,create('BRAVO',false,'squad'));const bravo=s.squads.at(-1);
 s=await action(a,create('PILOTE',false,'box'));
 s=await action(a,create('INFANTERIE',true));const mine=s.squads.at(-1);
 await action(a,{type:'assign',squadId:alpha.id,slotId:alpha.slots[0].id,playerId:other});
 await action(a,{type:'assign',squadId:alpha.id,slotId:alpha.slots[1].id,playerId:b.id});
 await action(a,{type:'deputy',squadId:alpha.id,playerId:b.id});
 const cards=a.page.locator('[data-formation-group=squads]');
 const rail=(id)=>a.page.locator('[data-rail-group="'+id+'"]');
 const squadRail=rail('squads');
 await until(()=>squadRail.locator('.rail-squad[data-id]').count().then(n=>n===4),'Four voice channels in SQUAD');
 await a.page.locator('[data-nav=operations]').click();
 assert.equal(await cards.locator('.squad-card').count(),4);
 assert.equal(await squadRail.locator('.rail-text').count(),0);
 assert.equal(await a.page.locator('[data-squad="'+alpha.id+'"] [aria-label=Adjoint]').count(),1);
 await cards.locator('.formation-heading').click();
 assert.equal(await cards.locator('.squad-grid').isVisible(),false);
 await a.page.locator('[data-nav=settings]').click();await a.page.locator('[data-nav=operations]').click();
 assert.equal(await cards.locator('.formation-heading').getAttribute('aria-expanded'),'false');
 await cards.locator('.formation-heading').click();

 await squadRail.locator('.rail-category-heading').click();
 await action(b,{type:'profile',name:'CategoryDeputy',description:'Category stays collapsed'});
 await a.page.reload();await a.page.locator('#auth-password').fill('test-password');
 await a.page.locator('#auth-form [type=submit]').click();await dismissStartup(a.page);
 assert.equal(await squadRail.locator('.rail-category-heading').getAttribute('aria-expanded'),'false');
 await squadRail.locator('.rail-category-heading').click();

 await a.page.locator('[data-action=createOperation]').click();
 await a.page.locator('#modal [name=name]').fill('OP TEST');
 await a.page.locator('[name=squadIds][value="'+alpha.id+'"]').check();
 assert.equal(await a.page.locator('[name=squadIds][value="'+mine.id+'"]').isChecked(),true);
 await a.page.locator('#dialog-form [type=submit]').click();await a.page.locator('#modal').waitFor({state:'hidden'});
 const op=api.accounts.db.state.operations[0],opRail=rail('operation:'+op.id);
 assert.deepEqual(new Set(op.squadIds),new Set([alpha.id,mine.id]));
 assert.equal(await opRail.locator('.rail-squad[data-id]').count(),2);
 assert.equal(await cards.locator('.squad-card').count(),2);
 assert.equal(await a.page.locator('[data-operation-group="'+op.id+'"] .squad-card').count(),2);
 await a.page.locator('[data-squad="'+bravo.id+'"]').dragTo(a.page.locator('[data-operation-group="'+op.id+'"]'));
 await until(()=>opRail.locator('.rail-squad[data-id]').count().then(n=>n===3),'Admin drop moves squad into operation');
 assert.ok(api.accounts.db.state.operations[0].squadIds.includes(bravo.id));
 await action(a,{type:'operationAssign',squadId:bravo.id,operationId:null});
 await until(()=>squadRail.locator('.rail-squad[data-id]').count().then(n=>n===2),'Leaving operation restores SQUAD category');
 await a.page.locator('[data-action=create]').click();assert.deepEqual(await a.page.locator('[data-squad-icon]').evaluateAll(rows=>rows.map(r=>r.getAttribute('aria-label'))),['Infanterie','Recon','FOB','Tank / Driver','Pilote']);assert.equal(await a.page.locator('[data-squad-icon=shield] .squad-icon-fob').count(),1);assert.equal(await a.page.locator('[data-squad-icon=squad] .squad-icon-tank').count(),1);assert.equal(await a.page.locator('[data-squad-icon=box] .squad-icon-pilot').count(),1);await a.page.locator('#modal [data-action=dismiss]').last().click();
 await b.page.locator('[data-nav=mine]').click();assert.equal(await b.page.locator('.squad-composition [data-player="'+b.id+'"] [aria-label=Adjoint]').count(),1);await b.page.locator('[data-nav=operations]').click();await b.page.locator('.rail-squad[data-id="'+alpha.id+'"]').click();await until(()=>b.page.evaluate(async()=>{const {voice}=await import('./src/app.mjs');return voice.primaryRoom?.state==='connected';}),'Deputy voice connected');await until(()=>a.page.locator('[data-rail-squad="'+alpha.id+'"] .rail-person [aria-label=Adjoint]').count().then(n=>n===1),'Deputy marker visible in voice roster');assert.equal(await a.page.locator('[data-rail-squad="'+alpha.id+'"] .rail-person').count(),1);
 await a.page.locator('[data-nav=operations]').click();await a.page.screenshot({path:path.join(dir,'categories.png')});assert.deepEqual(errors,[]);console.log('SQUAD CATEGORIES UI PASS: persistent SQUAD category, operation drag and drop, icons and deputy badge on card, roster and live voice. '+dir);
}catch(error){for(const [i,app]of apps.entries())try{const page=await app.firstWindow();await page.screenshot({path:path.join(dir,'failure-'+i+'.png')});console.log('CLIENT',i,'TOAST',await page.locator('#toast').textContent());}catch{}throw error;}finally{for(const app of apps.reverse())await app.close().catch(()=>{});if(api)await api.close();engine.kill();}
