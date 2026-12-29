import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import path from 'node:path';
import test from 'node:test';
import {fixture} from './dashboard-fixture.mjs';
import {DashboardAuth} from '../discord-bot/dashboard/auth.mjs';

const adminId='111111111111111111',memberId='222222222222222222',unknownId='333333333333333333';
const cookiePair=(value='')=>value.split(';')[0];

test('Discord remplace le mot de passe et vérifie le lien administrateur à chaque session',async t=>{
 const codes=new Map();
 let exchanges=0;
 const oauthFetch=async(url,options)=>{
  if(url.endsWith('/oauth2/token')){
   exchanges++;
   const code=options.body.get('code'),entry=codes.get(code);
   assert.ok(entry,'code Discord attendu');
   assert.equal(options.body.get('redirect_uri'),'https://example.test/bot/api/discord/callback');
   assert.equal(options.body.get('client_secret'),'isolated-discord-secret');
   assert.equal(createHash('sha256').update(options.body.get('code_verifier')).digest('base64url'),entry.challenge);
   return Response.json({token_type:'Bearer',scope:'identify',access_token:entry.id});
  }
  assert.equal(url,'https://discord.com/api/v10/users/@me');
  return Response.json({id:options.headers.Authorization.split(' ')[1],username:'TestAdmin'});
 };
 const f=await fixture(t,{secure:true,oauthFetch});
 const {accounts,a,b,call}=f;
 const db=accounts.db;
 db.discordIntegration={links:[{discordId:adminId,playerId:a},{discordId:memberId,playerId:b}]};
 await accounts.commit(db);

 const anonymous=await call('api/session');
 assert.equal(anonymous.status,401);
 assert.equal((await anonymous.json()).provider,'discord');
 assert.equal((await f.login()).response.status,404);
 const oldLogin=new DashboardAuth(f.config.dashboard.accountsDir);
 t.after(()=>oldLogin.close());
 const legacy=await oldLogin.login({name:'TestAdmin',password:'isolated-password'},'127.0.0.1');
 f.dashboard.auth.sessions=new Map(oldLogin.sessions);
 assert.equal((await call('api/session',{cookie:'__Host-hex_bot='+legacy.token})).status,401);

 const start=async(id,remember=false)=>{
  const response=await call('api/discord/start'+(remember?'?remember=1':''),{redirect:'manual'});
  assert.equal(response.status,303);
  const url=new URL(response.headers.get('location'));
  assert.equal(url.origin,'https://discord.com');
  assert.equal(url.searchParams.get('scope'),'identify');
  assert.equal(url.searchParams.get('code_challenge_method'),'S256');
  const state=url.searchParams.get('state'),code='code-'+state;
  codes.set(code,{id,challenge:url.searchParams.get('code_challenge')});
  const setCookie=response.headers.get('set-cookie');
  assert.match(setCookie,/^__Host-hex_bot_oauth=.*SameSite=Lax; Secure; Max-Age=600$/);
  const callback='api/discord/callback?code='+code+'&state='+state+'&iss=https%3A%2F%2Fdiscord.com';
  return {callback,flowCookie:cookiePair(setCookie)};
 };
 const complete=({callback,flowCookie})=>call(callback,{cookie:flowCookie,redirect:'manual'});
 const admin=await start(adminId,true);
 const wrongBrowser=await complete({...admin,flowCookie:''});
 assert.equal(wrongBrowser.headers.get('location'),'/bot/?login=expired');
 const wrongState=await complete({...admin,callback:admin.callback+'&state=another'});
 assert.equal(wrongState.headers.get('location'),'/bot/?login=expired');
 assert.equal(exchanges,0);

 const unlinked=await complete(await start(unknownId));
 assert.equal(unlinked.headers.get('location'),'/bot/?login=unlinked');
 const forbidden=await complete(await start(memberId));
 assert.equal(forbidden.headers.get('location'),'/bot/?login=forbidden');
 const allowed=await complete(admin);
 assert.equal(allowed.headers.get('location'),'/bot/');
 const sessionCookie=allowed.headers.getSetCookie().find(value=>value.startsWith('__Host-hex_bot='));
 assert.match(sessionCookie,/HttpOnly; SameSite=Strict; Secure; Max-Age=2592000$/);
 const cookie=cookiePair(sessionCookie);
 const active=await call('api/session',{cookie});
 assert.equal(active.status,200);
 assert.equal((await active.json()).user.id,a);
 const replay=await complete(admin);
 assert.equal(replay.headers.get('location'),'/bot/?login=expired');
 assert.equal(exchanges,3);
 const ephemeral=await complete(await start(adminId));
 const browserCookie=ephemeral.headers.getSetCookie().find(value=>value.startsWith('__Host-hex_bot='));
 assert.doesNotMatch(browserCookie,/Max-Age/);

 const reopened=new DashboardAuth(f.config.dashboard.accountsDir,{
  sessionFile:path.join(f.config.dataDir,'dashboard-sessions.json'),requireDiscord:true
 });
 t.after(()=>reopened.close());
 await reopened.open();
 assert.equal((await reopened.current(cookie.split('=')[1])).user.id,a);
 db.discordIntegration.links.shift();
 await accounts.commit(db);
 assert.equal((await call('api/session',{cookie})).status,401);
});
