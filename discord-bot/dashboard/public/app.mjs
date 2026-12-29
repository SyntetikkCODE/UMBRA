import {squadsView,refreshSquads} from './squads.mjs';
import {modulePages,moduleCards,moduleContent} from './modules.mjs';
import {icons} from './assets/icons.mjs';import {patchHTML} from './assets/dom-patch.mjs';
const $=s=>document.querySelector(s),e=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),ic=name=>icons[name]||icons.grid;
const modules=[{id:'evening',title:'Escouades',icon:'squad',active:true,description:'Disponibilités, choix des joueurs et opération du soir.'},...moduleCards];
const titles={overview:'Vue d’ensemble',modules:'Modules',evening:'Escouades',...Object.fromEntries(moduleCards.map(m=>[m.id,m.title])),settings:'Configuration',logs:'Journal d’administration'};
let session=null,data=null,loginError='',loadError='',busy=false,search='',page='overview',polling=false;
let loginProvider='',rememberDiscord=false;
const discordErrors=new Map([
 ['expired','La demande de connexion a expiré. Réessaie.'],
 ['cancelled','La connexion Discord a été annulée.'],
 ['unlinked','Ce compte Discord n’est pas lié à ton compte HEXAGONE. Lie-le dans l’application, puis réessaie.'],
 ['forbidden','Le compte HEXAGONE lié doit être administrateur.'],
 ['unavailable','La connexion Discord est momentanément indisponible. Réessaie.']
]);
function currentPage(){const id=location.hash.slice(1)||'overview';return Object.hasOwn(titles,id)?id:'overview';}
function toast(message,error=false){const node=$('#toast');node.textContent=message;node.className='visible'+(error?' error':'');clearTimeout(toast.timer);toast.timer=setTimeout(()=>node.className='',3500);}
async function request(route,body){const response=await fetch('api/'+route,{method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',headers:{...(body!==undefined?{'Content-Type':'application/json','X-CSRF-Token':session?.csrf||''}:{})},body:body===undefined?undefined:JSON.stringify(body)});const result=await response.json();if(!response.ok)throw Object.assign(Error(result.error||'Le serveur ne répond pas.'),{status:response.status,provider:result.provider});return result;}
const badge=(label,cls='')=>`<span class="badge ${cls}">${e(label)}</span>`;
const button=(label,action,cls='secondary',extra='')=>`<button class="button ${cls}" data-action="${action}" ${extra}>${label}</button>`;
const routeLink=(id,label,icon='grid',extra='')=>`<a href="#${id}" class="nav-link ${page===id?'active':''}" ${page===id?'aria-current="page"':''}>${ic(icon)}<span>${e(label)}</span>${extra}</a>`;
function login(){
 const error=`<p class="form-error" role="alert">${e(loginError)}</p>`;
 let controls=error;
 if(loginProvider==='discord'){
  controls=`<div class="discord-login"><label class="remember-login"><input id="remember-discord" type="checkbox" ${rememberDiscord?'checked':''}><span>Rester connecté pendant 30 jours</span></label>${error}<a id="discord-sign-in" class="button primary login-submit" href="api/discord/start${rememberDiscord?'?remember=1':''}">Se connecter avec Discord ${ic('arrow')}</a></div>`;
 }else if(loginProvider==='hexagone'){
  controls=`<form id="login-form"><label>Pseudo<input name="name" autocomplete="username" maxlength="32" required placeholder="Ton pseudo HEXAGONE" autofocus></label><label>Mot de passe<input name="password" type="password" autocomplete="current-password" maxlength="128" required placeholder="Ton mot de passe"></label><label class="remember-login"><input name="remember" type="checkbox"><span>Rester connecté pendant 30 jours</span></label>${error}<button class="button primary login-submit" ${busy?'disabled':''}>${busy?'Connexion…':'Se connecter'}${ic('arrow')}</button></form>`;
 }
 return `<main class="login-page"><section class="login-story"><a class="brand" href="/" aria-label="Site HEXAGONE"><img src="assets/logo.png" alt="" width="48" height="48"><span>HEXAGONE<small>BOT DISCORD</small></span></a><div class="login-copy"><h1>Bot Discord HEXAGONE</h1></div><div class="login-bottom">HEXAGONE <span>Administration Discord</span></div></section><section class="login-access"><div class="login-form-wrap"><div class="login-lock">${ic('lock')}</div><h2>Connexion</h2><p class="muted">Compte administrateur HEXAGONE</p>${controls}</div><a class="back-site" href="/">Retour au site HEXAGONE ${ic('arrow')}</a></section></main>`;
}
const navigationGroups=[
 ['Soirées',['evening']],
 ['Communauté',['welcome','autoroles','messages']],
 ['Tickets',['tickets','ticket-logs']],
 ['Salons',['voice','statistics']],
 ['Administration',['permissions','settings','logs']]
];
const navText=text=>text.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('fr');
function navModules(){
 const entries=new Map(modules.map(module=>[module.id,module]));
 entries.set('settings',{title:'Configuration',icon:'settings'});
 entries.set('logs',{title:'Journal',icon:'info'});
 const needle=navText(search.trim());
 return navigationGroups.map(([label,ids])=>{
  const matching=ids.filter(id=>!needle||navText(label+' '+entries.get(id).title).includes(needle));
  if(!matching.length)return '';
  return `<section class="nav-section nav-module-group" aria-label="${e(label)}"><p>${e(label)}</p>
    ${matching.map(id=>routeLink(id,id==='tickets'?'Réglages tickets':entries.get(id).title,entries.get(id).icon)).join('')}</section>`;
 }).join('')||'<p class="nav-empty">Aucun résultat.</p>';
}

function shell(){return `<div class="dashboard"><aside class="sidebar"><a href="#overview" class="brand"><img src="assets/logo.png" alt="" width="44" height="44"><span>HEXAGONE<small>BOT DISCORD</small></span></a><div class="guild-box">${ic('shield')}<div><strong>${e(data?.guild.name||'Serveur Discord')}</strong></div></div><nav aria-label="Navigation principale"><div class="nav-section"><p>Général</p>${routeLink('overview','Vue d’ensemble','grid')}${routeLink('modules','Tous les modules','box')}</div><div class="module-navigation"><label class="module-search">${ic('search')}<input id="module-search" type="search" aria-label="Rechercher un module" placeholder="Rechercher un module" value="${e(search)}"></label><div id="module-links">${navModules()}</div></div></nav><div class="sidebar-bottom"><a href="/" target="_blank" rel="noopener">Site HEXAGONE ${ic('arrow')}</a><div class="admin-profile">${ic('shield')}<div><strong>${e(session.user.name)}</strong><small>Administrateur</small></div><button class="icon-button" data-action="logout" aria-label="Se déconnecter" title="Se déconnecter">${ic('logout')}</button></div></div></aside><div class="workspace"><header class="topbar"><div><span class="breadcrumb">Administration</span>${ic('chevron')}<strong>${e(titles[page])}</strong></div><div class="topbar-right"><span class="service-status"><i></i>Service en ligne</span>${button(ic('arrow')+'Actualiser','refresh','secondary compact','aria-label="Actualiser les données"')}</div></header><main id="content" tabindex="-1">${loadError?`<div class="error-banner" role="alert">${ic('info')}<span>${e(loadError)}</span>${button('Réessayer','refresh','secondary compact')}</div>`:''}${data?content():`<section class="loading-card">${ic('radio')}<h1>Connexion au bot</h1><p>Chargement des données du serveur…</p></section>`}</main><footer><span>HEXAGONE · Administration du bot</span><span id="last-updated">${data?'Actualisé à '+time(data.overview.serverTime):''}</span></footer></div></div>`;}
function heading(title,action=''){return `<div class="page-heading"><div><h1>${e(title)}</h1></div>${action}</div>`;}
const dayLabel=day=>new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long',timeZone:'Europe/Paris'}).format(new Date(day+'T12:00:00Z'));
const time=value=>new Intl.DateTimeFormat('fr-FR',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Paris'}).format(new Date(value));
const phaseLabel=phase=>({morning:'En préparation',open:'Inscriptions ouvertes',locked:'Composition verrouillée',past:'Soirée terminée'})[phase]||'En préparation';
function stats(){const o=data.overview;return `<div class="stats-grid">${[['radio','Service du bot',o.ready?'En ligne':'Indisponible',o.dailyEnabled?'Message quotidien activé':'Message quotidien en pause'],['users','Inscrits ce soir',o.counts.signups,'Disponibilités enregistrées'],['squad','Escouades',o.counts.squads,'Préparées pour la soirée'],['info','En attente',o.counts.waiting,'À choisir par les Squad Leads']].map(([icon,label,value,note])=>`<article class="stat-card"><span class="stat-icon">${ic(icon)}</span><p>${label}</p><strong>${e(value)}</strong></article>`).join('')}</div>`;}
function schedule(){const o=data.overview;return `<div class="schedule">${[['10:00','Disponibilités',o.publication==='sent'?'Message envoyé':o.dailyEnabled?'Publication prévue':'Publication en pause',o.publication==='sent'],['20:30','Composition des squads',o.phase==='locked'?'Verrouillée':'Choix par les Squad Leads',o.phase==='locked'],['21:00','Début de l’opération',o.operation?.name||'Départ prévu',false]].map(([clock,title,note,done])=>`<div class="schedule-row"><span class="schedule-time ${done?'done':''}">${clock}</span><div><strong>${title}</strong><small>${e(note)}</small></div>${done?ic('check'):''}</div>`).join('')}</div>`;}
function moduleCard(m){return `<a class="module-card ${m.active?'available':''}" href="#${m.id}"><span class="module-icon">${ic(m.icon)}</span><div><h3>${e(m.title)}</h3><p>${e(m.description)}</p></div><span class="module-card-bottom">${ic('arrow')}</span></a>`;}
function overview(){const o=data.overview;return `${heading('Vue d’ensemble',badge(phaseLabel(o.phase),'blue'))}${stats()}<div class="overview-columns"><section class="panel evening-card"><header class="panel-heading"><div><h2>La soirée du jour</h2><span>${e(dayLabel(o.day))}</span></div><a href="#evening" class="text-link">Voir les inscrits ${ic('arrow')}</a></header>${schedule()}<div class="panel-foot"><span>Horaires de Paris</span><span>${e(data.guild.channelName?('#'+data.guild.channelName):'Salon des disponibilités')}</span></div></section><section class="panel"><header class="panel-heading"><h2>Activité récente</h2><a href="#logs" class="text-link">Tout voir ${ic('arrow')}</a></header>${eventList(data.events.slice(0,4))}</section></div><div class="section-heading"><h2>Modules</h2><a href="#modules" class="text-link">Tous les modules ${ic('arrow')}</a></div><div class="module-grid">${modules.map(moduleCard).join('')}</div>`;}
function eventText(event){return ({'session.login':'Connexion au tableau de bord','session.logout':'Déconnexion du tableau de bord','modules.updated':'Réglages d’un module modifiés','modules.action':'Action sur un module','settings.updated':event.changes?.dailyEnabled?.to?'Message quotidien activé':'Message quotidien mis en pause'})[event.type]||'Action d’administration';}
function eventList(events){return events.length?`<div class="event-list">${events.map(event=>`<div class="event" data-dom-key="${e(event.id)}"><span class="event-icon">${ic(event.type==='settings.updated'?'settings':'shield')}</span><div><strong>${e(eventText(event))}</strong><small>${e(event.actor?.name||'Service HEXAGONE')}</small></div><time datetime="${e(event.at)}">${time(event.at)}</time></div>`).join('')}</div>`:'<div class="empty-state compact-empty">Aucune action enregistrée.</div>';}
function settings(){const s=data.settings;return `${heading('Configuration')}<form id="settings-form"><section class="panel"><header class="panel-heading"><h2>Publication quotidienne</h2>${badge(s.dailyEnabled?'Activée':'En pause',s.dailyEnabled?'blue':'neutral')}</header><div class="panel-body"><label class="toggle-row"><span><strong>Publier les disponibilités du soir</strong><small>À 10 h, heure de Paris, avec le nettoyage des anciennes escouades.</small></span><input id="daily-enabled" type="checkbox" role="switch" ${s.dailyEnabled?'checked':''}></label><p class="help-text">Un envoi manqué peut partir au prochain cycle. Le message déjà envoyé est conservé.</p><div class="schedule-settings"><div><span>Message quotidien</span><strong>10:00</strong></div><div><span>Verrouillage</span><strong>20:30</strong></div><div><span>Départ</span><strong>21:00</strong></div></div><p id="settings-error" class="form-error" role="alert"></p></div><div class="form-footer"><button class="button primary" ${busy?'disabled':''}>${busy?'Enregistrement…':'Enregistrer'}</button></div></section></form><section class="panel"><header class="panel-heading"><h2>Serveur connecté</h2>${badge('Lecture seule','neutral')}</header><div class="details-list"><div><span>Serveur Discord</span><strong>${e(data.guild.name)}</strong></div><div><span>Salon des disponibilités</span><strong>#${e(data.guild.channelName)}</strong></div><div><span>Rôle des Squad Leads</span><strong>${e(data.guild.leadRoleName)}</strong></div><div><span>Accès au tableau de bord</span><strong>Admins HEXAGONE</strong></div></div></section>`;}
function content(){if(modulePages.includes(page))return moduleContent(page,{community:data.community,resourceCatalog:data.catalog,api:request,onReload:async()=>{while(polling)await new Promise(r=>setTimeout(r,30));await refresh();},onToast:toast,onRender:render});if(page==='overview')return `<section id="view-overview" class="page-view">${overview()}</section>`;if(page==='evening')return squadsView({api:request,refresh,toast,render,overview:data.overview});if(page==='settings')return `<section id="view-settings" class="page-view">${settings()}</section>`;if(page==='logs')return `<section id="view-logs" class="page-view">${heading('Journal d’administration')}<section class="panel"><header class="panel-heading"><h2>Dernières actions</h2><span class="muted">${data.events.length} entrée(s)</span></header>${eventList(data.events)}</section></section>`;if(page==='modules')return `<section id="view-modules" class="page-view">${heading('Modules')}<div class="module-grid catalog">${modules.map(moduleCard).join('')}</div></section>`;return '';}
function render(){patchHTML($('#app'),session?shell():login());document.dispatchEvent(new Event('hex:render'));}
async function refresh(){if(polling||!session)return;polling=true;try{const next=await request('bootstrap');session={user:next.user,csrf:next.csrf};data=next;loadError='';render();}catch(error){if(error.status===401){session=null;data=null;loginError=error.message;}else loadError=error.message;render();}finally{polling=false;}}
document.addEventListener('submit',async event=>{if(event.target.id==='login-form'){event.preventDefault();if(busy)return;const form=new FormData(event.target),credentials={name:form.get('name'),password:form.get('password'),remember:form.get('remember')==='on'};busy=true;loginError='';render();try{session=await request('login',credentials);await refresh();}catch(error){loginError=error.message;}finally{credentials.password='';busy=false;render();const password=$('#login-form [name=password]');if(password)password.value='';}}else if(event.target.id==='settings-form'){event.preventDefault();if(busy)return;const dailyEnabled=$('#daily-enabled').checked;busy=true;render();try{data.settings=await request('settings',{dailyEnabled,revision:data.settings.revision});data.overview.dailyEnabled=data.settings.dailyEnabled;data.events=(await request('events')).events;toast('Configuration enregistrée.');}catch(error){if(error.status===401){session=null;data=null;loginError=error.message;}else{const node=$('#settings-error');if(node)node.textContent=error.message;toast(error.message,true);}}finally{busy=false;render();}}});
document.addEventListener('click',async event=>{const action=event.target.closest('[data-action]')?.dataset.action;if(action==='refresh'){await refresh();if(page==='evening'&&session)await refreshSquads();}if(action==='logout'){try{await request('logout',{});}catch(error){if(error.status!==401){toast(error.message,true);return;}}session=null;data=null;loginError='';render();}});
document.addEventListener('input',event=>{if(event.target.id==='module-search'){search=event.target.value;patchHTML($('#module-links'),navModules());}});
window.addEventListener('hashchange',()=>{page=currentPage();render();$('#content')?.scrollTo(0,0);});
document.addEventListener('change',event=>{
 if(event.target.id!=='remember-discord')return;
 rememberDiscord=event.target.checked;
 $('#discord-sign-in').href='api/discord/start'+(rememberDiscord?'?remember=1':'');
});
const loginUrl=new URL(location.href);
if(loginUrl.searchParams.has('login')){
 loginError=discordErrors.get(loginUrl.searchParams.get('login'))||'';
 loginUrl.searchParams.delete('login');
 history.replaceState(history.state,'',loginUrl);
}
page=currentPage();
render();
request('session').then(value=>{
 loginProvider=value.provider;session=value;render();return refresh();
}).catch(error=>{
 loginProvider=error.provider||'';
 if(error.status!==401)loginError=error.message;
 render();
});
setInterval(()=>{if(!document.hidden&&!busy)refresh();},20000);
