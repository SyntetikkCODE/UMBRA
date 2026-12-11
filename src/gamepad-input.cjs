const {spawn}=require('node:child_process');
// Outside the renderer so controllers also work while a game has focus.
function createGamepadInput({executable,keys,launch=spawn,retryMs=1500,timeoutMs=3500}){
 const allowed=new Set(keys),listeners=new Set();let active=null,retry=null,held=[],disposed=false;
 const emit=event=>{for(const listener of [...listeners])listener(event);};
 const release=()=>{if(held.length){held=[];emit({held:[],pressed:[]});}};
 function stop(){clearTimeout(retry);retry=null;const entry=active;active=null;if(entry){clearTimeout(entry.watchdog);entry.child.kill();}release();}
 function start(){
  if(active||disposed||!listeners.size)return;
  let child;try{child=launch(executable,['--gamepad'],{windowsHide:true,stdio:['pipe','pipe','pipe']});}catch{schedule();return;}
  const entry={child,pending:'',blocked:null,watchdog:null};active=entry;
  const fail=()=>{if(active!==entry)return;stop();emit({held:[],pressed:[],error:'Lecture de la manette interrompue. Reconnexion en cours…'});schedule();};
  const heartbeat=()=>{clearTimeout(entry.watchdog);entry.watchdog=setTimeout(fail,timeoutMs);entry.watchdog.unref?.();};
  child.on('error',fail);child.on('exit',fail);child.stdin.on('error',()=>{});child.stderr.on('data',()=>{});heartbeat();
  child.stdout.on('data',chunk=>{
   if(active!==entry)return;entry.pending+=chunk.toString();if(entry.pending.length>16384){fail();return;}
   let end;while((end=entry.pending.indexOf('\n'))>=0){const line=entry.pending.slice(0,end);entry.pending=entry.pending.slice(end+1);
    let frame;try{frame=JSON.parse(line);}catch{fail();return;}
    if(!Array.isArray(frame?.keys)||frame.keys.length>keys.length||frame.keys.some(key=>!allowed.has(key))){fail();return;}
    heartbeat();const physical=new Set(frame.keys);
    // Buttons held at startup must be released before they can transmit.
    if(entry.blocked===null)entry.blocked=new Set(physical);
    for(const key of entry.blocked)if(!physical.has(key))entry.blocked.delete(key);
    const next=[...physical].filter(key=>!entry.blocked.has(key)),pressed=next.filter(key=>!held.includes(key));
    if(next.length!==held.length||next.some(key=>!held.includes(key))){held=next;emit({held:[...held],pressed});}
   }
  });
 }
 function schedule(){if(!disposed&&listeners.size&&!retry){retry=setTimeout(()=>{retry=null;start();},retryMs);retry.unref?.();}}
 return {keys:[...keys],subscribe(listener){if(disposed)throw new Error('Lecture des manettes arrêtée.');listeners.add(listener);start();return ()=>{listeners.delete(listener);if(!listeners.size)stop();};},dispose(){disposed=true;stop();listeners.clear();}};
}
module.exports={createGamepadInput};
