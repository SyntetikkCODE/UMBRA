export function selectedPing(report){
 if(!report)return null;const rows=[...report.values()],selected=new Set(rows.filter(r=>r.type==='transport'&&r.selectedCandidatePairId).map(r=>r.selectedCandidatePairId));
 const pair=rows.find(r=>r.type==='candidate-pair'&&selected.has(r.id))||rows.find(r=>r.type==='candidate-pair'&&r.nominated&&r.state==='succeeded');
 return Number.isFinite(pair?.currentRoundTripTime)&&pair.currentRoundTripTime>=0&&pair.currentRoundTripTime<=60?Math.round(pair.currentRoundTripTime*1000):null;
}
export class VoicePing{
 constructor(room,changed=()=>{},{interval=3000,timeout=1000}={}){this.room=room;this.changed=changed;this.interval=interval;this.timeout=timeout;this.value=null;this.generation=0;this.busy=false;}
 start(){if(this.timer)return;this.timer=setInterval(()=>this.sample(),this.interval);this.sample();}
 stop(){clearInterval(this.timer);this.timer=null;this.generation++;this.busy=false;this.set(null);}
 set(value){if(this.value!==value){this.value=value;this.changed();}}
 async sample(){
  if(this.busy||!this.timer)return;const room=this.room();if(room?.state!=='connected'){this.set(null);return;}
  const generation=this.generation;this.busy=true;let timeout;
  try{
   const measure=async()=>{const pc=room.engine?.pcManager;for(const transport of [pc?.publisher,pc?.subscriber]){const value=selectedPing(await transport?.getStats?.());if(value!==null)return value;}return null;};
   const value=await Promise.race([measure(),new Promise(resolve=>timeout=setTimeout(()=>resolve(null),this.timeout))]);
   if(generation===this.generation&&this.room()===room&&room.state==='connected')this.set(value);
  }catch{if(generation===this.generation&&this.room()===room)this.set(null);}
  finally{clearTimeout(timeout);if(generation===this.generation)this.busy=false;}
 }
}
