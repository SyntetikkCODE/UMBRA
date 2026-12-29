import {DashboardMedia} from './media.mjs';
import {DiscordDashboardOAuth,DISCORD_FLOW_SECONDS} from './discord-oauth.mjs';
import {squadTypeLabel} from '../roster.mjs';
import fs from 'node:fs/promises';import path from 'node:path';import {isIP} from 'node:net';import {DashboardAuth,httpError,REMEMBER_SECONDS} from './auth.mjs';import {DashboardStore} from './store.mjs';import {parisClock,nightPhase} from '../schedule.mjs';import {attendanceLabel} from '../attendance.mjs';
const root=path.resolve(import.meta.dirname,'../..'),publicDir=path.join(import.meta.dirname,'public');
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.woff2':'font/woff2'};
const assets=new Map([['',path.join(publicDir,'index.html')],['app.mjs',path.join(publicDir,'app.mjs')],['extras.mjs',path.join(publicDir,'extras.mjs')],['squads.mjs',path.join(publicDir,'squads.mjs')],['modules.mjs',path.join(publicDir,'modules.mjs')],['preview.mjs',path.join(publicDir,'preview.mjs')],['message-button-editor.mjs',path.join(publicDir,'message-button-editor.mjs')],['message-button-rows.mjs',path.join(root,'discord-bot/community/message-button-rows.mjs')],['ticket-panel.mjs',path.join(root,'discord-bot/community/ticket-panel.mjs')],['emoji-picker.mjs',path.join(publicDir,'emoji-picker.mjs')],['emoji-data.mjs',path.join(publicDir,'emoji-data.mjs')],['assets/chat-vendor.mjs',path.join(root,'assets/chat-vendor.mjs')],['squads.css',path.join(publicDir,'squads.css')],['modules.css',path.join(publicDir,'modules.css')],['style.css',path.join(publicDir,'style.css')],['assets/logo.png',path.join(root,'assets/hexagone-logo.png')],['assets/icons.mjs',path.join(root,'assets/icons.mjs')],['assets/roles.mjs',path.join(root,'src/roles.mjs')],['assets/dom-patch.mjs',path.join(root,'src/dom-patch.mjs')],['assets/InterVariable.woff2',path.join(root,'assets/fonts/InterVariable.woff2')]]);
const csp="default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: https:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
export async function createDashboard({config,configFile,controller,discord,hexagone,store,community=null,now=()=>new Date(),oauthFetch=fetch}){
 const options=config.dashboard;if(!options?.enabled)return null;const base=new URL(options.url);
 if(base.username||base.password||base.search||base.hash||base.pathname!=='/bot/'||!(base.protocol==='https:'||base.protocol==='http:'&&['127.0.0.1','localhost'].includes(base.hostname))||!path.isAbsolute(options.accountsDir||''))throw Error('Configuration du tableau de bord invalide.');
 await fs.access(path.join(options.accountsDir,'hex-accounts.json'));
 const media=new DashboardMedia(config.dataDir,options.url);
 const oauthOptions=options.discordOAuth;
 const secretFile=oauthOptions?.enabled===true?oauthOptions.clientSecretFile:null;
 if(oauthOptions?.enabled===true&&(typeof secretFile!=='string'||!path.isAbsolute(secretFile)))throw Error('Chemin du secret OAuth Discord invalide.');
 const clientSecret=secretFile?(await fs.readFile(secretFile,'utf8')).trim():undefined;
 if(secretFile&&!clientSecret)throw Error('Secret OAuth Discord vide.');
 const oauth=oauthOptions?.enabled===true?new DiscordDashboardOAuth({
  clientId:config.applicationId,clientSecret,redirectUri:new URL('api/discord/callback',base).href,fetcher:oauthFetch
 }):null;
 const auth=new DashboardAuth(options.accountsDir,{sessionFile:path.join(config.dataDir,'dashboard-sessions.json'),requireDiscord:!!oauth}),audit=new DashboardStore(config.dataDir,configFile,config);await auth.open();await audit.open();const secure=base.protocol==='https:',cookieName=secure?'__Host-hex_bot':'hex_bot_local',flowName=secure?'__Host-hex_bot_oauth':'hex_bot_oauth_local',started=Date.now();let guildCache=null,guildAt=0;
 const cookie=(token,expired=false,remember=false)=>cookieName+'='+(expired?'':token)+'; Path=/; HttpOnly; SameSite=Strict'+(secure?'; Secure':'')+(expired?'; Max-Age=0':remember?'; Max-Age='+REMEMBER_SECONDS:'');
 const flowCookie=(value='')=>flowName+'='+value+'; Path=/; HttpOnly; SameSite=Lax'+(secure?'; Secure':'')+'; Max-Age='+(value?DISCORD_FLOW_SECONDS:0);
 const readCookie=(req,name)=>{const values=(req.headers.cookie||'').split(';').map(v=>v.trim()).filter(v=>v.startsWith(name+'='));return values.length===1?values[0].slice(name.length+1):'';};
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':csp,'Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','X-Robots-Tag':'noindex, nofollow'};
 async function body(req,max=8192){if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw httpError(415,'Utilise une requête JSON.');let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>max)throw httpError(413,'Requête trop grande.');chunks.push(chunk);}try{return JSON.parse(Buffer.concat(chunks).toString());}catch{throw httpError(400,'Requête invalide.');}}
 async function guild(){if(guildCache&&Date.now()-guildAt<60000)return guildCache;const [server,channel,roles]=await Promise.all([discord.get('/guilds/'+config.guildId),discord.get('/channels/'+config.channelId),discord.get('/guilds/'+config.guildId+'/roles')]);guildCache={id:server.id,name:server.name,channelName:channel.name,leadRoleName:roles.find(r=>r.id===config.squadLeadRoleId)?.name||'Rôle introuvable'};guildAt=Date.now();return guildCache;}
 async function overview(){const current=now(),clock=parisClock(current),night=store.get(clock.day),snapshot=await hexagone.snapshot(),plan=snapshot.visiblePlan||night.appliedPlan||night.plan,names=new Map(snapshot.players.map(p=>[p.id,p.name])),links=new Map(snapshot.links.map(l=>[l.discordId,l.playerId])),assigned=new Map(plan.assignments.map(a=>[a.discordId,a]));
  const signups=night.signups.map(p=>{const a=assigned.get(p.discordId),q=plan.squads.find(q=>q.id===a?.squadId);return {playerId:links.get(p.discordId)||null,name:names.get(links.get(p.discordId))||'Compte non lié',type:p.type,typeLabel:squadTypeLabel(p.type),role:p.role,attendance:attendanceLabel(p),squad:q?.name||null,late:p.late===true};});
  return {day:clock.day,serverTime:current.toISOString(),phase:nightPhase(clock.day,current),uptimeSeconds:Math.floor((Date.now()-started)/1000),ready:!!controller,dailyEnabled:config.dailyEnabled===true,publication:night.publication?.status||null,operation:night.operation?{name:night.operation.name,startsAt:night.operation.startsAt}:null,counts:{signups:signups.length,squads:plan.squads.length,waiting:signups.filter(p=>!p.squad).length,accounts:snapshot.players.length},signups,botSquadIds:night.squads.map(q=>q.id),squads:plan.squads.map(q=>({id:q.id,name:q.name,type:q.type,typeLabel:squadTypeLabel(q.type),filled:plan.assignments.filter(a=>a.squadId===q.id).length,capacity:q.slots.length}))};
 }
 return {auth,audit,async handle(req,res){if(!req.url?.startsWith('/bot/'))return false;
   for(const [key,value]of Object.entries(headers))res.setHeader(key,value);
   const reply=(status,data,extra={})=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8',...extra});res.end(JSON.stringify(data));};
   const redirect=(location,cookies=[])=>{res.writeHead(303,{Location:location,'Set-Cookie':cookies});res.end();};
   try{const route=new URL(req.url,'http://localhost').pathname.slice(5);if(!route.startsWith('api/')){if(!['GET','HEAD'].includes(req.method))throw httpError(405,'Méthode refusée.');if(route.startsWith('media/')){const item=await media.read(route.slice(6));res.writeHead(200,{'Content-Type':item.type,'Content-Length':item.bytes.length,'Cache-Control':'public, max-age=31536000, immutable'});res.end(req.method==='HEAD'?undefined:item.bytes);return true;}const file=assets.get(route);if(!file)throw httpError(404,'Page introuvable.');const bytes=await fs.readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]});res.end(req.method==='HEAD'?undefined:bytes);return true;}
    if(req.method!=='GET'&&req.method!=='POST')throw httpError(405,'Méthode refusée.');if(req.method==='POST'&&req.headers.origin!==base.origin)throw httpError(403,'Origine refusée.');
    if(route==='api/discord/start'&&req.method==='GET'&&oauth){
     const query=new URL(req.url,base.origin).searchParams;
     const flow=oauth.start(query.get('remember')==='1',readCookie(req,flowName));
     if(flow)redirect(flow.url,[flowCookie(flow.flowId)]);
     else redirect('/bot/?login=unavailable');
     return true;
    }
    if(route==='api/discord/callback'&&req.method==='GET'&&oauth){
     const query=new URL(req.url,base.origin).searchParams;
     let result=await oauth.complete(query,readCookie(req,flowName));
     if(result.id){
      try{
       result=await auth.loginDiscord(result.id,result.remember);
       if(result.token)await audit.audit('session.login',result.user);
      }catch{result={error:'unavailable'};}
     }
     if(result.token)redirect('/bot/',[flowCookie(),cookie(result.token,false,result.remember)]);
     else redirect('/bot/?login='+result.error,result.error==='expired'?[]:[flowCookie()]);
     return true;
    }
    if(route==='api/login'&&req.method==='POST'){
     if(oauth)throw httpError(404,'Utilise la connexion Discord.');
     const input=await body(req),peer=req.socket.remoteAddress,forwarded=req.headers['x-real-ip'],ip=['127.0.0.1','::1','::ffff:127.0.0.1'].includes(peer)&&options.trustProxy&&isIP(forwarded||'')?forwarded:peer;
     const session=await auth.login(input,ip);await audit.audit('session.login',session.user);
     reply(200,{user:session.user,csrf:session.csrf},{'Set-Cookie':cookie(session.token,false,session.remember)});return true;
    }
    const raw=readCookie(req,cookieName),session=await auth.current(raw);
    if(!session&&route==='api/session'&&req.method==='GET'){
     reply(401,{error:'Connecte-toi avec un compte administrateur HEXAGONE.',provider:oauth?'discord':'hexagone'},{'Set-Cookie':cookie('',true)});
     return true;
    }
    if(!session)throw httpError(401,'Connecte-toi avec un compte administrateur HEXAGONE.');
    if(req.method==='POST'&&!auth.csrf(session,req.headers['x-csrf-token']))throw httpError(403,'La session de sécurité a changé. Actualise la page.');
    if(route==='api/session'&&req.method==='GET')reply(200,{user:session.user,csrf:session.csrf,provider:oauth?'discord':'hexagone'});
    else if(route==='api/bootstrap'&&req.method==='GET')reply(200,{user:session.user,csrf:session.csrf,guild:await guild(),overview:await overview(),settings:audit.settings(),events:audit.events.slice(0,100),...(community?{community:community.state(),catalog:await community.catalog()}: {})});
    else if(route==='api/overview'&&req.method==='GET')reply(200,await overview());
    else if(route==='api/events'&&req.method==='GET')reply(200,{events:audit.events.slice(0,100)});
    else if(route==='api/settings'&&req.method==='POST'){const input=await body(req),settings=await controller.enqueue(()=>audit.update(input,session.user,()=>auth.current(raw)));reply(200,settings);}
    else if(route==='api/images'&&req.method==='POST'){const input=await body(req,8*1024*1024);if(!await auth.current(raw))throw httpError(401,'Session expirée.');reply(200,await media.upload(input));}
    else if(route==='api/squads'&&req.method==='GET')reply(200,await hexagone.adminSquads({userId:session.user.id}));
    else if(route==='api/squads'&&req.method==='POST'){const input=await body(req,32768);if(!await auth.current(raw))throw httpError(401,'Session expirée.');reply(200,await controller.enqueue(()=>hexagone.adminSquads({userId:session.user.id,revision:input.revision,action:input.action})));await audit.audit('squads.updated',session.user);}
    else if(route==='api/modules'&&req.method==='GET'&&community)reply(200,{community:community.state(),catalog:await community.catalog()});
    else if(route==='api/modules/save'&&req.method==='POST'&&community){const input=await body(req,256*1024);reply(200,await community.saveSection(input.section,input,session.user,()=>auth.current(raw)));await audit.audit('modules.updated',session.user,{section:input.section});}
    else if(route==='api/modules/action'&&req.method==='POST'&&community){const input=await body(req);reply(200,await community.action(input,session.user,()=>auth.current(raw)));await audit.audit('modules.action',session.user,{action:input.action});}
    else if(/^api\/tickets\/[a-f0-9-]{36}$/.test(route)&&req.method==='GET'&&community){const id=route.split('/').at(-1),ticket=community.store.db.tickets[id];if(!ticket)throw httpError(404,'Ticket introuvable.');let archive=null;if(ticket.transcriptFile===id+'.json')archive=JSON.parse(await fs.readFile(path.join(community.config.dataDir,'ticket-transcripts',id+'.json')));reply(200,{ticket:{id:ticket.id,number:ticket.number,name:ticket.name,userId:ticket.userId,status:ticket.status,reason:ticket.reason,createdAt:ticket.createdAt,closedAt:ticket.closedAt,closedBy:ticket.closedBy,closeReason:ticket.closeReason},events:ticket.history||[{type:'opened',at:ticket.createdAt,actorId:ticket.userId,detail:ticket.reason},...(ticket.closedAt?[{type:'closed',at:ticket.closedAt,actorId:ticket.closedBy,detail:ticket.closeReason}]:[])],archive});}
    else if(/^api\/transcripts\/[a-f0-9-]{36}$/.test(route)&&req.method==='GET'&&community){const id=route.split('/').at(-1),ticket=community.store.db.tickets[id];if(!ticket?.transcriptFile||ticket.transcriptFile!==id+'.json')throw httpError(404,'Sauvegarde introuvable.');const bytes=await fs.readFile(path.join(community.config.dataDir,'ticket-transcripts',id+'.json'));res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Content-Disposition':'attachment; filename="ticket-'+ticket.number+'.json"'});res.end(bytes);}
    else if(route==='api/logout'&&req.method==='POST'){await auth.logout(raw);await audit.audit('session.logout',session.user);reply(200,{ok:true},{'Set-Cookie':cookie('',true)});}
    else throw httpError(404,'Page introuvable.');
   }catch(error){if(!res.headersSent)reply(error.status||503,{error:error.status?error.message:'Le tableau de bord est temporairement indisponible.'},error.status===401?{'Set-Cookie':cookie('',true)}:{});}
   return true;
  },async close(){await auth.close();await audit.queue.catch(()=>{});await auth.queue.catch(()=>{});}};
}
