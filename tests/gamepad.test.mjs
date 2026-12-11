import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {PassThrough} from 'node:stream';
import {createRequire} from 'node:module';
import {GAMEPAD_KEYS,captureGamepad,gamepadLabel} from '../src/gamepad-keys.mjs';
import {prettyKey,validateKeys} from '../src/shortcut-keys.mjs';
import {validateBindings,nativeBindings} from '../src/custom-shortcuts.mjs';
const require=createRequire(import.meta.url),{createPtt}=require('../src/ptt.cjs'),{createGamepadInput}=require('../src/gamepad-input.cjs'),{UiohookKey}=require('uiohook-napi');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
function fixture(options={}){
 const children=[],sent=[];
 const input=createGamepadInput({executable:'test.exe',keys:GAMEPAD_KEYS,retryMs:10,timeoutMs:1000,launch:(file,args,opts)=>{
  assert.deepEqual(args,['--gamepad']);assert.equal(opts.windowsHide,true);const child=new EventEmitter();child.stdin=new PassThrough();child.stdout=new PassThrough();child.stderr=new PassThrough();child.killed=false;child.kill=()=>{child.killed=true;};children.push(child);return child;
 },...options});
 const frame=(keys,child=children.at(-1))=>child.stdout.write(JSON.stringify({keys})+'\n');
 return {input,children,sent,frame};
}
test('Controller keys have readable labels, share validation and preserve keyboard/mouse bindings',()=>{
 assert.equal(new Set(GAMEPAD_KEYS).size,52);
 for(const key of GAMEPAD_KEYS){assert.ok(gamepadLabel(key));assert.ok(prettyKey(key).length<=24);validateKeys({primary:key,leaders:'F9',broadcast:'Mouse5'});}
 assert.equal(prettyKey('JoystickButton32'),'Manette · bouton 32');
 assert.deepEqual(captureGamepad({pressed:['GamepadLB','JoystickButton5']}),{key:'GamepadLB',label:'Manette · LB'});
 assert.equal(captureGamepad({pressed:['GamepadFake']}),null);assert.equal(captureGamepad({held:['GamepadA'],pressed:[]}),null);
 const keys={primary:'GamepadLB',leaders:'GamepadRB',broadcast:'GamepadLT'},bindings=[{id:'custom_mute',key:'JoystickButton3',label:prettyKey('JoystickButton3'),action:'toggleMute'}];
 validateBindings(keys,bindings);assert.equal(nativeBindings(keys,bindings).custom_mute,'JoystickButton3');
 assert.throws(()=>validateKeys({...keys,leaders:keys.primary}));assert.throws(()=>validateBindings(keys,[{...bindings[0],key:keys.primary}]));
});
test('Reader starts on demand, ignores startup holds, processes partial frames and stops with its last subscriber',()=>{
 const f=fixture();assert.equal(f.children.length,0);const off=f.input.subscribe(e=>f.sent.push(e)),child=f.children[0];
 f.frame(['GamepadA']);assert.equal(f.sent.length,0);f.frame([]);child.stdout.write('{"keys":["Game');child.stdout.write('padA"]}\n');assert.deepEqual(f.sent.at(-1),{held:['GamepadA'],pressed:['GamepadA']});
 const n=f.sent.length;f.frame(['GamepadA']);assert.equal(f.sent.length,n);const off2=f.input.subscribe(()=>{});off();assert.equal(child.killed,false);off2();assert.equal(child.killed,true);f.input.dispose();
});
test('Reader releases held shortcuts on crash, restarts and refuses malformed/unknown native input',async()=>{
 const f=fixture();f.input.subscribe(e=>f.sent.push(e));f.frame([]);f.frame(['GamepadRT']);f.children[0].emit('exit',1);assert.deepEqual(f.sent.at(-1).held,[]);await pause(25);assert.equal(f.children.length,2);
 f.frame(['GamepadRT']);assert.equal(f.sent.at(-1).pressed.length,0);f.frame([]);f.frame(['GamepadRT']);assert.deepEqual(f.sent.at(-1).pressed,['GamepadRT']);
 f.frame(['NotAControllerKey']);assert.equal(f.children[1].killed,true);assert.deepEqual(f.sent.at(-1).held,[]);f.input.dispose();await pause(20);assert.equal(f.children.length,2);
});
test('Heartbeat timeout releases an active controller button and cancellation prevents helper restart',async()=>{
 const f=fixture({timeoutMs:35});const off=f.input.subscribe(e=>f.sent.push(e));f.frame([]);f.frame(['GamepadLB']);await pause(42);assert.equal(f.children[0].killed,true);assert.deepEqual(f.sent.at(-1).held,[]);off();await pause(30);assert.equal(f.children.length,1);f.input.dispose();
});
test('Global PTT combines controller, keyboard and mouse; release, repeats, rebind and disconnect are independent',()=>{
 const f=fixture(),hook=new EventEmitter(),sent=[];hook.start=()=>{};hook.stop=()=>{};const ptt=createPtt(e=>sent.push(e),hook,f.input);
 ptt.start({primary:'GamepadLB',leaders:'Mouse4',broadcast:'F10',custom_mute:'GamepadA'});f.frame([]);f.frame(['GamepadLB','GamepadA']);assert.equal(sent.at(-1).primary,true);assert.equal(sent.at(-1).custom_mute,true);
 const n=sent.length;f.frame(['GamepadLB','GamepadA']);assert.equal(sent.length,n);hook.emit('mousedown',{button:4});hook.emit('keydown',{keycode:UiohookKey.F10});f.frame(['GamepadA']);assert.deepEqual(sent.at(-1),{primary:false,leaders:true,broadcast:true,custom_mute:true});
 f.frame([]);assert.equal(sent.at(-1).custom_mute,false);assert.equal(sent.at(-1).leaders,true);
 f.frame(['GamepadLB']);f.children[0].emit('exit',1);assert.equal(sent.at(-1).primary,false);assert.equal(sent.at(-1).broadcast,true);
 ptt.start({primary:'GamepadRB',leaders:'F9',broadcast:'F10'});assert.deepEqual(sent.at(-1),{primary:false,leaders:false,broadcast:false});assert.throws(()=>ptt.start({primary:'GamepadBad',leaders:'F9',broadcast:'F10'}));
 ptt.stop();const stopped=sent.length;f.children.at(-1).stdout.write('{"keys":["GamepadRB"]}\n');assert.equal(sent.length,stopped);f.input.dispose();
});
