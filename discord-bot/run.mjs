import {createDashboard} from './dashboard/service.mjs';
import {Community,COMMUNITY_COMMANDS} from './community/service.mjs';
import fs from 'node:fs/promises';import path from 'node:path';
import {RosterStore} from './store.mjs';import {DiscordClient,HexagoneClient,COMMANDS} from './clients.mjs';import {Publisher} from './publisher.mjs';import {Controller} from './controller.mjs';import {serveInteractions} from './http.mjs';
import {WeeklyPlanning} from './planning.mjs';
import {acquireProcessLock} from './process-lock.mjs';
const file=process.env.HEX_DISCORD_CONFIG;if(!file)throw new Error('Définir HEX_DISCORD_CONFIG avec le chemin de la configuration privée.');
const config=JSON.parse(await fs.readFile(file,'utf8'));if(!/^\d{16,22}$/.test(config.applicationId)||!/^[a-f0-9]{64}$/i.test(config.publicKey))throw new Error('Application Discord ou clé publique invalide.');
if(!config.botToken&&config.botTokenFile)config.botToken=await fs.readFile(config.botTokenFile,'utf8').then(t=>t.trim()).catch(e=>{if(e.code==='ENOENT')return '';throw e;});
if(!config.dataDir||!path.isAbsolute(config.dataDir))throw new Error('Le dossier privé du bot doit être un chemin absolu.');
const ready=config.enabled===true&&typeof config.botToken==='string'&&config.botToken.length>30&&[config.guildId,config.channelId,config.squadLeadRoleId].every(id=>/^\d{16,22}$/.test(id));
const unlock=await acquireProcessLock(config.dataDir),store=new RosterStore(config.dataDir);await store.open();let controller,timer,discord,hexagone,planning;
if(ready){if(!/^[a-f0-9]{64}$/.test(config.integrationSecret||''))throw new Error('Secret d’intégration manquant.');discord=new DiscordClient(config.botToken);hexagone=new HexagoneClient(config.hexagoneUrl,config.integrationSecret);const publisher=new Publisher(discord,store,config,{beforePublish:day=>hexagone.resetDay(day)});controller=new Controller({config,store,discord,hexagone,publisher,onError:error=>console.error('Bot : '+error.message)});if(await publisher.identity()!==config.applicationId)throw new Error('Le token appartient à une autre application Discord.');const channel=await discord.get('/channels/'+config.channelId),roles=await discord.get('/guilds/'+config.guildId+'/roles');if(channel.guild_id!==config.guildId||!roles.some(r=>r.id===config.squadLeadRoleId))throw new Error('Le salon ou le rôle Squad Lead ne correspond pas au serveur configuré.');await hexagone.snapshot();if(config.planning?.enabled!==false)planning=new WeeklyPlanning({discord,store,publisher,config});timer=setInterval(tick,30000);timer.unref();}
const community=ready?await new Community({config,discord,onError:message=>console.error('Modules : '+message)}).open():null;
if(community){controller.adminRoles=()=>community.settings.permissions.admin;await discord.request('PUT','/applications/'+config.applicationId+'/guilds/'+config.guildId+'/commands',[...COMMANDS,...COMMUNITY_COMMANDS]);await community.start();}
const dashboard=ready?await createDashboard({config,configFile:file,controller,discord,hexagone,store,community}):null;
const dispatcher=ready?{dispatch:i=>community?.dispatch(i)||controller.dispatch(i),health:()=>({communityGateway:community?.gateway?.status||'offline'})}:null;
const api=await serveInteractions({applicationId:config.applicationId,publicKey:config.publicKey,controller:dispatcher,dashboard,planning,integrationSecret:config.integrationSecret,bind:config.bind||'127.0.0.1',port:config.port??8791});console.log('HEXAGONE Discord prêt sur '+(config.bind||'127.0.0.1')+':'+api.port+' · '+(ready?'configuré':'préparation'));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,async()=>{clearInterval(timer);await api.close();await controller?.queue.catch(()=>{});await planning?.pending?.catch(()=>{});await store.queue.catch(()=>{});await dashboard?.close();await community?.close();await unlock();process.exit(0);});
function tick(){
 controller?.tick().catch(error=>console.error('Cycle bot : '+error.message));
 planning?.tick().catch(error=>console.error('Planning : '+error.message));
}
tick();
