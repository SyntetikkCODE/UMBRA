import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import {_electron as electron} from 'playwright';

const root=path.resolve(import.meta.dirname,'..');
const dir=await fs.mkdtemp(path.join(root,'artifacts','migration-startup-'));
const profile=path.join(dir,'profile'),boot=path.join(dir,'bootstrap');
await fs.mkdir(boot);
const env={...process.env,HEX_DATA_DIR:profile,HEX_OFFLINE:'1',HEX_TEST_DISPLAY:'right'};
delete env.ELECTRON_RUN_AS_NODE;
const archive=process.env.HEX_TEST_ARCHIVE;
await fs.writeFile(path.join(boot,'package.json'),JSON.stringify({name:'hex-migration-test',version:'1.0.1',main:'main.cjs'}));
await fs.writeFile(path.join(boot,'main.cjs'),`
const {BrowserWindow,dialog}=require('electron');
globalThis.nativeErrors=[];
dialog.showErrorBox=(_title,message)=>nativeErrors.push(message);
const load=BrowserWindow.prototype.loadURL;
BrowserWindow.prototype.loadURL=function(url,...args){
 if(url==='hex://app/brand-migration.html')return Promise.reject(Object.assign(new Error('Failed to read legacy origin'),{code:'ERR_ABORTED'}));
 return load.call(this,url,...args);
};
require(${JSON.stringify(path.join(archive||root,'main.cjs'))});
`);

const app=await electron.launch({args:[boot],env});
try{
 const page=await app.firstWindow();
 await page.locator('#auth-form').waitFor({timeout:12000});
 assert.deepEqual(await app.evaluate(()=>globalThis.nativeErrors),[]);
 assert.equal(await page.evaluate(()=>localStorage.getItem('hex:origin-migrated:v1')),null);
 assert.equal((await page.evaluate(()=>window.desktop.updatesStatus())).startup,false);
}finally{await app.close();}

const retried=await electron.launch({args:[root],env});
try{
 const page=await retried.firstWindow();
 await page.locator('#auth-form').waitFor();
 assert.equal(await page.evaluate(()=>localStorage.getItem('hex:origin-migrated:v1')),'yes');
 console.log('Une migration interrompue laisse démarrer HEXAGONE et reprend au lancement suivant.');
}finally{await retried.close();}
