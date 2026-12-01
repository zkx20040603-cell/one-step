'use strict';
const KEY='one-step-tasks-v1';
const $=id=>document.getElementById(id);
const localDate=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function weekBounds(now){const start=new Date(now.getFullYear(),now.getMonth(),now.getDate());start.setDate(start.getDate()-(start.getDay()+6)%7);const end=new Date(start);end.setDate(end.getDate()+6);return [localDate(start),localDate(end)];}
function inView(t,view,today,bounds){return view==='all'||(view==='today'?t.date===today:t.date>=bounds[0]&&t.date<=bounds[1]);}
let tasks=[],view='today',editing=null,storageReady=false;
let query='',categoryFilter='',stateFilter='',pendingImport=null;
let climbCount=null,climbTimer=null;
const simulation=new URLSearchParams(location.search).get('sim');
let simulateReadError=simulation==='error';
let simulateSaveError=simulation==='save-error';
const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(new Date(s+'T12:00:00').getTime())&&localDate(new Date(s+'T12:00:00'))===s;
const validTime=s=>s===undefined||s===''||(typeof s==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(s));
function validTask(t){return t&&typeof t.id==='string'&&typeof t.title==='string'&&t.title.trim().length>0&&t.title.length<=120&&validDate(t.date)&&validTime(t.dueTime)&&['공부','생활','건강','기타'].includes(t.category)&&typeof t.done==='boolean'&&(t.difficulty===undefined||['easy','normal','hard'].includes(t.difficulty));}
function notice(message){$('status').textContent=message;}
function commit(next,message){
  try{if(!storageReady||simulateSaveError)throw Error('Storage unavailable');localStorage.setItem(KEY,JSON.stringify(next));}
  catch(e){$('storage-error').textContent='저장하지 못했습니다. 입력과 기존 기록은 유지됩니다. 저장 설정을 확인한 뒤 다시 시도해 주세요.';$('retry').hidden=false;return false;}
  const completed=next.filter(t=>t.done&&tasks.some(old=>old.id===t.id&&!old.done));
  tasks=next;$('storage-error').textContent='';$('retry').hidden=true;render();notice(message);
  if(completed.length===1&&!$('editor').open&&!$('import-dialog').open)showJourney(completed[0]);
  document.dispatchEvent(new CustomEvent('tasks-updated',{detail:{tasks:next,completed:completed.length>0}}));return true;
}
function row(t){const el=document.createElement('div');el.className='task'+(t.done?' done':'');const check=document.createElement('input');check.type='checkbox';check.checked=t.done;check.setAttribute('aria-label',t.title+' 완료');check.addEventListener('change',()=>{if(!commit(tasks.map(x=>x.id===t.id?{...x,done:check.checked}:x),'완료 상태가 변경되었습니다.'))check.checked=t.done;});const content=document.createElement('div');content.className='task-content';const title=document.createElement('span');title.className='task-title';title.textContent=t.title;const meta=document.createElement('div');meta.className='metadata';meta.textContent=t.category+' · '+t.date+(t.dueTime?' '+t.dueTime:'')+' · '+difficultyLabel(t.difficulty);content.append(title,meta);const actions=document.createElement('div');actions.className='task-actions';for(const [label,handler] of [['수정',()=>openEditor(t)],['삭제',()=>{if(confirm('이 할 일을 삭제할까요?'))commit(tasks.filter(x=>x.id!==t.id),'할 일이 삭제되었습니다.');}]]){const b=document.createElement('button');b.textContent=label;b.setAttribute('aria-label',t.title+' '+label);b.onclick=handler;actions.append(b);}el.append(check,content,actions);return el;}
function matchesFilters(t){return (!query||t.title.toLocaleLowerCase().includes(query))&&(!categoryFilter||t.category===categoryFilter)&&(!stateFilter||(stateFilter==='done'?t.done:!t.done));}
function renderTodayTrail(today) {
  const planned = tasks.filter(task => task.date === today);
  const remaining = planned.filter(task => !task.done);
  remaining.sort((a,b) => (a.dueTime || '24:00').localeCompare(b.dueTime || '24:00'));
  const next = remaining[0];
  const completed = planned.length - remaining.length;
  $('trail-next').textContent = next ? next.title : planned.length ? '오늘 계획한 일을 모두 마쳤어요.' : '오늘 해낼 일 하나를 정해 볼까요?';
  const progress = planned.length ? '오늘 ' + planned.length + '개 중 ' + completed + '개 완료' : '';
  $('trail-summary').textContent = next ? [next.dueTime, next.category, progress].filter(Boolean).join(' · ') : progress;
  const action = $('trail-action');
  action.textContent = next ? '할 일 열기' : '할 일 추가';
  action.disabled = false;
  action.onclick = () => openEditor(next);
}
function render(){renderClimber();const today=localDate(new Date()),bounds=weekBounds(new Date());renderTodayTrail(today);const periodTasks=tasks.filter(t=>inView(t,view,today,bounds));const selected=periodTasks.filter(matchesFilters).sort((a,b)=>a.date.localeCompare(b.date));const done=selected.filter(t=>t.done).length,percent=selected.length?Math.round(done/selected.length*100):0;$('percent').textContent=percent;$('progress').value=percent;$('counts').textContent=`검색·필터 결과 ${selected.length}개 중 ${done}개 완료`;$('filter-count').textContent=`선택 기간 ${periodTasks.length}개 · 표시 ${selected.length}개`;$('date-label').textContent=new Intl.DateTimeFormat('ko-KR',{month:'long',day:'numeric',weekday:'long'}).format(new Date());notice(`${view==='today'?'오늘':view==='week'?'이번 주':'전체'} 할 일 ${selected.length}개, ${done}개 완료`);$('range').textContent=view==='today'?today:view==='week'?`${bounds[0]} — ${bounds[1]} · 월요일부터 일요일까지`:'모든 날짜의 할 일';const list=$('task-list');list.replaceChildren();list.setAttribute('aria-busy','false');if(!selected.length){const empty=document.createElement('div');empty.className='empty';empty.textContent=(query||categoryFilter||stateFilter)?'조건에 맞는 할 일이 없습니다.\n필터를 바꾸거나 초기화해 보세요.':'예정된 할 일이 없습니다.\n작은 한 걸음을 추가해 보세요.';list.append(empty);}const groups=[['해야 할 일',selected.filter(t=>!t.done)],['완료한 일',selected.filter(t=>t.done)]];for(const [name,items] of groups){if(!items.length)continue;const h=document.createElement('h3');h.className='group-heading';h.textContent=`${name} · ${items.length}`;list.append(h,...items.map(row));}if(view!=='all'){const overdue=tasks.filter(t=>!t.done&&t.date<today&&!periodTasks.includes(t)&&matchesFilters(t)).sort((a,b)=>a.date.localeCompare(b.date));if(overdue.length){const h=document.createElement('h3');h.className='group-heading';h.textContent='이전 날짜의 미완료 · '+overdue.length;list.append(h,...overdue.map(row));}}}
function openEditor(t){editing=t?t.id:null;$('dialog-title').textContent=t?'한 걸음 수정하기':'새로운 한 걸음';$('title').value=t?t.title:'';$('due').value=t?t.date:localDate(new Date());$('due-time').value=t?(t.dueTime||''):'';$('category').value=t?t.category:'공부';$('difficulty').value=t?(t.difficulty||'normal'):'normal';$('form-error').textContent='';for(const id of ['title','due','due-time']){$(id+'-error').textContent='';$(id).removeAttribute('aria-invalid');}$('editor').showModal();$('title').focus();}
$('new-task').onclick=()=>openEditor();$('close').onclick=()=>$('editor').close();document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;document.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render();});
$('task-form').addEventListener('submit',e=>{
  e.preventDefault();
  const title=$('title').value.trim(),date=$('due').value,dueTime=$('due-time').value;
  let first=null;
  for(const [id,message] of [
    ['title',!title?'할 일을 입력해 주세요.':title.length>120?`할 일은 1~120자로 입력하세요. 지금 ${title.length}자입니다.`:''],
    ['due',!validDate(date)?'올바른 예정일을 선택해 주세요.':''],
    ['due-time',!validTime(dueTime)?'올바른 마감 시간을 입력해 주세요.':'']
  ]){
    $(id+'-error').textContent=message;
    if(message){$(id).setAttribute('aria-invalid','true');first=first||id;}
    else $(id).removeAttribute('aria-invalid');
  }
  if(first){$(first).focus();return;}
  const task={id:editing||crypto.randomUUID(),title,date,dueTime,category:$('category').value,difficulty:$('difficulty').value,done:editing?tasks.find(t=>t.id===editing).done:false};
  if(commit(editing?tasks.map(t=>t.id===editing?task:t):[...tasks,task],'할 일이 저장되었습니다.'))$('editor').close();
  else $('form-error').textContent='저장하지 못했습니다. 브라우저 저장 공간 또는 설정 때문에 저장할 수 없습니다. 입력값은 유지됩니다. 창을 닫고 다시 시도를 누른 뒤 저장해 주세요.';
});
function loadTasks(){
  storageReady=false;$('new-task').disabled=true;$('trail-action').disabled=true;$('trail-next').textContent='할 일을 불러오는 중이에요.';$('trail-summary').textContent='';
  $('task-list').setAttribute('aria-busy','true');$('task-list').textContent='할 일을 불러오는 중입니다…';
  notice('할 일을 불러오는 중입니다.');
  const finish=()=>{
    try{
      if(simulateReadError)throw Error('Simulated read failure');
      const saved=localStorage.getItem(KEY);
      let parsed=[];
      if(saved!==null){parsed=JSON.parse(saved);if(!Array.isArray(parsed)||!parsed.every(validTask)||new Set(parsed.map(t=>t.id)).size!==parsed.length)throw Error('Invalid data');}
      tasks=parsed;storageReady=true;$('new-task').disabled=false;$('storage-error').textContent='';$('retry').hidden=true;render();
    }catch(e){
      $('task-list').setAttribute('aria-busy','false');$('task-list').textContent='할 일 목록을 표시할 수 없습니다.';$('trail-next').textContent='오늘의 계획을 불러오지 못했어요.';
      $('storage-error').textContent='저장된 기록을 읽지 못했습니다. 브라우저의 저장 권한이 없거나 기록 형식이 손상되었을 수 있습니다. 브라우저 설정을 확인한 후 다시 시도를 눌러 주세요. 기존 기록은 덮어쓰지 않습니다.';
      $('retry').hidden=false;notice('');
    }
  };
  if(simulation==='slow')setTimeout(finish,3000);else finish();
}
$('retry').onclick=()=>{simulateReadError=false;simulateSaveError=false;loadTasks();};
// Failed reads must not be disguised as an empty task list by period controls.
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{
  if(!storageReady)return;
  view=b.dataset.view;document.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));render();
});
loadTasks();
window.addEventListener('focus',()=>{if(storageReady)render();});

