import {DashboardSquads} from './dashboard-squads.mjs';
import {DiscordIntegration} from './discord-integration.mjs';
import {membership,belongsToSquad,linkedVoiceRoomBase} from '../src/model.mjs';
import http from 'node:http';
import {isIP} from 'node:net';
import {randomBytes,timingSafeEqual} from 'node:crypto';
import {WebSocketServer} from 'ws';
import {AccessToken,RoomServiceClient,TrackSource} from 'livekit-server-sdk';
import {Accounts} from '../src/accounts.mjs';
import {VoiceVisits} from './voice-visits.mjs';
import {ChatStore} from './chat.mjs';
import {MAX_MEDIA} from './chat-media.mjs';
import {Sessions,sessionKey} from './sessions.mjs';
import {voiceState} from '../src/voice-state.mjs';
import {BriefingCleanup} from './briefing-cleanup.mjs';
import {RoomAccess} from './room-access.mjs';
import {Planning} from './planning.mjs';

const equal=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
export async function startApi(config) {
 const accounts=new Accounts(config.dataDir);await accounts.open();
 const dashboardSquads=new DashboardSquads(accounts);
 const chat=new ChatStore(config.dataDir);await chat.open();
 const rtc=new RoomServiceClient(config.livekitUrl,config.apiKey,config.apiSecret);
 const epoch=randomBytes(8).toString('hex'),namespace=config.namespace||'hex';
 const sessions=new Sessions(config.dataDir);await sessions.open(id=>accounts.db.accounts.some(a=>a.id===id));
 const forced=new VoiceVisits(),forcedDestinations=forced.destinations,visits=new Map(),sockets=new Map(),issued=new Map(),activity=new Map(),voiceStates=new Map(),radioTargets=new Map();
 let stopping=false,revision=0,liveUsers=[],presenceBusy=false,presenceAt=-Infinity,routingRevision=0;
 const briefingCleanup=new BriefingCleanup(config.briefingEmptyGraceMs??25000);
 const roomAccess=new RoomAccess(),discord=new DiscordIntegration(accounts,{now:config.discordClock||(()=>new Date())}),discordEnabled=typeof config.discord?.secret==='string'&&/^[a-f0-9]{64}$/.test(config.discord.secret);
 const planning=new Planning(accounts,discord,{now:config.planningClock,isTryhard:config.planningEligibility||(discordEnabled?async discordId=>{
  const port=config.discord.planningBotPort??8791;
  if(!Number.isInteger(port)||port<1||port>65535)throw new Error('Port du bot invalide.');
  const result=await fetch('http://127.0.0.1:'+port+'/internal/planning-role?member='+encodeURIComponent(discordId),{
   headers:{Authorization:'Bot '+config.discord.secret},redirect:'error',signal:AbortSignal.timeout(4000)
  });
  if(!result.ok)throw new Error('Rôle Discord indisponible.');
  return (await result.json()).eligible===true;
 }:undefined)});
 const activeSquads=()=>new Set(liveUsers.flatMap(p=>p.channels.filter(c=>c.kind==='primary'&&c.squadId).map(c=>c.squadId)));
 async function confirmedBotSquads(){
  if(typeof config.discordActiveSquads==='function')return config.discordActiveSquads();
  const active=new Set();
  for(const room of await rtc.listRooms()){
   if(!room.name.startsWith(namespace+'-'))continue;
   const participants=await rtc.listParticipants(room.name);
   if(!participants.length)continue;
   for(const q of accounts.db.state?.squads||[])if(room.name.startsWith(namespace+'-squad-'+q.id+'-'))active.add(q.id);
   for(const operation of accounts.db.state?.operations||[]){
    if(room.name.startsWith(namespace+'-brief-'+operation.id+'-'))for(const id of operation.briefingSquadIds)active.add(id);
    for(const link of operation.voiceLinks||[])if(room.name.startsWith(namespace+'-'+linkedVoiceRoomBase(link.id)+'-'))for(const id of link.squadIds)active.add(id);
   }
  }
  return active;
 }
 const allowed=id=>{const state=accounts.db.state,visit=visits.get(id);return forced.plan(state,id,{visitLobby:visit==='lobby',visitSquadId:(state.players.find(p=>p.id===id)?.admin||belongsToSquad(state,visit,id))&&state.squads.some(q=>q.id===visit)?visit:null,namespace,epoch,roomAccess,radioTargets:radioTargets.get(id)||[]});};
 const voiceMoved=()=>broadcast({type:'voiceMove'});
 const online=()=>[...sockets].filter(([,set])=>[...set].some(ws=>ws.readyState===1)).map(([id])=>id);
 const accountFor=id=>{const account=accounts.db.accounts.find(a=>a.id===id);if(!account)throw new Error('Connecte-toi pour continuer.');return account;};
 const presence=()=>({revision,onlineIds:online(),voiceUsers:liveUsers,voiceStates:[...voiceStates].map(([userId,value])=>({userId,...value}))});
 const snapshot=(id,status=presence())=>{const account=accountFor(id);return {tutorialSeen:account.tutorialSeen,passwordVersion:account.passwordVersion||0,state:{...accounts.db.state,currentUserId:id,settings:{mic:'',squadVolume:85,leadersVolume:100,ducking:true}},...status};};
 const issue=async(id,remember=false,passwordVersion=accounts.session(id).passwordVersion)=>{if(accounts.session(id).passwordVersion!==passwordVersion)throw new Error('Session expirée. Reconnecte-toi.');const token=await sessions.issue(id,remember,passwordVersion);radioTargets.delete(id);clearVoice(id);for(const ws of sockets.get(id)||[])ws.close(4001,'session replaced');return {token,...snapshot(id)};};
 const identifyToken=token=>{const id=sessions.identify(token);if((sessions.values.get(sessionKey(token)).passwordVersion||0)!==(accountFor(id).passwordVersion||0))throw new Error('Session expirée. Reconnecte-toi.');return id;};
 const identify=req=>identifyToken((req.headers.authorization||'').replace(/^Bearer /,''));
 const send=(ws,payload)=>{if(ws.readyState===1)ws.send(JSON.stringify(payload));};
 const broadcast=payload=>{for(const set of sockets.values())for(const ws of set)send(ws,payload);};
 const clearVoice=id=>{if(voiceStates.delete(id))broadcast({type:'voiceState',userId:id,...voiceState()});};
 const notify=(kind='state',newSocket=null)=>{
  revision++;
  const status=presence();
  const update=kind==='state'?null:JSON.stringify({type:kind,...status,...(kind==='briefings'?{operations:accounts.db.state.operations}:{})});
  for(const[id,set]of sockets){
   if(!accounts.db.accounts.some(a=>a.id===id)){for(const ws of set)ws.close(4001,'account deleted');sockets.delete(id);continue;}
   let full;
   for(const ws of set)if(ws.readyState===1){
    if(update&&ws.presenceEvents&&ws!==newSocket)ws.send(update);
    else{full??=JSON.stringify({type:'state',...snapshot(id,status)});ws.send(full);}
   }
  }
 };
 const notifyChat=event=>{for(const[id,set]of sockets){if(event.channelId&&!chat.channels(accounts.session(id).state,id).some(c=>c.id===event.channelId))continue;for(const ws of set)send(ws,event);}};
 async function refreshPresence(){
  const state=accounts.db.state,now=performance.now();
  if(presenceBusy||!state||now-presenceAt<3000)return;
  presenceBusy=true;presenceAt=now;
  try{
   const routeVersion=routingRevision,plans=state.players.map(p=>[p.id,allowed(p.id)]),wanted=new Set(plans.flatMap(([,channels])=>channels.map(c=>c.room)));
   const rooms=(await rtc.listRooms()).filter(r=>r.numParticipants!==0&&wanted.has(r.name));
   const present=new Map(await Promise.all(rooms.map(async r=>[r.name,new Set((await rtc.listParticipants(r.name)).map(p=>p.identity))])));
   if(state!==accounts.db.state||routeVersion!==routingRevision)return;
   const next=plans.map(([id,channels])=>({id,channels:channels.filter(c=>present.get(c.room)?.has(id)).map(({kind,room,label,squadId,operationId,voiceLinkId})=>({kind,room,label,squadId,operationId,voiceLinkId}))})).filter(p=>p.channels.length);
   if(JSON.stringify(next)!==JSON.stringify(liveUsers)){liveUsers=next;notify('presence');}
   const occupied=new Set(next.flatMap(p=>p.channels.filter(c=>c.kind==='primary'&&c.operationId).map(c=>c.operationId)));
   const expired=briefingCleanup.observe(state,occupied);
   if(await briefingCleanup.close(accounts,expired,id=>state===accounts.db.state&&routeVersion===routingRevision&&!occupied.has(id)))await reconcileAndNotify('briefings');
  }catch{briefingCleanup.unavailable();}finally{presenceBusy=false;}
 }

 let reconcileQueue=Promise.resolve();
 const evictions=new Map();
 const evictionKey=(id,room)=>JSON.stringify([id,room]);
 function desiredRooms(id){return new Set(accounts.db.accounts.some(a=>a.id===id)?allowed(id).map(c=>c.room):[]);}
 function reconcile(){
  routingRevision++;
  // A new plan must see revocations before LiveKit finishes the old departures.
  if(accounts.db.state)roomAccess.sync(accounts.db.state);
  const queued=[];
  for(const[id,rooms]of issued){
   const desired=desiredRooms(id);
   for(const room of rooms){
    const key=evictionKey(id,room);
    if(desired.has(room)||evictions.has(key))continue;
    let done;
    evictions.set(key,new Promise(resolve=>{done=resolve;}));
    queued.push(async()=>{
     try{
      if(!desiredRooms(id).has(room)){
       await rtc.removeParticipant(room,id).catch(()=>{});
       rooms.delete(room);
       if(!rooms.size)issued.delete(id);
      }
     }finally{evictions.delete(key);done();}
    });
   }
  }
  if(!queued.length)return Promise.resolve();
  const task=reconcileQueue.catch(()=>{}).then(async()=>{
   for(let i=0;i<queued.length;i+=8)await Promise.allSettled(queued.slice(i,i+8).map(run=>run()));
  });
  reconcileQueue=task;return task;
 }
 function reconcileAndNotify(kind){const task=reconcile();notify(kind);return task;}
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(data));};
  try{
   const route=new URL(req.url,'http://localhost').pathname;
    if(req.method==='GET'&&route==='/health')return reply(200,{name:'HEXAGONE',version:'1.1.0',voiceRevision:2,discordEnabled,needsRegistration:accounts.status().needsRegistration});
   if(req.method==='POST'&&route==='/chat/upload'){
    const id=identify(req),params=new URL(req.url,'http://localhost').searchParams,channelId=params.get('channelId');
    const c=chat.channel(accounts.session(id).state,id,channelId);if(!c.canWrite)throw new Error('Salon en lecture seule.');
    if(Number(req.headers['content-length'])>MAX_MEDIA)throw new Error('Limite de 25 Mo par fichier.');
    const chunks=[];let total=0;for await(const chunk of req){total+=chunk.length;if(total>MAX_MEDIA)throw new Error('Limite de 25 Mo par fichier.');chunks.push(chunk);}
    const attachment=await chat.upload(()=>accounts.session(identify(req)).state,id,{channelId,name:params.get('name')},Buffer.concat(chunks));return reply(200,{attachment});
   }
   if(req.method==='GET'&&route==='/chat/attachment'){
    const id=identify(req),params=new URL(req.url,'http://localhost').searchParams,{attachment,bytes}=await chat.attachment(()=>accounts.session(identify(req)).state,id,params.get('id'));
    res.writeHead(200,{'Content-Type':attachment.type,'Content-Length':bytes.length,'Content-Disposition':"inline; filename*=UTF-8''"+encodeURIComponent(attachment.name),'Content-Security-Policy':"default-src 'none'; sandbox"});res.end(bytes);return;
   }
   let body={};if(req.method==='POST'){
    const chunks=[];let total=0;for await(const chunk of req){total+=chunk.length;if(total>20000000)throw new Error('Requête trop volumineuse.');chunks.push(chunk);}body=JSON.parse(Buffer.concat(chunks).toString()||'{}');
   }
   if(req.method==='POST'&&route==='/auth/register'){
    if(!equal(body.joinCode,config.joinCode))return reply(403,{error:'Code de la team incorrect.'});
    const result=await accounts.register(body);await reconcileAndNotify();return reply(200,await issue(result.state.currentUserId,body.remember===true,result.passwordVersion));
   }
   if(req.method==='POST'&&route==='/auth/login'){
    const result=await accounts.login(body,config.trustProxy&&isIP(req.headers['x-real-ip']||'')?req.headers['x-real-ip']:req.socket.remoteAddress);return reply(200,await issue(result.state.currentUserId,body.remember===true,result.passwordVersion));
   }
   if(req.method==='POST'&&route==='/auth/reset'){
    const reset=await accounts.resetPassword(body,config.trustProxy&&isIP(req.headers['x-real-ip']||'')?req.headers['x-real-ip']:req.socket.remoteAddress);await sessions.revokeUser(reset.userId);clearVoice(reset.userId);for(const ws of sockets.get(reset.userId)||[])ws.close(4001,'password reset');for(const c of allowed(reset.userId))try{await rtc.removeParticipant(c.room,reset.userId);}catch{}return reply(200,{ok:true});
   }
   if(route.startsWith('/integrations/discord/bot/')){
    const local=['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)&&!req.headers['x-real-ip']&&!req.headers['x-forwarded-for'];
    if(!discordEnabled||!local||!equal(req.headers.authorization,'Bot '+config.discord.secret))return reply(403,{error:'Accès intégration refusé.'});
    if(req.method==='POST'&&route.endsWith('/admin-squads')){const before=new Map(accounts.db.state.players.map(p=>[p.id,membership(accounts.db.state,p.id)?.id]));const result=body.action?await dashboardSquads.action(body):dashboardSquads.snapshot(body.userId);if(body.action){for(const [playerId,target]of visits){const p=accounts.db.state.players.find(p=>p.id===playerId);if(before.get(playerId)!==membership(accounts.db.state,playerId)?.id||target!=='lobby'&&(!accounts.db.state.squads.some(q=>q.id===target)||!p?.admin&&!belongsToSquad(accounts.db.state,target,playerId)))visits.delete(playerId);}for(const [playerId,target]of forcedDestinations)if(before.get(playerId)!==membership(accounts.db.state,playerId)?.id||target!=='lobby'&&!accounts.db.state.squads.some(q=>q.id===target))forced.clear(playerId);await reconcile();notify();}return reply(200,result);}
    if(req.method==='GET'&&route.endsWith('/snapshot'))return reply(200,discord.snapshot(activeSquads()));
    if(req.method==='POST'&&route==='/integrations/discord/bot/recruit-protected'){
     const result=await discord.recruitProtected(body);
     if(result.changed){
      forced.clear(result.playerId);
      const visit=visits.get(result.playerId);
      const state=accounts.db.state;
      if(visit&&visit!=='lobby'&&!state.players.find(p=>p.id===result.playerId)?.admin&&!belongsToSquad(state,visit,result.playerId))visits.delete(result.playerId);
      await reconcile();
      notify();
     }
     return reply(200,result);
    }
    if(req.method==='POST'&&route.endsWith('/claim'))return reply(200,await discord.claimLink(body));
    if(req.method==='POST'&&route.endsWith('/daily-reset')){const result=await discord.resetDay(body);if(result.changed){for(const [playerId,target]of forcedDestinations)if(target!=='lobby'&&!accounts.db.state.squads.some(q=>q.id===target))forced.clear(playerId);for(const [playerId,target]of visits)if(target!=='lobby'&&!accounts.db.state.squads.some(q=>q.id===target))visits.delete(playerId);await reconcile();notify();}return reply(200,result);}
    if(req.method==='POST'&&route.endsWith('/finalize')){const result=await discord.finalize(body);if(result.changed){await reconcile();notify();}return reply(200,result);}
    if(req.method==='POST'&&route.endsWith('/sync')){const result=await discord.apply(body,await confirmedBotSquads());if(result.changed){for(const [playerId,target]of forcedDestinations)if(target!=='lobby'&&!accounts.db.state.squads.some(q=>q.id===target))forced.clear(playerId);await reconcile();notify();}return reply(200,result);}
    return reply(404,{error:'Route intégration introuvable.'});
   }
   const id=identify(req);
   if(req.method==='GET'&&route==='/discord/link')return reply(200,{enabled:discordEnabled,...discord.status(id)});
   if(req.method==='POST'&&route==='/discord/link/start'){if(!discordEnabled)return reply(503,{error:'Le bot Discord est en cours de configuration.'});return reply(200,await discord.startLink(id));}
   if(req.method==='POST'&&route==='/discord/link/remove')return reply(200,await discord.unlink(id));
   if(route==='/planning'&&(req.method==='GET'||req.method==='POST')){
    try{
     if(req.method==='GET')return reply(200,await planning.read(id,new URL(req.url,'http://localhost').searchParams.get('week')));
     const result=await planning.write(id,body);
     broadcast({type:'planning',week:result.week});
     return reply(200,result);
    }catch(error){return reply(error.status||400,{error:error.message});}
   }
   if(req.method==='POST'&&route==='/admin/password-reset')return reply(200,await accounts.beginPasswordReset(body.playerId,id));
   if(req.method==='GET'&&route==='/chat/channels')return reply(200,{channels:chat.channels(accounts.session(id).state,id)});
   if(req.method==='GET'&&route==='/chat/messages'){const params=new URL(req.url,'http://localhost').searchParams;return reply(200,chat.list(accounts.session(id).state,id,params.get('channelId'),params.has('before')?Number(params.get('before')):undefined));}
   if(req.method==='GET'&&route==='/chat/message'){const p=new URL(req.url,'http://localhost').searchParams;return reply(200,{message:chat.getMessage(accounts.session(id).state,id,p.get('channelId'),p.get('messageId'))});}
   if(req.method==='GET'&&route==='/chat/pins'){const p=new URL(req.url,'http://localhost').searchParams;return reply(200,chat.pins(accounts.session(id).state,id,p.get('channelId')));}
   if(req.method==='POST'&&['/chat/react','/chat/pin','/chat/delete-message'].includes(route)){const kind=route==='/chat/delete-message'?'delete':route.slice(6),result=await chat.mutate(()=>accounts.session(identify(req)).state,id,kind,body);notifyChat({type:'chatMutation',...result});return reply(200,result);}
   if(req.method==='POST'&&route==='/chat/send'){const message=await chat.send(()=>accounts.session(id).state,id,body);notifyChat({type:'chat',channelId:message.channelId,message});return reply(200,{message});}
   if(req.method==='POST'&&route==='/chat/create'){const channel=await chat.create(()=>accounts.session(id).state,id,body);notifyChat({type:'chatChannels'});return reply(200,{channel});}
   if(req.method==='POST'&&route==='/chat/update'){const channel=await chat.update(()=>accounts.session(id).state,id,body);notifyChat({type:'chatChannels'});return reply(200,{channel});}
   if(req.method==='POST'&&route==='/chat/duplicate'){const channel=await chat.duplicate(()=>accounts.session(id).state,id,body.channelId);notifyChat({type:'chatChannels'});return reply(200,{channel});}
   if(req.method==='POST'&&route==='/chat/delete'){await chat.remove(()=>accounts.session(id).state,id,body.channelId);notifyChat({type:'chatChannels'});return reply(200,{ok:true});}
   if(req.method==='POST'&&route==='/chat/discard'){return reply(200,await chat.discard(()=>accounts.session(id).state,id,body.id));}
   if(req.method==='GET'&&route==='/state')return reply(200,snapshot(id));
   if(req.method==='POST'&&route==='/action'){
    if(body.type==='settings')throw new Error('Les réglages audio restent locaux à chaque PC.');
    const membershipKeys=()=>new Map(accounts.db.state.players.map(p=>[p.id,membership(accounts.db.state,p.id)?.id])),before=membershipKeys();
    await accounts.action(body,id);const after=membershipKeys();
    if(body.type==='deletePlayer'){
     const removed=body.playerId;for(const ws of sockets.get(removed)||[])ws.close(4001,'account deleted');sockets.delete(removed);visits.delete(removed);forced.clear(removed);clearVoice(removed);activity.delete(removed);liveUsers=liveUsers.filter(p=>p.id!==removed);await sessions.revokeUser(removed);
    }
    if(body.type==='briefingJoin')briefingCleanup.touch(body.operationId);
    const gathered=playerId=>body.type==='briefingJoin'&&belongsToSquad(accounts.db.state,body.squadId,playerId);
    for(const [playerId,target]of visits){const p=accounts.db.state.players.find(p=>p.id===playerId);if(before.get(playerId)!==after.get(playerId)||target!=='lobby'&&(!accounts.db.state.squads.some(q=>q.id===target)||!p?.admin&&!belongsToSquad(accounts.db.state,target,playerId)))visits.delete(playerId);}
    for(const [playerId,target]of forcedDestinations)if(before.get(playerId)!==after.get(playerId)||!accounts.db.state.squads.some(q=>q.id===target)&&target!=='lobby'||gathered(playerId))forced.clear(playerId);
    if(body.type==='briefingJoin')for(const p of accounts.db.state.players)if(gathered(p.id))visits.set(p.id,body.squadId);
    const briefingAction=body.type==='briefingJoin'||body.type==='briefingLeave';
    await reconcileAndNotify(briefingAction?'briefings':'state');return reply(200,snapshot(id));
   }
   if(req.method==='POST'&&route==='/replace'){await accounts.replace(body,id);await reconcileAndNotify();return reply(200,snapshot(id));}
   if(req.method==='POST'&&route==='/tutorial'){await accounts.tutorialDone(id);return reply(200,{ok:true});}
   if(req.method==='POST'&&route==='/logout'){
    const token=req.headers.authorization.slice(7);await sessions.revoke(token);for(const ws of sockets.get(id)||[])ws.close(4001,'logout');
    for(const c of allowed(id))try{await rtc.removeParticipant(c.room,id);}catch{}radioTargets.delete(id);if(forced.clear(id)){await reconcile();voiceMoved();}return reply(200,{ok:true});
   }
   if(req.method==='GET'&&route==='/admin/invite'){accounts.admin(id);return reply(200,{joinCode:config.joinCode});}
   if(req.method==='POST'&&route==='/voice/presence'){void refreshPresence();return reply(200,{ok:true});}
   if(req.method==='POST'&&route==='/voice/move'){
    accounts.admin(id);const target=body.squadId,playerId=body.playerId;if(!accounts.db.state.players.some(p=>p.id===playerId))throw new Error('Joueur introuvable.');
    if(target!=='lobby'&&!accounts.db.state.squads.some(q=>q.id===target))throw new Error('Salon introuvable.');
    const source=allowed(playerId).find(c=>c.kind==='primary');let connected=false;try{connected=(await rtc.listParticipants(source.room)).some(p=>p.identity===playerId);}catch{}if(!connected)throw new Error('Ce joueur n’est plus connecté au vocal.');
    accounts.admin(id);if(target!=='lobby'&&!accounts.db.state.squads.some(q=>q.id===target))throw new Error('Salon introuvable.');
    forced.set(playerId,target);visits.delete(playerId);const moved=reconcileAndNotify();voiceMoved();await moved;return reply(200,{ok:true});
   }
   if(req.method==='POST'&&route==='/voice/visit'){
    if(body.squadId&&body.squadId!=='lobby'){if(!accounts.db.state.players.find(p=>p.id===id)?.admin&&!belongsToSquad(accounts.db.state,body.squadId,id))throw new Error('Ce vocal est réservé aux membres de cette squad et aux admins.');if(!accounts.db.state.squads.some(q=>q.id===body.squadId))throw new Error('Escouade introuvable.');}
    if(body.squadId)visits.set(id,body.squadId);else visits.delete(id);const forcedChanged=forced.clear(id);void reconcile();if(forcedChanged)voiceMoved();return reply(200,{ok:true});
   }
   if(req.method==='GET'&&route==='/voice/plan'){
    const targets=JSON.parse(new URL(req.url,'http://localhost').searchParams.get('radioSquads')||'[]');
    if(!Array.isArray(targets)||targets.length>accounts.db.state.squads.length||targets.some(q=>typeof q!=='string'||!accounts.db.state.squads.some(s=>s.id===q)))throw new Error('Escouades radio invalides.');
    const next=[...new Set(targets)];if(JSON.stringify(next)!==JSON.stringify(radioTargets.get(id)||[])){radioTargets.set(id,next);void reconcile();}
    for(;;){
     const version=routingRevision,state=accounts.db.state,channels=allowed(id);
     // Only wait for an eviction of this player in a room about to be reused.
     const pending=channels.map(c=>evictions.get(evictionKey(id,c.room))).filter(Boolean);
     if(pending.length){await Promise.all(pending);identify(req);continue;}
     const p=state.players.find(p=>p.id===id);
     if(!issued.has(id))issued.set(id,new Set());
     const rooms=issued.get(id);
     for(const c of channels){
      if(c.kind==='primary'&&c.operationId)briefingCleanup.touch(c.operationId);
      forced.record(state,id,c,{namespace,epoch,roomAccess});
      rooms.add(c.room);
     }
     await Promise.all(channels.map(async c=>{
      const token=new AccessToken(config.apiKey,config.apiSecret,{identity:id,name:p.name,ttl:120});
      token.addGrant({room:c.room,roomJoin:true,canSubscribe:c.canSubscribe!==false,canPublish:c.canPublish,canPublishData:false,canPublishSources:c.kind==='primary'?[TrackSource.MICROPHONE,TrackSource.CAMERA,TrackSource.SCREEN_SHARE,TrackSource.SCREEN_SHARE_AUDIO]:[TrackSource.MICROPHONE],canUpdateOwnMetadata:false});
      c.token=await token.toJwt();
     }));
     identify(req);
     if(version===routingRevision&&state===accounts.db.state)return reply(200,{url:config.publicVoiceUrl,channels,visitSquadId:visits.get(id)||null});
    }
   }
   if(req.method==='POST'&&route==='/voice/disconnect'){for(const c of allowed(id))try{await rtc.removeParticipant(c.room,id);}catch{}radioTargets.delete(id);if(forced.clear(id)){await reconcile();voiceMoved();}clearVoice(id);activity.delete(id);broadcast({type:'activity',userId:id,speaking:false});return reply(200,{ok:true});}
   return reply(404,{error:'Route introuvable.'});
  }catch(error){reply(error.message.includes('Session')?401:400,{error:error.message});}
 });
 const wss=new WebSocketServer({noServer:true,maxPayload:16384});
 server.on('upgrade',(req,socket,head)=>{
  try{const endpoint=new URL(req.url,'http://localhost');if(endpoint.pathname!=='/events')throw new Error('Route');const id=identify(req);wss.handleUpgrade(req,socket,head,ws=>{ws.userId=id;ws.authToken=(req.headers.authorization||'').slice(7);ws.presenceEvents=endpoint.searchParams.get('presence')==='1';wss.emit('connection',ws);});}
  catch{socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');socket.destroy();}
 });
 wss.on('connection',ws=>{
  const id=ws.userId;if(!sockets.has(id))sockets.set(id,new Set());sockets.get(id).add(ws);ws.alive=true;
  ws.on('pong',()=>ws.alive=true);notify('presence',ws);
  ws.on('message',raw=>{try{if(identifyToken(ws.authToken)!==id)return;const m=JSON.parse(raw);if(m.type==='voiceState'){const value=voiceState(m),last=voiceStates.get(id);if(JSON.stringify(value)!==JSON.stringify(last)){voiceStates.set(id,value);broadcast({type:'voiceState',userId:id,...value});}if(value.muted&&activity.get(id)?.speaking){activity.get(id).speaking=false;broadcast({type:'activity',userId:id,speaking:false});}return;}if(m.type!=='activity')return;const requested=Array.isArray(m.channels)?m.channels:[m.channel],channels=allowed(id).filter(c=>requested.includes(c.kind)&&c.canPublish&&liveUsers.some(p=>p.id===id&&p.channels.some(t=>t.room===c.room))).map(c=>c.kind);const speaking=m.speaking===true&&!voiceStates.get(id)?.muted&&channels.length>0,channel=channels[0]||m.channel;const last=activity.get(id);activity.set(id,{speaking,channel,channels,at:Date.now()});if(last?.speaking!==speaking||JSON.stringify(last?.channels)!==JSON.stringify(channels))broadcast({type:'activity',userId:id,speaking,channel,channels});}catch{}});
  ws.on('close',()=>{sockets.get(id)?.delete(ws);if(!sockets.get(id)?.size){clearVoice(id);activity.delete(id);broadcast({type:'activity',userId:id,speaking:false});}if(!stopping)notify('presence');});
 });
 let heartbeatAt=Date.now();
 const timer=setInterval(()=>{
  if(Date.now()-heartbeatAt>10000){heartbeatAt=Date.now();for(const ws of wss.clients){if(!ws.alive){ws.terminate();continue;}ws.alive=false;ws.ping();}}
  void refreshPresence();
  for(const[id,a]of activity)if(a.speaking&&Date.now()-a.at>1500){a.speaking=false;broadcast({type:'activity',userId:id,speaking:false});}
  sessions.expire().then(keys=>{for(const ws of wss.clients)if(keys.includes(sessionKey(ws.authToken)))ws.close(4001,'session expired');}).catch(()=>{});
 },1000);timer.unref();
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(config.port??8787,config.bind||'127.0.0.1',resolve);});
 return {accounts,chat,discord,server,port:server.address().port,issue,close:async()=>{stopping=true;clearInterval(timer);for(const ws of wss.clients)ws.terminate();wss.close();await new Promise(r=>server.close(r));await reconcileQueue;await chat.queue;await sessions.queue;}};
}
