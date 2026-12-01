
'use strict';
(()=>{
 if(document.documentElement.classList.contains('task-feedback')){
  const apply=({weather,light})=>{
   if(['clear','cloudy','rain','snow'].includes(weather)&&['day','night'].includes(light)){
    document.body.dataset.weather=weather;
    document.body.dataset.light=light;
   }
  };
  const params=new URLSearchParams(location.search);
  apply({weather:params.get('weather'),light:params.get('light')});
  window.addEventListener('message',e=>{
   if(e.source===parent&&e.data?.type==='one-step-sky')apply(e.data);
  });
  return;
 }
 const byId=id=>document.getElementById(id);
 let coords=null,live=null,lastFetched=0,fetching=false,fetchGeneration=0;
 const descriptions={clear:'맑음',cloudy:'흐림',rain:'비',snow:'눈'};
 function weatherKind(code){if([71,73,75,77,85,86].includes(code))return 'snow';if([51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(code))return 'rain';return code<=1?'clear':'cloudy';}
 function applySky(){
  const now=new Date(),mode=byId('weather-mode').value;
  byId('local-clock').textContent=new Intl.DateTimeFormat('ko-KR',{hour:'2-digit',minute:'2-digit',hour12:false}).format(now);
  byId('local-clock').dateTime=now.toISOString();
  let kind='clear',day=now.getHours()>=6&&now.getHours()<18;
  const fresh=live&&Date.now()-lastFetched<90*60*1000;
  if(mode==='auto'&&fresh){kind=weatherKind(live.weather_code);day=live.is_day===1;}
  if(mode!=='auto'){const bits=mode.split('-');kind=bits[0];day=bits[1]==='day';}
  document.body.dataset.weather=kind;document.body.dataset.light=day?'day':'night';
  byId('sky-description').textContent=`${mode==='auto'?'자동':'시연'} · ${day?'낮':'밤'} · ${mode==='auto'&&!fresh?'날씨 미연결':descriptions[kind]}${mode==='auto'&&fresh?' · '+Math.round(live.temperature_2m)+'°C':''}`;
  document.querySelectorAll('.weather-particles').forEach(layer=>{if(!layer.childElementCount){for(let i=0;i<44;i++){const flake=document.createElement('i');flake.style.setProperty('--x',((i*37)%100)+'%');flake.style.setProperty('--delay',(-i*.31)+'s');flake.style.setProperty('--speed',(2.5+(i%6)*.6)+'s');layer.append(flake);}}});
 }
 async function updateWeather(){
  if(!coords||fetching)return;fetching=true;const gen=++fetchGeneration;
  const aborter=new AbortController(),timer=setTimeout(()=>aborter.abort(),10000);
  byId('weather-status').textContent='현재 위치의 날씨를 불러오는 중이에요…';
  try{
   const query=new URLSearchParams({latitude:String(coords.lat),longitude:String(coords.lon),current:'temperature_2m,weather_code,is_day',timezone:'auto',forecast_days:'1'});
   const response=await fetch('https://api.open-meteo.com/v1/forecast?'+query,{signal:aborter.signal,credentials:'omit',referrerPolicy:'no-referrer'});
   if(!response.ok)throw Error('HTTP '+response.status);
   const payload=await response.json(),c=payload.current;
   if(!c||!Number.isFinite(c.temperature_2m)||!Number.isInteger(c.weather_code)||![0,1].includes(c.is_day)||typeof c.time!=='string')throw Error('Invalid weather');
   if(gen!==fetchGeneration)return;
   live=c;lastFetched=Date.now();
   byId('weather-status').textContent=`위치 기반 날씨 연결됨 · 관측 시각 ${c.time.replace('T',' ')} (${payload.timezone||'현지 시간'}) · 약 30분마다 갱신`;
  }catch(err){if(gen===fetchGeneration)byId('weather-status').textContent=live?'날씨 갱신에 실패했어요. 최근 자료는 최대 90분까지만 사용합니다. 다시 연결하거나 시연 모드를 선택하세요.':'날씨를 불러오지 못했어요. 네트워크를 확인한 뒤 다시 연결해 주세요. 기기 시간의 하늘과 시연 모드는 계속 사용할 수 있어요.';}
  finally{clearTimeout(timer);if(gen===fetchGeneration){fetching=false;byId('use-location').disabled=false;applySky();}}
 }
 function connectLocation(){
  if(!navigator.geolocation){byId('weather-status').textContent='이 브라우저는 위치 조회를 지원하지 않아요. 시연 모드를 이용해 주세요.';return;}
  if(fetching||byId('use-location').disabled)return;
  byId('use-location').disabled=true;byId('weather-status').textContent='위치 권한을 허용하면 현재 날씨를 연결합니다…';
  navigator.geolocation.getCurrentPosition(position=>{coords={lat:Math.round(position.coords.latitude*100)/100,lon:Math.round(position.coords.longitude*100)/100};updateWeather();},error=>{byId('use-location').disabled=false;byId('weather-status').textContent=error.code===1?'위치 권한이 허용되지 않았어요. 브라우저 설정에서 허용 후 다시 연결하거나 시연 모드를 이용해 주세요.':'위치를 확인하지 못했어요. 다시 시도하거나 시연 모드를 선택해 주세요.';},{enableHighAccuracy:false,timeout:12000,maximumAge:300000});
 }
 byId('use-location').onclick=connectLocation;
 // Reuse a previously granted permission on the opening screen. A first-time
 // visitor still chooses whether to connect using the existing button.
 async function reconnectIfGranted(){
  if(!navigator.permissions||!navigator.geolocation)return;
  try{
   const permission=await navigator.permissions.query({name:'geolocation'});
   if(permission.state==='granted'&&byId('weather-mode').value==='auto'&&!coords)connectLocation();
  }catch{ /* Browsers without this permission query use the button. */ }
 }
 byId('weather-mode').onchange=applySky;
 setInterval(()=>{applySky();if(coords&&Date.now()-lastFetched>30*60*1000)updateWeather();},60000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){applySky();if(coords&&Date.now()-lastFetched>30*60*1000)updateWeather();}});
 applySky();
 reconnectIfGranted();
})();
