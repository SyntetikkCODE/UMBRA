import test from 'node:test';
import assert from 'node:assert/strict';
import {communityFixture,ID} from './community-fixture.mjs';
import {normalizeSection} from '../discord-bot/community/config.mjs';

test('Existing role buttons migrate and a mixed selection fills missing roles, then removes the group',async t=>{
 const fixture=await communityFixture(t), c=fixture.community;
 const old={label:'Joueur',emoji:'',action:'role',roleId:ID.userRole,style:1,url:''};
 const item={id:'roles',name:'Rôles',channelId:ID.text,content:'',title:'Choisis tes rôles',description:'',color:'#487ce0',imageUrl:'',thumbnailUrl:'',footer:'',buttons:[old]};
 assert.deepEqual(normalizeSection('messages',{enabled:true,items:[item]}).items[0].buttons[0].roleIds,[ID.userRole]);
 item.buttons=[{...old,roleIds:[ID.userRole,ID.tempRole],emoji:'⭐'}];
 c.settings.messages=normalizeSection('messages',{enabled:true,items:[item]});
 await c.publishMessage(item.id);
 const record=c.store.db.messages[item.id], interaction=fixture.interaction(ID.member,'',ID.text);
 interaction.message={id:record.messageId};
 const user=fixture.members.get(ID.member);
 user.roles.push(ID.userRole);
 await c.messageClick(interaction,record.snapshot.id,0);
 assert.deepEqual(new Set(user.roles),new Set([ID.userRole,ID.tempRole]));
 await c.messageClick(interaction,record.snapshot.id,0);
 assert.deepEqual(user.roles,[]);
 const sent=fixture.calls.find(call=>call.route==='/channels/'+ID.text+'/messages'&&call.method==='POST');
 assert.equal(sent.body.components[0].components[0].emoji.name,'⭐');
});

test('Panel failures recover while occupied and the last departure schedules prompt cleanup',async t=>{
 const fixture=await communityFixture(t),c=fixture.community;
 c.settings.voice={enabled:true,hubs:[{id:'hub',enabled:true,channelId:ID.hub,categoryId:ID.category,nameTemplate:'Salon de {user}',limit:0}]};
 await c.event('GUILD_CREATE',{id:ID.guild,voice_states:[]});
 fixture.reject((method,route)=>method==='POST'&&route.endsWith('/messages'));
 await c.event('VOICE_STATE_UPDATE',{guild_id:ID.guild,user_id:ID.member,channel_id:ID.hub,member:fixture.eventMember(ID.member)});
 const [id,room]=Object.entries(c.store.db.rooms)[0];
 assert.equal(room.panelFailure,true);
 fixture.reject(null);
 await c.event('VOICE_STATE_UPDATE',{guild_id:ID.guild,user_id:ID.member,channel_id:id,member:fixture.eventMember(ID.member)});
 await c.tick();
 assert.ok(room.panelId);
 assert.equal(room.panelFailure,undefined);
 await c.event('VOICE_STATE_UPDATE',{guild_id:ID.guild,user_id:ID.staff,channel_id:id,member:fixture.eventMember(ID.staff)});
 await c.event('VOICE_STATE_UPDATE',{guild_id:ID.guild,user_id:ID.member,channel_id:null,member:fixture.eventMember(ID.member)});
 assert.equal(c.roomCleanup.has(id),false);
 await c.event('VOICE_STATE_UPDATE',{guild_id:ID.guild,user_id:ID.staff,channel_id:null,member:fixture.eventMember(ID.staff)});
 assert.equal(c.roomCleanup.has(id),true);
 await c.cleanRoom(id);
 assert.equal(c.store.db.rooms[id],undefined);
});

