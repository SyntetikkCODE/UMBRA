export const TIME_ZONE='Europe/Paris';
const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:TIME_ZONE,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
export function parisClock(now=new Date()){
 const date=new Date(now);if(!Number.isFinite(date.getTime()))throw new Error('Horloge invalide.');
 const parts=Object.fromEntries(formatter.formatToParts(date).map(p=>[p.type,p.value]));
 return {day:`${parts.year}-${parts.month}-${parts.day}`,minute:Number(parts.hour)*60+Number(parts.minute)};
}
export function validateDay(day){if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Number.isFinite(Date.parse(day+'T12:00:00Z'))||new Date(day+'T12:00:00Z').toISOString().slice(0,10)!==day)throw new Error('Date de soirée invalide.');return day;}
export function nightPhase(day,now=new Date()){
 validateDay(day);const clock=parisClock(now);
 return clock.day<day?'upcoming':clock.day>day?'past':clock.minute<600?'morning':clock.minute<1230?'open':'locked';
}
export function canSynchronize(day,now=new Date()){return nightPhase(day,now)==='open';}
