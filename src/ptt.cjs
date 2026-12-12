const {uIOhook,UiohookKey}=require('uiohook-napi');
const KEYS=[...Object.keys(UiohookKey).filter(k=>typeof UiohookKey[k]==='number'),...Array.from({length:5},(_,i)=>'Mouse'+(i+1))];
const padAliases={Numpad0:'NumpadInsert',Numpad1:'NumpadEnd',Numpad2:'NumpadArrowDown',Numpad3:'NumpadPageDown',Numpad4:'NumpadArrowLeft',Numpad6:'NumpadArrowRight',Numpad7:'NumpadHome',Numpad8:'NumpadArrowUp',Numpad9:'NumpadPageUp',NumpadDecimal:'NumpadDelete'};
function createPtt(send,hook=uIOhook,gamepad=null){
 const validKeys=[...KEYS,...(gamepad?.keys||[])],controllerKeys=new Set(gamepad?.keys||[]);
 let unsubscribe=null,running=false,config={primary:'F8',leaders:'F9',broadcast:'F10'},held={primary:false,leaders:false,broadcast:false},keyboard=new Set(),mouseButtons=new Set(),controller=new Set(),blocked=new Set();
 const modifierOrder=['Ctrl','Alt','Shift','Meta'];
 const valid=key=>{if(typeof key!=='string')return false;const parts=key.split('+');return parts.length<=5&&new Set(parts).size===parts.length&&parts.every(p=>validKeys.includes(p))&&parts.slice(0,-1).every((p,i,a)=>modifierOrder.includes(p)&&(i===0||modifierOrder.indexOf(a[i-1])<modifierOrder.indexOf(p)));};
 const pressed=key=>blocked.has(key)?false:key.startsWith('Mouse')?mouseButtons.has(key):controllerKeys.has(key)?controller.has(key):keyboard.has(UiohookKey[key])||!!padAliases[key]&&keyboard.has(UiohookKey[padAliases[key]])||modifierOrder.includes(key)&&keyboard.has(UiohookKey[key+'Right']);
 const update=()=>{if(!running)return;let changed=false;const activeModifiers=modifierOrder.filter(pressed);for(const [kind,key]of Object.entries(config)){const parts=key.split('+'),required=parts.filter(p=>modifierOrder.includes(p)),down=parts.every(pressed)&&activeModifiers.every(m=>required.includes(m)||parts.includes(m+'Right'));if(held[kind]!==down){held[kind]=down;changed=true;}}if(changed)send({...held});};
 const change=(e,down,mouse=false)=>{if(!running)return;if(!down&&!mouse&&modifierOrder.some(m=>[UiohookKey[m],UiohookKey[m+'Right']].includes(e.keycode)))for(const [kind,value]of Object.entries(config))if(held[kind]&&value.includes('+'))blocked.add(value.split('+').at(-1));const set=mouse?mouseButtons:keyboard,key=mouse?'Mouse'+e.button:e.keycode;if(down)set.add(key);else{set.delete(key);for(const leaf of blocked)if(mouse?leaf===key:UiohookKey[leaf]===key||modifierOrder.includes(leaf)&&UiohookKey[leaf+'Right']===key||padAliases[leaf]&&UiohookKey[padAliases[leaf]]===key)blocked.delete(leaf);}update();};
 hook.on('keydown',e=>change(e,true));hook.on('keyup',e=>change(e,false));
 hook.on('mousedown',e=>change(e,true,true));hook.on('mouseup',e=>change(e,false,true));
 const idle=()=>Object.fromEntries(Object.keys(config).map(k=>[k,false]));
 return {start(next){if(!next||!['primary','leaders','broadcast'].every(k=>valid(next[k]))||Object.keys(next).length>1024||Object.entries(next).some(([k,v])=>!['primary','leaders','broadcast'].includes(k)&&!/^(custom|radio)_[a-zA-Z0-9-]{1,60}$/.test(k)||!valid(v))||new Set(Object.values(next)).size!==Object.keys(next).length)throw new Error('Choisis des touches différentes et valides.');
  unsubscribe?.();unsubscribe=null;keyboard.clear();mouseButtons.clear();controller.clear();blocked.clear();config={...next};held=idle();if(!running){hook.start();running=true;}send({...held});
  if(Object.values(config).some(key=>key.split('+').some(part=>controllerKeys.has(part))))unsubscribe=gamepad.subscribe(event=>{controller=new Set(event.held);for(const key of blocked)if(controllerKeys.has(key)&&!controller.has(key))blocked.delete(key);update();});
 },stop(){if(running){running=false;hook.stop();}unsubscribe?.();unsubscribe=null;keyboard.clear();mouseButtons.clear();controller.clear();blocked.clear();held=idle();send({...held});},keys:validKeys};
}
module.exports={createPtt};
