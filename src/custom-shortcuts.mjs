import {validateKeys,SHORTCUT_KEYS,validShortcut} from './shortcut-keys.mjs';
export const SHORTCUT_ACTIONS=[
 ['muteHold','Rendre muet pendant l’appui'],['toggleMute','Activer / désactiver le micro'],
 ['toggleDeafen','Activer / désactiver le son'],['toggleScreen','Démarrer / arrêter le partage d’écran'],
 ['toggleCamera','Activer / désactiver la caméra'],['disconnect','Quitter le vocal'],['openVoiceSettings','Ouvrir les réglages Voix & vidéo']
];
export function validateBindings(keys,bindings=[]){
 validateKeys(keys);
 if(!Array.isArray(bindings)||bindings.length>20)throw new Error('20 raccourcis personnalisés maximum.');
 const used=new Set(Object.values(keys)),ids=new Set();
 for(const b of bindings){
  if(!b||!/^custom_[a-zA-Z0-9-]{1,60}$/.test(b.id)||ids.has(b.id)||!SHORTCUT_ACTIONS.some(([a])=>a===b.action)||!validShortcut(b.key)||typeof b.label!=='string'||b.label.length>24)throw new Error('Raccourci personnalisé invalide.');
  if(used.has(b.key))throw new Error('Cette touche est déjà utilisée par un autre raccourci.');
  used.add(b.key);ids.add(b.id);
 }
 return bindings.map(({id,action,key,label})=>({id,action,key,label}));
}
// French AZERTY ² is DOM Backquote, but Windows reports VK_OEM_7, which
// libuiohook translates to Quote. Use the saved label so old bindings work too.
const nativeKey=(key,label)=>key.split('+').map(part=>part==='Backquote'&&/(^|\+\s*)²$/.test(label||'')?'Quote':part).join('+');
export function validateRadioBindings(keys,bindings=[],radios=[]){
 const custom=validateBindings(keys,bindings),used=new Set([...Object.values(keys),...custom.map(b=>b.key)]),ids=new Set();
 if(!Array.isArray(radios)||radios.length>1024)throw new Error('Liaisons radio invalides.');
 return radios.map(b=>{
  if(!b||!/^radio_[a-zA-Z0-9-]{1,60}$/.test(b.id)||ids.has(b.id)||typeof b.name!=='string'||!b.name.trim()||b.name.length>48||!validShortcut(b.key)||typeof b.label!=='string'||b.label.length>24||!Array.isArray(b.squadIds)||b.squadIds.length>SHORTCUT_KEYS.length||b.squadIds.some(id=>typeof id!=='string'||!id||id.length>80))throw new Error('Liaison radio invalide.');
  if(used.has(b.key))throw new Error('Cette touche est déjà utilisée par un autre raccourci.');used.add(b.key);ids.add(b.id);
  return {id:b.id,name:b.name.trim(),key:b.key,label:b.label,squadIds:[...new Set(b.squadIds)]};
 });
}
export function nativeBindings(keys,bindings,labels={},radios=[]){
 const result={...Object.fromEntries(Object.entries(keys).map(([kind,key])=>[kind,nativeKey(key,labels[kind])])),...Object.fromEntries(validateBindings(keys,bindings).map(b=>[b.id,nativeKey(b.key,b.label)])),...Object.fromEntries(validateRadioBindings(keys,bindings,radios).map(b=>[b.id,nativeKey(b.key,b.label)]))};
 if(new Set(Object.values(result)).size!==Object.keys(result).length)throw new Error('Cette touche est déjà utilisée par un autre raccourci.');
 return result;
}
