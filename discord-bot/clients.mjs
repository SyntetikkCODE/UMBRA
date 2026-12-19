export class DiscordClient{
 constructor(token,{fetcher=fetch}={}){this.token=token;this.fetcher=fetcher;}
 async request(method,route,body,attempt=0){
  if(typeof route!=='string'||!route.startsWith('/')||route.includes('://'))throw new Error('Route Discord invalide.');
  let response;try{response=await this.fetcher('https://discord.com/api/v10'+route,{method,redirect:'error',headers:{Authorization:'Bot '+this.token,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(10000)});}catch{throw new Error('Discord ne répond pas. Réessaie dans un instant.');}
  const data=response.status===204?null:await response.json().catch(()=>null);
  if(response.status===429&&attempt<2){const wait=Math.min(10000,Math.max(100,Number(data?.retry_after||1)*1000));await new Promise(r=>setTimeout(r,wait));return this.request(method,route,body,attempt+1);}
  if(!response.ok){const error=new Error('Discord a refusé la requête ('+response.status+').');error.status=response.status;throw error;}return data;
 }
 get(route){return this.request('GET',route);}
 post(route,body){return this.request('POST',route,body);}
 patch(route,body){return this.request('PATCH',route,body);}
 async editReply(interaction,payload){const {flags,...data}=payload;return this.patch('/webhooks/'+interaction.application_id+'/'+encodeURIComponent(interaction.token)+'/messages/@original',data);}
}
export class HexagoneClient{
 constructor(base,secret,{fetcher=fetch}={}){const url=new URL(base);if(url.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw new Error('Le bot doit joindre l’API par son adresse locale.');this.base=base.replace(/\/$/,'')+'/integrations/discord/bot/';this.secret=secret;this.fetcher=fetcher;}
 async request(route,body){let response;try{response=await this.fetcher(this.base+route,{method:body===undefined?'GET':'POST',redirect:'error',headers:{Authorization:'Bot '+this.secret,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(10000)});}catch{throw new Error('HEXAGONE ne répond pas. Ton inscription reste enregistrée.');}const data=await response.json();if(!response.ok)throw Object.assign(new Error(data.error||'Synchronisation HEXAGONE refusée.'),{status:response.status});return data;}
 snapshot(){return this.request('snapshot');}
 adminSquads(body){return this.request('admin-squads',body);}
 recruitProtected(body){return this.request('recruit-protected',body);}
 resetDay(day){return this.request('daily-reset',{day});}
 claim(discordId,code){return this.request('claim',{discordId,code});}
 sync(payload){return this.request('sync',payload);}
 finalize(day,signups=[]){return this.request('finalize',{day,signups});}
}
export const COMMANDS=[
 {name:'hex-lier',description:'Lier mon compte HEXAGONE',options:[{type:3,name:'code',description:'Code créé dans HEXAGONE → Réglages → Mon compte → Compte Discord',required:true,min_length:24,max_length:80}]},
 {name:'hex-dispo',description:'Indiquer ou modifier ma disponibilité pour ce soir'},
 {name:'hex-squad',description:'Squad Lead : créer ou modifier ma squad du soir'},
 {name:'hex-retirer',description:'Retirer ma disponibilité pour ce soir'},
 {name:'hex-figer',description:'Staff : fermer le choix des joueurs du soir'},
 {name:'hex-joueurs',description:'Squad Lead : choisir ou retirer les joueurs de ma squad'}
];
