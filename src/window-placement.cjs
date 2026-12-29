const fs = require('node:fs');
const path = require('node:path');

const minimum = {width:1120,height:740};
const keys = ['x','y','width','height'];
const valid = bounds => bounds && keys.every(key => Number.isSafeInteger(bounds[key])) &&
  bounds.width > 0 && bounds.height > 0;
const limit = (value,min,max) => Math.max(min,Math.min(value,max));

function restoreWindowPlacement(saved, screen, testPlacement) {
  const displays = screen.getAllDisplays();
  const bounds = saved?.bounds;
  const matching = valid(bounds) ? screen.getDisplayMatching(bounds) : null;
  const previous = displays.find(display => display.id === saved?.displayId);
  const testDisplay = testPlacement && screen.getDisplayMatching(testPlacement);
  if(!valid(bounds) || testDisplay && (previous || matching)?.id !== testDisplay.id) {
    return {options:testPlacement || {},maximized:false};
  }

  const intersects = matching && bounds.x < matching.workArea.x+matching.workArea.width &&
    bounds.y < matching.workArea.y+matching.workArea.height &&
    bounds.x+bounds.width > matching.workArea.x && bounds.y+bounds.height > matching.workArea.y;
  const area = (previous || (intersects && matching) || screen.getPrimaryDisplay()).workArea;
  const minWidth = Math.min(minimum.width,area.width);
  const minHeight = Math.min(minimum.height,area.height);
  const width = limit(bounds.width,minWidth,area.width);
  const height = limit(bounds.height,minHeight,area.height);
  const x = previous && valid(saved.workArea) ? area.x+bounds.x-saved.workArea.x :
    intersects || previous ? bounds.x : area.x+Math.round((area.width-width)/2);
  const y = previous && valid(saved.workArea) ? area.y+bounds.y-saved.workArea.y :
    intersects || previous ? bounds.y : area.y+Math.round((area.height-height)/2);
  return {
    options:{x:limit(x,area.x,area.x+area.width-width),y:limit(y,area.y,area.y+area.height-height),
      width,height,minWidth,minHeight},
    maximized:saved.maximized === true
  };
}

function createWindowPlacement(dataDir, screen, testPlacement) {
  const file = path.join(dataDir,'window-placement.json');
  let saved, lastWritten, timer;
  try {
    lastWritten = fs.readFileSync(file,'utf8');
    saved = JSON.parse(lastWritten);
  } catch {}

  function write() {
    clearTimeout(timer);
    if(!saved) return;
    const text = JSON.stringify(saved);
    if(text === lastWritten) return;
    try {
      fs.mkdirSync(dataDir,{recursive:true});
      fs.writeFileSync(file+'.tmp',text,{mode:0o600});
      fs.renameSync(file+'.tmp',file);
      lastWritten = text;
    } catch (error) {
      console.warn('Position de la fenêtre non enregistrée.',error.code || error.name);
    }
  }

  function track(window) {
    const capture = () => {
      if(window.isMinimized() || window.isFullScreen()) return;
      const bounds = window.getNormalBounds();
      const display = window.isMaximized() ? screen.getDisplayMatching(window.getBounds()) :
        screen.getDisplayMatching(bounds);
      saved = {bounds,displayId:display.id,workArea:display.workArea,maximized:window.isMaximized()};
    };
    const changed = () => {
      capture();
      clearTimeout(timer);
      timer = setTimeout(write,250);
    };
    for (const event of ['move','resize','maximize','unmaximize']) window.on(event,changed);
    window.on('close',() => {
      capture();
      write();
    });
  }

  return {...restoreWindowPlacement(saved,screen,testPlacement),track};
}

module.exports = {createWindowPlacement,restoreWindowPlacement};
