import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import fs from 'node:fs/promises';import path from 'node:path';
import {Accounts} from '../../src/accounts.mjs';
import {isDiscordId} from './discord-oauth.mjs';
const digest=value=>createHash('sha256').update(value).digest('hex');
export const REMEMBER_SECONDS=30*24*3600;
export const httpError=(status,message)=>Object.assign(new Error(message),{status});
export class DashboardAuth{
 constructor(accountsDir,{now=Date.now,ttl=12*3600000,sessionFile=null,rememberTtl=REMEMBER_SECONDS*1000,requireDiscord=false}={}){this.accounts=new Accounts(accountsDir);this.now=now;this.ttl=ttl;this.file=sessionFile;this.rememberTtl=rememberTtl;this.requireDiscord=requireDiscord;this.sessions=new Map();this.limits=new Map();this.pending=0;this.queue=Promise.resolve();}
 async open(){if(!this.file)return;try{const data=JSON.parse(await fs.readFile(this.file));if(data.version!==1||!Array.isArray(data.sessions)||data.sessions.length>100)throw Error();for(const entry of data.sessions){const {key,...s}=entry;if(!/^[a-f0-9]{64}$/.test(key)||typeof s.id!=='string'||!Number.isSafeInteger(s.passwordVersion)||s.passwordVersion<0||!/^[a-f0-9]{48}$/.test(s.csrf)||s.remember!==true||!Number.isSafeInteger(s.expires))throw Error();if(s.expires>this.now())this.sessions.set(key,s);}}catch(error){if(error.code!=='ENOENT')throw Error('Les sessions du tableau de bord sont illisibles. Le fichier a été conservé.');}}
 async persist(){if(!this.file)return;const sessions=[...this.sessions].filter(([,s])=>s.remember&&s.expires>this.now()).map(([key,s])=>({key,...s}));await fs.mkdir(path.dirname(this.file),{recursive:true,mode:0o700});await fs.writeFile(this.file+'.tmp',JSON.stringify({version:1,sessions}),{mode:0o600});await fs.rename(this.file+'.tmp',this.file);}
 work(fn){const job=this.queue.catch(()=>{}).then(fn);this.queue=job;return job;}
 linkedPlayer(discordId){
  return this.accounts.db.discordIntegration?.links?.find(link=>link.discordId===discordId)?.playerId;
 }
 async issue(user,passwordVersion,remember,discordId){
  const now=this.now(),previous=new Map(this.sessions);
  for(const [key,value] of this.sessions)if(value.expires<=now)this.sessions.delete(key);
  if(this.sessions.size>=100)this.sessions.delete(this.sessions.keys().next().value);
  const token=randomBytes(32).toString('hex');
  const session={id:user.id,passwordVersion,csrf:randomBytes(24).toString('hex'),
   expires:now+(remember?this.rememberTtl:this.ttl),remember,...(discordId?{discordId}:{})};
  this.sessions.set(digest(token),session);
  try{await this.persist();}catch(error){this.sessions=previous;throw error;}
  return {token,csrf:session.csrf,user:{id:user.id,name:user.name},remember};
 }
 loginDiscord(discordId,remember=false){
  return this.work(async()=>{
   if(!isDiscordId(discordId))return {error:'unavailable'};
   await this.accounts.open();
   const id=this.linkedPlayer(discordId);
   const account=this.accounts.db.accounts.find(account=>account.id===id);
   const user=this.accounts.db.state?.players.find(player=>player.id===id);
   if(!account||!user)return {error:'unlinked'};
   if(!user.admin)return {error:'forbidden'};
   return this.issue(user,account.passwordVersion||0,remember===true,discordId);
  });
 }
 async login(credentials,ip){
  const now=this.now();for(const [key,value]of this.limits)if(now-value.at>60000){this.limits.delete(key);this.accounts.loginLimits.delete('dashboard:'+key);}
  const limit=this.limits.get(ip)||{at:now,count:0};if(limit.count>=8||this.limits.size>=1000&&!this.limits.has(ip))throw httpError(429,'Trop de tentatives. Réessaie dans une minute.');limit.count++;this.limits.set(ip,limit);
  if(typeof credentials?.name!=='string'||credentials.name.length>32||typeof credentials?.password!=='string'||credentials.password.length>128||credentials.remember!==undefined&&typeof credentials.remember!=='boolean')throw httpError(401,'Pseudo ou mot de passe incorrect.');
  if(this.pending>=8)throw httpError(429,'Trop de tentatives. Réessaie dans une minute.');this.pending++;
  try{return await this.work(async()=>{await this.accounts.open();let result;try{result=await this.accounts.login(credentials,'dashboard:'+ip);}catch(error){throw httpError(error.message.includes('tentatives')?429:401,error.message.includes('tentatives')?'Trop de tentatives. Réessaie dans une minute.':'Pseudo ou mot de passe incorrect.');}
   const id=result.state.currentUserId,user=result.state.players.find(p=>p.id===id);if(!user?.admin)throw httpError(403,'Ce compte doit être administrateur dans HEXAGONE.');
   return this.issue(user,result.passwordVersion,credentials.remember===true);
  });}finally{this.pending--;}
 }
 async current(token){if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))return null;const key=digest(token);
  return this.work(async()=>{
   const session=this.sessions.get(key);
   if(!session||session.expires<=this.now()){
    if(this.sessions.delete(key)&&session.remember)await this.persist();
    return null;
   }
   await this.accounts.open();
   const a=this.accounts.db.accounts.find(a=>a.id===session.id),p=this.accounts.db.state?.players.find(p=>p.id===session.id);
   const validLink=isDiscordId(session.discordId)&&this.linkedPlayer(session.discordId)===session.id;
   if(!a||!p?.admin||(a.passwordVersion||0)!==session.passwordVersion||((this.requireDiscord||session.discordId)&&!validLink)){
    this.sessions.delete(key);
    if(session.remember)await this.persist();
    return null;
   }
   return {user:{id:p.id,name:p.name},csrf:session.csrf};
  });
 }
 logout(token){return this.work(async()=>{if(typeof token!=='string')return;const key=digest(token),previous=this.sessions.get(key);if(!this.sessions.delete(key))return;try{if(previous.remember)await this.persist();}catch(error){this.sessions.set(key,previous);throw error;}});}
 async close(){await this.queue.catch(()=>{});this.sessions.clear();}
 csrf(session,value){return typeof value==='string'&&/^[a-f0-9]{48}$/.test(value)&&timingSafeEqual(Buffer.from(value),Buffer.from(session.csrf));}
}
