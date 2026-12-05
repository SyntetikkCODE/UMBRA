import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {Accounts} from '../src/accounts.mjs';
import {migratePreferences} from '../src/legacy-preferences.mjs';
const require=createRequire(import.meta.url),{legacy,profileDirectory,canonicalServerUrl,migrateEnvironment,isInstalled}=require('../src/legacy-brand.cjs'),{RememberedSession}=require('../src/remembered-session.cjs');
async function temporary(t){const root=await fs.mkdtemp(path.join(os.tmpdir(),'hex-migration-'));t.after(()=>fs.rm(root,{recursive:true,force:true}));return root;}
test('Profile migration copies accounts, encrypted session and Chromium storage without modifying the original',async t=>{
 const root=await temporary(t),source=path.join(root,legacy.profile);await fs.mkdir(path.join(source,'Local Storage'),{recursive:true});await fs.mkdir(path.join(source,'Cache'));
 for(const [file,value]of [[legacy.accounts,'accounts'],['remembered-session.bin','encrypted'],['connection.json','preferences'],['Local Storage/leveldb','origin-data'],['Cache/cache','excluded']])await fs.writeFile(path.join(source,file),value);
 const target=profileDirectory(root,{});assert.equal(path.basename(target),'HEXAGONE');
 assert.equal(await fs.readFile(path.join(target,'hex-accounts.json'),'utf8'),'accounts');assert.equal(await fs.readFile(path.join(source,legacy.accounts),'utf8'),'accounts');
 assert.equal(await fs.readFile(path.join(target,'remembered-session.bin'),'utf8'),'encrypted');assert.equal(await fs.readFile(path.join(target,'Local Storage/leveldb'),'utf8'),'origin-data');await assert.rejects(fs.access(path.join(target,'Cache')));
 await fs.writeFile(path.join(target,'connection.json'),'newer settings');assert.equal(profileDirectory(root,{}),target);assert.equal(await fs.readFile(path.join(target,'connection.json'),'utf8'),'newer settings');
});
test('An isolated profile bypasses migration and explicit HEX environment settings take priority',async t=>{
 const root=await temporary(t),env={UMBRA_DATA_DIR:path.join(root,'old'),HEX_DATA_DIR:path.join(root,'test')};assert.equal(profileDirectory(root,env),env.HEX_DATA_DIR);assert.deepEqual(await fs.readdir(root),[]);
 assert.equal(migrateEnvironment({UMBRA_OFFLINE:'1'}).HEX_OFFLINE,'1');assert.equal(migrateEnvironment({UMBRA_OFFLINE:'1',HEX_OFFLINE:'0'}).HEX_OFFLINE,'0');
});
test('Old account data is validated and migrated; damaged current data never falls back to an old copy',async t=>{
 const root=await temporary(t),original=new Accounts(root);await original.open();const before=await original.register({name:'MigrationTest',password:'migration-password'});await original.tutorialDone();await fs.rename(original.file,path.join(root,legacy.accounts));
 const migrated=new Accounts(root);await migrated.open();const after=await migrated.login({name:'MigrationTest',password:'migration-password'});assert.equal(after.state.currentUserId,before.state.currentUserId);assert.equal(after.tutorialSeen,true);assert.equal(path.basename(migrated.file),'hex-accounts.json');await fs.access(path.join(root,legacy.accounts));
 await fs.writeFile(migrated.file,'BROKEN');await assert.rejects(new Accounts(root).open(),/conservé/);assert.equal(await fs.readFile(migrated.file,'utf8'),'BROKEN');
});
test('Invalid old accounts remain untouched and do not create an empty replacement',async t=>{
 const root=await temporary(t);await fs.writeFile(path.join(root,legacy.accounts),'BROKEN');const a=new Accounts(root);await assert.rejects(a.open(),/conservé/);await assert.rejects(fs.access(a.file));assert.equal(await fs.readFile(path.join(root,legacy.accounts),'utf8'),'BROKEN');
});
test('Preference migration preserves shortcuts, gains and server-scoped choices without replacing newer values',()=>{
 const storage=Object.assign(Object.create({getItem(key){return this[key]??null;},setItem(key,value){this[key]=value;}}),{'umbra-voice':'old shortcuts','hex-voice':'new shortcuts','umbra-player-volumes:https://lotus-order.fr/umbra-api|id':'{"peer":230}','hex-members:https://lotus-order.fr/umbra-api|id':'collapsed','umbra-camera-device':'camera'});
 migratePreferences(storage);assert.equal(storage['hex-voice'],'new shortcuts');assert.equal(storage['hex-player-volumes:https://hexagone.lotus-order.fr/api|id'],'{"peer":230}');assert.equal(storage['hex-members:https://hexagone.lotus-order.fr/api|id'],'collapsed');assert.equal(storage['hex-camera-device'],'camera');migratePreferences(storage);assert.equal(storage['hex-voice'],'new shortcuts');
});
test('Remembered sessions accept the renamed team endpoint and reject a different server',async t=>{
 const root=await temporary(t),storage={isEncryptionAvailable:()=>true,encryptString:value=>Buffer.from(value),decryptString:value=>value.toString()},session=new RememberedSession(root,storage);
 await session.save({base:'https://lotus-order.fr/umbra-api',token:'a'.repeat(64)});assert.equal((await session.load(canonicalServerUrl('https://lotus-order.fr/umbra-api'))).token,'a'.repeat(64));assert.equal(await session.load('https://unrelated.test/api'),null);
 await fs.writeFile(path.join(root,legacy.marker),'');assert.equal(isInstalled(root),true);await fs.rename(path.join(root,legacy.marker),path.join(root,'hex-installed'));assert.equal(isInstalled(root),true);
});
test('Installer keeps its upgrade identity and ships only the renamed audio helper',async()=>{
 const root=path.resolve(import.meta.dirname,'..'),config=JSON.parse(await fs.readFile(path.join(root,'electron-builder.json'))),{UUID}=require('builder-util-runtime');
 assert.equal(config.appId,'fr.lotus-order.hex');assert.equal(config.nsis.guid,UUID.v5('fr.lotus-order.umbra',UUID.parse('50e065bc-3134-11e6-9bab-38c9862bdaf3')));assert.deepEqual(config.extraResources,[{from:'native/bin/HEX.AudioCapture.exe',to:'HEX.AudioCapture.exe'}]);
});
