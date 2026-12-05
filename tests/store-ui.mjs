import {_electron as electron} from 'playwright';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {dismissStartup} from './startup-test-helper.mjs';
const root=path.resolve(import.meta.dirname,'..'),dir=await fs.mkdtemp(path.join(root,'artifacts/store-ui-')),exe=path.join(root,'store-dist/preview/win-unpacked/HEXAGONE.exe'),errors=[];
const env={...process.env,HEX_DATA_DIR:path.join(dir,'profile'),HEX_TEST_DISPLAY:'right',HEX_OFFLINE:'1'};delete env.ELECTRON_RUN_AS_NODE;delete env.HEX_SERVER_URL;delete env.UMBRA_SERVER_URL;
const app=await electron.launch({executablePath:exe,args:[],env});
try{
 const page=await app.firstWindow();page.on('pageerror',e=>errors.push(e.message));await page.locator('#auth-form').waitFor();
 const status=await page.evaluate(()=>window.desktop.updatesStatus());assert.equal(status.phase,'store');assert.equal(status.preview,true);assert.equal(status.startup,false);
 await page.locator('#auth-name').fill('StoreTest');await page.locator('#auth-password').fill('isolated-store-test-password');await page.locator('#auth-form [type=submit]').click();await page.locator('#tour-skip').click();await dismissStartup(page);
 await page.locator('[data-nav=settings]').click();await page.locator('[data-action=settingsTab][data-tab=application]').click();
 assert.match(await page.locator('#updates-panel-body').textContent(),/Préparation Microsoft Store/);assert.equal(await page.locator('#updates-panel-body [data-action=updatesCheck]').isDisabled(),true);assert.equal(await page.locator('[data-action=updatesInstall]').count(),0);assert.equal(await page.locator('[data-action=updateNow]').count(),0);
 const geometry=await app.evaluate(({BrowserWindow,screen})=>{const b=BrowserWindow.getAllWindows()[0].getBounds(),p=screen.getPrimaryDisplay();return b.x>=p.bounds.x+p.bounds.width;});assert.equal(geometry,true);
 await page.screenshot({path:path.join(dir,'store-settings.png')});assert.deepEqual(errors,[]);console.log('STORE UI PASS: Store updater mode, no website EXE installer, clearly marked unpublished preview, isolated profile and right display. '+dir);
}finally{await app.close();}
