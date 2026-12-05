const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const {build,Platform,Arch}=require('electron-builder'),{storeConfig}=require('../build/store-config.cjs');
const root=path.resolve(__dirname,'..'),preview=process.argv.includes('--preview');
async function main(){
 if(process.platform!=='win32')throw new Error('Construis le paquet Store sous Windows.');
 const file=path.resolve(process.env.HEX_STORE_IDENTITY_FILE||path.join(root,'store/identity.local.json'));
 if(!preview&&!fs.existsSync(file))throw new Error('Identité Partner Center manquante. Copie store/identity.example.json vers store/identity.local.json et renseigne les quatre valeurs. La commande dist:store:preview permet de vérifier la fabrication en attendant.');
 const config=storeConfig({root,preview,identity:preview?null:JSON.parse(fs.readFileSync(file,'utf8'))});
 process.env.CSC_IDENTITY_AUTO_DISCOVERY='false';for(const name of ['CSC_LINK','CSC_KEY_PASSWORD','WIN_CSC_LINK','WIN_CSC_KEY_PASSWORD'])delete process.env[name];
 for(const script of ['build-audio.cjs','build-notes.mjs','build-licenses.cjs','build-store-assets.cjs'])execFileSync(process.execPath,[path.join(__dirname,script)],{cwd:root,env:process.env,stdio:'inherit',windowsHide:true});
 const files=await build({projectDir:root,config,targets:Platform.WINDOWS.createTarget(['appx'],Arch.x64),publish:'never'});
 console.log((preview?'PRÉPARATION LOCALE — identité fictive, ne pas soumettre ni distribuer.':'Paquet fabriqué — vérifier et soumettre dans Partner Center pour certification.')+'\n'+files.join('\n'));
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
