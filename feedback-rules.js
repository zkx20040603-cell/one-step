'use strict';
const FeedbackRules=(()=>{
 const localDate=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
 function week(now){const start=new Date(now.getFullYear(),now.getMonth(),now.getDate());start.setDate(start.getDate()-(start.getDay()+6)%7);const end=new Date(start);end.setDate(end.getDate()+6);return [localDate(start),localDate(end)];}
 function deadline(t){return new Date(t.date+'T'+(t.dueTime?t.dueTime+':00':'23:59:59.999')).getTime();}
 function overdueKey(t){return `overdue:${t.id}:${t.date}${t.dueTime?'T'+t.dueTime:''}`;}
 function candidates(tasks,now,completed,seen){
  const out=[],done=tasks.filter(t=>t.done).length,[start,end]=week(now),planned=tasks.filter(t=>t.date>=start&&t.date<=end);
  if(completed&&done>=10){const step=Math.floor(done/10)*10,key='count:'+step;if(!seen[key])out.push({key,scene:'summit',title:`누적 ${step}개 완료`,message:`지금까지 ${done}개의 할 일을 끝냈어요. 잠시 쉬며 걸어온 길을 바라보세요.`});}
  if(completed&&planned.length&&planned.every(t=>t.done)){const key='week:'+start;if(!seen[key])out.push({key,scene:'summit',title:'이번 주 계획 완료',message:`이번 주에 계획한 ${planned.length}개의 할 일을 모두 끝냈어요. 나만의 정상에 도착했어요.`});}
  const overdue=tasks.filter(t=>!t.done&&deadline(t)<=now.getTime());
  const fresh=overdue.filter(t=>!seen[overdueKey(t)]);
  if(fresh.length)out.push({key:overdueKey(fresh[0]),keys:fresh.map(t=>overdueKey(t)),scene:'setback',title:'예정일이 지난 한 걸음',message:`아직 마치지 못한 할 일이 ${fresh.length}개 있어요. 멈춤은 끝이 아니에요. 날짜를 다시 정하고 이어가요.`,taskId:fresh[0].id});
  return out;
 }
 return {candidates,week,deadline,overdueKey};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=FeedbackRules;
