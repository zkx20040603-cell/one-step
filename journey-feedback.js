'use strict';
(()=>{
 const key='one-step-feedback-v1',queue=[],pending=new Set();let seen={},active=null;
 try{seen=JSON.parse(localStorage.getItem(key)||'{}');if(!seen||typeof seen!=='object'||Array.isArray(seen))seen={};}catch(e){seen={};}
 function save(){try{localStorage.setItem(key,JSON.stringify(seen));}catch(e){/* In-memory deduplication still applies during this visit. */}}
 function tasksNow(){try{const value=JSON.parse(localStorage.getItem('one-step-tasks-v1')||'[]');return Array.isArray(value)?value:[];}catch(e){return [];}}
 function next(){
  if(active||!queue.length||document.querySelector('dialog[open]'))return;
  const item=queue.shift();pending.delete(item.key);active=item;
  for(const k of item.keys||[item.key])seen[k]=new Date().toISOString();save();
  showJourney({scene:item.scene,title:item.title,feedbackMessage:item.message});
  const button=document.getElementById('replan-overdue');button.hidden=!item.taskId;
 }
 function collect(tasks,completed){
  const now=new Date();for(const item of FeedbackRules.candidates(tasks,now,completed,seen))if(!pending.has(item.key)){pending.add(item.key);queue.push(item);}
  // Combine simultaneous count/weekly success into one scenic pause.
  if(queue.length>1&&queue[0].scene==='summit'&&queue[1].scene==='summit'){
   const second=queue.splice(1,1)[0];queue[0].message+=' '+second.message;queue[0].keys=[queue[0].key,second.key];pending.delete(second.key);
  }
  next();
 }
 document.addEventListener('tasks-updated',event=>collect(event.detail.tasks,event.detail.completed));
 document.addEventListener('journey-close',()=>{active=null;document.getElementById('replan-overdue').hidden=true;setTimeout(next,150);});
 document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',()=>setTimeout(next,150)));
 document.getElementById('replan-overdue').onclick=()=>{const id=active&&active.taskId;closeJourney();const task=tasksNow().find(t=>t.id===id);if(task)openEditor(task);};
 document.querySelectorAll('[data-feedback-preview]').forEach(button=>button.onclick=()=>{
  const summit=button.dataset.feedbackPreview==='summit';showJourney({scene:summit?'summit':'setback',title:summit?'단계 완료 장면':'기한 경과 장면',preview:true,feedbackMessage:summit?'한 단계를 끝내고, 잠시 먼 산을 바라보세요.':'잠시 미끄러져도 안전줄이 잡아 줘요. 다시 계획하고 이어갈 수 있어요.'});
 });
 setInterval(()=>{if(!document.hidden)collect(tasksNow(),false);},60000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)collect(tasksNow(),false);});
 setTimeout(()=>collect(tasksNow(),false),1000);
})();
