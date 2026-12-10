import fs from 'node:fs/promises';import path from 'node:path';
export async function acquireProcessLock(directory){
 await fs.mkdir(directory,{recursive:true});const file=path.join(directory,'hex-discord.pid');
 for(let attempt=0;attempt<2;attempt++)try{const handle=await fs.open(file,'wx',0o600);await handle.writeFile(String(process.pid));await handle.close();return async()=>{try{if((await fs.readFile(file,'utf8')).trim()===String(process.pid))await fs.unlink(file);}catch(error){if(error.code!=='ENOENT')throw error;}};}catch(error){if(error.code!=='EEXIST')throw error;const pid=Number((await fs.readFile(file,'utf8')).trim());if(!Number.isSafeInteger(pid)||pid<=0)throw new Error('Verrou du bot illisible. Le fichier est conservé.');let alive=true;try{process.kill(pid,0);}catch(e){if(e.code==='ESRCH')alive=false;else throw e;}if(alive)throw new Error('Une instance du bot fonctionne déjà.');await fs.unlink(file);}
 throw new Error('Impossible de verrouiller le service Discord.');
}
