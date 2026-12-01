'use strict';
const $ = selector => document.querySelector(selector);
const stage = $('#stage');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const scenes={setback:{duration:7720,kicker:'PAUSE AND REPLAN',title:'잠시 멈춰도<br>괜찮아요.',line:'安全绳接住了你。歇一下，再安排下一步。'},intro:{duration:8500,kicker:'EVERY SUMMIT BEGINS WITH A STEP',title:'높은 산도<br>한 걸음부터.',line:'从山谷的小路出发。'},walk:{duration:6800,kicker:'ONE TASK · ONE STEP',title:'작은 실천도<br>분명한 전진.',line:'简单的任务，也值得迈出认真一步。'},climb:{duration:10200,kicker:'A LITTLE COURAGE, A LITTLE HIGHER',title:'천천히,<br>단단하게.',line:'找好支点，再把重心向上移动。'},rest:{duration:20000,kicker:'PAUSE AT YOUR OWN SUMMIT',title:'나의 정상에서<br>잠시 쉬어 가요.',line:'走完这一程，坐下来喝口热茶。'}};

const feedback = document.documentElement.classList.contains('task-feedback');
if (feedback && new URLSearchParams(location.search).get('difficulty') === 'normal') scenes.walk.duration = 8200;
let notified = false;
let mode, elapsed = 0, last = 0, paused = reduced;
const phases = {
  setback: '寻找落脚点', intro: '收紧背带 · 望向山峰', walk: '踩稳前脚 · 沿山径上坡',
  climb: '脚蹬岩台 · 伸手找点', rest: '放下背包 · 在岩台上歇一会儿'
};
const motionLayer = $('#mountain-motion');
const actorAtlas = new Image();
actorAtlas.onload = () => mountainMotion.init(actorAtlas);
actorAtlas.src = 'assets/climber-cinematic.png';

function choose(next) {
  mode = next;
  notified = false;
  elapsed = last = 0;
  stage.dataset.mode = mode;
  stage.classList.remove('show-setback-art');
  motionLayer.style.visibility = 'hidden';
  if (mode === 'setback') $('#scenic-motion').style.visibility = 'hidden';
  $('#kicker').textContent = scenes[mode].kicker;
  $('#title').innerHTML = scenes[mode].title;
  $('#line').textContent = scenes[mode].line;
  $('#phase').textContent = phases[mode];
  document.querySelectorAll('nav [data-mode]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  });
}
function tick(now) {
  const delta = last ? Math.min(now - last, 100) : 0;
  last = now;
  const progress = feedback && reduced ? 1 : Math.min(elapsed / scenes[mode].duration, 1);
  const setback = mode === 'setback';
  const action = mode === 'walk' || mode === 'climb' || setback;
  // Hold the last planted pose as the illustrated completion shot dissolves in.
  const dissolveMs = 720;
  const actionMs = scenes[mode].duration - dissolveMs;
  const actionProgress = Math.min(elapsed / actionMs, 1);
  const plateReady = scenicShot.draw(mode, action ? 1 : progress, elapsed / 1000);
  const wantsActor = action && (progress < 1 || (setback && !plateReady));
  const actorReady = wantsActor && mountainMotion.draw(mode, actionProgress);

  if (setback) {
    $('#scenic-motion').style.visibility = 'hidden';
    stage.classList.toggle('show-setback-art', (progress === 1 || elapsed >= actionMs) && plateReady);
  }
  const fade = Math.max(0, Math.min((elapsed - actionMs) / dissolveMs, 1));
  motionLayer.style.visibility = actorReady ? 'visible' : 'hidden';
  motionLayer.style.opacity = String(plateReady ? 1 - fade : 1);
  const note = $('#note');
  if (wantsActor && !actorReady) {
    note.textContent = mountainMotion.failed(mode) || (actorAtlas.complete && !actorAtlas.naturalWidth)
      ? '人物动画加载失败，请刷新后重试。' : '正在载入人物动画…';
  }
  if (setback && actorReady) {
    note.textContent = '';
    $('#phase').textContent = actionProgress < .18 ? phases.setback : actionProgress < .44 ? '脚下打滑' : actionProgress < .68 ? '安全绳拉紧 · 接住身体' : '稳住身体 · 可以重新安排任务';
  }
  if (!paused && (wantsActor ? actorReady : plateReady)) elapsed += delta;
  if(feedback && progress===1 && plateReady && !notified){
    parent.postMessage({type:'one-step-end-art',scene:mode},'*');
    notified=true;
  }
  if (demo && !paused && elapsed >= scenes[mode].duration + 400) {
    const next = order[order.indexOf(mode) + 1];
    if (next) choose(next);
    else setDemo(false);
  }
  $('#bar').style.width = (progress * 100) + '%';
  requestAnimationFrame(tick);
}
const order = ['intro','walk','climb','rest','setback'];
let demo = false;
function setDemo(value) {
  demo = value;
  $('#demo').textContent = value ? '结束连播' : '完整演示';
  $('#demo').setAttribute('aria-pressed', String(value));
}
function setPaused(value) {
  paused = value;
  $('#pause').textContent = value ? '继续播放' : '暂停动画';
  $('#pause').setAttribute('aria-pressed', String(value));
}
$('#demo').onclick = () => {
  setDemo(!demo);
  if (demo) { setPaused(false); choose(order[0]); }
};
document.querySelectorAll('nav [data-mode]').forEach(button => button.onclick = () => {
  setDemo(false);
  choose(button.dataset.mode);
});
$('#replay').onclick = () => { choose(mode); setPaused(false); };
$('#pause').onclick = () => setPaused(!paused);
function openLinkedScene() {
  const name = location.hash.slice(1);
  setDemo(false);
  choose(Object.hasOwn(scenes, name) ? name : 'intro');
}
setPaused(reduced);
openLinkedScene();
window.addEventListener('hashchange',openLinkedScene);
requestAnimationFrame(tick);
