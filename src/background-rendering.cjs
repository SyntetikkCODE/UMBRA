function configureBackgroundRendering(app,platform=process.platform){
 if(platform!=='win32')return;
 for(const name of ['disable-background-timer-throttling','disable-renderer-backgrounding','disable-backgrounding-occluded-windows'])app.commandLine.appendSwitch(name);
 const features=new Set(app.commandLine.getSwitchValue('disable-features').split(',').filter(Boolean));features.add('CalculateNativeWinOcclusion');app.commandLine.appendSwitch('disable-features',[...features].join(','));
}
function keepWindowRendering(window,{active=()=>true,interval=1000}={}){
 window.webContents.setBackgroundThrottling(false);
 const repaint=()=>{if(window.isDestroyed()||window.webContents.isDestroyed()||!active())return;if(window.isVisible()&&!window.isFocused())window.webContents.invalidate();};
 const timer=setInterval(repaint,interval);timer.unref?.();const stop=()=>clearInterval(timer);window.once('closed',stop);return stop;
}
module.exports={configureBackgroundRendering,keepWindowRendering};
