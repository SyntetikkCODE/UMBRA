const {uIOhook,UiohookKey}=require('uiohook-napi');
const KEYS=[...Object.keys(UiohookKey).filter(k=>typeof UiohookKey[k]==='number'),...Array.from({length:5},(_,i)=>'Mouse'+(i+1))];
const padAliases={Numpad0:'NumpadInsert',Numpad1:'NumpadEnd',Numpad2:'NumpadArrowDown',Numpad3:'NumpadPageDown',Numpad4:'NumpadArrowLeft',Numpad6:'NumpadArrowRight',Numpad7:'NumpadHome',Numpad8:'NumpadArrowUp',Numpad9:'NumpadPageUp',NumpadDecimal:'NumpadDelete'};
function createPtt(send,hook=uIOhook,gamepad=null){
 const validKeys=[...KEYS,...(gamepad?.keys||[])],controllerKeys=new Set(gamepad?.keys||[]);
 let unsubscribe=null,running=false,config={primary:'F8',leaders:'F9',broadcast:'F10'},held={primary:false,leaders:false,broadcast:false};
 const change=(e,down,mouse=false)=>{if(!running)return;let changed=false;for(const[k,key]of Object.entries(config)){const matches=mouse?key==='Mouse'+e.button:!key.startsWith('Mouse')&&(UiohookKey[key]===e.keycode||padAliases[key]&&UiohookKey[padAliases[key]]===e.keycode);if(matches&&held[k]!==down){held[k]=down;changed=true;}}if(changed)send({...held});};
 hook.on('keydown',e=>change(e,true));hook.on('keyup',e=>change(e,false));
 hook.on('mousedown',e=>change(e,true,true));hook.on('mouseup',e=>change(e,false,true));
 const idle=()=>Object.fromEntries(Object.keys(config).map(k=>[k,false]));
 return {start(next){if(!next||!['primary','leaders','broadcast'].every(k=>validKeys.includes(next[k]))||Object.keys(next).length>validKeys.length||Object.entries(next).some(([k,v])=>!['primary','leaders','broadcast'].includes(k)&&!/^(custom|radio)_[a-zA-Z0-9-]{1,60}$/.test(k)||!validKeys.includes(v))||new Set(Object.values(next)).size!==Object.keys(next).length)throw new Error('Choisis des touches différentes et valides.');
  unsubscribe?.();unsubscribe=null;config={...next};held=idle();if(!running){hook.start();running=true;}send({...held});
  if(Object.values(config).some(key=>controllerKeys.has(key)))unsubscribe=gamepad.subscribe(event=>{if(!running)return;let changed=false;for(const [kind,key]of Object.entries(config)){if(!controllerKeys.has(key))continue;const down=event.held.includes(key);if(held[kind]!==down){held[kind]=down;changed=true;}}if(changed)send({...held});});
 },stop(){if(running){running=false;hook.stop();}unsubscribe?.();unsubscribe=null;held=idle();send({...held});},keys:validKeys};
}
module.exports={createPtt};
