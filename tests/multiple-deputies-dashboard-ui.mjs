import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {fixture} from './dashboard-fixture.mjs';
import {DashboardSquads} from '../server/dashboard-squads.mjs';

const closers=[];
const s=await fixture({after:fn=>closers.push(fn)});
const actions=new DashboardSquads(s.accounts);
const expectMove=(page,click)=>Promise.all([
 page.waitForResponse(response=>response.url().endsWith('/api/squads')&&response.request().method()==='POST'&&response.ok()),
 click()
]);
let browser;
try{
 const c=(await s.accounts.register({name:'OtherDeputy',password:'isolated-password'})).state.currentUserId;
 const act=action=>actions.action({userId:s.a,revision:actions.snapshot(s.a).revision,action});
 const squad=(await act({type:'create',formation:'fixed',name:'FIXED DEPUTIES',role:'Infanterie',roles:['Medic','Builders'],kind:'Infanterie',mood:'Tactique'})).squads[0];
 for(const [index,id] of [s.a,s.b,c].entries()){
  await act({type:'move',squadId:squad.id,slotId:squad.slots[index].id,playerId:id});
 }
 browser=await chromium.launch({channel:'chrome',headless:true});
 const page=await browser.newPage({viewport:{width:1600,height:1000}});
 page.setDefaultTimeout(7500);
 const errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 await page.goto(s.origin+'/bot/');
 await page.locator('[name=name]').fill('TestAdmin');
 await page.locator('[name=password]').fill('isolated-password');
 await page.locator('.login-submit').click();
 await page.locator('#view-overview').waitFor();
 async function openSettings(){
  await page.locator('[data-squad-filter=fixed]').click();
  await page.locator('[data-squad-setup]').click();
 }
 await page.locator('.nav-link[href="#evening"]').click();
 await openSettings();
 const deputy=id=>page.locator('[data-squad-deputy][value="'+id+'"]');
 for(const id of [s.b,c])await expectMove(page,()=>deputy(id).check());
 assert.deepEqual(s.accounts.db.state.squads[0].deputyIds,[s.b,c]);
 await page.locator('[data-squad-setup]').click();
 assert.equal(await page.locator('.assigned .badge').filter({hasText:'Adjoint'}).count(),2);
 await fs.mkdir('artifacts/multiple-deputies-dashboard',{recursive:true});
 await page.screenshot({path:'artifacts/multiple-deputies-dashboard/two-deputies.png'});
 await page.locator('[data-squad-setup]').click();
 await expectMove(page,()=>deputy(s.b).uncheck());
 assert.deepEqual(s.accounts.db.state.squads[0].deputyIds,[c]);
 await page.reload();
 await openSettings();
 await deputy(c).waitFor();
 assert.equal(await deputy(c).isChecked(),true);
 assert.equal(await deputy(s.b).isChecked(),false);
 assert.deepEqual(errors,[]);
 console.log('MULTIPLE DEPUTIES WEB UI PASS: checkboxes, badges, targeted removal and persisted reload.');
}finally{
 await browser?.close();
 for(const close of closers.reverse())await close();
}
