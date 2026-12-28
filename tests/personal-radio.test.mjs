import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {createRequire} from 'node:module';import {EventEmitter} from 'node:events';
import {fixture} from './fixture.mjs';import {reduce} from '../src/model.mjs';import {voiceChannels} from '../server/routing.mjs';import {RoomAccess} from '../server/room-access.mjs';import {VoiceVisits} from '../server/voice-visits.mjs';import {validateRadioBindings,nativeBindings} from '../src/custom-shortcuts.mjs';import {SHORTCUT_KEYS} from '../src/shortcut-keys.mjs';import {searchSettings,settingsTabs} from '../src/settings-navigation.mjs';import {startApi} from '../server/api.mjs';
import {voiceOverlayState} from '../src/overlay-state.mjs';
const require=createRequire(import.meta.url),{createPtt}=require('../src/ptt.cjs'),{UiohookKey}=require('uiohook-napi'),base={primary:'F8',leaders:'F9',broadcast:'F10'},radio=(key='F7',squadIds=['clodo'])=>({id:'radio_personal',name:'FOB',key,label:key,squadIds});
test('Personal bindings retain keys without targets, support more than 20 slots and reject all cross-category conflicts',()=>{
 const keys=SHORTCUT_KEYS.filter(k=>!Object.values(base).includes(k)&&!k.startsWith('Gamepad')&&!k.startsWith('Joystick'));
 const radios=keys.slice(0,35).map((key,i)=>({...radio(key,[]),id:'radio_'+i}));assert.equal(validateRadioBindings(base,[],radios).length,35);assert.equal(Object.keys(nativeBindings(base,[],{},radios)).length,38);
 assert.deepEqual(validateRadioBindings(base,[],[radio('F7',['clodo','clodo'])])[0].squadIds,['clodo']);
 for(const value of [[radio('F8')],[radio(),radio('F6')],[{...radio(),name:''}],[{...radio(),squadIds:[null]}]])assert.throws(()=>validateRadioBindings(base,[],value));
 assert.throws(()=>nativeBindings(base,[{id:'custom_a',action:'toggleMute',key:'F7',label:'F7'}],{},[radio()]));assert.throws(()=>nativeBindings({...base,primary:'Quote'},[],{},[{...radio('Backquote'),label:'²'}]));
});
test('Native keyboard hook accepts personal radio identifiers, with press/repeat/release independent from squad PTT',()=>{
 const hook=new EventEmitter(),sent=[];hook.start=()=>{};hook.stop=()=>{};const ptt=createPtt(s=>sent.push(s),hook);ptt.start(nativeBindings(base,[],{},[radio()]));hook.emit('keydown',{keycode:UiohookKey.F7});assert.equal(sent.at(-1).radio_personal,true);const n=sent.length;hook.emit('keydown',{keycode:UiohookKey.F7});assert.equal(sent.length,n);hook.emit('keydown',{keycode:UiohookKey.F8});hook.emit('keyup',{keycode:UiohookKey.F7});assert.equal(sent.at(-1).radio_personal,false);assert.equal(sent.at(-1).primary,true);ptt.stop();
});
test('Personal calls reach every selected squad member, without granting the caller access to listen to another squad',()=>{
 const s=fixture(),call=voiceChannels(s,'miko',{radioTargets:['clodo','fob']}),target=call.find(c=>c.kind==='direct:clodo');assert.equal(target.canPublish,true);assert.equal(target.canSubscribe,false);assert.equal(target.room,voiceChannels(s,'fraisou').find(c=>c.kind==='direct:clodo').room);assert.equal(target.room,voiceChannels(s,'bast').find(c=>c.kind==='direct:clodo').room);assert.ok(!voiceChannels(s,'sev').some(c=>c.room===target.room));assert.ok(!call.some(c=>c.kind==='leaders'));assert.equal(call.filter(c=>c.kind==='direct:hotzone').length,1);
 const own=voiceChannels(s,'miko',{radioTargets:['hotzone']}).find(c=>c.kind==='direct:hotzone');assert.equal(own.canPublish,true);assert.equal(own.canSubscribe,true);
});
test('Targeted radio remains separated between squads gathered in the same briefing; a forced guest loses radio listening on departure',()=>{
 let s=fixture();s.currentUserId='swade';s=reduce(s,{type:'operationCreate',name:'RADIO',kind:'Match',description:'',server:'',startsAt:''});const op=s.operations[0].id;s=reduce(s,{type:'briefingJoin',operationId:op,squadId:'hotzone'});s.currentUserId='bast';s=reduce(s,{type:'operationJoin',operationId:op,squadId:'clodo'});s=reduce(s,{type:'briefingJoin',operationId:op,squadId:'clodo'});
 const a=voiceChannels(s,'miko'),b=voiceChannels(s,'fraisou');assert.equal(a[0].room,b[0].room);assert.notEqual(a.find(c=>c.personal).room,b.find(c=>c.personal).room);
 const access=new RoomAccess(),visits=new VoiceVisits(),options={epoch:'test',roomAccess:access};visits.set('sev','hotzone');const guest=visits.plan(s,'sev',options);for(const c of guest)visits.record(s,'sev',c,options);const before=guest.find(c=>c.personal).room;visits.clear('sev');assert.notEqual(visits.plan(s,'miko',options).find(c=>c.personal).room,before);assert.ok(!visits.plan(s,'sev',options).some(c=>c.room===before));
});
test('Removing membership rotates the private receive room while additions keep it stable',()=>{
 let s=fixture();const access=new RoomAccess(),get=()=>voiceChannels(s,'swade',{roomAccess:access}).find(c=>c.personal).room,before=get();s=reduce(s,{type:'remove',squadId:'hotzone',playerId:'miko'});assert.notEqual(get(),before);
});
test('Settings have separate overlay, audio, video, sounds and diagnostics pages; member administration stays admin-only',()=>{
 const ids=settingsTabs(false).map(([id])=>id);for(const id of ['voice','transmission','video','sounds','diagnostics','overlay','shortcuts','account','application','network','updates','backups','patchnotes'])assert.ok(ids.includes(id));assert.ok(!ids.includes('members'));assert.ok(settingsTabs(true).some(([id])=>id==='members'));assert.equal(ids.length,new Set(ids).size);
});
test('Settings search uses French keywords without exposing admin pages to members',()=>{
 const ids=(admin,query)=>searchSettings(admin,query).flatMap(([, ,tabs])=>tabs.map(([id])=>id));
 assert.deepEqual(ids(false,'sensibilite gate'),['transmission']);
 assert.deepEqual(ids(false,'écran qualité'),['video']);
 assert.deepEqual(ids(true,'mot de passe'),['members']);
 assert.deepEqual(ids(false,'mot de passe'),[]);
});
test('Overlay selects the audible destination of a multi-squad call and hides publish-only radio rooms',()=>{
 const state=fixture();state.currentUserId='miko';const source={state:'connected',remoteParticipants:new Map([['bast',{}]])},primary={channel:{label:'HOTZONE'},room:{state:'connected',remoteParticipants:new Map()}},incoming={channel:{canSubscribe:true},room:source},outgoing={channel:{canSubscribe:false},room:source},voice={enabled:true,rooms:new Map([['primary',primary],['direct:fob',outgoing],['direct:hotzone',incoming]])},events=new Map([['bast',{speaking:true,channel:'direct:fob',channels:['direct:fob','direct:hotzone']}]]);
 const payload=voiceOverlayState(voice,state,events,new Map(),true);assert.equal(payload.speakers.find(p=>p.id==='bast').channel,'radio');const {overlayPayload}=require('../src/overlay-model.cjs');assert.ok(overlayPayload(payload).speakers.some(p=>p.id==='bast'&&p.speaking));voice.rooms.delete('direct:hotzone');assert.ok(!voiceOverlayState(voice,state,events,new Map(),true).speakers.some(p=>p.id==='bast'));
});
test('API grants publish-only direct radio, microphone only, and rejects unknown destinations',async()=>{
 const dir=await fs.mkdtemp(path.resolve('artifacts/radio-grants-')),api=await startApi({dataDir:dir,port:0,apiKey:'test',apiSecret:'0'.repeat(64),livekitUrl:'http://127.0.0.1:65530',publicVoiceUrl:'ws://127.0.0.1:65530',joinCode:'test'});
 try{const a=(await api.accounts.register({name:'RadioAdmin',password:'test-password'})).state.currentUserId,b=(await api.accounts.register({name:'RadioMember',password:'test-password',joinCode:'test'})).state.currentUserId;await api.accounts.action({type:'create',name:'TARGET',kind:'Infanterie',mood:'Tactique',role:'Medic',roles:[]},a);const id=api.accounts.db.state.squads[0].id,session=await api.issue(b),headers={Authorization:'Bearer '+session.token},base='http://127.0.0.1:'+api.port;
  const response=await fetch(base+'/voice/plan?radioSquads='+encodeURIComponent(JSON.stringify([id])),{headers}),plan=await response.json();assert.equal(response.status,200);const route=plan.channels.find(c=>c.personal),claims=JSON.parse(Buffer.from(route.token.split('.')[1],'base64url'));assert.equal(claims.video.canSubscribe,false);assert.equal(claims.video.canPublish,true);assert.deepEqual(claims.video.canPublishSources,['microphone']);
  assert.equal((await fetch(base+'/voice/plan?radioSquads='+encodeURIComponent('["unknown"]'),{headers})).status,400);
 }finally{await api.close();}
});
