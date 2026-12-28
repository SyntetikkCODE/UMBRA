import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {Accounts} from '../src/accounts.mjs';
import {membership,reduce,upgradeState,validateState} from '../src/model.mjs';
import {fixture} from './fixture.mjs';
import {ChatStore} from '../server/chat.mjs';
import {voiceChannels} from '../server/routing.mjs';

const create={type:'create',name:'Nouvelle squad',kind:'Infanterie',mood:'Tactique',role:'Medic',roles:['Libre']};

test('Former fixed squads keep their slots and operation, and duplicate players keep their previous active squad',()=>{
 const old=fixture(),[fixed,temporary]=old.squads;
 fixed.formation='fixed';
 fixed.deputyId='regret';
 temporary.formation='temporary';
 temporary.slots[1].playerId=fixed.leaderId;
 old.operations=[{id:'op',name:'Opération en cours',description:'',type:'Match',phase:'Briefing',server:'',startsAt:'',createdBy:'me',squadIds:[fixed.id],briefingSquadIds:[fixed.id]}];
 const state=upgradeState(old);
 assert.equal(validateState(state),state);
 assert.equal(membership(state,'swade').id,temporary.id);
 assert.equal(state.squads[0].slots.length,fixed.slots.length);
 assert.equal(state.squads[0].slots[0].playerId,null);
 assert.equal(state.squads[0].leaderId,'regret');
 assert.deepEqual(state.operations,old.operations);
 assert.deepEqual(upgradeState(state),state);
 assert.equal(fixed.leaderId,'swade');
});

test('Switching squads validates the source and destination atomically, promotes the deputy, and changes vocal access',()=>{
 let state=reduce(fixture(),{type:'deputy',squadId:'hotzone',playerId:'regret'});
 state.currentUserId='swade';
 const target=state.squads[1];
 const move={type:'join',squadId:target.id,slotId:target.slots[1].id,sourceSquadId:'hotzone'};
 assert.throws(()=>reduce(state,{...move,slotId:target.slots[0].id}),/disponible/);
 assert.throws(()=>reduce(state,{...move,sourceSquadId:'reco'}),/affectation/);
 assert.equal(membership(state).id,'hotzone');
 state=reduce(state,move);
 assert.equal(membership(state).id,target.id);
 assert.equal(state.squads[0].leaderId,'regret');
 assert.equal(voiceChannels(state,'swade')[0].squadId,target.id);
 assert.throws(()=>voiceChannels(state,'swade',{visitSquadId:'hotzone'}),/réservé/);
 const chat=new ChatStore('unused');
 chat.db={channels:[],channelOverrides:{}};
 assert.ok(chat.channels(state,'swade').every(channel=>channel.scope!=='squad'));
});

test('Only admins can directly transfer another player, and creating and joining a squad is an explicit switch',()=>{
 let state=fixture();
 const target=state.squads[1],transfer={type:'transferPlayer',sourceSquadId:'hotzone',squadId:target.id,slotId:target.slots[1].id,playerId:'miko'};
 assert.throws(()=>reduce({...state,currentUserId:'bast'},transfer),/admins/);
 state=reduce(state,transfer);
 assert.equal(membership(state,'miko').id,target.id);
 assert.throws(()=>reduce(state,transfer),/Place|affectation/);
 state=reduce({...state,currentUserId:'miko'},{...create,sourceSquadId:target.id});
 assert.equal(membership(state,'miko').id,state.squads.at(-1).id);
 assert.equal(state.squads[1].slots[1].playerId,null);
 assert.equal(state.squads.at(-1).leaderId,'miko');
});

test('Opening an old account database migrates double memberships and a subsequent save stays migrated',async t=>{
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'hex-squad-migration-'));
 t.after(()=>fs.rm(root,{recursive:true,force:true}));
 const accounts=new Accounts(root);await accounts.open();
 const password='isolated-password',id=(await accounts.register({name:'MigrationPlayer',password})).state.currentUserId;
 const db=structuredClone(accounts.db);
 const first=reduce(db.state,create),historical={...first.squads[0],formation:'fixed'};
 const [,unoccupied]=reduce(first,{...create,join:false}).squads;
 const active={...unoccupied,leaderId:id,slots:unoccupied.slots.map((slot,i)=>({...slot,playerId:i===0?id:null}))};
 db.state.squads=[historical,active];
 await accounts.commit(db);
 const reopened=new Accounts(root);await reopened.open();
 const {state}=await reopened.login({name:'MigrationPlayer',password});
 assert.equal(membership(state).id,active.id);
 assert.equal(state.squads[0].formation,'temporary');
 assert.equal(state.squads[0].leaderId,null);
 assert.equal(state.squads[0].slots[0].playerId,null);
 await reopened.action({type:'moveSlot',squadId:active.id,slotId:active.slots[1].id});
 const check=new Accounts(root);await check.open();
 assert.equal(membership(check.db.state,id).slots[1].playerId,id);
});
