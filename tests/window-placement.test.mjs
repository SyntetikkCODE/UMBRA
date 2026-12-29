import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import placement from '../src/window-placement.cjs';

const primary={id:1,workArea:{x:0,y:0,width:1920,height:1040}};
const right={id:2,workArea:{x:1920,y:0,width:1600,height:860}};
const across={x:2120,y:70,width:1200,height:760};
const mockScreen=displays=>({
 getAllDisplays:()=>displays,getPrimaryDisplay:()=>primary,
 getDisplayMatching:bounds=>displays.find(d=>bounds.x>=d.workArea.x&&bounds.x<d.workArea.x+d.workArea.width)||primary
});

test('window placement restores the second monitor, adjusts its origin and keeps the window visible',()=>{
 const previous={bounds:across,displayId:right.id,workArea:right.workArea,maximized:true};
 const first=placement.restoreWindowPlacement(previous,mockScreen([primary,right]));
 assert.deepEqual(first,{options:{...across,minWidth:1120,minHeight:740},maximized:true});

 const moved={...right,workArea:{x:-1000,y:-120,width:1000,height:700}};
 const resized=placement.restoreWindowPlacement(previous,mockScreen([primary,moved]));
 assert.deepEqual(resized.options,{x:-1000,y:-120,width:1000,height:700,minWidth:1000,minHeight:700});
 const fallback=placement.restoreWindowPlacement(previous,mockScreen([primary]));
 assert.equal(fallback.options.x,360);
 assert.equal(fallback.options.y,140);
 assert.deepEqual(placement.restoreWindowPlacement({bounds:{...across,width:0}},mockScreen([primary])),{options:{},maximized:false});
});

test('window placement saves normal bounds and maximize state even when the window closes minimized',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'hex-window-'));
 t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const screen=mockScreen([primary,right]);
 const window=new EventEmitter();
 let minimized=false;
 Object.assign(window,{
  isMinimized:()=>minimized,isFullScreen:()=>false,isMaximized:()=>true,
  getNormalBounds:()=>across,getBounds:()=>right.workArea
 });
 placement.createWindowPlacement(dir,screen).track(window);
 window.emit('maximize');
 minimized=true;
 window.emit('close');
 const restored=placement.createWindowPlacement(dir,screen);
 assert.equal(restored.maximized,true);
 assert.equal(restored.options.x,across.x);
 assert.equal(restored.options.width,across.width);
});
