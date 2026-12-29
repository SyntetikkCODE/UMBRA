import {createHash,randomBytes} from 'node:crypto';

const discordOrigin='https://discord.com';
const discordApi=discordOrigin+'/api/v10';
export const DISCORD_FLOW_SECONDS=600;
export const isDiscordId=value=>typeof value==='string'&&/^\d{16,22}$/.test(value);
const randomToken=()=>randomBytes(32).toString('base64url');

export class DiscordDashboardOAuth{
 constructor({clientId,clientSecret,redirectUri,fetcher=fetch,now=Date.now}){
  if(!isDiscordId(clientId))throw Error('Identifiant OAuth Discord invalide.');
  this.clientId=clientId;
  this.clientSecret=clientSecret;
  this.redirectUri=redirectUri;
  this.fetcher=fetcher;
  this.now=now;
  this.flows=new Map();
 }

 start(remember,previousFlow){
  const now=this.now();
  for(const [key,flow] of this.flows)if(flow.expires<=now)this.flows.delete(key);
  this.flows.delete(previousFlow);
  if(this.flows.size>=500)return null;
  const flowId=randomToken(),state=randomToken(),verifier=randomToken();
  this.flows.set(flowId,{state,verifier,remember,expires:now+DISCORD_FLOW_SECONDS*1000});
  const url=new URL('/oauth2/authorize',discordOrigin);
  url.search=new URLSearchParams({
   client_id:this.clientId,redirect_uri:this.redirectUri,response_type:'code',scope:'identify',state,
   code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256'
  });
  return {flowId,url:url.href};
 }

 async complete(query,flowId){
  const flow=this.flows.get(flowId);
  const states=query.getAll('state'),issuers=query.getAll('iss');
  if(!flow||flow.expires<=this.now()||states.length!==1||states[0]!==flow.state||
   issuers.length>1||issuers.length===1&&issuers[0]!==discordOrigin)return {error:'expired'};
  this.flows.delete(flowId);
  if(query.get('error')==='access_denied')return {error:'cancelled'};
  const codes=query.getAll('code');
  if(query.has('error')||codes.length!==1||!codes[0]||codes[0].length>512)return {error:'unavailable'};
  try{
   const params=new URLSearchParams({client_id:this.clientId,grant_type:'authorization_code',code:codes[0],
    redirect_uri:this.redirectUri,code_verifier:flow.verifier});
   if(this.clientSecret)params.set('client_secret',this.clientSecret);
   const response=await this.fetcher(discordApi+'/oauth2/token',{
    method:'POST',body:params,redirect:'error',signal:AbortSignal.timeout(8000)
   });
   if(!response.ok)return {error:'unavailable'};
   const token=await response.json();
   if(typeof token.access_token!=='string'||!token.access_token||token.token_type?.toLowerCase()!=='bearer'||
    !token.scope?.split(' ').includes('identify'))return {error:'unavailable'};
   const profile=await this.fetcher(discordApi+'/users/@me',{
    headers:{Authorization:'Bearer '+token.access_token},redirect:'error',signal:AbortSignal.timeout(8000)
   });
   if(!profile.ok)return {error:'unavailable'};
   const {id}=await profile.json();
   return isDiscordId(id)?{id,remember:flow.remember}:{error:'unavailable'};
  }catch{return {error:'unavailable'};}
 }
}