test('Leaving for the generator transfers the occupied vocal and immediately creates a new one',async t=>{
 const fixture=await communityFixture(t), c=fixture.community;
 c.settings.voice={enabled:true,hubs:[{id:'hub',enabled:true,channelId:ID.hub,categoryId:ID.category,nameTemplate:'Salon de {user}',limit:0}]};
 const enter=(user,channel)=>c.event('VOICE_STATE_UPDATE',{guild_id:ID.guild,user_id:user,channel_id:channel,member:fixture.eventMember(user)});
 await c.event('GUILD_CREATE',{id:ID.guild,voice_states:[]});
 await enter(ID.member,ID.hub);
 const [id,room]=Object.entries(c.store.db.rooms)[0];
 await enter(ID.member,id);
 await enter(ID.bot,id);
 await enter(ID.staff,id);
 await c.manageRoom(fixture.interaction(ID.member,'',id),'private');

 fixture.reject((method,route)=>method==='PATCH'&&route.startsWith('/channels/'+id+'/messages/'));
 await enter(ID.member,ID.hub);
 assert.equal(room.ownerId,ID.staff);
 assert.equal(room.hidden,true);
 assert.equal(room.ownerPanelPending,true);
 const permissions=fixture.channels.find(channel=>channel.id===id).permission_overwrites;
 assert.ok(BigInt(permissions.find(overwrite=>overwrite.id===ID.staff).allow)&1048576n);
 assert.ok(!permissions.some(overwrite=>overwrite.id===ID.member));
 const newRoomId=fixture.members.get(ID.member).channel_id;
 assert.notEqual(newRoomId,id);
 assert.equal(c.store.db.rooms[newRoomId].ownerId,ID.member);
 assert.equal(c.voices.get(ID.staff).channel_id,id);

 fixture.reject(null);
 await c.tick();
 const panel=fixture.calls.filter(call=>call.method==='PATCH'&&call.route==='/channels/'+id+'/messages/'+room.panelId).at(-1);
 assert.equal(panel.body.content,'Propriétaire du salon : <@'+ID.staff+'>');
 assert.deepEqual(panel.body.allowed_mentions,{parse:[],users:[]});
 assert.equal(room.ownerPanelPending,undefined);
});

test('An immediate return to the generator reuses the room when no other player stayed',async t=>{
 const fixture=await communityFixture(t), c=fixture.community;
 c.settings.voice={enabled:true,hubs:[{id:'hub',enabled:true,channelId:ID.hub,categoryId:ID.category,nameTemplate:'Salon de {user}',limit:0}]};
 const enter=channel=>c.event('VOICE_STATE_UPDATE',{guild_id:ID.guild,user_id:ID.member,channel_id:channel,member:fixture.eventMember(ID.member)});
 await c.event('GUILD_CREATE',{id:ID.guild,voice_states:[]});
 await enter(ID.hub);
 const id=fixture.members.get(ID.member).channel_id;
 await enter(id);
 await enter(ID.hub);
 const moves=fixture.calls.filter(call=>call.method==='PATCH'&&call.route.endsWith('/members/'+ID.member));
 assert.deepEqual(moves.map(move=>move.body.channel_id),[id,id]);
 assert.deepEqual(Object.keys(c.store.db.rooms),[id]);
});

test('An existing ticket panel updates in place from text to embed and back',async t=>{
 const fixture=await communityFixture(t),c=fixture.community;
 const image='https://example.test/bot/media/recruitment.png';
 const panelText='# Recrutement\n\n**Postule ici**\n\n'+image;
 const config={...c.settings.tickets,enabled:true,categoryId:ID.category,panelChannelId:ID.panel,
  staffRoleIds:[ID.staffRole],panelText};
 delete config.panelEmbed;
 c.settings.tickets=normalizeSection('tickets',config);
 assert.equal(c.settings.tickets.panelEmbed.enabled,false);
 const published=await c.ticketModule.publishPanel();
 const route='/channels/'+ID.panel+'/messages';
 const plain=fixture.calls.find(call=>call.method==='POST'&&call.route===route).body;
 assert.equal(plain.content,panelText);
 assert.deepEqual(plain.embeds,[]);
 c.settings.tickets=normalizeSection('tickets',{...config,panelEmbed:{enabled:true,title:'HEXAGONE',color:'#b22d47',imageUrl:''}});
 assert.equal((await c.ticketModule.publishPanel()).messageId,published.messageId);
 const edited=fixture.calls.find(call=>call.method==='PATCH'&&call.route===route+'/'+published.messageId).body;
 assert.equal(edited.content,'');
 assert.deepEqual(edited.embeds,[{title:'HEXAGONE',description:'# Recrutement\n\n**Postule ici**',color:0xb22d47,image:{url:image}}]);
 assert.deepEqual(edited.components,plain.components);
 assert.deepEqual(edited.allowed_mentions,{parse:[]});
 assert.equal(fixture.calls.filter(call=>call.method==='POST'&&call.route===route).length,1);
 c.settings.tickets=normalizeSection('tickets',config);
 await c.ticketModule.publishPanel();
 assert.deepEqual(fixture.calls.filter(call=>call.method==='PATCH'&&call.route===route+'/'+published.messageId).at(-1).body,plain);
});
