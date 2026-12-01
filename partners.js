
'use strict';
(()=>{
 const ns='http://www.w3.org/2000/svg',uri='assets/female-adventure-motion.png';
 let width=1536,height=1024,frame=2,raf=0;

 function figure(target,small){
  if(!target)return;
  const group=document.createElementNS(ns,'g');group.classList.add('partner-figure');
  const size=small?57:170,x=small?-25:-62,y=small?-55:-155,id=small?'small-pose-clip':'large-pose-clip';
  group.dataset.size=size;group.dataset.x=x;group.dataset.y=y;
  const defs=document.createElementNS(ns,'defs'),clip=document.createElementNS(ns,'clipPath'),rect=document.createElementNS(ns,'rect');
  clip.setAttribute('id',id);clip.setAttribute('clipPathUnits','userSpaceOnUse');
  for(const [k,v] of Object.entries({x,y,width:size,height:size}))rect.setAttribute(k,v);
  clip.append(rect);defs.append(clip);group.append(defs);
  const window=document.createElementNS(ns,'g');window.setAttribute('clip-path',`url(#${id})`);
  const image=document.createElementNS(ns,'image');image.setAttribute('href',uri);image.setAttribute('preserveAspectRatio','none');window.append(image);group.append(window);target.replaceChildren(group);
 }
 figure(document.querySelector('#climber .climber-body'),true);
 function pose(index){
  frame=index;const w=width/3,h=height/2;
  document.querySelectorAll('.partner-figure').forEach(group=>{
   const size=Number(group.dataset.size),x=Number(group.dataset.x),y=Number(group.dataset.y),s=Math.min(size/w,size/h),image=group.querySelector('image');
   image.setAttribute('width',width*s);image.setAttribute('height',height*s);
   image.setAttribute('x',x+(size-w*s)/2-(index%3)*w*s);
   image.setAttribute('y',y+(size-h*s)/2-Math.floor(index/3)*h*s);
  });
  document.body.dataset.partner='female';document.getElementById('journey').dataset.pose=String(index);
 }
 const bitmap=new Image();bitmap.onload=()=>{width=bitmap.naturalWidth;height=bitmap.naturalHeight;pose(frame);};bitmap.onerror=()=>{document.getElementById('status').textContent='동작 이미지를 불러오지 못했어요. 새로고침해 주세요.';};bitmap.src=uri;pose(frame);
})();
