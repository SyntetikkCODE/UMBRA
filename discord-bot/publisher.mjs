import {createHash} from 'node:crypto';import {dailyMessage,squadMessage} from './messages.mjs';import {publishDaily} from './daily.mjs';
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export class Publisher{
 constructor(discord,store,config,{now=()=>new Date()}={}){this.discord=discord;this.store=store;this.config=config;this.now=now;}
 async identity(){if(!this.botId)this.botId=(await this.discord.get('/users/@me')).id;return this.botId;}
 async find(marker){const botId=await this.identity();const rows=await this.discord.get('/channels/'+this.config.channelId+'/messages?limit=100');return rows.find(m=>m.author?.id===botId&&m.embeds?.some(e=>e.footer?.text===marker))?.id||null;}
 async daily(){return publishDaily(this.store,{publish:async day=>{const payload=dailyMessage(this.store.get(day),this.now());const r=await this.discord.post('/channels/'+this.config.channelId+'/messages',payload);return r.id;},findExisting:day=>this.find('HEXAGONE · soirée '+day+' · verrouillage 20 h 30 (Paris)')},this.now);}
 async refresh(night,names){
  if(night.publication?.status!=='sent')return;
  const payload=dailyMessage(night,this.now()),signature=hash(payload);if(night.dailyHash!==signature){await this.discord.patch('/channels/'+this.config.channelId+'/messages/'+night.publication.messageId,payload);await this.store.update(night.day,n=>({...n,dailyHash:signature}));}
  const plan=night.appliedPlan||{squads:[],assignments:[],waiting:[]};
  for(const q of plan.squads){
   const marker='HEXAGONE · '+night.day+' · squad '+q.id,message=squadMessage(q,plan,names);message.embeds[0].footer={text:marker};const digest=hash(message);let record=this.store.get(night.day).squadMessages?.[q.id];
   if(record?.hash===digest)continue;
   let messageId=record?.messageId;if(record&&!messageId){messageId=await this.find(marker);if(!messageId)continue;}
   if(messageId)await this.discord.patch('/channels/'+this.config.channelId+'/messages/'+messageId,message);
   else{await this.store.update(night.day,n=>({...n,squadMessages:{...n.squadMessages,[q.id]:{status:'sending'}}}));messageId=(await this.discord.post('/channels/'+this.config.channelId+'/messages',message)).id;}
   await this.store.update(night.day,n=>({...n,squadMessages:{...n.squadMessages,[q.id]:{status:'sent',messageId,hash:digest}}}));
  }
  for(const [id,record]of Object.entries(this.store.get(night.day).squadMessages||{}))if(record.messageId&&!record.closed&&!plan.squads.some(q=>q.id===id)){await this.discord.patch('/channels/'+this.config.channelId+'/messages/'+record.messageId,{allowed_mentions:{parse:[]},embeds:[{title:'Squad fermée',description:'Gestion automatique arrêtée. Consulte HEXAGONE.',color:0x777777}],components:[]});await this.store.update(night.day,n=>({...n,squadMessages:{...n.squadMessages,[id]:{...record,closed:true}}}));}
 }
}