// Search and filters apply to the selected period; overdue tasks remain separate.
for(const [id,set] of [['search',v=>query=v.trim().toLocaleLowerCase()],['filter-category',v=>categoryFilter=v],['filter-state',v=>stateFilter=v]]){
  $(id).addEventListener(id==='search'?'input':'change',e=>{set(e.target.value);if(storageReady)render();});
}
$('reset-filters').onclick=()=>{query=categoryFilter=stateFilter='';for(const id of ['search','filter-category','filter-state'])$(id).value='';if(storageReady)render();};
$('export-tasks').onclick=()=>{
  if(!storageReady){$('backup-status').textContent='기록을 먼저 불러온 후 백업해 주세요.';return;}
  const payload={app:'one-step',version:1,exportedAt:new Date().toISOString(),tasks};
  const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=`one-step-backup-${localDate(new Date())}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  $('backup-status').textContent=`${tasks.length}개 기록의 백업 다운로드를 요청했습니다. 다운로드 폴더를 확인해 주세요.`;
};
function prepareImport(value,current){
  if(!value||value.app!=='one-step'||value.version!==1||!Array.isArray(value.tasks)||value.tasks.length>10000||!value.tasks.every(validTask)||new Set(value.tasks.map(t=>t.id)).size!==value.tasks.length)throw Error('Invalid backup');
  const byId=new Map(current.map(t=>[t.id,t]));
  const added=[],conflicts=[];let same=0;
  for(const raw of value.tasks){
    const t={id:raw.id,title:raw.title,date:raw.date,dueTime:raw.dueTime||'',category:raw.category,difficulty:raw.difficulty||'normal',done:raw.done};
    const old=byId.get(t.id);
    if(!old)added.push(t);
    else if(['title','date','category','done'].every(k=>old[k]===t[k])&&(old.difficulty||'normal')===t.difficulty&&(old.dueTime||'')===t.dueTime)same++;
    else conflicts.push(t);
  }
  return {added,conflicts,same};
}
$('import-file').addEventListener('change',async e=>{
 const file=e.target.files[0];e.target.value='';pendingImport=null;if(!file)return;
 try{
  if(!storageReady)throw Error('Storage unavailable');
  if(file.size>5*1024*1024)throw Error('File too large');
  const value=JSON.parse(await file.text());const plan=prepareImport(value,tasks);pendingImport=value;
  $('import-summary').textContent=`추가 ${plan.added.length}개 · 동일 ${plan.same}개 · 충돌 ${plan.conflicts.length}개 (현재 기록 유지)`;
  $('confirm-import').disabled=plan.added.length===0;$('import-dialog').showModal();
 }catch(err){$('backup-status').textContent='가져오지 못했습니다. ONE STEP에서 내려받은 올바른 JSON 백업인지 확인해 주세요. 최대 5MB, 10,000개까지 지원합니다. 현재 기록은 변경하지 않았습니다.';}
});
$('cancel-import').onclick=()=>{pendingImport=null;$('import-dialog').close();};
$('import-dialog').addEventListener('cancel',()=>pendingImport=null);
$('confirm-import').onclick=()=>{
 if(!pendingImport)return;
 try{const plan=prepareImport(pendingImport,tasks);if(commit([...tasks,...plan.added],`${plan.added.length}개 기록을 가져왔습니다.`)){
  $('backup-status').textContent=`${plan.added.length}개 추가 완료. 동일 ${plan.same}개, 충돌 ${plan.conflicts.length}개는 추가하지 않았습니다.`;pendingImport=null;$('import-dialog').close();
 }else $('backup-status').textContent='저장하지 못했습니다. 현재 기록은 유지됩니다. 저장 설정을 확인한 뒤 다시 시도해 주세요.';
 }catch(err){$('backup-status').textContent='백업을 처리하지 못했습니다. 현재 기록은 유지됩니다.';}
};
// Reload other-tab changes instead of silently leaving a stale view.
window.addEventListener('storage',e=>{if(e.key===KEY){if($('editor').open||$('import-dialog').open){storageReady=false;$('new-task').disabled=true;$('trail-action').disabled=true;$('trail-next').textContent='할 일을 불러오는 중이에요.';$('trail-summary').textContent='';$('storage-error').textContent='다른 탭에서 기록이 바뀌었습니다. 입력 내용을 확인하고 창을 닫은 뒤 다시 시도를 눌러 주세요.';$('retry').hidden=false;}else loadTasks();}});

function climbPosition(total){const step=total===0?0:((total-1)%8)+1;return {step,stage:total===0?1:Math.floor((total-1)/8)+1,x:32+step*24,y:243-step*20};}
function renderClimber(){
 const total=tasks.filter(t=>t.done).length;
 const pos=climbPosition(total),old=climbCount===null?null:climbPosition(climbCount);
 const actor=$('climber'),spark=$('climb-spark');
 const changed=climbCount!==null&&total!==climbCount;
 const up=changed&&total>climbCount;
 // A new mountain starts a new trail; avoid animating backwards across the scene.
 actor.classList.toggle('new-mountain',old!==null&&old.stage!==pos.stage);
 actor.style.transform=`translate(${pos.x}px, ${pos.y}px)`;
 spark.style.transform=`translate(${pos.x}px, ${pos.y-55}px)`;
 clearTimeout(climbTimer);actor.classList.remove('is-climbing');spark.classList.remove('celebrate');
 if(up){void actor.getBoundingClientRect();actor.classList.add('is-climbing');spark.classList.add('celebrate');climbTimer=setTimeout(()=>{actor.classList.remove('is-climbing');spark.classList.remove('celebrate');},900);}
 $('mountain-stage').textContent=`${pos.stage}번째 산 · ${pos.step}/8`;
 $('climb-total').textContent=total;
 $('climb-art-title').textContent=`전체 완료 ${total}개, ${pos.stage}번째 산의 ${pos.step}번째 계단`;
 $('climb-message').textContent=up?(pos.step===8?'정상에 도착했어요! 다음 한 걸음은 새로운 산으로.':'한 걸음 더 올라갔어요. 잘하고 있어요!'):changed?'완료 기록에 맞춰 위치를 조정했어요.':total?'지금까지 쌓은 한 걸음, 계속 이어가요.':'작은 할 일 하나로 등산을 시작해 보세요.';
 const marks=$('step-markers');marks.replaceChildren();
 for(let i=0;i<=8;i++){const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');dot.setAttribute('cx',32+i*24);dot.setAttribute('cy',243-i*20);dot.setAttribute('r',i===pos.step?'4':'3');dot.setAttribute('fill',i<=pos.step?'#42664c':'#b6c5ae');marks.append(dot);}
 climbCount=total;
}

function difficultyLabel(value){return ({easy:'쉬움',normal:'보통',hard:'어려움'})[value||'normal']||'보통';}
let journeyTimer=null,journeyReturnFocus=null;
function removeJourneyFrame(){
 const modal=$('journey');
 modal.querySelector('.journey-film')?.remove();
 delete modal.dataset.film;
}
function closeJourney(){removeJourneyFrame();document.dispatchEvent(new CustomEvent('journey-close'));clearTimeout(journeyTimer);$('journey').close();$('journey').className='journey';if(journeyReturnFocus&&journeyReturnFocus.isConnected)journeyReturnFocus.focus();else $('new-task').focus();}
function showJourney(task){
 clearTimeout(journeyTimer);
 journeyReturnFocus=document.activeElement;
 const modal=$('journey'),mode=task?(task.scene||task.difficulty||'normal'):'intro';
 modal.className='journey';
 const texts={portrait:['나의 속도로, 나의 정상으로','나의 한 걸음을 함께하는 등산가','장비를 챙기고, 오늘의 길을 준비해요.'],summit:['잠시, 나의 정상에서','지나온 한 걸음들이 여기까지 데려왔어요.','다음 목표를 정하기 전에, 잠시 숨을 고르세요.'],setback:['잠시 멈춰도 괜찮아요','오늘의 계획은 아직 끝나지 않았어요.','안전하게 쉬고, 다시 시작할 시간을 정해 보세요.'],easy:['가벼운 한 걸음','가벼운 발걸음으로, 완만한 산길을.','작은 실천도 분명한 전진이에요.'],normal:['단단한 한 걸음','산길을 따라, 단단한 한 걸음.','차근차근 쌓은 노력이 나를 올려 줍니다.'],hard:['도전의 한 걸음','잠시 멈춰도, 다시 올라갈 수 있어요.','어려운 일을 해낸 당신, 정말 수고했어요.'],intro:['山高万仞，只登一步','높은 산도 한 걸음부터.','오늘의 목표를 정하고, 나만의 속도로 한 걸음씩.']};
 $('journey-heading').textContent=texts[mode][0];$('journey-line').textContent=texts[mode][1];$('journey-detail').textContent=task&&task.feedbackMessage?task.feedbackMessage:texts[mode][2];$('replan-overdue').hidden=true;
 $('journey-kicker').textContent=task?(task.preview?'SCENE PREVIEW':mode==='setback'?'PAUSE AND REPLAN':mode==='summit'?'A MILESTONE REACHED':'ONE TASK COMPLETED'):'EVERY SUMMIT BEGINS WITH A STEP';
 $('journey-counter').textContent=mode==='portrait'?'시연 · 인물과 풍경 보기':task?`${task.preview?'시연 · ':''}${task.scene?'':difficultyLabel(mode)+' · '}${task.title}`:'YOUR JOURNEY STARTS HERE';
 $('finish-journey').textContent=mode==='summit'?'계획으로 돌아가기':mode==='setback'?'잠시 닫기':task?'다음 한 걸음으로':'나의 하루 시작하기';
 const scenes={easy:'walk',normal:'walk',hard:'climb',summit:'rest',setback:'setback'};
 const scene=scenes[mode];
 removeJourneyFrame();
 if(scene){
  const frame=document.createElement('iframe');
  frame.className='journey-film';
  frame.title='등산 여정 일러스트';
  frame.tabIndex=-1;
  frame.inert=true;
  frame.setAttribute('aria-hidden','true');
  const query=new URLSearchParams({feedback:'1',difficulty:mode,weather:document.body.dataset.weather,light:document.body.dataset.light});
  frame.src='illustrated-cinematic/index.html?'+query+'#'+scene;
  modal.dataset.film=scene;
  modal.querySelector('.journey-canvas').prepend(frame);
 }
 if(!modal.open)modal.showModal();
 $('skip-journey').focus();
 void modal.getBoundingClientRect();modal.classList.add(`journey-${mode}`,'playing');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 // Reduced motion presents a still scene until the user continues.
 if(mode==='intro'&&!reduced)journeyTimer=setTimeout(closeJourney,10500);
}
// Start the reading interval once the actual finish illustration is on screen.
window.addEventListener('message',event=>{
 const modal=$('journey'),frame=modal.querySelector('.journey-film');
 if(!modal.open||!frame||event.source!==frame.contentWindow||event.data?.type!=='one-step-end-art'||event.data.scene!==modal.dataset.film)return;
 if(['walk','climb'].includes(modal.dataset.film)&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  clearTimeout(journeyTimer);
  journeyTimer=setTimeout(closeJourney,3500);
 }
});
new MutationObserver(()=>{
 const frame=$('journey').querySelector('.journey-film');
 frame?.contentWindow?.postMessage({type:'one-step-sky',weather:document.body.dataset.weather,light:document.body.dataset.light},'*');
}).observe(document.body,{attributes:true,attributeFilter:['data-light','data-weather']});
$('skip-journey').onclick=closeJourney;$('finish-journey').onclick=closeJourney;
$('journey').addEventListener('cancel',e=>{e.preventDefault();closeJourney();});
$('replay-intro').onclick=()=>showJourney(null);
// A background tab should start the opening when the visitor can see it.
let openingPending = true;
function playOpeningWhenVisible(){
 if(!openingPending || document.hidden)return;
 openingPending = false;
 const activeDialog = document.querySelector('dialog[open]');
 if(!activeDialog || activeDialog.classList.contains('journey-intro'))showJourney(null);
}
document.addEventListener('visibilitychange',playOpeningWhenVisible);
window.addEventListener('pageshow',event=>{
 if(event.persisted)openingPending = true;
 playOpeningWhenVisible();
});
playOpeningWhenVisible();

document.querySelectorAll('[data-motion-preview]').forEach(button=>button.onclick=()=>showJourney({title:'여정 미리보기',difficulty:button.dataset.motionPreview,preview:true}));

const weeklySayings = [
  ['유지경성', '有志竟成', '뜻을 세웠다면 오늘 할 수 있는 한 가지부터 시작해 보세요.'],
  ['적토성산', '積土成山', '흙이 쌓여 산이 되듯, 오늘 해낸 작은 일도 차곡차곡 쌓여요.'],
  ['초지일관', '初志一貫', '마음이 흔들리는 날에는 처음 시작한 이유를 떠올려 보세요.'],
  ['우공이산', '愚公移山', '큰 산도 조금씩 옮길 수 있어요. 오늘은 눈앞의 한 걸음이면 돼요.'],
  ['일취월장', '日就月將', '어제보다 조금 쉬워진 일이 있나요? 그만큼 자란 거예요.'],
  ['마부작침', '磨斧作針', '도끼를 갈아 바늘을 만들듯, 작은 연습을 꾸준히 이어 가요.'],
  ['대기만성', '大器晩成', '큰 그릇을 만드는 데는 시간이 걸려요. 내 속도로 가도 괜찮아요.'],
  ['절차탁마', '切磋琢磨', '옥을 다듬듯, 이번 주에는 한 가지를 골라 차근차근 익혀 보세요.']
];

function sayingForWeek(date) {
  // Project local calendar dates onto UTC so daylight saving never shortens a week.
  const localDay = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const firstMonday = Date.UTC(2026, 10, 30);
  const week = Math.floor((localDay - firstMonday) / (7 * 86400000));
  return weeklySayings[((week % weeklySayings.length) + weeklySayings.length) % weeklySayings.length];
}
function renderWeeklySaying(date) {
  const term = document.getElementById('weekly-term');
  if (!term) return;
  const [word, hanja, message] = sayingForWeek(date);
  term.textContent = word;
  document.getElementById('weekly-hanja').textContent = hanja;
  document.getElementById('weekly-message').textContent = message;
}

// Refresh the selected day even when a tab remains open across midnight.
let renderedDay=localDate(new Date());
renderWeeklySaying(new Date());
function refreshDay(){
 const now=new Date(), day=localDate(now);
 if(day===renderedDay)return;
 renderedDay=day;
 renderWeeklySaying(now);
 if(storageReady)render();
}
setInterval(refreshDay,30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDay();});
