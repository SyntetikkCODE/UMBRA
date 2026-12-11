const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
if(process.platform!=='win32')throw new Error('Build the Windows audio helper on Windows.');
const root=path.resolve(__dirname,'..'),folder=path.join(root,'native/bin'),compiler=path.join(process.env.WINDIR||'C:/Windows','Microsoft.NET/Framework64/v4.0.30319/csc.exe');fs.mkdirSync(folder,{recursive:true});
const version=JSON.parse(fs.readFileSync(path.join(root,'package.json'))).version;
if(!/^\d+\.\d+\.\d+$/.test(version))throw new Error('Invalid audio helper version.');
const generated=path.join(folder,'AudioCapture.build.cs'),source=fs.readFileSync(path.join(root,'native/AudioCapture.cs'),'utf8').replace(/Assembly(File)?Version\("[\d.]+"\)/g,(_,file)=>'Assembly'+(file||'')+'Version("'+version+'.0")');
fs.writeFileSync(generated,source);
try{execFileSync(compiler,['/nologo','/target:exe','/platform:x64','/optimize+','/debug-','/out:'+path.join(folder,'HEX.AudioCapture.exe'),generated,path.join(root,'native/GamepadInput.cs')],{stdio:'pipe',windowsHide:true});}finally{fs.unlinkSync(generated);}
console.log('Built HEX Audio Capture '+version+'.');
