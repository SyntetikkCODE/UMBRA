export function arrivalTime(value=''){
 if(typeof value!=='string'||value.length>8)throw new Error('Indique une heure au format 21:30, ou laisse le champ vide.');
 const text=value.trim().replace(/h/i,':');if(!text)return '';
 const match=/^(\d{1,2}):(\d{2})$/.exec(text);if(!match||Number(match[1])>23||Number(match[2])>59)throw new Error('Indique une heure au format 21:30, ou laisse le champ vide.');
 const hour=Number(match[1]);if(hour>=6&&hour<21)throw new Error('Le retard correspond à une arrivée après 21 h.');
 return match[1].padStart(2,'0')+':'+match[2];
}
export const attendanceLabel=signup=>signup?.delayed?'RETARD · '+(signup.arrivalTime?'vers '+signup.arrivalTime:'après 21 h'):'';
