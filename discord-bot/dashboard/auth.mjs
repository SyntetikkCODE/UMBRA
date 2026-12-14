import {randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {Accounts} from '../../src/accounts.mjs';
const digest=value=>createHash('sha256').update(value).digest('hex');
export const httpError=(status,message)=>Object.assign(new Error(message),{status});
export class DashboardAuth{
 constructor(accountsDir,{now=Date.now,ttl=12*3600000}={}){this.accounts=new Accounts(accountsDir);this.now=now;this.ttl=ttl;this.sessions=new Map();this.limits=new Map();this.pending=0;this.queue=Promise.resolve();}
 work(fn){const job=this.queue.catch(()=>{}).then(fn);this.queue=job;return job;}
 async login(credentials,ip){
  const now=this.now();for(const [key,value]of this.limits)if(now-value.at>60000){this.limits.delete(key);this.accounts.loginLimits.delete('dashboard:'+key);}
  const limit=this.limits.get(ip)||{at:now,count:0};if(limit.count>=8||this.limits.size>=1000&&!this.limits.has(ip))throw httpError(429,'Trop de tentatives. Réessaie dans une minute.');limit.count++;this.limits.set(ip,limit);
  if(typeof credentials?.name!=='string'||credentials.name.length>32||typeof credentials?.password!=='string'||credentials.password.length>128)throw httpError(401,'Pseudo ou mot de passe incorrect.');
  if(this.pending>=8)throw httpError(429,'Trop de tentatives. Réessaie dans une minute.');this.pending++;
  try{return await this.work(async()=>{await this.accounts.open();let result;try{result=await this.accounts.login(credentials,'dashboard:'+ip);}catch(error){throw httpError(error.message.includes('tentatives')?429:401,error.message.includes('tentatives')?'Trop de tentatives. Réessaie dans une minute.':'Pseudo ou mot de passe incorrect.');}
   const id=result.state.currentUserId,user=result.state.players.find(p=>p.id===id);if(!user?.admin)throw httpError(403,'Ce compte doit être administrateur dans HEXAGONE.');
   for(const [key,value]of this.sessions)if(value.expires<=now)this.sessions.delete(key);if(this.sessions.size>=100)this.sessions.delete(this.sessions.keys().next().value);
   const token=randomBytes(32).toString('hex'),session={id,passwordVersion:result.passwordVersion,csrf:randomBytes(24).toString('hex'),expires:now+this.ttl};this.sessions.set(digest(token),session);return {token,csrf:session.csrf,user:{id,name:user.name}};
  });}finally{this.pending--;}
 }
 async current(token){if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token))return null;const key=digest(token),session=this.sessions.get(key);if(!session||session.expires<=this.now()){this.sessions.delete(key);return null;}
  return this.work(async()=>{await this.accounts.open();const a=this.accounts.db.accounts.find(a=>a.id===session.id),p=this.accounts.db.state?.players.find(p=>p.id===session.id);if(!a||!p?.admin||(a.passwordVersion||0)!==session.passwordVersion){this.sessions.delete(key);return null;}return {user:{id:p.id,name:p.name},csrf:session.csrf};});
 }
 logout(token){if(typeof token==='string')this.sessions.delete(digest(token));}
 csrf(session,value){return typeof value==='string'&&/^[a-f0-9]{48}$/.test(value)&&timingSafeEqual(Buffer.from(value),Buffer.from(session.csrf));}
}
