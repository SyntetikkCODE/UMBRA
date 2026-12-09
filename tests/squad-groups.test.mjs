import {test} from 'node:test';import assert from 'node:assert/strict';
import {fixture} from './fixture.mjs';import {reduce,validateState} from '../src/model.mjs';
import {squadGroups,channelGroup,GroupPreferences} from '../src/squad-groups.mjs';
import {SQUAD_ICONS,squadAppearance,validateAppearance} from '../src/squad-appearance.mjs';
import {squadIcons} from '../assets/squad-icons.mjs';
const operation={type:'operationCreate',name:'MIXED',kind:'Match',description:'',server:'',startsAt:''};
test('Operation categories take priority over formation and retain personal squad order without mutating state',()=>{
 let s=fixture();s.squads[0].formation='fixed';s.squads[2].formation='fixed';s=reduce(s,{...operation,squadIds:['hotzone','clodo']});const before=structuredClone(s),groups=squadGroups(s,[...s.squads].reverse());assert.deepEqual(groups.map(g=>g.id),['operation:'+s.operations[0].id,'fixed','temporary']);assert.deepEqual(groups.map(g=>g.squads.map(q=>q.id)),[['clodo','hotzone'],['reco'],['fob']]);assert.deepEqual(s,before);
});
test('Squad text channels follow their own operation or formation; team channels stay common',()=>{
 let s=fixture();s.squads[0].formation='fixed';assert.equal(channelGroup(s,{scope:'squad',squadId:'hotzone'}),'fixed');assert.equal(channelGroup(s,{scope:'squad',squadId:'clodo'}),'temporary');s=reduce(s,{...operation,squadIds:['hotzone']});assert.equal(channelGroup(s,{scope:'squad',squadId:'hotzone'}),'operation:'+s.operations[0].id);assert.equal(channelGroup(s,{scope:'team'}),'team');assert.equal(channelGroup(s,{scope:'squad',squadId:'missing'}),'team');
});
test('Collapsed categories persist independently per surface, server and account and tolerate invalid storage',()=>{
 const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)},a=new GroupPreferences(()=> 'server|a',storage),b=new GroupPreferences(()=> 'server|b',storage);a.toggle('page','fixed');assert.equal(new GroupPreferences(()=> 'server|a',storage).collapsed('page','fixed'),true);assert.equal(a.collapsed('rail','fixed'),false);assert.equal(b.collapsed('page','fixed'),false);a.toggle('page','fixed');assert.equal(a.collapsed('page','fixed'),false);values.set('hex-squad-groups:server|a','invalid');assert.deepEqual(a.read(),[]);
});
test('Admin can enroll fixed and temporary squads at operation creation, atomically removing former briefing enrollment',()=>{
 let s=fixture();s.squads[0].formation='fixed';s=reduce(s,{...operation,name:'OLD',squadIds:['hotzone']});const old=s.operations[0].id;s=reduce({...s,currentUserId:'swade'},{type:'briefingJoin',operationId:old,squadId:'hotzone'});s=reduce({...s,currentUserId:'me'},{...operation,squadIds:['hotzone','clodo']});assert.deepEqual(s.operations[0].squadIds,[]);assert.deepEqual(s.operations[0].briefingSquadIds,[]);assert.deepEqual(s.operations[1].squadIds,['hotzone','clodo']);assert.equal(validateState(s),s);
});
test('Operation selection rejects unknown or duplicate squads and cannot let a leader enroll another squad',()=>{
 const s=fixture(),before=structuredClone(s);for(const squadIds of [['missing'],['hotzone','hotzone'],'hotzone'])assert.throws(()=>reduce(s,{...operation,squadIds}),/invalide/);assert.throws(()=>reduce({...s,currentUserId:'swade'},{...operation,squadIds:['clodo']}),/admin/);assert.deepEqual(reduce({...s,currentUserId:'swade'},{...operation,squadIds:['hotzone']}).operations[0].squadIds,['hotzone']);assert.deepEqual(reduce(s,{...operation,squadIds:[]}).operations[0].squadIds,[]);assert.deepEqual(s,before);
});
test('Squad picker offers five icons and old Radio/Defense choices remain readable without offering them again',()=>{
 assert.deepEqual(SQUAD_ICONS.map(([,label])=>label),['Infanterie','Recon','FOB','Tank / Driver','Pilote']);assert.doesNotThrow(()=>validateAppearance({icon:'radio'}));assert.equal(squadAppearance({icon:'radio'}).icon,'shield');assert.equal(squadAppearance({icon:'shield'}).icon,'shield');for(const id of ['shield','squad','box'])assert.match(squadIcons[id],/<svg/);
});
