const { app, BrowserWindow, ipcMain, protocol, net, session, dialog, nativeImage, shell, safeStorage, clipboard, desktopCapturer, screen } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const distribution=require('./src/distribution.cjs').readDistribution({isPackaged:app.isPackaged});
const {legacy,DEFAULT_SERVER_URL,canonicalServerUrl,profileDirectory,migrateOriginStorage}=require('./src/legacy-brand.cjs');
const {configureBackgroundRendering,keepWindowRendering}=require('./src/background-rendering.cjs');
configureBackgroundRendering(app);
const { pathToFileURL } = require('node:url');
const {planningLink}=require('./src/planning-link.cjs');
protocol.registerSchemesAsPrivileged(['hex',legacy.scheme].map(scheme=>({scheme,privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true}})));
app.setName('HEXAGONE');
if(process.platform==='win32'&&distribution.channel!=='microsoft-store')app.setAppUserModelId('fr.lotus-order.hex');
app.setPath('userData',profileDirectory(app.getPath('appData')));
if (!app.requestSingleInstanceLock()) { app.quit(); } else {
let win;
let accounts;
let startupError;
let remote=null;
let audioPreferences=null;
let ptt;
let gamepadInput;
let stopGamepadCapture;
let updates;
let defaultAudio;
let voiceOverlay;
let voiceConnected=false;
const captureSelection=require('./src/screen-capture.cjs').createCaptureSelection();
const applicationAudio=require('./src/application-audio.cjs').createApplicationAudio({executable:app.isPackaged?path.join(process.resourcesPath,'HEX.AudioCapture.exe'):path.join(__dirname,'native/bin/HEX.AudioCapture.exe'),send:event=>{if(!win||win.isDestroyed())return false;win.webContents.send('capture:audio-data',event);return true;}});
app.on('before-quit',()=>{applicationAudio.stop();ptt?.stop();gamepadInput?.dispose();});
const {mediaPermissionCheck,mediaPermissionRequest}=require('./src/media-permissions.cjs');
const withPreferences=state=>({...state,settings:{...defaultAudio,...(remote?audioPreferences:state.settings)}});

let pendingPlanning=process.argv.map(planningLink).find(Boolean)||null;
app.on('second-instance', (_event,argv) => {
  const link=argv.map(planningLink).find(Boolean);
  if(link)pendingPlanning=link;
  if(win){if(win.isMinimized())win.restore();win.focus();if(link)win.webContents.send('planning:open',link);}
});
const trusted = e => e.sender === win?.webContents && e.senderFrame?.url.startsWith('hex://app/');
const guard = e => { if (!trusted(e)) throw new Error('Origine refusée'); };
async function createWindow() {
  const testPlacement=require('./src/test-window.cjs').testWindowPlacement(screen);
  const placement=require('./src/window-placement.cjs').createWindowPlacement(app.getPath('userData'),screen,testPlacement);
  win = new BrowserWindow({ width: 1540, height: 990, minWidth: 1120, minHeight: 740, ...placement.options, frame: false, backgroundColor: '#101010', show: false, title: 'HEXAGONE — Wardogs Companion', icon: path.join(__dirname, 'assets/hexagone.ico'), webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false } });
  placement.track(win);
  keepWindowRendering(win,{active:()=>voiceConnected});
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('hex://app/')) e.preventDefault(); });
  win.webContents.on('render-process-gone',()=>{applicationAudio.stop();voiceOverlay?.clear();});
  win.webContents.on('did-start-navigation',(_event,_url,inPlace,mainFrame)=>{if(mainFrame&&!inPlace)applicationAudio.stop();});
  win.on('closed',()=>{stopGamepadCapture?.();ptt?.stop();applicationAudio.stop();voiceOverlay?.close();});
  try{
    await migrateOriginStorage(win);
  }catch(error){
    // Legacy storage is optional. Leave the migration marker unset so a later
    // launch can retry without resetting preferences or blocking the updater.
    console.warn('Migration des anciens réglages reportée.',error.code||error.name);
  }
  win.once('ready-to-show', () => {
    if(placement.maximized)win.maximize();
    if(testPlacement)win.showInactive();
    else win.show();
  });
  await win.loadURL('hex://app/index.html');
}
app.whenReady().then(async () => {
  const {DEFAULT_AUDIO}=await import('./src/audio.mjs');defaultAudio=DEFAULT_AUDIO;
  const { Accounts } = await import('./src/accounts.mjs');
  accounts = new Accounts(app.getPath('userData'));
  try { await accounts.open(); } catch(error) { startupError=error.message; }
  voiceOverlay=require('./src/overlay.cjs').createVoiceOverlay({BrowserWindow,screen,dataDir:app.getPath('userData'),root:__dirname,changed:value=>{if(win&&!win.isDestroyed())win.webContents.send('overlay:changed',value);}});await voiceOverlay.open();
  const {Remote,serverUrl}=await import('./src/remote.mjs');
  const {createPtt}=require('./src/ptt.cjs');
  const {GAMEPAD_KEYS}=await import('./src/gamepad-keys.mjs');
  gamepadInput=require('./src/gamepad-input.cjs').createGamepadInput({keys:GAMEPAD_KEYS,executable:app.isPackaged?path.join(process.resourcesPath,'HEX.AudioCapture.exe'):path.join(__dirname,'native/bin/HEX.AudioCapture.exe')});
  ptt=createPtt(held=>{if(win&&!win.isDestroyed())win.webContents.send('voice:keys',held);},undefined,gamepadInput);
  const preferencesFile=path.join(app.getPath('userData'),'connection.json');
  let saved={};try{saved=JSON.parse(await fs.readFile(preferencesFile,'utf8'));}catch{}
  audioPreferences={...defaultAudio,...(saved.audioPreferences||accounts.db?.state?.settings)};
  const setRemote=url=>{
    remote?.close();voiceOverlay.clear();remote=url?new Remote(url,event=>{
      if(event.type==='sessionExpired'||event.type==='network'&&!event.connected)voiceOverlay.clear();
      if(event.type==='state')event.state=withPreferences(event.state);
      if(win&&!win.isDestroyed())win.webContents.send('network:event',event);
    }):null;
  };
  const configured=canonicalServerUrl(process.env.HEX_SERVER_URL || (process.env.HEX_OFFLINE?'':saved.url ?? DEFAULT_SERVER_URL));
  setRemote(configured);
  const saveConnection=()=>fs.mkdir(app.getPath('userData'),{recursive:true}).then(()=>fs.writeFile(preferencesFile,JSON.stringify({url:remote?.base||'',audioPreferences}),'utf8'));
  const {RememberedSession}=require('./src/remembered-session.cjs');
  const remembered=new RememberedSession(app.getPath('userData'),safeStorage);
  const authenticate=async(kind,credentials)=>{
    const remember=credentials?.remember===true;
    if(remember&&!safeStorage.isEncryptionAvailable())throw new Error('Windows ne permet pas de protéger la session sur ce PC.');
    await remembered.clear();
    const r=remote?await remote.auth(kind,{...credentials,remember}):await accounts[kind](credentials);
    if(remember)await remembered.save(remote?{base:remote.base,token:remote.token}:{base:'',userId:r.state.currentUserId});
    r.state=withPreferences(r.state);return r;
  };

  const serve=request=>{
    const url = new URL(request.url);
    if (url.hostname !== 'app') return new Response('', { status: 403 });
    if(url.pathname==='/brand-migration.html')return new Response('<!doctype html><title>HEXAGONE</title>',{headers:{'Content-Type':'text/html','Content-Security-Policy':"default-src 'none'"}});
    if(url.protocol!=='hex:')return new Response('',{status:403});
    const file = path.resolve(__dirname, '.' + decodeURIComponent(url.pathname));
    const relative = path.relative(__dirname, file);
    if (relative.startsWith('..') || path.isAbsolute(relative)) return new Response('', { status: 403 });
    return net.fetch(pathToFileURL(file).toString());
  };
  protocol.handle('hex',serve);
  protocol.handle(legacy.scheme,serve);
  session.defaultSession.setPermissionRequestHandler((wc, permission, callback, details) => {
    const internal=wc === win?.webContents && wc.getURL().startsWith('hex://app/');
    callback(mediaPermissionRequest(internal&&(permission!=='fullscreen'||details.isMainFrame!==false),permission,details.mediaTypes,captureSelection.pending()));
  });
  session.defaultSession.setPermissionCheckHandler((wc, permission, origin, details) => mediaPermissionCheck(wc===win?.webContents,permission,origin,details.mediaType));
  session.defaultSession.setDisplayMediaRequestHandler(async(request,callback)=>{
    if(request.frame!==win?.webContents.mainFrame||!request.frame.url.startsWith('hex://app/'))return callback(null);
    const chosen=captureSelection.consume();if(!chosen)return callback(null);
    try{const sources=await desktopCapturer.getSources({types:['screen','window'],thumbnailSize:{width:0,height:0}}),source=sources.find(s=>s.id===chosen.id);callback(require('./src/screen-capture.cjs').captureStreams(source,chosen,request.audioRequested,applicationAudio));}catch{callback(null);}
  });
  const handle = (channel, fn) => ipcMain.handle(channel, async (e, ...args) => {
    guard(e); if(startupError&&!remote&&!channel.startsWith('network:')&&!channel.startsWith('updates:')) throw new Error(startupError); return fn(...args);
  });
  handle('planning:pending',()=>{const link=pendingPlanning;pendingPlanning=null;return link;});
  handle('planning:read',week=>{
    if(!remote?.token)throw new Error('Connecte-toi au serveur de la team.');
    return remote.request('planning'+(week?'?week='+encodeURIComponent(week):''));
  });
  handle('planning:write',answer=>{
    if(!remote?.token)throw new Error('Connecte-toi au serveur de la team.');
    return remote.request('planning',answer);
  });
  const {createUpdates}=require('./src/updates.cjs');
  updates=createUpdates({app,distribution,openStore:url=>shell.openExternal(url),changed:state=>{if(win&&!win.isDestroyed())win.webContents.send('updates:state',state);},beforeInstall:async()=>{ptt.stop();remote?.close();await accounts.queue;}});
  handle('updates:status',()=>updates.status());
  handle('overlay:settings',()=>voiceOverlay.info());
  handle('overlay:configure',value=>voiceOverlay.configure(value));
  handle('overlay:preview',()=>{if(!remote?.token&&!accounts.userId)throw new Error('Connexion requise.');voiceOverlay.preview();return true;});
  handle('overlay:place',()=>{if(!remote?.token&&!accounts.userId)throw new Error('Connexion requise.');return voiceOverlay.beginPlacement();});
  handle('overlay:place-finish',commit=>voiceOverlay.finishPlacement(commit===true));
  ipcMain.handle('overlay:drag-start',event=>{if(!voiceOverlay.owns(event))throw new Error('Origine refusée');voiceOverlay.dragStart();});
  ipcMain.on('overlay:drag-move',event=>{if(voiceOverlay.owns(event))voiceOverlay.dragMove();});
  ipcMain.on('overlay:drag-end',event=>{if(voiceOverlay.owns(event))voiceOverlay.dragEnd();});
  ipcMain.handle('overlay:finish',(event,commit)=>{if(!voiceOverlay.owns(event))throw new Error('Origine refusée');return voiceOverlay.finishPlacement(commit===true);});
  handle('updates:ready',()=>updates.ready);
  handle('updates:check',()=>updates.check());
  handle('updates:install',()=>updates.install());
  handle('auth:status', async()=>remote?{...await remote.request('health'),shared:true,baseUrl:remote.base}:{...accounts.status(),shared:false});
  handle('text:copy',text=>{if(typeof text!=='string'||text.length>65536)throw new Error('Texte invalide.');clipboard.writeText(text);return true;});
  handle('notifications:badge',value=>require('./src/taskbar-badge.cjs').setTaskbarBadge(win,nativeImage,value));
  handle('auth:register',credentials=>authenticate('register',credentials));
  handle('auth:login',credentials=>authenticate('login',credentials));
  handle('auth:reset',async credentials=>{if(remote)return remote.request('auth/reset',credentials);const r=await accounts.resetPassword(credentials);await remembered.clear();return {ok:true};});
  handle('auth:reset-code',async playerId=>remote?remote.request('admin/password-reset',{playerId}):accounts.beginPasswordReset(playerId));
  handle('auth:resume',async()=>{
    const savedSession=await remembered.load(remote?.base||'');if(!savedSession)return null;
    try{const r=remote?await remote.resume(savedSession.token):accounts.session(savedSession.userId);if(!remote)accounts.userId=savedSession.userId;r.state=withPreferences(r.state);return r;}
    catch(error){if(!remote||error.status===401)await remembered.clear();return null;}
  });
  handle('auth:logout', async()=>{stopGamepadCapture?.();stopGamepadCapture=null;ptt.stop();voiceOverlay.clear();require('./src/taskbar-badge.cjs').setTaskbarBadge(win,nativeImage,{unread:0,mentions:0});await remembered.clear();if(remote)await remote.logout().catch(()=>{});else await accounts.logout();});
  for(const [name,route,post]of [['status','discord/link',false],['code','discord/link/start',true],['unlink','discord/link/remove',true]])handle('discord:'+name,()=>{if(!remote)throw new Error('La liaison Discord nécessite le serveur de la team.');return remote.request(route,post?{}:undefined);});
  handle('auth:tutorial', ()=>remote?remote.request('tutorial',{}):accounts.tutorialDone());
  handle('state:load', async()=>{const r=remote?await remote.request('state'):accounts.session();r.state=withPreferences(r.state);return r;});
  handle('state:action', async action=>{
    if(remote&&action.type==='settings'){const current=await remote.request('state');const nextPreferences={...withPreferences(current.state).settings,...action.values};const {validateState}=await import('./src/model.mjs');validateState({...current.state,settings:nextPreferences});audioPreferences=nextPreferences;await saveConnection();return withPreferences(current.state);}
    const state=remote?(await remote.request('action',action)).state:await accounts.action(action);return withPreferences(state);
  });
  handle('state:replace', async state=>withPreferences(remote?(await remote.request('replace',state)).state:await accounts.replace(state)));
  handle('profile:picture', async()=>{
    if(remote)await remote.request('state');else accounts.session();
    const result=await dialog.showOpenDialog(win,{title:'Choisir une photo de profil',filters:[{name:'Images',extensions:['png','jpg','jpeg','webp']}],properties:['openFile']});
    if(result.canceled)return null;
    const file=result.filePaths[0];if((await fs.stat(file)).size>5000000)throw new Error('Choisis une image de moins de 5 Mo.');
    const img=nativeImage.createFromBuffer(await fs.readFile(file));if(img.isEmpty())throw new Error('Cette image ne peut pas être ouverte.');
    const {width,height}=img.getSize();if(width*height>16000000)throw new Error('Image trop grande (16 mégapixels maximum).');
    const side=Math.min(width,height),normalized=img.crop({x:Math.floor((width-side)/2),y:Math.floor((height-side)/2),width:side,height:side}).resize({width:160,height:160,quality:'best'}).toDataURL();
    if(normalized.length>400000)throw new Error('Image trop volumineuse.');return normalized;
  });
  handle('profile:banner',async()=>{
    if(remote)await remote.request('state');else accounts.session();
    const result=await dialog.showOpenDialog(win,{title:'Choisir une bannière de profil',filters:[{name:'Images',extensions:['png','jpg','jpeg','webp']}],properties:['openFile']});if(result.canceled)return null;
    const file=result.filePaths[0];if((await fs.stat(file)).size>5000000)throw new Error('Choisis une image de moins de 5 Mo.');
    const img=nativeImage.createFromBuffer(await fs.readFile(file));if(img.isEmpty())throw new Error('Cette image ne peut pas être ouverte.');const {width,height}=img.getSize();if(width*height>16000000)throw new Error('Image trop grande (16 mégapixels maximum).');
    const cropWidth=Math.max(1,Math.min(width,Math.floor(height*640/180))),cropHeight=Math.max(1,Math.min(height,Math.floor(cropWidth*180/640))),normalized=img.crop({x:Math.floor((width-cropWidth)/2),y:Math.floor((height-cropHeight)/2),width:cropWidth,height:cropHeight}).resize({width:640,height:180,quality:'best'}).toDataURL();
    if(normalized.length>600000)throw new Error('Bannière trop volumineuse.');return normalized;
  });
  handle('state:export', async () => {
    const state=remote?(await remote.request('state')).state:accounts.session().state;
    const result=await dialog.showSaveDialog(win,{title:'Exporter les escouades',defaultPath:'hex-escouades.json',filters:[{name:'Sauvegarde HEX',extensions:['json']}]});
    if(result.canceled)return false;
    await fs.writeFile(result.filePath,JSON.stringify(state,null,2),'utf8');return true;
  });
  handle('state:import', async () => {
    if(remote){const r=await remote.request('state');if(!r.state.players.find(p=>p.id===r.state.currentUserId).admin)throw new Error('Action réservée aux admins.');}else accounts.admin();
    const result=await dialog.showOpenDialog(win,{title:'Importer les escouades',filters:[{name:'Sauvegarde HEX',extensions:['json']}],properties:['openFile']});
    if(result.canceled)return null;
    if((await fs.stat(result.filePaths[0])).size>20000000)throw new Error('Fichier trop volumineux');
    const candidate=JSON.parse(await fs.readFile(result.filePaths[0],'utf8'));if(remote){const {upgradeState,validateState}=await import('./src/model.mjs');return validateState(upgradeState(candidate));}return accounts.validateImport(candidate);
  });
  handle('network:info',()=>({shared:!!remote,url:remote?.base||'',keys:ptt.keys,version:app.getVersion()}));
  handle('capture:sources',async()=>{if(remote)await remote.request('state');else accounts.session();win.show();win.focus();const sources=await desktopCapturer.getSources({types:['screen','window'],thumbnailSize:{width:300,height:180},fetchWindowIcons:false});captureSelection.list(sources);return sources.map(s=>({id:s.id,name:s.name,type:s.id.startsWith('screen:')?'screen':'application',applicationAudio:applicationAudio.supported(),thumbnail:s.thumbnail.toDataURL()}));});
  handle('capture:select',(id,audio)=>{applicationAudio.cancelGrant();if(audio&&id?.startsWith('window:')&&!applicationAudio.supported())throw new Error('Le son d’une application n’est pas disponible sur cette version de Windows. Partage l’image sans le son.');captureSelection.select(id,audio);return true;});
  handle('capture:cancel',()=>{captureSelection.clear();applicationAudio.cancelGrant();return true;});
  handle('capture:audio-start',(id,sessionId)=>applicationAudio.start(id,sessionId));
  handle('capture:audio-stop',id=>applicationAudio.stop(id));
  handle('network:configure',async url=>{if(url)url=canonicalServerUrl(serverUrl(url));if(!remote&&url)audioPreferences=accounts.db?.state?.settings||audioPreferences||defaultAudio;ptt.stop();await remembered.clear();setRemote(url);await saveConnection();return {shared:!!remote,url:remote?.base||''};});
  handle('network:invite',()=>{if(!remote)throw new Error('Connexion au serveur requise.');return remote.request('admin/invite');});
  handle('voice:plan',(squadIds=[])=>{if(!remote)throw new Error('Connecte-toi à un serveur partagé pour utiliser le vocal.');if(!Array.isArray(squadIds)||squadIds.length>512||squadIds.some(id=>typeof id!=='string'||id.length>80))throw new Error('Escouades radio invalides.');return remote.request('voice/plan?radioSquads='+encodeURIComponent(JSON.stringify(squadIds)));});
  handle('voice:disconnect',async()=>{ptt.stop();voiceOverlay.clear();if(remote?.token)try{await remote.request('voice/disconnect',{});}catch{}return true;});
  handle('voice:presence',()=>remote?remote.request('voice/presence',{}):true);
  handle('voice:move',value=>{if(!remote)throw new Error('Serveur partagé requis.');return remote.request('voice/move',value);});
  handle('voice:visit',squadId=>{if(!remote)throw new Error('Serveur partagé requis.');return remote.request('voice/visit',{squadId});});
  handle('voice:ptt-start',keys=>{if(!remote?.token)throw new Error('Connexion requise.');ptt.start(keys);return true;});
  handle('voice:ptt-stop',()=>{ptt.stop();return true;});
  handle('voice:gamepad-capture',active=>{if(typeof active!=='boolean')throw new Error('Saisie invalide.');stopGamepadCapture?.();stopGamepadCapture=null;if(active){if(!(remote?remote.token:accounts.userId))throw new Error('Connexion requise.');stopGamepadCapture=gamepadInput.subscribe(event=>{if(win&&!win.isDestroyed())win.webContents.send('voice:gamepad',event);});}return true;});
  handle('chat:request',(method,data={})=>{
    if(!remote?.token)throw new Error('Le texte nécessite une connexion au serveur de la team.');
    if(method==='channels')return remote.request('chat/channels');
    if(method==='pins')return remote.request('chat/pins?channelId='+encodeURIComponent(data.channelId));
    if(method==='message')return remote.request('chat/message?channelId='+encodeURIComponent(data.channelId)+'&messageId='+encodeURIComponent(data.messageId));
    if(method==='messages'){if(typeof data.channelId!=='string')throw new Error('Salon invalide.');return remote.request('chat/messages?channelId='+encodeURIComponent(data.channelId)+(data.before!==undefined?'&before='+encodeURIComponent(data.before):''));}
    if(['send','create','delete','discard','update','duplicate','react','pin','delete-message'].includes(method))return remote.request('chat/'+method,data);
    if(method==='upload'){if(typeof data.channelId!=='string'||typeof data.name!=='string'||!(data.bytes instanceof Uint8Array)||data.bytes.byteLength>25*1024*1024)throw new Error('Fichier invalide.');return remote.upload(data.channelId,data.name,Buffer.from(data.bytes));}
    if(method==='attachment'){if(typeof data.id!=='string'||!/^[a-zA-Z0-9-]{1,80}$/.test(data.id))throw new Error('Média invalide.');return remote.attachment(data.id);}
    if(method==='saveAttachment')return (async()=>{if(typeof data.id!=='string'||!/^[a-zA-Z0-9-]{1,80}$/.test(data.id))throw new Error('Média invalide.');const result=await remote.attachment(data.id),extension={'image/png':'png','image/jpeg':'jpg','image/gif':'gif','image/webp':'webp','video/mp4':'mp4','video/webm':'webm'}[result.type];if(!extension)throw new Error('Format invalide.');const chosen=await dialog.showSaveDialog(win,{title:'Enregistrer la pièce jointe',defaultPath:'HEX-media.'+extension,filters:[{name:'Média',extensions:[extension]}]});if(chosen.canceled)return false;await fs.writeFile(chosen.filePath,result.bytes);return true;})();
    if(method==='openLink'){const url=new URL(data.url);if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw new Error('Lien invalide.');return shell.openExternal(url.href);}
    throw new Error('Action textuelle invalide.');
  });
  ipcMain.on('voice:activity',(event,data)=>{guard(event);remote?.activity(data.speaking===true,data.channel,data.channels);});
  ipcMain.on('voice:status',(event,data)=>{guard(event);voiceConnected=data?.connected===true;remote?.voiceStatus(data);});
  ipcMain.on('voice:overlay',(event,data)=>{guard(event);if(!remote?.token)return voiceOverlay.clear();voiceOverlay.update(data);});
  ipcMain.on('voice:overlay-profiles',(event,data)=>{guard(event);if(remote?.token)voiceOverlay.profiles(data);});
  for (const action of ['minimize', 'maximize', 'close']) ipcMain.on('window:' + action, e => { guard(e); if (action === 'maximize') win.isMaximized() ? win.unmaximize() : win.maximize(); else win[action](); });
  await createWindow();
  updates.start();
});
app.on('window-all-closed', () => app.quit());
let closing = false;
app.on('before-quit', event => {
    if (!closing) { event.preventDefault(); closing = true; voiceOverlay?.close();updates?.stop();ptt?.stop();remote?.close(); (accounts?.queue || Promise.resolve()).then(() => app.quit(), () => app.quit()); }
});
}
