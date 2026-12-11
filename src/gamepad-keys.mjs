const buttons={A:'A',B:'B',X:'X',Y:'Y',LB:'LB',RB:'RB',LT:'LT',RT:'RT',Back:'Retour',Start:'Start',LS:'Stick gauche',RS:'Stick droit',Up:'↑',Down:'↓',Left:'←',Right:'→'};
export const GAMEPAD_KEYS=[...Object.keys(buttons).map(key=>'Gamepad'+key),...Array.from({length:32},(_,i)=>'JoystickButton'+(i+1)),...['Up','Down','Left','Right'].map(key=>'Joystick'+key)];
export function gamepadLabel(key){
 if(key.startsWith('Gamepad')&&buttons[key.slice(7)])return 'Manette · '+buttons[key.slice(7)];
 if(/^JoystickButton([1-9]|[12]\d|3[0-2])$/.test(key))return 'Manette · bouton '+key.slice(14);
 const arrow={JoystickUp:'↑',JoystickDown:'↓',JoystickLeft:'←',JoystickRight:'→'}[key];
 return arrow?'Manette · croix '+arrow:null;
}
export function captureGamepad(event){const key=event?.pressed?.find(key=>GAMEPAD_KEYS.includes(key));return key?{key,label:gamepadLabel(key)}:null;}
