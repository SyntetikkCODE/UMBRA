import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './fixture.mjs';
import {reduce,operationVoiceLink,validateState} from '../src/model.mjs';
import {primaryDestination} from '../src/audio.mjs';
import {RoomAccess} from '../server/room-access.mjs';
import {VoiceVisits} from '../server/voice-visits.mjs';

const operationFields={kind:'Match',description:'',server:'',startsAt:''};
function setup(){
 const first=reduce(fixture(),{type:'operationCreate',name:'OP ALPHA',...operationFields,squadIds:['hotzone','clodo','reco']});
 const state=reduce(first,{type:'operationCreate',name:'OP BRAVO',...operationFields,squadIds:['fob']});
 const [operation,other]=state.operations;
 const link={type:'linkSquadVoice',squadId:'hotzone',targetSquadId:'clodo',operationId:operation.id};
 return {state,operation,other,link};
}

test('A voice link is limited to one pair within the operation and can be removed from either squad',()=>{
 const {state,operation,link}=setup();
 assert.throws(()=>reduce({...state,currentUserId:'miko'},link),/réservée/);
 assert.throws(()=>reduce(state,{...link,targetSquadId:'fob'}),/même opération/);
 assert.throws(()=>reduce(state,{...link,targetSquadId:'hotzone'}),/autre escouade/);
 const authorized=reduce(state,{type:'deputy',squadId:'hotzone',playerId:'miko'});
 const linked=reduce({...authorized,currentUserId:'miko'},link);
 const linkId=operationVoiceLink(linked.operations[0],'clodo').id;
 assert.deepEqual(linked.squads,authorized.squads);
 assert.throws(()=>reduce(linked,{...link,targetSquadId:'reco'}),/déjà liée/);
 assert.throws(()=>reduce({...linked,currentUserId:'fraisou'},{type:'unlinkSquadVoice',squadId:'clodo',operationId:operation.id,linkId}),/réservée/);
 assert.throws(()=>reduce({...linked,currentUserId:'bast'},{type:'unlinkSquadVoice',squadId:'clodo',operationId:operation.id,linkId:'ancien'}),/changé/);
 const unlinked=reduce({...linked,currentUserId:'bast'},{type:'unlinkSquadVoice',squadId:'clodo',operationId:operation.id,linkId});
 assert.equal(unlinked.operations[0].voiceLinks,undefined);
 assert.deepEqual(unlinked.operations[0].squadIds,operation.squadIds);
 assert.deepEqual(unlinked.squads,linked.squads);
});

test('Linked squads share the primary room while keeping their own destinations, radios and briefing permissions',()=>{
 const {state,operation,link}=setup();
 const visits=new VoiceVisits(),roomAccess=new RoomAccess();
 const channels=(s,id)=>visits.plan(s,id,{roomAccess});
 const base=channels(state,'swade');
 const linked=reduce(state,link);
 const from=channels(linked,'swade'),to=channels(linked,'bast'),outsider=channels(linked,'zay');
 assert.equal(from[0].room,to[0].room);
 assert.equal(primaryDestination(from[0]),primaryDestination(to[0]));
 assert.equal(from[0].squadId,'hotzone');
 assert.equal(to[0].squadId,'clodo');
 assert.notEqual(from[0].room,outsider[0].room);
 assert.deepEqual(from.slice(1),base.slice(1),'Existing leaders, operation and private radios remain connected and scoped');

 const briefing=reduce({...linked,currentUserId:'swade'},{type:'briefingJoin',squadId:'hotzone',operationId:operation.id});
 assert.equal(channels(briefing,'swade')[0].operationId,operation.id);
 assert.equal(channels(briefing,'bast')[0].voiceLinkId,undefined);
 assert.equal(channels(briefing,'bast')[0].squadId,'clodo');
 const resumed=reduce(briefing,{type:'briefingLeave',squadId:'hotzone',operationId:operation.id});
 const next=channels(resumed,'bast')[0];
 assert.equal(channels(resumed,'swade')[0].room,next.room);
 assert.notEqual(next.room,to[0].room,'An issued room is retired while the liaison is paused');

 visits.set('v2','hotzone');
 const visit=channels(resumed,'v2')[0];
 assert.equal(visit.room,next.room);
 visits.record(resumed,'v2',visit,{roomAccess});
 visits.clear('v2');
 const rotated=channels(resumed,'bast')[0].room;
 assert.notEqual(rotated,next.room,'Revoking an admin-moved guest invalidates the previously issued room');
 assert.equal(channels(resumed,'swade')[0].room,rotated);
 assert.notEqual(channels(resumed,'v2')[0].room,rotated);
});

test('Deleting, moving or closing either squad’s operation clears the link and invalid imports fail',()=>{
 const {state,link,operation,other}=setup();
 const linked=reduce(state,link);
 const moved=reduce(linked,{type:'operationAssign',squadId:'clodo',operationId:other.id});
 assert.equal(moved.operations[0].voiceLinks,undefined);
 const deleted=reduce(linked,{type:'delete',squadId:'hotzone'});
 assert.equal(deleted.operations[0].voiceLinks,undefined);
 const closed=reduce(linked,{type:'operationEdit',name:operation.name,...operationFields,phase:'Terminée',operationId:operation.id});
 assert.equal(closed.operations[0].voiceLinks,undefined);
 const malformed=structuredClone(linked);
 malformed.operations[0].voiceLinks[0].squadIds[1]='fob';
 assert.throws(()=>validateState(malformed),/même opération/);
});
