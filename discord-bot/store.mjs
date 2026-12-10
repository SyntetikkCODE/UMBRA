import fs from 'node:fs/promises';import path from 'node:path';
import {createNight,validateNight} from './roster.mjs';
export class RosterStore{
 constructor(directory){this.file=path.join(directory,'discord-nights.json');this.db={version:1,nights:{}};this.queue=Promise.resolve();}
 async open(){try{const data=JSON.parse(await fs.readFile(this.file,'utf8'));if(data.version!==1||!data.nights||Array.isArray(data.nights)||typeof data.nights!=='object')throw new Error('Format invalide.');for(const [day,night]of Object.entries(data.nights)){if(day!==night.day)throw new Error('Date incohérente.');validateNight(night);}this.db=data;}catch(error){if(error.code!=='ENOENT')throw new Error('Les disponibilités enregistrées sont illisibles. Le fichier est conservé.');}}
 async commit(db){await fs.mkdir(path.dirname(this.file),{recursive:true});await fs.writeFile(this.file+'.tmp',JSON.stringify(db,null,2),{mode:0o600});await fs.rename(this.file+'.tmp',this.file);this.db=db;}
 update(day,change){const task=this.queue.catch(()=>{}).then(async()=>{const db=structuredClone(this.db);db.nights[day]=await change(db.nights[day]||createNight(day));validateNight(db.nights[day]);await this.commit(db);return structuredClone(db.nights[day]);});this.queue=task;return task;}
 get(day){return structuredClone(this.db.nights[day]||createNight(day));}
}
