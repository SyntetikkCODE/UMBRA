import test from 'node:test';
import assert from 'node:assert/strict';
import {communityFixture,ID} from './community-fixture.mjs';
import {messagePayload,normalizeSection} from '../discord-bot/community/config.mjs';

test('Explicit button rows match the published layout and keep each action tied to its button',async t=>{
 const fixture=await communityFixture(t),c=fixture.community;
 const buttons=[ID.userRole,ID.tempRole,ID.voiceRole].map((roleId,index)=>({
  label:'Rôle '+(index+1),action:'role',style:index+1,roleIds:[roleId],
  emoji:index===1?'⭐':'',url:''
 }));
 const item={id:'grouped',name:'Groupes',channelId:ID.text,content:'Choisis tes rôles',
  title:'',description:'',imageUrl:'',thumbnailUrl:'',footer:'',color:'#487ce0',buttons};
 const legacy=normalizeSection('messages',{enabled:true,items:[item]});
 assert.deepEqual(legacy.items[0].buttonRows,[3]);
 c.settings.messages=normalizeSection('messages',{enabled:true,items:[{...item,buttonRows:[1,2]}]});
 for(const rows of [[1], [0,3], [6], [1,1,1,1,1,1]]){
  assert.throws(()=>normalizeSection('messages',{enabled:true,items:[{...item,buttonRows:rows}]}));
 }
 await c.publishMessage(item.id);
 const record=c.store.db.messages[item.id],payload=messagePayload(record.snapshot);
 assert.deepEqual(payload.components.map(row=>row.components.map(button=>button.label)),[['Rôle 1'],['Rôle 2','Rôle 3']]);
 const interaction=fixture.interaction(ID.member,'',ID.text);
 interaction.message={id:record.messageId};
 await c.messageClick(interaction,record.snapshot.id,2);
 assert.deepEqual(fixture.members.get(ID.member).roles,[ID.voiceRole]);
});
