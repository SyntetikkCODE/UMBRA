import {dismissStartup} from './startup-test-helper.mjs';
import {_electron as electron} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {startApi} from '../server/api.mjs';
const root=path.resolve(import.meta.dirname,'..'),dir=await fs.mkdtemp(path.join(root,'artifacts/navigation-')),apps=[],errors=[];
const api=await startApi({dataDir:path.join(dir,'server'),port:0,apiKey:'test',apiSecret:'0'.repeat(64),livekitUrl:'http://127.0.0.1:65530',publicVoiceUrl:'ws://127.0.0.1:65530',joinCode:'navigation-test'});
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(fn,label){for(let end=Date.now()+15000;Date.now()<end;){if(await fn())return;await pause(100);}throw Error(label);}
async function client(name){const env={...process.env,HEX_TEST_DISPLAY:'right',HEX_DATA_DIR:path.join(dir,name),HEX_SERVER_URL:'http://127.0.0.1:'+api.port};delete env.ELECTRON_RUN_AS_NODE;const executablePath=process.env.HEX_TEST_EXE,app=await electron.launch({...(executablePath?{executablePath}:{}),args:executablePath?[]:[root],env});apps.push(app);const page=await app.firstWindow();page.on('pageerror',error=>errors.push(error.message));await page.locator('#auth-form').waitFor();if(await page.getByRole('heading',{name:'Se connecter'}).count())await page.locator('[data-action=auth-mode]').click();await page.locator('#auth-name').fill(name);await page.locator('#auth-password').fill('navigation-password');await page.locator('[name=joinCode]').fill('navigation-test');await page.locator('#auth-form [type=submit]').click();await page.locator('#tour-skip').click();await dismissStartup(page);await page.locator('#tour').waitFor({state:'detached'});const id=(await page.evaluate(()=>window.desktop.load())).state.currentUserId;await app.evaluate(({BrowserWindow})=>{const win=BrowserWindow.getAllWindows()[0];win.setSize(1120,740);const original=win.setOverlayIcon.bind(win);globalThis.badgeCalls=[];win.setOverlayIcon=(image,description)=>{globalThis.badgeCalls.push({description,pixel:image?[...image.toBitmap().subarray(16*32*4+16*4,16*32*4+16*4+4)]:null});return original(image,description);};});return {app,page,id};}
const action=(client,action)=>client.page.evaluate(action=>window.desktop.action(action),action);
const scroll=(client,selector)=>client.page.locator(selector).evaluate(el=>el.scrollTop);
async function setScroll(client,selector,top){await client.page.locator(selector).evaluate((el,top)=>el.scrollTop=top,top);return scroll(client,selector);}
async function position(client){return client.page.locator('#chat-messages').evaluate(log=>{const top=log.getBoundingClientRect().top,row=[...log.querySelectorAll('[data-message]')].find(row=>row.getBoundingClientRect().bottom>top);return {id:row.dataset.message,offset:row.getBoundingClientRect().top-top,top:log.scrollTop};});}
async function unchanged(client,before){const after=await position(client);assert.equal(after.id,before.id);assert.ok(Math.abs(after.offset-before.offset)<2,JSON.stringify({before,after}));}
try{
 const a=await client('LayoutAdmin'),b=await client('LayoutMember');
 for(let i=0;i<24;i++){const registered=await api.accounts.register({name:'FixtureLeader'+i,password:'navigation-password'}),id=registered.state.currentUserId;await api.accounts.action({type:'create',name:'Escouade '+String(i+1).padStart(2,'0'),kind:'Infanterie',mood:'Tactique',role:'Medic',roles:['Entry Frag','Pilote']},id);}
 for(let i=0;i<85;i++){api.chat.limits.clear();await api.chat.send(()=>api.accounts.db.state,a.id,{channelId:'general',text:'Message historique '+i+'\nDétail de préparation pour la prochaine partie.'});}
 await action(a,{type:'profile',name:'LayoutAdmin',description:'Début du test'});await until(()=>a.page.locator('.squad-card').count().then(n=>n===24),'Squad fixtures synchronized');
 const channelHeight=await a.page.locator('#channel-rail').evaluate(el=>el.clientHeight);
 assert.ok(channelHeight>=430,'Channel rail height at minimum window size: '+channelHeight);
 assert.ok((await a.page.locator('.voice-sidebar').boundingBox()).height<=88,'Idle controls fit two compact rows');
 assert.equal(await a.page.locator('[data-action=locateVoice]').isDisabled(),true);
 assert.equal(await a.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 const main=await setScroll(a,'.content-scroll',600),rail=await setScroll(a,'#channel-rail',180);assert.ok(main>300&&rail>100);
 await action(b,{type:'profile',name:'LayoutMember',description:'Synchronisation distante'});await pause(500);assert.ok(Math.abs(await scroll(a,'.content-scroll')-main)<2);assert.ok(Math.abs(await scroll(a,'#channel-rail')-rail)<2);
 await a.page.locator('[data-nav=command]').click();await a.page.locator('[data-nav=operations]').click();assert.ok(Math.abs(await scroll(a,'.content-scroll')-main)<2,'Main page remembered across navigation');assert.ok(Math.abs(await scroll(a,'#channel-rail')-rail)<2);
 await a.page.locator('[data-chat-select=general]').click();await until(()=>a.page.locator('.chat-message').count().then(n=>n===50),'Recent message history loaded');await setScroll(a,'#chat-messages',330);await a.page.locator('#chat-compose').fill('Un brouillon conservé');const before=await position(a);const railInChat=await setScroll(a,'#channel-rail',150);
 await action(b,{type:'profile',name:'LayoutMember',description:'Un profil change pendant la lecture'});await pause(500);await unchanged(a,before);assert.ok(Math.abs(await scroll(a,'#channel-rail')-railInChat)<2);assert.equal(await a.page.locator('#chat-compose').inputValue(),'Un brouillon conservé');assert.equal(await a.page.locator('#chat-compose').evaluate(el=>document.activeElement===el),true);
 await b.page.evaluate(()=>window.desktop.chat('send',{channelId:'general',text:'Nouveau message distant'}));await until(()=>a.page.locator('.chat-message').count().then(n=>n===51),'Live message arrives');await unchanged(a,before);
 assert.equal(await a.page.locator('[data-chat-latest] span').innerText(),'1 nouveau message');
 assert.equal(await a.page.locator('.chat-day').count(),1);
 const firstId=await a.page.locator('.chat-message').first().getAttribute('data-message');await a.page.evaluate(id=>window.desktop.chat('react',{channelId:'general',messageId:id,emoji:'👍',active:true}),firstId);await until(()=>a.page.locator('[data-react-emoji="👍"]').count().then(n=>n>0),'Reaction received');await unchanged(a,before);
 const prior=await position(a);await a.page.locator('[data-chat-older]').evaluate(button=>button.click());await until(()=>a.page.locator('.chat-message').count().then(n=>n===86),'Older history loaded');await unchanged(a,prior);
 const chatAtBottom=()=>a.page.locator('#chat-messages').evaluate(log=>log.scrollHeight-log.scrollTop-log.clientHeight<2);
 await a.page.locator('[data-nav=settings]').click();await a.page.locator('[data-chat-select=general]').click();
 await until(chatAtBottom,'An explicitly reopened channel starts at the latest message');
 assert.equal(await a.page.locator('#chat-compose').inputValue(),'Un brouillon conservé');
 await setScroll(a,'#chat-messages',350);
 await a.page.locator('[data-chat-select=announcements]').click();await a.page.locator('[data-chat-select=general]').click();
 await until(chatAtBottom,'Switching channels opens the latest messages');
 assert.ok(await a.page.locator('.chat-message').count()>50,'Loaded old history retained across channel switches');
 await setScroll(a,'#chat-messages',310);await a.page.locator('[data-chat-latest]').click();
 assert.equal(await chatAtBottom(),true);
 assert.equal(await a.page.locator('[data-chat-latest]').isVisible(),false);
 await pause(1400);await b.page.evaluate(()=>window.desktop.chat('send',{channelId:'general',text:'Suivi du bas de la discussion'}));await until(()=>a.page.locator('#chat-messages').evaluate(log=>log.scrollHeight-log.scrollTop-log.clientHeight<2),'Bottom-follow when reading latest message');
 await a.page.locator('[data-nav=settings]').click();
 const settingsTab=name=>a.page.locator('[data-action=settingsTab][data-tab="'+name+'"]');
 await settingsTab('transmission').click();
 const ears=a.page.locator('[data-channel-ear=leadersEar]');
 await ears.scrollIntoViewIfNeeded();
 const beforeEar=await scroll(a,'.content-scroll');await ears.selectOption('left');
 await until(()=>a.page.evaluate(async()=>(await window.desktop.load()).state.settings.leadersEar==='left'),'Ear saved');
 assert.ok(Math.abs(await scroll(a,'.content-scroll')-beforeEar)<2);
 const mode=a.page.locator('[data-voice-mode]');
 await mode.scrollIntoViewIfNeeded();const beforeMode=await scroll(a,'.content-scroll');
 await mode.selectOption('ptt');
 assert.ok(Math.abs(await scroll(a,'.content-scroll')-beforeMode)<2);
 await settingsTab('sounds').click();
 const range=a.page.locator('[data-setting=soundsVolume]');
 await range.scrollIntoViewIfNeeded();const beforeVolume=await scroll(a,'.content-scroll');
 await range.evaluate(input=>{input.value=25;input.dispatchEvent(new Event('change',{bubbles:true}));});
 await until(()=>a.page.evaluate(async()=>(await window.desktop.load()).state.settings.soundsVolume===25),'Notification volume saved');
 assert.ok(Math.abs(await scroll(a,'.content-scroll')-beforeVolume)<2);
 await settingsTab('patchnotes').click();const historyTop=await setScroll(a,'.content-scroll',620);
 await settingsTab('shortcuts').click();await settingsTab('patchnotes').click();
 assert.ok(historyTop>150&&Math.abs(await scroll(a,'.content-scroll')-historyTop)<2,'Settings tabs retain their positions');
 await a.page.locator('[data-action=toggleTextRail]').evaluate(button=>button.click());assert.equal(await a.page.locator('#rail-text-channels').isVisible(),false);await a.page.locator('[data-nav=operations]').click();assert.equal(await a.page.locator('#rail-text-channels').isVisible(),false);await a.page.locator('[data-action=toggleTextRail]').evaluate(button=>button.click());
 // Real Windows overlay calls: retain a mention while reading a different channel.
 await a.app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].minimize());await pause(1400);await b.page.evaluate(()=>window.desktop.chat('send',{channelId:'general',text:'Message en arrière-plan'}));await until(()=>a.app.evaluate(()=>globalThis.badgeCalls.at(-1)?.description==='Messages non lus · HEXAGONE'),'White unread taskbar badge');assert.deepEqual((await a.app.evaluate(()=>globalThis.badgeCalls.at(-1))).pixel,[238,238,238,255]);
 await pause(1400);await b.page.evaluate(()=>window.desktop.chat('send',{channelId:'general',text:'@LayoutAdmin ping personnel'}));await until(()=>a.app.evaluate(()=>globalThis.badgeCalls.at(-1)?.description.includes('mention')),'Red mention taskbar badge');assert.deepEqual((await a.app.evaluate(()=>globalThis.badgeCalls.at(-1))).pixel,[70,65,230,255]);
 await pause(1400);await b.page.evaluate(()=>window.desktop.chat('send',{channelId:'general',text:'@everyone brief de la team'}));await until(()=>a.app.evaluate(()=>globalThis.badgeCalls.at(-1)?.description.startsWith('2 mentions')),'Everyone also adds a pending mention');
 await a.app.evaluate(({BrowserWindow})=>{const win=BrowserWindow.getAllWindows()[0];win.restore();win.focus();});await a.page.locator('[data-chat-select=general]').click();await until(()=>a.app.evaluate(()=>globalThis.badgeCalls.at(-1)?.pixel===null),'Reading selected chat clears overlay');
 await a.page.screenshot({path:path.join(dir,'compact-layout.png')});await a.page.locator('[data-nav=settings]').click();await settingsTab('transmission').click();await a.page.locator('[data-channel-ear=leadersEar]').scrollIntoViewIfNeeded();await a.page.screenshot({path:path.join(dir,'channel-ears.png')});assert.deepEqual(await a.page.evaluate(()=>({height:Math.round(document.querySelector('#app').getBoundingClientRect().height-innerHeight),overflow:getComputedStyle(document.body).overflow,top:document.documentElement.scrollTop})),{height:0,overflow:'hidden',top:0},'The application frame stays at the viewport origin');
 await assert.rejects(a.page.evaluate(()=>window.desktop.notificationBadge({unread:-1,mentions:0})),/invalide/);
 assert.deepEqual(errors,[]);console.log('NAVIGATION PASS: main, rail and chat reading anchor retained across state updates, live messages, reactions, older history and navigation; draft/focus, settings ranges/mode/tabs, '+channelHeight+' px channel space at 1120×740; collapsible text; native Windows white/red/clear taskbar overlay and validated IPC. '+dir);
}finally{for(const app of apps)await app.close().catch(()=>{});await api.close();}
