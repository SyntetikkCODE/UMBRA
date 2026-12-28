import {dismissStartup} from './startup-test-helper.mjs';
import {_electron as electron} from 'playwright';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {startApi} from '../server/api.mjs';
const root=path.resolve(import.meta.dirname,'..'),dir=await fs.mkdtemp(path.join(root,'artifacts/polish-')),apps=[],errors=[];
const api=await startApi({dataDir:path.join(dir,'server'),port:0,apiKey:'test',apiSecret:'0'.repeat(64),livekitUrl:'http://127.0.0.1:65530',publicVoiceUrl:'ws://127.0.0.1:65530',joinCode:'polish-test'});
const pause=ms=>new Promise(r=>setTimeout(r,ms));async function until(fn,label){for(let end=Date.now()+15000;Date.now()<end;){if(await fn())return;await pause(100);}throw Error(label);}
async function client(name){const env={...process.env,HEX_TEST_DISPLAY:'right',HEX_DATA_DIR:path.join(dir,name),HEX_SERVER_URL:'http://127.0.0.1:'+api.port};delete env.ELECTRON_RUN_AS_NODE;const executablePath=process.env.HEX_TEST_EXE,app=await electron.launch({...(executablePath?{executablePath}:{}),args:executablePath?[]:[root],env});apps.push(app);const page=await app.firstWindow();page.on('pageerror',e=>errors.push(e.message));await page.locator('#auth-form').waitFor();if(await page.getByRole('heading',{name:'Se connecter',exact:true}).count())await page.locator('[data-action=auth-mode]').click();await page.locator('#auth-name').fill(name);await page.locator('#auth-password').fill('polish-password');await page.locator('[name=joinCode]').fill('polish-test');await page.locator('#auth-remember').check();await page.locator('#auth-form [type=submit]').click();await page.locator('#tour-skip').click();await dismissStartup(page);const id=(await page.evaluate(()=>window.desktop.load())).state.currentUserId;await app.evaluate(({BrowserWindow,screen})=>{const w=BrowserWindow.getAllWindows()[0],p=screen.getPrimaryDisplay(),r=screen.getAllDisplays().find(d=>d.bounds.x>=p.bounds.x+p.bounds.width);assertRight(w,r);function assertRight(w,r){if(!r||w.getBounds().x<r.bounds.x)throw Error('Test window is not on right display');}w.setSize(1350,900);});return {app,page,id};}
const action=(c,a)=>c.page.evaluate(a=>window.desktop.action(a),a);
async function drag(page,source,target,after=false){const dataTransfer=await page.evaluateHandle(()=>new DataTransfer()),bounds=await target.boundingBox();await source.dispatchEvent('dragstart',{dataTransfer});await target.dispatchEvent('dragover',{dataTransfer,clientY:bounds.y+(after?bounds.height-2:2)});assert.equal(await target.evaluate(e=>e.classList.contains('order-target')),true);await target.dispatchEvent('drop',{dataTransfer,clientY:bounds.y+(after?bounds.height-2:2)});await dataTransfer.dispose();}
try{
 const a=await client('PolishAdmin'),b=await client('PolishMember');const ids=[];
 for(const name of ['INFANTERIE','FOB','RECON','PILOTES']){const s=await action(a,{type:'create',join:false,name,kind:'Infanterie',mood:'Tactique',role:'Medic',roles:['Infanterie','Pilote','Medic','Libre','Builders','Recon']});ids.push(s.squads.at(-1).id);}
 const one=(await action(a,{type:'operationCreate',name:'OPÉRATION AUBE',kind:'Match',server:'Serveur de test',description:'Préparation avant match.',startsAt:''})).operations.at(-1),two=(await action(a,{type:'operationCreate',name:'OPÉRATION SOIR',kind:'Match',server:'',description:'',startsAt:''})).operations.at(-1);
 await action(a,{type:'operationAssign',squadId:ids[0],operationId:one.id});await action(a,{type:'operationAssign',squadId:ids[1],operationId:one.id});
 const roster=api.accounts.db.state.squads.find(q=>q.id===ids[0]);
 for(const [index,name] of ['Éclair','Benoît','Cédric','Diane','Enzo','Fabrice'].entries()){
  const playerId=(await api.accounts.register({name,password:'polish-password'})).state.currentUserId;
  await action(a,{type:'assign',squadId:roster.id,slotId:roster.slots[index].id,playerId});
 }
 const squadCard=a.page.locator('[data-squad="'+roster.id+'"]');
 assert.equal(await squadCard.locator('.squad-member-row').count(),4);
 await squadCard.locator('.card-roster-toggle').click();
 assert.equal(await squadCard.locator('.squad-member-row').count(),6);
 await squadCard.locator('.card-roster-toggle').click();
 assert.equal(await squadCard.locator('.squad-member-row').count(),4);
 const search=a.page.locator('#search');
 await search.fill('eclair');
 assert.equal(await a.page.locator('.squad-card').count(),1);
 await search.fill('operation aube');
 assert.equal(await a.page.locator('.squad-card').count(),2);
 await search.clear();
 await until(()=>a.page.locator('.squad-card').count().then(n=>n===4),'Cards synchronized');const detail=a.page.locator('[data-operation-details="'+one.id+'"]');assert.equal(await detail.getAttribute('open'),null);assert.ok((await a.page.locator('[data-operation="'+one.id+'"]').boundingBox()).height<130);await detail.locator('summary').click();assert.equal(await detail.evaluate(e=>e.open),true);
 await a.page.evaluate(()=>{window.__rail=document.querySelector('#channel-rail');window.__card=document.querySelector('.squad-card');window.__main=document.querySelector('.content-scroll');});await action(b,{type:'profile',name:'PolishMember',description:'Profil mis à jour'});await pause(350);assert.deepEqual(await a.page.evaluate(()=>[window.__rail===document.querySelector('#channel-rail'),window.__card===document.querySelector('.squad-card'),window.__main===document.querySelector('.content-scroll')]),[true,true,true]);assert.equal(await detail.evaluate(e=>e.open),true);
 await a.page.locator('[data-nav=command]').click();await a.page.locator('[data-nav=operations]').click();assert.equal(await detail.evaluate(e=>e.open),true);await detail.locator('summary').click();
 await a.page.locator('.card-menu').first().click();assert.equal(await a.page.getByRole('menuitem',{name:'Modifier l’escouade'}).isEnabled(),true);await a.page.keyboard.press('Escape');
 const rows=a.page.locator('[data-rail-group=squads] .rail-squad[data-id]'),voiceRow=id=>a.page.locator('.rail-squad[data-id="'+id+'"]');
 await drag(a.page,voiceRow(ids[3]),voiceRow(ids[2]));
 assert.equal(await rows.first().getAttribute('data-id'),ids[3]);
 await a.page.locator('[data-nav=settings]').click();await a.page.locator('[data-nav=operations]').click();
 assert.equal(await rows.first().getAttribute('data-id'),ids[3]);
 const general=a.page.locator('[data-chat-select=announcements]');
 await general.click({button:'right'});await a.page.locator('[data-channel-menu=pin]').click();
 assert.equal(await a.page.locator('#rail-text-channels .rail-text').first().getAttribute('data-chat-select'),'announcements');
 const toggle=a.page.locator('[data-operation="'+one.id+'"] .operation-toggle'),rosterPanel=a.page.locator('[data-operation-group="'+one.id+'"] .operation-squads');
 await toggle.click();
 assert.equal(await toggle.getAttribute('aria-expanded'),'false');
 assert.equal(await rosterPanel.isVisible(),false);
 await search.fill('eclair');
 assert.equal(await rosterPanel.isVisible(),true);
 await search.clear();
 assert.equal(await rosterPanel.isVisible(),false);
 await a.page.reload();await a.page.locator('[data-nav=operations]').waitFor();
 await until(()=>rows.count().then(n=>n===2),'Voice channels loaded after reload');
 assert.deepEqual(await rows.evaluateAll(r=>r.map(n=>n.dataset.id)),[ids[3],ids[2]]);
 assert.equal(await toggle.getAttribute('aria-expanded'),'false');
 await voiceRow(ids[2]).click({button:'right'});
 await a.page.getByRole('menuitem',{name:'Changer d’opération'}).click();
 await a.page.locator('#modal select[name=operation]').selectOption(one.id);
 await a.page.locator('#dialog-form [type=submit]').click();
 await a.page.locator('#modal').waitFor({state:'hidden'});
 assert.equal(await toggle.getAttribute('aria-expanded'),'true');
 assert.equal(await rosterPanel.locator('.squad-card').count(),3);
 await squadCard.locator('[data-action=detail]').click();
 assert.equal(await a.page.locator('.squad-vacancies th').textContent(),'1 poste libre');
 assert.equal(await a.page.locator('.squad-vacancies [data-action=assign]').count(),1);
 await a.page.locator('.squad-detail-nav [data-action=operations]').click();
 // Keyed patch updates only changed attributes/text. Runtime media and user input survive.
 const dom=await a.page.evaluate(async()=>{const {patchHTML}=await import('./src/dom-patch.mjs');const root=document.createElement('div');root.hidden=true;document.body.append(root);patchHTML(root,'<div id="stable"><input id="draft" value=""><span data-dom-key="counter">1</span><span data-dom-key="ring" class="speech-ring"></span></div>');const stable=root.firstChild,input=root.querySelector('input'),ring=root.querySelector('[data-dom-key=ring]');input.value='Brouillon';ring.classList.add('is-speaking');patchHTML(root,'<div id="stable"><input id="draft" value=""><span data-dom-key="counter">2</span><span data-dom-key="ring" class="speech-ring"></span></div>');const result={same:stable===root.firstChild,input:input===root.querySelector('input'),draft:input.value,ring:ring.classList.contains('is-speaking'),counter:root.querySelector('[data-dom-key=counter]').textContent};root.remove();return result;});assert.deepEqual(dom,{same:true,input:true,draft:'Brouillon',ring:true,counter:'2'});
 await a.page.locator('[data-nav=operations]').click();
 await a.page.emulateMedia({reducedMotion:'reduce'});
 await a.page.locator('.content-scroll').evaluate(el=>el.scrollTop=0);
 await a.page.locator('#toast.show').waitFor({state:'hidden',timeout:6000});
 await a.page.screenshot({path:path.join(dir,'operations.png')});
 assert.equal(await a.page.locator('.squad-card').first().evaluate(e=>getComputedStyle(e).transitionDuration),'0s');
 assert.deepEqual(errors,[]);console.log('POLISH PASS: compact operations, persistent expanded details, stable DOM under remote update, card menu, compact player previews, search, voice order, saved collapse and operation assignment from the menu, reduced motion and right-display placement. '+dir);
}catch(error){for(const [i,app]of apps.entries())try{const page=await app.firstWindow();await page.screenshot({path:path.join(dir,'failure-'+i+'.png')});console.log('CLIENT',i,'TOAST',await page.locator('#toast').textContent());}catch{}throw error;}finally{for(const app of apps.reverse())await app.close().catch(()=>{});await api.close();}
