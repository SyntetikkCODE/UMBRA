import {planningCalendar} from '../src/planning-dates.mjs';

const isId=value=>typeof value==='string'&&/^\d{16,22}$/.test(value);
const isTryhardName=name=>/^[tᴛ][rʀ][yʏ][hʜ][aᴀ][rʀ][dᴅ]$/iu.test(name.normalize('NFKC').replace(/[^\p{L}]/gu,''));

export class WeeklyPlanning {
 constructor({discord,store,publisher,config,now=()=>new Date()}){
  Object.assign(this,{discord,store,publisher,config,now});
  this.options=config.planning||{};
  this.channel=this.options.channelId||config.channelId;
  this.members=new Map();
 }

 async role(){
  const timestamp=this.now().getTime();
  if(this.cachedRole&&timestamp<this.cachedRole.until)return this.cachedRole.id;
  const roles=await this.discord.get('/guilds/'+this.config.guildId+'/roles');
  const matches=roles.filter(r=>this.options.roleId?r.id===this.options.roleId:isTryhardName(r.name));
  if(matches.length!==1||matches[0].id===this.config.guildId)throw Error('Configure le rôle Discord Tryhard du planning.');
  this.cachedRole={id:matches[0].id,until:timestamp+300000};
  return this.cachedRole.id;
 }

 async eligible(id){
  if(!isId(id))throw Error('Compte Discord invalide.');
  const timestamp=this.now().getTime(),cached=this.members.get(id);
  if(cached&&timestamp<cached.until)return cached.result;
  const result=(async()=>{
   const role=await this.role();
   try{const member=await this.discord.get('/guilds/'+this.config.guildId+'/members/'+id);return member.roles.includes(role);}
   catch(error){if(error.status===404)return false;throw error;}
  })();
  this.members.delete(id);
  this.members.set(id,{until:timestamp+30000,result});
  if(this.members.size>500)this.members.delete(this.members.keys().next().value);
  try{return await result;}catch(error){if(this.members.get(id)?.result===result)this.members.delete(id);throw error;}
 }

 tick(){
  if(this.pending)return this.pending;
  this.pending=this.publish().finally(()=>{this.pending=null;});
  return this.pending;
 }

 async publish(){
  const {today,next,reminder}=planningCalendar(this.now());
  if(!reminder||this.store.get(today).planningMessageId)return;
  const dashboardUrl=this.config.dashboard?.url;
  const origin=this.options.origin||(dashboardUrl?.startsWith('https:')?dashboardUrl:'https://hexagone.lotus-order.fr');
  const url=new URL('/bot/planning/',origin);
  if(url.protocol!=='https:'||url.username||url.password)throw Error('Adresse HTTPS du planning invalide.');
  if(this.channel!==this.config.channelId){
   if(!isId(this.channel))throw Error('Salon Discord du planning invalide.');
   const channel=await this.discord.get('/channels/'+this.channel);
   if(channel.guild_id!==this.config.guildId)throw Error('Le salon du planning doit appartenir au serveur HEXAGONE.');
  }
  const role=await this.role(),marker='HEXAGONE · planning '+next;
  const recent=await this.discord.get('/channels/'+this.channel+'/messages?limit=100');
  const botId=await this.publisher.identity();
  const existing=recent.find(m=>m.author?.id===botId&&m.embeds?.some(e=>e.footer?.text===marker));
  if(planningCalendar(this.now()).today!==today)return;
  url.searchParams.set('week',next);
  const message=existing||await this.discord.post('/channels/'+this.channel+'/messages',{
   nonce:'planning-'+next,enforce_nonce:true,
   content:'<@&'+role+'>',allowed_mentions:{parse:[],roles:[role]},
   embeds:[{title:'Planning Tryhard de la semaine',description:'Indique tes disponibilités pour les soirées à partir de **21 h**, du lundi au dimanche.',color:0x507eee,footer:{text:marker}}],
   components:[{type:1,components:[{type:2,style:5,label:'Ouvrir le planning',url:url.href}]}]
  });
  if(!isId(message.id))throw Error('Discord n’a pas confirmé le rappel du planning.');
  await this.store.update(today,night=>({...night,planningMessageId:message.id}));
 }
}
