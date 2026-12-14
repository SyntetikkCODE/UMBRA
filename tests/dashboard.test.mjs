import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs/promises';import path from 'node:path';import {DashboardAuth} from '../discord-bot/dashboard/auth.mjs';import {fixture} from './dashboard-fixture.mjs';
test('Dashboard sessions are separate, admin-only, expiring, and revoked on password/permission changes',async t=>{
 const s=await fixture(t),before=await fs.readFile(s.accounts.file);let now=100;const auth=new DashboardAuth(path.dirname(s.accounts.file),{now:()=>now,ttl:1000});const credentials={name:'TestAdmin',password:'isolated-password'};
 const a=await auth.login(credentials,'1');assert.equal((await auth.current(a.token)).user.id,s.a);assert.ok(!auth.sessions.has(a.token));assert.ok(auth.csrf(a,a.csrf));assert.equal(auth.csrf(a,'é'.repeat(48)),false);assert.equal(auth.csrf(a,'bad'),false);assert.equal(await auth.current('bad'),null);
 await assert.rejects(auth.login({...credentials,name:'TestMember'},'2'),e=>e.status===403);assert.deepEqual(await fs.readFile(s.accounts.file),before);assert.equal(s.accounts.session(s.a).state.currentUserId,s.a);
 auth.logout(a.token);assert.equal(await auth.current(a.token),null);const b=await auth.login(credentials,'3');now+=1001;assert.equal(await auth.current(b.token),null);
 const c=await auth.login(credentials,'4');s.accounts.db.accounts.find(a=>a.id===s.a).passwordVersion=1;await s.accounts.commit(s.accounts.db);assert.equal(await auth.current(c.token),null);
 const d=await auth.login(credentials,'5');s.accounts.db.state.players.find(p=>p.id===s.a).admin=false;s.accounts.db.state.players.find(p=>p.id===s.b).admin=true;await s.accounts.commit(s.accounts.db);assert.equal(await auth.current(d.token),null);
 for(let i=0;i<8;i++)await assert.rejects(auth.login({...credentials,password:'wrong'},'blocked'));await assert.rejects(auth.login(credentials,'blocked'),e=>e.status===429);
});
test('Dashboard HTTP protects account data, CSRF, config writes and preserves bot state',async t=>{
 const s=await fixture(t,{secure:true}),initial=await fs.readFile(s.accounts.file),roster=await fs.readFile(path.join(s.config.dataDir,'discord-nights.json'));
 assert.equal((await s.call('api/bootstrap')).status,401);assert.equal((await s.login('TestMember')).response.status,403);
 assert.equal((await s.call('api/login',{body:{name:'TestAdmin',password:'isolated-password'},origin:'https://evil.test'})).status,403);
 const a=await s.login();assert.equal(a.response.status,200);assert.match(a.response.headers.get('set-cookie'),/^__Host-hex_bot=.*HttpOnly; SameSite=Strict; Secure/);assert.equal(a.token,undefined);const session={cookie:a.cookie,csrf:a.csrf};
 const r=await s.call('api/bootstrap',session),data=await r.json();assert.equal(data.user.id,s.a);assert.equal(data.guild.name,'HEXAGONE TEST');assert.equal(data.overview.counts.signups,2);assert.equal(data.overview.counts.waiting,1);assert.match(data.overview.signups[1].attendance,/21:45/);assert.ok(!/private-test|salt|passwordVersion|hash/.test(JSON.stringify(data)));assert.equal(r.headers.get('cache-control'),'no-store');
 const settings={dailyEnabled:false,revision:data.settings.revision};assert.equal((await s.call('api/settings',{cookie:a.cookie,body:settings})).status,403);assert.equal((await s.call('api/settings',{...session,body:{...settings,botToken:'x'}})).status,400);
 let response=await s.call('api/settings',{...session,body:settings});assert.equal(response.status,200);const changed=await response.json();assert.equal(changed.dailyEnabled,false);assert.equal(s.config.dailyEnabled,false);const disk=JSON.parse(await fs.readFile(s.configFile));assert.equal(disk.botToken,'private-test-token');assert.equal(disk.integrationSecret,'private-test-secret');assert.equal(disk.dailyEnabled,false);
 assert.equal((await s.call('api/settings',{...session,body:settings})).status,409);assert.deepEqual(await fs.readFile(s.accounts.file),initial);assert.deepEqual(await fs.readFile(path.join(s.config.dataDir,'discord-nights.json')),roster);
 const log=await fs.readFile(path.join(s.config.dataDir,'dashboard-admin.json'),'utf8');assert.match(log,/settings.updated/);assert.ok(!log.includes('isolated-password'));assert.ok(!log.includes(a.cookie.split('=')[1]));
 assert.equal((await s.call('api/logout',{...session,body:{}})).status,200);assert.equal((await s.call('api/bootstrap',session)).status,401);
});
test('Dashboard static allowlist, security headers, unknown routes, oversized bodies and fresh authorization',async t=>{
 const s=await fixture(t),a=await s.login(),session={cookie:a.cookie,csrf:a.csrf};
 for(const name of ['', 'app.mjs','style.css','assets/logo.png','assets/icons.mjs','assets/dom-patch.mjs','assets/roles.mjs','assets/InterVariable.woff2']){const r=await s.call(name);assert.equal(r.status,200,name);assert.match(r.headers.get('content-security-policy'),/script-src 'self'/);assert.equal(r.headers.get('x-frame-options'),'DENY');await r.arrayBuffer();}
 for(const name of ['config.json','assets/hex-accounts.json','unknown.mjs','api/unknown'])assert.equal((await s.call(name,session)).status,404,name);
 const large=await s.call('api/settings',{...session,body:{value:'x'.repeat(9000)}});assert.equal(large.status,413);
 const data=await(await s.call('api/bootstrap',session)).json();s.accounts.db.state.players.find(p=>p.id===s.a).admin=false;s.accounts.db.state.players.find(p=>p.id===s.b).admin=true;await s.accounts.commit(s.accounts.db);assert.equal((await s.call('api/settings',{...session,body:{dailyEnabled:false,revision:data.settings.revision}})).status,401);assert.equal(s.config.dailyEnabled,true);
});
