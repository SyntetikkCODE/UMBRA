function planningLink(argument){
 if(typeof argument!=='string'||!/^hexagone:\/\/planning\/?(?:\?week=\d{4}-\d{2}-\d{2})?$/.test(argument))return null;
 const week=new URL(argument).searchParams.get('week');
 if(week){
  const date=new Date(week+'T12:00:00Z');
  if(date.getUTCDay()!==1||date.toISOString().slice(0,10)!==week)return null;
 }
 return {week};
}

module.exports={planningLink};
