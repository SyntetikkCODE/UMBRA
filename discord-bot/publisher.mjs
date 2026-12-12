import {createHash} from 'node:crypto';import {dailyMessage} from './messages.mjs';import {publishDaily} from './daily.mjs';
const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
export class Publisher{
 constructor(discord,store,config,{now=()=>new Date(),beforePublish=async()=>{}}={}){this.discord=discord;this.store=store;this.config=config;this.now=now;this.beforePublish=beforePublish;}
 async identity(){if(!this.botId)this.botId=(await this.discord.get('/users/@me')).id;return this.botId;}
 async find(marker){const botId=await this.identity();const rows=await this.discord.get('/channels/'+this.config.channelId+'/messages?limit=100');return rows.find(m=>m.author?.id===botId&&m.embeds?.some(e=>e.footer?.text===marker))?.id||null;}
 async daily(){return publishDaily(this.store,{beforePublish:this.beforePublish,publish:async day=>{const payload=dailyMessage(this.store.get(day),this.now(),{emojis:this.config.roleEmojis,notify:true});const r=await this.discord.post('/channels/'+this.config.channelId+'/messages',payload);return r.id;},findExisting:day=>this.find('HEXAGONE · soirée '+day+' · verrouillage 20 h 30 (Paris)')},this.now);}
 async refresh(night,names){
  if(night.publication?.status!=='sent')return;
  const payload=dailyMessage(night,this.now(),{names,emojis:this.config.roleEmojis}),signature=hash(payload);
  if(night.dailyHash!==signature){await this.discord.patch('/channels/'+this.config.channelId+'/messages/'+night.publication.messageId,payload);await this.store.update(night.day,n=>({...n,dailyHash:signature}));}
  for(const [id,record]of Object.entries(this.store.get(night.day).squadMessages||{})){
   if(record.migrated)continue;const marker='HEXAGONE · '+night.day+' · squad '+id,messageId=record.messageId||await this.find(marker);if(!messageId||messageId===night.publication.messageId)continue;
   let message;try{message=await this.discord.get('/channels/'+this.config.channelId+'/messages/'+messageId);}catch(error){if(error.status!==404)throw error;}
   if(message){if(message.author?.id!==await this.identity()||!(message.embeds?.some(e=>e.footer?.text===marker)||(record.closed&&message.embeds?.[0]?.title==='Squad fermée')))throw new Error('Ancien message de squad non reconnu ; conservé.');
    await this.store.update(night.day,n=>({...n,archivedSquadMessages:{...n.archivedSquadMessages,[id]:message}}));
    await this.discord.request('DELETE','/channels/'+this.config.channelId+'/messages/'+messageId);
   }
   await this.store.update(night.day,n=>({...n,squadMessages:{...n.squadMessages,[id]:{...record,messageId,migrated:true}}}));
  }
 }
}
