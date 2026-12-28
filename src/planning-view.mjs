import {shiftDay,PLANNING_STATUSES} from './planning-dates.mjs';
import {escapeText as escape} from './message-format.mjs';

const labels={available:'Disponible',maybe:'Incertain',unavailable:'Indisponible'};
const dayLabel=new Intl.DateTimeFormat('fr-FR',{weekday:'long',timeZone:'UTC'});
const shortDate=new Intl.DateTimeFormat('fr-FR',{day:'numeric',month:'short',timeZone:'UTC'});
const asDate=day=>new Date(day+'T12:00:00Z');
const weekLabel=week=>shortDate.format(asDate(week))+' – '+shortDate.format(asDate(shiftDay(week,6)));

export class PlanningView{
 constructor(bridge,changed,error){
  Object.assign(this,{bridge,changed,error});
  this.reset();
 }

 reset(){
  this.scope=(this.scope||0)+1;
  this.request=0;
  this.data=null;
  this.week=null;
  this.activeDay=null;
  this.pending=null;
  this.refreshAfterWrite=false;
  this.loadError='';
 }

 async refresh(week=this.week){
  if(this.pending&&week===this.week){this.refreshAfterWrite=true;return;}
  const scope=this.scope,request=++this.request;
  this.week=week;
  this.loadError='';
  this.changed();
  try{
   const data=await this.bridge.readPlanning(week);
   if(scope!==this.scope||request!==this.request)return;
   this.receive(data);
  }catch(error){
   if(scope!==this.scope||request!==this.request)return;
   this.loadError=this.error(error);
  }
  this.changed();
 }

 receive(data){
  this.data=data;
  this.week=data.week;
  if(!data.days.includes(this.activeDay))this.activeDay=data.days.includes(data.today)?data.today:data.days[0];
 }

 async answer(day,value){
  if(!this.data?.canRespond||this.pending||this.week!==this.data.week||!this.data.days.includes(day)||!PLANNING_STATUSES.includes(value))return;
  const week=this.data.week,scope=this.scope;
  const status=value===this.data.answers[day]?null:value;
  this.activeDay=day;
  this.pending=day;
  this.loadError='';
  this.changed();
  try{
   const data=await this.bridge.writePlanning({week,day,status});
   if(scope===this.scope&&this.week===week)this.receive(data);
  }catch(error){if(scope===this.scope)this.loadError=this.error(error);}
  finally{
   if(scope===this.scope){
    this.pending=null;
    this.changed();
    if(this.refreshAfterWrite){this.refreshAfterWrite=false;void this.refresh();}
   }
  }
 }

 selectDay(day){if(this.data?.days.includes(day)){this.activeDay=day;this.changed();}}

 content(shared,icon){
  const data=this.data;
  const title='<div class="page-heading"><div><h1>Planning</h1><p class="subtext">Soirées Tryhard · À partir de 21 h (Paris)</p></div></div>';
  const error=this.loadError?'<p class="error-text" role="alert">'+escape(this.loadError)+'</p>':'';
  if(!shared)return title+'<p class="notice">Connecte-toi au serveur de la team pour accéder au planning.</p>';
  if(!data)return title+(error?error+'<button class="btn ghost" data-action="planningRefresh">Réessayer</button>':'<p class="subtext" role="status">Chargement du planning…</p>');
  const header=`<div class="page-heading"><div><h1>Planning</h1><p class="subtext">Soirées Tryhard · À partir de 21 h (Paris)</p></div>
   <div class="planning-weeks" aria-label="Semaine" role="group">${data.weeks.map(week=>`<button class="btn ghost" type="button" data-action="planningWeek" data-week="${escape(week)}" aria-label="Semaine du ${weekLabel(week)}" aria-pressed="${week===data.week}" ${this.pending?'disabled':''}>${weekLabel(week)}</button>`).join('')}</div></div>`;
  if(!data.canView){
   const message=!data.linked?'Lie ton compte Discord pour accéder au planning Tryhard.':data.roleUnavailable?'Impossible de vérifier le rôle Tryhard pour le moment.':'Le planning est réservé au groupe Tryhard et au staff.';
   return header+`<p class="notice">${message}</p>${!data.linked?'<button class="btn gold" data-action="discordLink">Lier mon compte Discord</button>':data.roleUnavailable?'<button class="btn ghost" data-action="planningRefresh">Actualiser</button>':''}${error}`;
  }
  const counts=day=>Object.fromEntries(PLANNING_STATUSES.map(status=>[status,data.rows.filter(row=>row.answers[day]===status).length]));
  const totals=data.days.map(counts),maximum=Math.max(...totals.map(total=>total.available));
  const myChoices=(day,name)=>`<div class="planning-choices" role="group" aria-label="Ma disponibilité ${name}">
   ${PLANNING_STATUSES.map(status=>`<button type="button" class="planning-answer" data-action="planningAnswer" data-day="${escape(day)}" data-status="${status}" aria-pressed="${data.answers[day]===status}" aria-disabled="${!!this.pending||this.week!==data.week}" title="${labels[status]}">${labels[status]}</button>`).join('')}</div>`;
  const dayCards=data.days.map((day,index)=>{
   const name=dayLabel.format(asDate(day)),total=totals[index],best=maximum>0&&total.available===maximum;
   return `<article class="planning-day ${best?'planning-most':''}" data-dom-key="planning:${escape(day)}">
    <button class="planning-day-title" type="button" data-action="planningDay" data-day="${escape(day)}" aria-pressed="${this.activeDay===day}"><strong>${name}</strong><span>${shortDate.format(asDate(day))}</span>${icon('arrow')}</button>
    <div class="planning-stats">${PLANNING_STATUSES.map(status=>`<span data-status="${status}" aria-label="${total[status]} · ${labels[status]}" title="${labels[status]}">${total[status]}</span>`).join('')}</div>
    ${data.canRespond?myChoices(day,name):''}</article>`;
  }).join('');
  const day=this.activeDay;
  return header+`<div class="planning-summary"><p class="subtext">${data.rows.length} réponse${data.rows.length!==1?'s':''} sur la semaine</p>
   <div class="planning-legend">${PLANNING_STATUSES.map(status=>`<span data-status="${status}">${labels[status]}</span>`).join('')}</div></div>
   <div class="planning-grid">${dayCards}</div>${error}
   <section class="panel planning-detail" aria-label="Réponses par jour"><h2>${dayLabel.format(asDate(day))} ${shortDate.format(asDate(day))}</h2><div class="planning-detail-grid">
   ${PLANNING_STATUSES.map(status=>{const names=data.rows.filter(row=>row.answers[day]===status);return `<div><h3 data-status="${status}">${labels[status]} <span>${names.length}</span></h3>${names.length?'<ul>'+names.map(row=>'<li>'+escape(row.name)+'</li>').join('')+'</ul>':'<p class="subtext">Aucune réponse</p>'}</div>`;}).join('')}</div></section>`;
 }
}
