const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),target=path.join(root,'assets/appx');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 require('node:child_process').execFileSync(require('electron'),[__filename],{cwd:root,env,stdio:'inherit',windowsHide:true});
}else{
 const {app,BrowserWindow,nativeImage}=require('electron');app.setPath('userData',path.join(root,'artifacts/store-assets-profile'));
 app.whenReady().then(async()=>{
  fs.mkdirSync(target,{recursive:true});const source=nativeImage.createFromPath(path.join(root,'assets/hexagone-logo.png')).toDataURL();
  const win=new BrowserWindow({show:false,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}});await win.loadURL('data:text/html,<title>HEX assets</title>');
  for(const [name,width,height]of [['StoreLogo',50,50],['Square44x44Logo',44,44],['Square71x71Logo',71,71],['Square150x150Logo',150,150],['Square310x310Logo',310,310],['Wide310x150Logo',310,150]]){
   const data=await win.webContents.executeJavaScript(`new Promise(resolve=>{const image=new Image();image.onload=()=>{const canvas=document.createElement('canvas');canvas.width=${width};canvas.height=${height};const ctx=canvas.getContext('2d'),size=Math.floor(Math.min(canvas.width,canvas.height)*.82);ctx.drawImage(image,(canvas.width-size)/2,(canvas.height-size)/2,size,size);resolve(canvas.toDataURL('image/png'));};image.src=${JSON.stringify(source)};})`);
   fs.writeFileSync(path.join(target,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
  }
  win.destroy();console.log('Prepared six HEXAGONE Store tile assets from the existing logo.');app.quit();
 }).catch(error=>{console.error(error);app.exit(1);});
}
