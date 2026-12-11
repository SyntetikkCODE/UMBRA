import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {execFileSync,spawn} from 'node:child_process';
import {GAMEPAD_KEYS} from '../src/gamepad-keys.mjs';
test('Windows native controller decoding, trigger hysteresis, startup arming and non-exclusive polling', {skip:process.platform!=='win32'},async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'hex-controller-')),source=path.join(dir,'Check.cs'),exe=path.join(dir,'Check.exe');
 try{
  await fs.writeFile(source,`using System;using System.Collections.Generic;using System.Reflection;using System.Runtime.InteropServices;
public static class Check {
 static void Must(bool value){if(!value)throw new Exception("Controller native check failed");}
 public static int Main(string[] args){if(args.Length>0)return GamepadInput.Run();
  Must(Marshal.SizeOf(typeof(GamepadInput.State))==16);Must(Marshal.SizeOf(typeof(GamepadInput.Joy))==52);
  var pad=new GamepadInput.Pad{buttons=0xf3ff,leftTrigger=129,rightTrigger=130};var keys=GamepadInput.Decode(pad,false,false);Must(keys.Count==15);Must(!keys.Contains("GamepadLT"));Must(keys.Contains("GamepadRT"));
  pad.leftTrigger=100;pad.rightTrigger=89;keys=GamepadInput.Decode(pad,true,true);Must(keys.Contains("GamepadLT"));Must(!keys.Contains("GamepadRT"));
  var joy=new GamepadInput.Joy{buttons=0x80000001,pov=4500};keys=GamepadInput.DecodeJoy(joy);Must(keys.Count==4&&keys.Contains("JoystickButton32")&&keys.Contains("JoystickUp")&&keys.Contains("JoystickRight"));
  joy.buttons=0;joy.pov=65535;Must(GamepadInput.DecodeJoy(joy).Count==0);
  var arm=typeof(GamepadInput).GetMethod("Arm",BindingFlags.Static|BindingFlags.NonPublic);object[] values={new List<string>{"GamepadA"},false,null};Must(((List<string>)arm.Invoke(null,values)).Count==0);
  values[1]=true;values[0]=new List<string>();arm.Invoke(null,values);values[0]=new List<string>{"GamepadA"};Must(((List<string>)arm.Invoke(null,values)).Contains("GamepadA"));
  Console.WriteLine("native decoder OK");return 0;
 }
}`);
  const csc=path.join(process.env.WINDIR||'C:/Windows','Microsoft.NET/Framework64/v4.0.30319/csc.exe');
  execFileSync(csc,['/nologo','/target:exe','/platform:x64','/out:'+exe,path.resolve('native/GamepadInput.cs'),source],{windowsHide:true});
  assert.match(execFileSync(exe,[],{encoding:'utf8',windowsHide:true}),/native decoder OK/);
  await new Promise((resolve,reject)=>{
   const child=spawn(exe,['--gamepad'],{windowsHide:true,stdio:['pipe','pipe','pipe']}),timer=setTimeout(()=>{child.kill();reject(Error('Native polling timeout'));},4000);let pending='',frames=0;
   child.on('error',reject);child.stderr.on('data',()=>{});child.stdout.on('data',data=>{pending+=data;let end;while((end=pending.indexOf('\n'))>=0){const frame=JSON.parse(pending.slice(0,end));pending=pending.slice(end+1);assert.ok(frame.keys.every(key=>GAMEPAD_KEYS.includes(key)));if(++frames===2)child.stdin.end();}});
   child.on('exit',code=>{clearTimeout(timer);try{assert.equal(code,0);assert.ok(frames>=2);resolve();}catch(e){reject(e);}});
  });
 }finally{await fs.rm(dir,{recursive:true,force:true});}
});
