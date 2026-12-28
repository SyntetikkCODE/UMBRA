import {timingSafeEqual} from 'node:crypto';
import {isPlanningWeek} from '../src/planning-dates.mjs';

const page=week=>`<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Planning Tryhard · HEXAGONE</title><link rel="stylesheet" href="/bot/planning/page.css">
<script src="/bot/planning/open.js" defer></script></head><body><main>
<p>HEXAGONE</p><h1>Planning Tryhard</h1>
<a id="open-app" href="hexagone://planning${week?'?week='+week:''}">Ouvrir dans HEXAGONE</a>
<a class="download" href="/">Télécharger HEXAGONE</a>
</main></body></html>`;
const style=`*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#101114;color:#f1f5fb;font:16px system-ui}main{width:min(100%,520px);border:1px solid #293549;background:#171c25;border-radius:14px;padding:clamp(24px,6vw,48px)}p{margin:0;color:#91b3ff;letter-spacing:.13em;font-weight:700;font-size:12px}h1{margin:10px 0 28px;font-size:clamp(25px,6vw,42px)}a{display:inline-block;margin:0 12px 12px 0;padding:12px 15px;border-radius:6px;color:#fff;background:#355dc2;text-decoration:none;font-weight:650}a.download{background:#242d3e;color:#dfe8ff}a:focus-visible{outline:2px solid #b1c8ff;outline-offset:3px}`;
const script="window.location.assign(document.querySelector('#open-app').href);";

export async function planningHttp(req,res,planning,secret){
 const url=new URL(req.url,'http://localhost'),route=url.pathname;
 if(req.method!=='GET')return false;
 const send=(status,type,body)=>{
  res.writeHead(status,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
   'Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; base-uri 'none'"});
  res.end(body);
  return true;
 };
 if(route==='/bot/planning/')return send(200,'text/html',page(isPlanningWeek(url.searchParams.get('week'))?url.searchParams.get('week'):null));
 if(route==='/bot/planning/page.css')return send(200,'text/css',style);
 if(route==='/bot/planning/open.js')return send(200,'text/javascript',script);
 if(route!=='/internal/planning-role')return false;
 const supplied=Buffer.from(req.headers.authorization||''),expected=Buffer.from('Bot '+secret);
 if(!planning||!secret||!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||supplied.length!==expected.length||!timingSafeEqual(supplied,expected))return send(403,'application/json','{}');
 try{return send(200,'application/json',JSON.stringify({eligible:await planning.eligible(url.searchParams.get('member'))}));}
 catch{return send(503,'application/json','{}');}
}
