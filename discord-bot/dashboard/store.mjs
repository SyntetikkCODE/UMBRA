import fs from 'node:fs/promises';import path from 'node:path';import {createHash,randomUUID} from 'node:crypto';import {httpError} from './auth.mjs';
export class DashboardStore{
 constructor(dataDir,configFile,config){this.file=path.join(dataDir,'dashboard-admin.json');this.configFile=configFile;this.config=config;this.events=[];this.queue=Promise.resolve();}
 async open(){try{const data=JSON.parse(await fs.readFile(this.file));if(data.version!==1||!Array.isArray(data.events)||data.events.length>500)throw Error('Invalid audit');this.events=data.events;}catch(error){if(error.code!=='ENOENT')throw Error('Le journal du tableau de bord est illisible. Il a été conservé.');}}
 work(fn){const job=this.queue.catch(()=>{}).then(fn);this.queue=job;return job;}
 async record(type,user,changes){const event={id:randomUUID(),at:new Date().toISOString(),type,actor:user?{id:user.id,name:user.name}:null,...(changes?{changes}:{})};this.events=[event,...this.events].slice(0,500);await fs.mkdir(path.dirname(this.file),{recursive:true});await fs.writeFile(this.file+'.tmp',JSON.stringify({version:1,events:this.events},null,2),{mode:0o600});await fs.rename(this.file+'.tmp',this.file);return event;}
 audit(type,user,changes){return this.work(()=>this.record(type,user,changes));}
 settings(){const values={dailyEnabled:this.config.dailyEnabled===true,channelId:this.config.channelId,squadLeadRoleId:this.config.squadLeadRoleId};return {...values,revision:createHash('sha256').update(JSON.stringify(values)).digest('hex')};}
 update(values,user,authorize){return this.work(async()=>{
  if(!values||Object.keys(values).some(key=>!['dailyEnabled','revision'].includes(key))||typeof values.dailyEnabled!=='boolean'||typeof values.revision!=='string')throw httpError(400,'Configuration invalide.');
  const current=this.settings();if(values.revision!==current.revision)throw httpError(409,'La configuration a changé. Actualise la page.');if(!await authorize())throw httpError(401,'Session expirée. Reconnecte-toi.');if(current.dailyEnabled===values.dailyEnabled)return current;
  const disk=JSON.parse(await fs.readFile(this.configFile));if(disk.channelId!==this.config.channelId||disk.squadLeadRoleId!==this.config.squadLeadRoleId||disk.dailyEnabled!==this.config.dailyEnabled)throw httpError(409,'La configuration du serveur a changé. Réessaie après son rechargement.');
  const next={...disk,dailyEnabled:values.dailyEnabled};await fs.writeFile(this.configFile+'.dashboard.tmp',JSON.stringify(next,null,2)+'\n',{mode:0o600});await fs.rename(this.configFile+'.dashboard.tmp',this.configFile);this.config.dailyEnabled=values.dailyEnabled;
  await this.record('settings.updated',user,{dailyEnabled:{from:current.dailyEnabled,to:values.dailyEnabled}});return this.settings();
 });}
}
