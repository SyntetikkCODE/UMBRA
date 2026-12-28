import {_electron as electron} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createRequire} from 'node:module';
import {startApi} from '../server/api.mjs';
import {dismissStartup} from './startup-test-helper.mjs';

const root=path.resolve(import.meta.dirname,'..');
const dir=await fs.mkdtemp(path.join(root,'artifacts/planning-ui-'));
const next='2027-03-29',current='2027-03-22',errors=[],clients=[];
const api=await startApi({dataDir:path.join(dir,'server'),port:0,joinCode:'planning-test',apiKey:'testing',apiSecret:'a'.repeat(64),
 livekitUrl:'http://127.0.0.1:65530',publicVoiceUrl:'ws://127.0.0.1:65530',planningClock:()=>new Date('2027-03-28T12:05:00Z'),
 planningEligibility:async()=>true});
const url='http://127.0.0.1:'+api.port;
const packaged=process.env.HEX_TEST_EXE;
const executable=packaged||createRequire(import.meta.url)('electron');
const launchArgs=packaged?[]:[root];
const register=name=>fetch(url+'/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},
 body:JSON.stringify({name,password:'planning-password',joinCode:'planning-test'})}).then(res=>res.json());

async function open(name,week){
 const env={...process.env,HEX_DATA_DIR:path.join(dir,name),HEX_SERVER_URL:url,HEX_TEST_DISPLAY:'right'};
 delete env.ELECTRON_RUN_AS_NODE;
 const app=await electron.launch({executablePath:executable,args:[...launchArgs,...(week?['hexagone://planning?week='+week]:[])],env});
 clients.push(app);
 const page=await app.firstWindow();
 page.on('pageerror',error=>errors.push(error.message));
 await page.locator('#auth-name').fill(name);
 await page.locator('#auth-password').fill('planning-password');
 await page.locator('#auth-form [type=submit]').click();
 await page.locator('#tour-skip').click();
 await dismissStartup(page);
 return {app,page,env};
}

try{
 await register('StaffPlanning');
 const participant=await register('MembrePlanning');
 const {code}=await api.discord.startLink(participant.state.currentUserId);
 await api.discord.claimLink({code,discordId:'123456789012345677'});
 const staff=await open('StaffPlanning');
 const member=await open('MembrePlanning',current);
 const selected=(client,week)=>client.page.locator('[data-action=planningWeek][data-week="'+week+'"][aria-pressed=true]');
 await selected(member,current).waitFor();
 const second=spawn(executable,[...launchArgs,'hexagone://planning?week='+next],{env:member.env,windowsHide:true,stdio:'ignore'});
 assert.equal((await once(second,'exit'))[0],0);
 await selected(member,next).waitFor();
 await staff.page.locator('[data-nav=planning]').click();
 await selected(staff,next).waitFor();
 assert.equal(await staff.page.locator('[data-action=planningAnswer]').count(),0);
 assert.equal(await member.page.locator('.planning-day').count(),7);
 for(const [date,status]of [[next,'available'],['2027-03-30','maybe'],['2027-03-31','unavailable']]){
  const choice=member.page.locator('[data-action=planningAnswer][data-day="'+date+'"][data-status="'+status+'"]');
  await choice.click();
  await member.page.locator('[data-action=planningAnswer][data-day="'+date+'"][data-status="'+status+'"][aria-pressed=true][aria-disabled=false]').waitFor();
 }
 await staff.page.locator('[data-action=planningDay][data-day="'+next+'"]').click();
 await staff.page.locator('.planning-detail li').filter({hasText:'MembrePlanning'}).waitFor();
 await staff.app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].setSize(1120,740));
 assert.ok(await staff.page.locator('.content-scroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
 await member.page.screenshot({path:path.join(dir,'planning.png')});
 assert.deepEqual(errors,[]);
 console.log('PLANNING UI PASS: cold link through login, hot link, week selection, three colors, live staff results and compact layout. '+dir);
}finally{
 for(const app of clients.reverse())await app.close().catch(()=>{});
 await api.close();
}
