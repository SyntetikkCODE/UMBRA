const parisDate=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',hourCycle:'h23'});

export function shiftDay(day,offset){
 const date=new Date(day+'T12:00:00Z');
 date.setUTCDate(date.getUTCDate()+offset);
 return date.toISOString().slice(0,10);
}

export function isPlanningWeek(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const date=new Date(value+'T12:00:00Z');
 return date.getUTCDay()===1&&date.toISOString().slice(0,10)===value;
}

export function planningCalendar(now=new Date()){
 const values=Object.fromEntries(parisDate.formatToParts(now).map(({type,value})=>[type,value]));
 const today=[values.year,values.month,values.day].join('-');
 const weekday=new Date(today+'T12:00:00Z').getUTCDay();
 const current=shiftDay(today,-((weekday+6)%7)),next=shiftDay(current,7);
 const reminder=weekday===0&&Number(values.hour)>=14;
 return {today,current,next,defaultWeek:reminder?next:current,reminder};
}

export const PLANNING_STATUSES=['available','maybe','unavailable'];
