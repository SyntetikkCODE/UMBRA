import http from 'node:http';import {verifyInteraction} from './signatures.mjs';
import {planningHttp} from './planning-http.mjs';
export async function serveInteractions({applicationId,publicKey,controller,dashboard=null,planning=null,integrationSecret,bind='127.0.0.1',port=8791}){
 const server=http.createServer(async(req,res)=>{
  const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
  if((req.url?.startsWith('/bot/planning/')||req.url?.startsWith('/internal/planning-role'))&&await planningHttp(req,res,planning,integrationSecret))return;
  if(dashboard&&req.url?.startsWith('/bot/')){try{await dashboard.handle(req,res);}catch{if(!res.headersSent)reply(503,{error:'Tableau de bord indisponible.'});}return;}
  if(req.method==='GET'&&req.url==='/health')return reply(200,{name:'HEXAGONE Discord',ready:!!controller,...controller?.health?.()});
  if(req.method!=='POST'||req.url!=='/interactions')return reply(404,{error:'Introuvable.'});
  try{
   let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>65536)return reply(413,{error:'Requête trop grande.'});chunks.push(chunk);}const body=Buffer.concat(chunks);
   if(!verifyInteraction(publicKey,req.headers['x-signature-ed25519'],req.headers['x-signature-timestamp'],body))return reply(401,{error:'Signature invalide.'});
   const interaction=JSON.parse(body.toString('utf8'));if(interaction.application_id&&interaction.application_id!==applicationId)return reply(403,{error:'Application incorrecte.'});
   if(interaction.type===1)return reply(200,{type:1});
   if(!controller)return reply(200,{type:4,data:{flags:64,content:'Le bot HEXAGONE est en cours de configuration.'}});
   const result=controller.dispatch(interaction);reply(200,result.response);if(result.run)Promise.resolve().then(result.run).catch(()=>{});
  }catch{if(!res.headersSent)reply(400,{error:'Interaction invalide.'});}
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,bind,resolve);});return {server,port:server.address().port,close:()=>new Promise(r=>server.close(r))};
}
