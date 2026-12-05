import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),{readDistribution,storeUrl}=require('../src/distribution.cjs'),{createUpdates}=require('../src/updates.cjs'),{storeConfig,validateIdentity}=require('../build/store-config.cjs');
const identity={identityName:'12345Test.HEXAGONE',publisher:'CN=12345678-1234-1234-1234-123456789abc',publisherDisplayName:'Test & Éditeur',productId:'9N1234567890'};
async function temporary(t){const root=await fs.mkdtemp(path.join(os.tmpdir(),'hex-store-'));t.after(()=>fs.rm(root,{recursive:true,force:true}));return root;}
test('Store build requires all Partner Center values and refuses example or malformed identities',()=>{
 assert.deepEqual(validateIdentity(identity),identity);
 for(const change of [{identityName:'HEXAGONE.PackagingPreview'},{publisher:'CN=My certificate'},{publisherDisplayName:''},{productId:'https://evil.test'},{unexpected:true}])assert.throws(()=>validateIdentity({...identity,...change}));
 assert.throws(()=>storeConfig({identity:undefined}));const preview=storeConfig({preview:true});assert.equal(preview.appx.identityName,'HEXAGONE.PackagingPreview');assert.equal(preview.publish,null);assert.equal(preview.appx.electronUpdaterAware,false);
 const production=storeConfig({identity});assert.equal(production.appx.publisherDisplayName,'Test &amp; Éditeur');assert.ok(production.appx.capabilities.includes('runFullTrust'));assert.match(production.appx.artifactName,/\.msix$/);
});
test('Store marker is embedded outside the ASAR and preview packages cannot masquerade as submission builds',async t=>{
 const root=await temporary(t);await fs.mkdir(path.join(root,'resources'));await storeConfig({root,preview:true}).afterPack({appOutDir:root});
 const preview=readDistribution({isPackaged:true,resourcesPath:path.join(root,'resources'),windowsStore:false});assert.deepEqual(preview,{channel:'microsoft-store',preview:true,productId:null});
 await storeConfig({root,identity}).afterPack({appOutDir:root});assert.deepEqual(readDistribution({isPackaged:true,resourcesPath:path.join(root,'resources'),windowsStore:false}),{channel:'microsoft-store',preview:false,productId:identity.productId});
 assert.deepEqual(readDistribution({isPackaged:false,resourcesPath:path.join(root,'resources'),windowsStore:false}),{channel:'direct'});
});
test('Windows package identity is sufficient; malformed metadata cannot inject an external update link',async t=>{
 const root=await temporary(t);assert.equal(readDistribution({windowsStore:true,resourcesPath:root}).channel,'microsoft-store');await fs.writeFile(path.join(root,'store-distribution.json'),'{bad');assert.equal(readDistribution({isPackaged:true,windowsStore:false,resourcesPath:root}).channel,'direct');
 await fs.writeFile(path.join(root,'store-distribution.json'),JSON.stringify({schema:1,channel:'microsoft-store',productId:'https://evil.test'}));const found=readDistribution({isPackaged:true,windowsStore:false,resourcesPath:root});assert.equal(storeUrl(found.productId),'ms-windows-store://downloadsandupdates');
});
test('Store app never starts NSIS, polls its manifest or interrupts voice; only an explicit click opens the Store',async()=>{
 const opened=[];let before=0,download=0;const updates=createUpdates({app:{getVersion:()=> '0.23.1',isPackaged:true},distribution:{channel:'microsoft-store',preview:false,productId:identity.productId},isInstalled:true,makeUpdater:()=>{download++;throw Error('NSIS must not run');},beforeInstall:async()=>before++,openStore:async url=>opened.push(url)});
 await updates.ready;await updates.start();await updates.probe();assert.equal(updates.status().phase,'store');assert.equal(updates.status().startup,false);assert.deepEqual(opened,[]);await updates.check();assert.deepEqual(opened,['ms-windows-store://pdp/?ProductId='+identity.productId]);await assert.rejects(updates.install(),/Microsoft Store/);updates.stop();assert.equal(download,0);assert.equal(before,0);
});
test('Preview Store package cannot open a nonexistent listing or install the website release',async()=>{
 const updates=createUpdates({app:{getVersion:()=> '0.23.1'},distribution:{channel:'microsoft-store',preview:true},makeUpdater:()=>{throw Error('Unexpected updater');},openStore:async()=>{throw Error('Unexpected browser');}});
 await updates.start();await assert.rejects(updates.check(),/préparation locale/);await assert.rejects(updates.install(),/Microsoft Store/);assert.equal(updates.status().preview,true);
});
