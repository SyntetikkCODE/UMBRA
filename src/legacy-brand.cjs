// Old identifiers are kept here only to read existing installations.
const fs=require('node:fs'),path=require('node:path');
const legacy=Object.freeze({scheme:'umbra',profile:'UMBRA',accounts:'umbra-v2.json',marker:'umbra-installed',releaseDirectory:'.umbra-release',license:'UMBRA-MIT.txt'});
const DEFAULT_SERVER_URL='https://hexagone.lotus-order.fr/api';
const DEFAULT_UPDATE_URL='https://hexagone.lotus-order.fr/updates/';
const oldServers=new Set(['https://lotus-order.fr/umbra-api','https://umbra.lotus-order.fr/umbra-api','https://hexagone.lotus-order.fr/umbra-api']);
function canonicalServerUrl(value){return typeof value==='string'&&oldServers.has(value.replace(/\/$/,''))?DEFAULT_SERVER_URL:value;}
function migrateEnvironment(env){for(const suffix of ['DATA_DIR','SERVER_URL','OFFLINE','TEST_DISPLAY','UPDATE_FEED_URL','RELEASE_SIGN_KEY','SERVER_CONFIG'])if(env['HEX_'+suffix]===undefined&&env['UMBRA_'+suffix]!==undefined)env['HEX_'+suffix]=env['UMBRA_'+suffix];return env;}
function profileDirectory(appData,env=process.env){
 migrateEnvironment(env);if(env.HEX_DATA_DIR)return path.resolve(env.HEX_DATA_DIR);
 const target=path.join(appData,'HEXAGONE'),source=path.join(appData,legacy.profile);
 if(fs.existsSync(target)||!fs.existsSync(source))return target;
 const staging=fs.mkdtempSync(path.join(appData,'.hex-profile-'));
 try{
  const excluded=new Set(['Cache','Code Cache','GPUCache','DawnGraphiteCache','DawnWebGPUCache','Crashpad','SingletonLock','SingletonCookie','SingletonSocket']);
  fs.cpSync(source,staging,{recursive:true,errorOnExist:true,force:false,filter:file=>!excluded.has(path.basename(file))&&!fs.lstatSync(file).isSymbolicLink()});
  const old=path.join(staging,legacy.accounts),next=path.join(staging,'hex-accounts.json');if(fs.existsSync(old)&&!fs.existsSync(next))fs.renameSync(old,next);
  fs.renameSync(staging,target);return target;
 }catch(error){fs.rmSync(staging,{recursive:true,force:true});throw new Error('Impossible de récupérer les données de l’ancienne installation. Elles ont été conservées.',{cause:error});}
}
function isInstalled(directory){return ['hex-installed',legacy.marker].some(name=>fs.existsSync(path.join(directory,name)));}
async function migrateOriginStorage(window){
 const page='/brand-migration.html',read='Object.fromEntries(Object.keys(localStorage).map(key=>[key,localStorage.getItem(key)]))';
 await window.loadURL('hex://app'+page);
 if(await window.webContents.executeJavaScript("localStorage.getItem('hex:origin-migrated:v1')==='yes'"))return;
 await window.loadURL(legacy.scheme+'://app'+page);
 const previous=await window.webContents.executeJavaScript(read);
 await window.loadURL('hex://app'+page);
 await window.webContents.executeJavaScript(`for(const [key,value] of Object.entries(${JSON.stringify(previous)})){if(localStorage.getItem(key)===null)localStorage.setItem(key,value);}localStorage.setItem('hex:origin-migrated:v1','yes');`);
}
module.exports={legacy,DEFAULT_SERVER_URL,DEFAULT_UPDATE_URL,canonicalServerUrl,migrateEnvironment,profileDirectory,isInstalled,migrateOriginStorage};
