import {nightPhase,parisClock} from './schedule.mjs';
// Persist the send intent before calling Discord. An uncertain request is never
// blindly repeated; recovery must first find the original bot message.
export function publishDaily(store,adapters,now=()=>new Date()){const task=(store.dailyQueue||Promise.resolve()).catch(()=>{}).then(()=>publishOnce(store,adapters,now));store.dailyQueue=task;return task;}
async function publishOnce(store,{publish,findExisting,beforePublish=async()=>{}},now){
 const clock=()=>typeof now==='function'?now():now,day=parisClock(clock()).day;if(nightPhase(day,clock())!=='open')return {status:'not-due'};
 const night=store.get(day);if(night.publication?.status==='sent')return {status:'already-sent',messageId:night.publication.messageId};
 if(night.publication){const messageId=await findExisting(day);if(!messageId)return {status:'needs-review'};await store.update(day,n=>({...n,publication:{status:'sent',messageId}}));return {status:'recovered',messageId};}
 await beforePublish(day);
 if(nightPhase(day,clock())!=='open')return {status:'not-due'};
 await store.update(day,n=>({...n,publication:{status:'sending'}}));
 if(nightPhase(day,clock())!=='open')return {status:'not-due'};
 try{const messageId=await publish(day);if(typeof messageId!=='string'||!messageId)throw new Error('Discord n’a pas confirmé le message.');await store.update(day,n=>({...n,publication:{status:'sent',messageId}}));return {status:'sent',messageId};}
 catch(error){await store.update(day,n=>({...n,publication:{status:'uncertain'}}));throw error;}
}
