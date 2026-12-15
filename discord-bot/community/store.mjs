import fs from 'node:fs/promises';import path from 'node:path';import {freshSettings,normalizeSection} from './config.mjs';
export class CommunityStore{
 constructor(dir,staff=[]){this.file=path.join(dir,'discord-modules.json');this.db={version:1,settings:freshSettings(staff),rooms:{},timers:[],voiceGrants:[],tickets:{},requests:{},messages:{},events:[],welcomes:{}};}
 async open(){try{const db=JSON.parse(await fs.readFile(this.file));if(db.version!==1||!db.settings||!db.rooms||!Array.isArray(db.timers)||!db.tickets||!db.messages||!Array.isArray(db.events))throw Error();const settings={...this.db.settings,...db.settings};for(const [key,value]of Object.entries(settings))settings[key]=normalizeSection(key,value);this.db={...this.db,...db,settings};}catch(error){if(error.code!=='ENOENT')throw Error('Les modules enregistrés sont illisibles. Le fichier a été conservé.');}}
 async save(){await fs.mkdir(path.dirname(this.file),{recursive:true});await fs.writeFile(this.file+'.tmp',JSON.stringify(this.db,null,2),{mode:0o600});await fs.rename(this.file+'.tmp',this.file);}
 async event(type,detail){this.db.events.unshift({type,detail,at:new Date().toISOString()});this.db.events=this.db.events.slice(0,200);await this.save();}
}
