/* Continuous cut-out animation. Contact points use coordinates in the painted plates. */
const mountainMotion = (() => {
  const surface = document.querySelector('#mountain-motion');
  const c = surface.getContext('2d');
  const width = 1672, height = 941;
  const smooth = n => { const v = Math.max(0, Math.min(1, n)); return v*v*(3-2*v); };
  const mix = (a,b,t) => a + (b-a)*t;
  const P = (x,y) => ({x,y});
  
  const angle = (a,b) => Math.atan2(b.y-a.y,b.x-a.x);
  const length = (a,b) => Math.hypot(b.x-a.x,b.y-a.y);
  const plates = {};
  for (const [mode, file] of Object.entries({walk:'alpine-trail', climb:'gneiss-wall'})) {
    const plate = new Image();
    plate.src = 'assets/' + file + '.png';
    plates[mode] = plate;
  }
  const rigs = {};
  // Each polygon follows an existing piece of painted clothing. Overlap under cuffs
  // and trouser folds conceals the pivots when the elbow or knee flexes.
  function part(image, cell, outline) {
    const points = outline.trim().split(/\s+/).map(p=>p.split(',').map(Number));
    const x = Math.min(...points.map(p=>p[0])), y = Math.min(...points.map(p=>p[1]));
    const tile = document.createElement('canvas');
    tile.width = Math.max(...points.map(p=>p[0]))-x+1;
    tile.height = Math.max(...points.map(p=>p[1]))-y+1;
    const g = tile.getContext('2d');
    g.translate(-x,-y);
    g.beginPath();
    points.forEach(([px,py],i)=>i?g.lineTo(px,py):g.moveTo(px,py));
    g.closePath(); g.clip();
    g.drawImage(image,cell%4*384,Math.floor(cell/4)*512,384,512,0,0,384,512);
    return {tile,x,y};
  }
  function makeRig(image, cell, config) {
    const rig = {joints:config.joints};
    for (const [key, poly] of Object.entries(config.parts)) rig[key] = part(image,cell,poly);
    for(const side of ['back','front']){
      rig[side+'Pants']=prepareTrousers(part(image,cell,config.pants[side]),config.joints,side);
    }
    rig.neck=config===walk?P(164,86):P(152,123);
    rig.ribs=P(config.joints.pelvis.x+4,config.joints.pelvis.y-67);
    rig.panel=torsoPanels(rig.body,rig.neck,rig.ribs);
    return rig;
  }
  const walk = {
    pants:{
      back:'112,232 151,232 163,269 161,289 151,327 136,363 103,409 87,427 44,415 39,389 64,350 91,319 107,294',
      front:'116,233 141,226 162,226 179,230 200,244 228,271 249,299 251,329 273,376 278,406 267,420 236,427 217,412 199,364 190,327 164,295 143,276 125,267 115,252'
    },
    joints:{
      pelvis:P(149,240), backHip:P(137,242),frontHip:P(158,243),
      backKnee:P(96,338),backAnkle:P(66,419),backToe:P(86,468),
      frontKnee:P(214,311),frontAnkle:P(251,415),frontToe:P(279,454),
      farShoulder:P(174,116),farElbow:P(206,183),farWrist:P(246,179),
      nearShoulder:P(147,116),nearElbow:P(115,179),nearWrist:P(91,233)
    },
    parts:{
      backBoot:'44,410 85,416 80,431 113,450 114,481 22,481 23,444',
      frontBoot:'235,409 273,402 279,417 332,411 336,446 270,477 239,477',
      farUpper:'155,112 185,106 201,145 222,172 219,199 187,203 171,186',
      farLower:'192,169 219,165 250,158 278,153 278,199 244,205 200,207',
      body:'30,0 218,0 219,103 196,122 199,160 203,180 195,218 200,234 173,234 148,229 116,241 104,234 103,208 77,208 65,236 37,235',
      nearUpper:'139,91 169,102 170,125 146,164 123,193 99,195 91,173 104,141',
      nearLower:'102,165 131,173 126,193 105,230 104,253 98,279 71,279 64,252 77,219 87,190'
    }
  };
  const climb = {
    pants:{
      back:'95,265 148,258 169,276 151,309 138,349 115,407 107,444 97,458 61,462 56,431 68,397 80,360 90,323',
      front:'97,269 120,258 158,249 201,229 239,228 263,242 266,262 250,299 228,340 222,352 181,351 179,324 193,290 159,302 127,309 105,299 97,286'
    },
    joints:{
      pelvis:P(140,267),backHip:P(125,265),frontHip:P(145,266),
      backKnee:P(105,357),backAnkle:P(83,453),backToe:P(111,490),
      frontKnee:P(224,260),frontAnkle:P(199,344),frontToe:P(229,379),
      farShoulder:P(159,145),farElbow:P(217,111),farWrist:P(264,62),
      nearShoulder:P(145,151),nearElbow:P(130,214),nearWrist:P(198,215),
      farPick:P(311,20),nearPick:P(258,196)
    },
    parts:{
      backBoot:'57,446 103,448 102,462 135,470 137,501 54,502',
      frontBoot:'177,338 221,341 223,353 252,358 254,387 170,387',
      farUpper:'137,140 157,123 203,99 221,90 239,112 223,130 173,166 152,172',
      farLower:'201,100 231,71 245,53 263,62 254,86 234,116 215,128',
      farGrip:'240,65 246,52 258,26 256,0 319,0 322,28 283,32 282,71 278,121 259,125 250,82',
      body:'24,60 175,53 191,73 187,119 174,132 184,148 187,166 171,183 175,200 166,231 169,253 145,267 106,276 87,279 89,255 66,243 56,277 35,283',
      nearUpper:'134,137 157,133 171,155 159,187 149,214 137,230 114,226 107,209 109,178',
      nearLower:'110,199 143,197 155,202 189,201 203,202 207,222 191,234 150,240 124,239 112,229',
      nearGrip:'182,214 192,201 204,196 213,178 202,166 222,162 260,181 264,201 239,192 226,195 215,217 208,266 195,267 197,231 183,234'
    }
  };
  // Start and end poles are the fixed hip/shoulder and the ankle/wrist target.
  // Choose the forward knee and trailing elbow branch explicitly in side view.
  function joint(a,b,l1,l2,side) {
    const dx=b.x-a.x, dy=b.y-a.y, dist=Math.max(.01,Math.hypot(dx,dy));
    const d=Math.max(Math.abs(l1-l2)+.01, Math.min(dist,l1+l2-.01));
    const along=(l1*l1-l2*l2+d*d)/(2*d);
    const rise=side*Math.sqrt(Math.max(0,l1*l1-along*along));
    return P(a.x+(dx*along+dy*rise)/dist,a.y+(dy*along-dx*rise)/dist);
  }
  function paint(part,src,dst,rotation=0,stretch=1) {
    c.save(); c.translate(dst.x,dst.y); c.rotate(rotation); c.scale(stretch,stretch);
    c.drawImage(part.tile,part.x-src.x,part.y-src.y); c.restore();
  }
  function bone(part,a,b,d,e) {
    paint(part,a,d,angle(d,e)-angle(a,b),length(d,e)/length(a,b));
  }
  function rotateAbout(point,pivot,rotation) {
    const x=point.x-pivot.x,y=point.y-pivot.y;
    return P(pivot.x+x*Math.cos(rotation)-y*Math.sin(rotation),
             pivot.y+x*Math.sin(rotation)+y*Math.cos(rotation));
  }
  // Resample one continuous painted trouser leg in bands across its knee.
  // The upper and lower sections share a soft bending zone at the fabric fold.
  function prepareTrousers(part,j,side) {
    const hip=j[side+'Hip'],k=j[side+'Knee'],a=j[side+'Ankle'];
    const axis=angle(hip,a)-Math.PI/2, radius=310;
    const tile=document.createElement('canvas');
    tile.width=tile.height=2*radius;
    const g=tile.getContext('2d');
    g.translate(radius,radius);g.rotate(-axis);g.translate(-k.x,-k.y);
    g.drawImage(part.tile,part.x,part.y);
    const patches=[];
    const xs=[-148,-34,0,34,148],ys=[-24,-12,0,12,24];
    // Each half-cell is cut once. Both sides of a seam share the same
    // deformed vertices, even on the outside of a deeply folded knee.
    for(let row=1;row<ys.length;row++) for(let col=1;col<xs.length;col++){
      const x=xs[col-1],y=ys[row-1],w=xs[col]-x,h=ys[row]-y;
      for(const lower of [false,true]){
        const patch=document.createElement('canvas');patch.width=w+4;patch.height=h+4;
        const g=patch.getContext('2d');g.translate(2,2);g.beginPath();
        if(lower){g.moveTo(w+2,h+2);g.lineTo(w+2,-3);g.lineTo(-3,h+2);}
        else{g.moveTo(-2,-2);g.lineTo(w+4,-2);g.lineTo(-2,h+3);}
        g.closePath();g.clip();g.drawImage(tile,-radius-x,-radius-y);
        patches.push({patch,x,y,w,h,lower});
      }
    }
    return {tile,axis,radius,patches};
  }
  function trousers(part,knee,upper,lower) {
    const {tile,axis,radius:r}=part;
    const bend=Math.atan2(Math.sin(lower-upper),Math.cos(lower-upper));
    function row(x,y){
      const rot=axis+upper+bend*smooth((y+24)/48);
      return P(knee.x+x*Math.cos(rot)-y*Math.sin(rot),knee.y+x*Math.sin(rot)+y*Math.cos(rot));
    }
    for(const [lo,hi,rot] of [[-r,-24,upper],[24,r,lower]]){
      c.save();c.translate(knee.x,knee.y);c.rotate(axis+rot);
      c.drawImage(tile,0,r+lo,2*r,hi-lo,-r,lo,2*r,hi-lo);c.restore();
    }
    for(const {patch,x,y,w,h,lower:second} of part.patches){
      const corner=second?row(x+w,y+h):row(x,y);
      const across=second?row(x,y+h):row(x+w,y);
      const down=second?row(x+w,y):row(x,y+h);
      const sign=second?-1:1;
      c.save();c.transform((across.x-corner.x)*sign/w,(across.y-corner.y)*sign/w,
                           (down.x-corner.x)*sign/h,(down.y-corner.y)*sign/h,corner.x,corner.y);
      c.drawImage(patch,second?-w-2:-2,second?-h-2:-2);c.restore();
    }
  }
  function leg(rig,side,foot,tilt) {
    const j=rig.joints, hip=j[side+'Hip'], k=j[side+'Knee'], a=j[side+'Ankle'], toe=j[side+'Toe'];
    const dx=toe.x-a.x,dy=toe.y-a.y;
    const ankle=P(foot.x-dx*Math.cos(tilt)+dy*Math.sin(tilt),foot.y-dx*Math.sin(tilt)-dy*Math.cos(tilt));
    const knee=joint(hip,ankle,length(hip,k),length(k,a),1);
    paint(rig[side+'Boot'],a,ankle,tilt);
    trousers(rig[side+'Pants'],knee,angle(hip,knee)-angle(hip,k),angle(knee,ankle)-angle(k,a));
  }
  function bodyPoint(rig,p,posture) {
    const hip=rig.joints.pelvis,neck=rig.neck;
    let q=rotateAbout(p,neck,posture.gaze*smooth((neck.y+15-p.y)/25));
    q=rotateAbout(q,rig.ribs,posture.chest*smooth((rig.ribs.y+26-p.y)/56));
    q.x+=posture.turn*(p.x-hip.x)*smooth((hip.y-p.y)/90);
    q.y+=posture.recoil*Math.max(0,hip.x-24-p.x)*smooth((p.y-neck.y)/33);
    return rotateAbout(q,hip,posture.lean);
  }
  function torsoPanels(body,neck,ribs) {
    const x0=body.x,y0=body.y;
    const xs=[x0,neck.x-44,neck.x+6,x0+body.tile.width];
    const ys=[y0,neck.y-12,neck.y+12,ribs.y,ribs.y+28,y0+body.tile.height];
    const panels=[];
    for(let j=1;j<ys.length;j++)for(let i=1;i<xs.length;i++){
      const x=xs[i-1],y=ys[j-1],w=xs[i]-x,h=ys[j]-y;
      for(const end of [false,true]){
        const tile=document.createElement('canvas');tile.width=w+4;tile.height=h+4;
        const g=tile.getContext('2d');g.translate(2,2);g.beginPath();
        if(end){g.moveTo(w+2,h+2);g.lineTo(w+2,-4);g.lineTo(-4,h+2);}
        else{g.moveTo(-2,-2);g.lineTo(w+4,-2);g.lineTo(-2,h+4);}
        g.closePath();g.clip();g.drawImage(body.tile,x0-x,y0-y);
        panels.push({x,y,w,h,end,tile});
      }
    }
    return panels;
  }
  function upperBody(rig,posture) {
    for(const {x,y,w,h,end,tile} of rig.panel){
      const origin=bodyPoint(rig,end?P(x+w,y+h):P(x,y),posture);
      const right=bodyPoint(rig,end?P(x,y+h):P(x+w,y),posture);
      const down=bodyPoint(rig,end?P(x+w,y):P(x,y+h),posture),sign=end?-1:1;
      c.save();c.transform(sign*(right.x-origin.x)/w,sign*(right.y-origin.y)/w,
                           sign*(down.x-origin.x)/h,sign*(down.y-origin.y)/h,origin.x,origin.y);
      c.drawImage(tile,end?-w-2:-2,end?-h-2:-2);c.restore();
    }
  }
  function arm(rig,side,target,posture) {
    const j=rig.joints,sh=j[side+'Shoulder'],el=j[side+'Elbow'],wr=j[side+'Wrist'];
    const shoulder=bodyPoint(rig,sh,posture);
    const grip=rig[side+'Grip'];
    const wristAngle=grip?posture.wrists[side==='far'?0:1]:0;
    const end=grip?rotateAbout(j[side+'Pick'],wr,wristAngle):wr;
    const elbow=joint(shoulder,target,length(sh,el),length(el,end),-1);
    bone(rig[side+'Upper'],sh,el,shoulder,elbow);
    const lowerRotation=angle(elbow,target)-angle(el,end);
    const wrist=rotateAbout(wr,el,lowerRotation);
    wrist.x+=elbow.x-el.x;wrist.y+=elbow.y-el.y;
    bone(rig[side+'Lower'],el,wr,elbow,wrist);
    if(grip)paint(grip,wr,wrist,lowerRotation+wristAngle);
  }
  function renderPerson(rig,root,scale,feet,hands,tilt=[0,0],posture={lean:0,chest:0,turn:0,recoil:0,gaze:0,wrists:[0,0]}) {
    const hip=rig.joints.pelvis;
    const local=p=>P((p.x-root.x)/scale+hip.x,(p.y-root.y)/scale+hip.y);
    c.save(); c.translate(root.x,root.y); c.scale(scale,scale); c.translate(-hip.x,-hip.y);
    arm(rig,'far',hands[0],posture);leg(rig,'back',local(feet[0]),tilt[0]);
    leg(rig,'front',local(feet[1]),tilt[1]);upperBody(rig,posture);arm(rig,'near',hands[1],posture);c.restore();
  }
  const trail=[[0,889],[330,824],[560,788],[715,749],[850,721],[1000,674],[1140,643],[1310,594],[1490,550],[1672,505]];
  function trailY(x) {
    const i=trail.findIndex(p=>p[0]>=x);
    if(i<=0) return trail[i===0?0:trail.length-1][1];
    const a=trail[i-1],b=trail[i];return mix(a[1],b[1],(x-a[0])/(b[0]-a[0]));
  }
  // Pelvis height and sway, then wrist offsets, toe travel, ankle height and
  // boot pitch for each side. Sampled from tevy's CC0 Hiker walk at 30 Hz.
  const gait=[
    [0.8374,0.0054,0.0455,-0.5085,0.4966,0.1074,0.1424,0.3188,-0.3876,-0.1266,0.1107,0.7755],
    [0.834,0.0088,0.048,-0.5074,0.4661,0.0917,0.2675,0.3161,-0.3904,-0.1685,0.119,0.8952],
    [0.834,0.0117,0.0563,-0.5058,0.4299,0.0798,0.419,0.308,-0.398,-0.2109,0.124,0.9832],
    [0.8374,0.0146,0.0702,-0.5034,0.3874,0.0776,0.4235,0.2949,-0.4095,-0.254,0.1258,1.0174],
    [0.8438,0.0161,0.0889,-0.5001,0.3441,0.0778,0.4233,0.2766,-0.4242,-0.2326,0.1326,0.9509],
    [0.8516,0.0176,0.1115,-0.4954,0.3007,0.0777,0.4234,0.2536,-0.4407,-0.1782,0.1424,0.7945],
    [0.8599,0.0181,0.1369,-0.4892,0.2574,0.0777,0.4236,0.2263,-0.4578,-0.1048,0.1518,0.6119],
    [0.8672,0.0176,0.1637,-0.4814,0.214,0.0778,0.4234,0.1958,-0.4741,-0.023,0.1588,0.4676],
    [0.8721,0.0166,0.1937,-0.4697,0.1707,0.0778,0.4235,0.1664,-0.4863,0.0607,0.1614,0.4234],
    [0.8735,0.0146,0.2251,-0.4539,0.1274,0.0776,0.4234,0.1402,-0.4944,0.1467,0.1586,0.4234],
    [0.8721,0.0122,0.2532,-0.4374,0.0841,0.0778,0.4234,0.1151,-0.5007,0.2328,0.1514,0.4191],
    [0.8672,0.0093,0.2767,-0.4215,0.0407,0.0778,0.4234,0.0923,-0.505,0.3162,0.1402,0.3766],
    [0.8599,0.0059,0.2952,-0.4074,-0.0021,0.0804,0.4483,0.0731,-0.5076,0.3909,0.1269,0.3064],
    [0.8516,0.0019,0.3085,-0.3965,-0.0439,0.0888,0.5296,0.0584,-0.5089,0.4507,0.1124,0.2297],
    [0.8438,-0.0015,0.3163,-0.3897,-0.0851,0.1001,0.6461,0.049,-0.509,0.4862,0.1079,0.1678],
    [0.8374,-0.0054,0.3188,-0.3876,-0.1266,0.1107,0.7755,0.0455,-0.5085,0.4966,0.1074,0.1424],
    [0.834,-0.0088,0.3161,-0.3904,-0.1685,0.119,0.8953,0.048,-0.5074,0.4661,0.0917,0.2675],
    [0.834,-0.0117,0.308,-0.398,-0.2109,0.124,0.9832,0.0563,-0.5058,0.4299,0.0798,0.419],
    [0.8374,-0.0146,0.2949,-0.4095,-0.254,0.1258,1.0174,0.0702,-0.5034,0.3874,0.0776,0.4234],
    [0.8438,-0.0161,0.2766,-0.4242,-0.2326,0.1326,0.9509,0.0889,-0.5001,0.3441,0.0778,0.4233],
    [0.8516,-0.0176,0.2536,-0.4407,-0.1782,0.1424,0.7945,0.1115,-0.4954,0.3007,0.0777,0.4234],
    [0.8599,-0.0181,0.2263,-0.4578,-0.1048,0.1518,0.6119,0.1369,-0.4892,0.2574,0.0777,0.4236],
    [0.8672,-0.0176,0.1958,-0.4741,-0.023,0.1588,0.4676,0.1637,-0.4814,0.214,0.0778,0.4235],
    [0.8721,-0.0166,0.1664,-0.4863,0.0607,0.1614,0.4234,0.1937,-0.4697,0.1707,0.0778,0.4235],
    [0.8735,-0.0146,0.1402,-0.4944,0.1467,0.1586,0.4234,0.2251,-0.4539,0.1274,0.0776,0.4234],
    [0.8721,-0.0122,0.1151,-0.5007,0.2328,0.1514,0.4191,0.2532,-0.4374,0.0841,0.0778,0.4234],
    [0.8672,-0.0093,0.0923,-0.505,0.3162,0.1402,0.3766,0.2767,-0.4215,0.0407,0.0778,0.4234],
    [0.8599,-0.0059,0.0731,-0.5076,0.3909,0.1269,0.3064,0.2952,-0.4074,-0.0021,0.0804,0.4483],
    [0.8516,-0.0019,0.0584,-0.5089,0.4507,0.1124,0.2297,0.3085,-0.3965,-0.0439,0.0888,0.5296],
    [0.8438,0.0015,0.049,-0.509,0.4862,0.1079,0.1678,0.3163,-0.3897,-0.0851,0.1001,0.6461]
  ];
  function sampleGait(beat) {
    const phase=beat*15,i=Math.floor(phase),u=phase-i,n=gait.length;
    const row=k=>gait[(i+k+n)%n];
    return row(0).map((a,k)=>{
      const b=row(1)[k],da=(b-row(-1)[k])*.5,db=(row(2)[k]-a)*.5;
      return mix(a,b,smooth(u))+u*(1-u)*((1-u)*da-u*db);
    });
  }
  const marks=[649,678,721,767,814,860,905,951,997,1039,1058];
  function walkMotion(t) {
    const size=.55,ramp=.07;
    const phase=t<ramp?t*t/(2*ramp):t>1-ramp?1-ramp-(1-t)*(1-t)/(2*ramp):t-ramp/2;
    const beat=phase/(1-ramp)*(marks.length-1);
    const step=Math.min(marks.length-2,Math.floor(beat)),u=beat-step;
    const motion=sampleGait(beat);
    const planted=marks[step],from=step?marks[step-1]:planted-21,to=marks[step+1];
    const swinging=1-step%2,offset=swinging?7:2;
    // Convert in-place toe travel to progression between actual marks on the trail.
    const startZ=-.12735,endZ=.4966,travel=.644;
    const norm=Math.max(0,Math.min(1,(motion[offset+2]-startZ+travel*u)/(endZ-startZ+travel)));
    const takeoff=smooth((u-.12)/.10),touchdown=smooth((u-.86)/.11);
    const swingX=mix(from,to,mix(norm*takeoff,1,touchdown));
    const lift=Math.max(0,motion[offset+3]-mix(.11071,.10741,u))*310;
    const swing=P(swingX,trailY(swingX)-lift*Math.sin(Math.PI*u)*takeoff*(1-touchdown));
    const fixed=P(planted,trailY(planted));
    const feet=swinging?[fixed,swing]:[swing,fixed];
    const x=mix((from+planted)/2,(planted+to)/2,u)-11+motion[1]*48;
    const settle=smooth((t-.90)/.10), ready=smooth(t/.07);
    const swingWeight=ready*(1-settle);
    const tilt=[-.37,.20].map((flat,i)=>flat+.89*swingWeight*(motion[6+i*5]-.42));

    // Keep a tall stance. Find the highest pelvis both ankles allow, then
    // add a small amount of compression only as the new leading boot loads.
    const stanceHeight=['back','front'].map((side,i)=>{
      const j=walk.joints,hip=j[side+'Hip'],knee=j[side+'Knee'],ankle=j[side+'Ankle'];
      const toe=rotateAbout(j[side+'Toe'],ankle,tilt[i]);
      const ankleX=feet[i].x-(toe.x-ankle.x)*size,ankleY=feet[i].y-(toe.y-ankle.y)*size;
      const dx=ankleX-(x+size*(hip.x-j.pelvis.x));
      const reach=.994*size*(length(hip,knee)+length(knee,ankle));
      return ankleY-Math.sqrt(Math.max(0,reach*reach-dx*dx))-size*(hip.y-j.pelvis.y);
    });
    const load=Math.sin(Math.PI*smooth(u/.38))**2;
    const root=P(x,Math.max(...stanceHeight)+size*(.8+2.7*swingWeight*load));
    // The source drawing is already pitched forward. Align its neck over
    // the belt and allow lateral shoulder motion without folding the chest.
    const neck=rigs.walk.neck,hip=walk.joints.pelvis;
    const upright=-Math.atan2(neck.x-hip.x,hip.y-neck.y);
    const posture={lean:upright+.015*swingWeight*load,chest:.009*swingWeight,
      turn:motion[1]*2.7*swingWeight,gaze:.018*swingWeight,
      recoil:(sampleGait(Math.max(0,beat-.19))[0]-motion[0])*1.5*swingWeight};
    const hands=['far','near'].map((side,i)=>{
      const sh=bodyPoint(rigs.walk,walk.joints[side+'Shoulder'],posture),k=2+i*5;
      return P(sh.x+mix(i?-7:7,(motion[k]-.154)*194,swingWeight),
               sh.y+mix(i?120:96,-motion[k+1]*(i?232:206),swingWeight));
    });
    return {root,feet,hands,tilt,size,posture};
  }
  const start=[P(953,861),P(1006,798),P(1121,499),P(1077,650)];
  // Beat times are independent of the torso performance. The leading hand seats
  // its pick before the opposite boot leaves its ledge.
  // Limb travel finishes before each loaded extension. The four holds stay
  // still during the main upward strokes, so the legs and elbows do the work.
  const moves=[
    [3,.024,.085,1117,619],[0,.097,.161,969,823],[1,.173,.241,1032,745],
    [2,.359,.433,1173,456],[3,.454,.511,1140,552],[0,.530,.585,1000,747],
    [1,.595,.640,1053,690],[2,.734,.801,1228,427],[1,.812,.859,1118,620],
    [0,.867,.908,1045,697]
  ];
  // Anticipation, extension and recovery are staged separately. At each
  // drive the hips move into the wall, then up, with the shoulders following.
  const performance=[
    [0,990,677,.08,-.04,-.05],[.065,997,673,.20,.10,-.14],
    [.117,985,684,-.11,.11,.12],[.170,998,676,.07,.06,.11],
    [.221,1001,673,-.105,.13,.12],[.254,997,668,-.16,.22,.035],
    [.273,1007,666,.055,.20,-.06],[.294,1016,644,.19,.11,-.12],
    [.316,1021,611,.15,-.015,-.12],[.343,1021,618,.075,-.05,-.08],
    [.412,1027,623,.21,.12,-.16],[.487,1024,630,-.025,.11,-.13],
    [.552,1022,632,-.12,.12,.14],[.611,1031,617,.02,.14,.13],
    [.646,1027,614,-.155,.23,.055],[.663,1038,610,.065,.21,-.055],
    [.684,1043,582,.20,.07,-.12],[.702,1048,547,.125,-.065,-.13],
    [.728,1047,553,.065,-.04,-.09],[.791,1054,555,.23,.085,-.17],
    [.842,1047,563,-.09,.14,.13],[.893,1062,551,.025,.125,.09],
    [.914,1059,559,-.12,.21,.04],[.929,1071,554,.10,.15,-.07],
    [.948,1081,526,.185,.035,-.12],[.966,1082,491,.09,-.075,-.12],
    [.984,1080,497,.05,-.045,-.10],[1,1080,497,.045,-.04,-.09]
  ];
  function performanceAt(t){
    let i=0;while(i+2<performance.length && performance[i+1][0]<t)i++;
    const a=performance[i],b=performance[i+1],prev=performance[Math.max(0,i-1)];
    const next=performance[Math.min(performance.length-1,i+2)],d=b[0]-a[0],u=(t-a[0])/d;
    return a.slice(1).map((v,k)=>{
      const key=k+1;
      const ma=i?(b[key]-prev[key])*d/(b[0]-prev[0]):0;
      const mb=i+2<performance.length?(next[key]-v)*d/(next[0]-a[0]):0;
      return mix(v,b[key],smooth(u))+u*(1-u)*((1-u)*ma-u*mb);
    });
  }
  function climbMotion(t){
    const rig=rigs.climb,j=rig.joints,size=.84;
    const contacts=start.map(p=>P(p.x,p.y)),wrists=[-.08,.10],tilt=[.08,-.07];
    for(const [limb,begin,end,x,y] of moves){
      if(t<=begin)break;
      const p=contacts[limb],u=smooth((t-begin)/(end-begin)),arc=Math.sin(Math.PI*u);
      if(limb>1){
        p.x=mix(p.x,x,u)-arc*(limb===2?20:13);
        p.y=mix(p.y,y,u)-arc*(5+16*u);
        wrists[limb-2]+=.41*arc-.11*Math.sin(2*Math.PI*u);
      }else{
        tilt[limb]+=.24*arc-.09*Math.sin(2*Math.PI*u);
        p.x=mix(p.x,x,u)-arc*13;
        p.y=mix(p.y,y,u)-arc*(11+11*(1-u));
      }
    }
    const [x,y,lean,chest,gaze]=performanceAt(t),root=P(x,y);
    const delayed=performanceAt(Math.max(0,t-.018));
    const posture={lean,chest,gaze,wrists,turn:.40*chest,recoil:.45*(delayed[2]-lean)+.0018*(delayed[1]-y)};
    const ranges=['back','front','far','near'].map((side,i)=>{
      const leg=i<2,base=j[side+(leg?'Hip':'Shoulder')],a=leg?base:bodyPoint(rig,base,posture),b=j[side+(leg?'Knee':'Elbow')];
      const end=leg?j[side+'Ankle']:rotateAbout(j[side+'Pick'],j[side+'Wrist'],wrists[i-2]);
      const tip=leg?rotateAbout(j[side+'Toe'],end,tilt[i]):end;
      const center=P(contacts[i].x-size*(a.x-j.pelvis.x+tip.x-end.x),
                     contacts[i].y-size*(a.y-j.pelvis.y+tip.y-end.y));
      return {center, max:size*(length(base,b)+length(b,end))*.985};
    });
    for(let pass=0;pass<6;pass++) for(const {center,max} of ranges){
      const dist=length(center,root);
      if(dist>max) {
        root.x=center.x+(root.x-center.x)*max/dist;
        root.y=center.y+(root.y-center.y)*max/dist;
      }
    }
    const hands=contacts.slice(2).map(p=>P((p.x-root.x)/size+j.pelvis.x,(p.y-root.y)/size+j.pelvis.y));
    return {root,feet:contacts.slice(0,2),hands,tilt,size,posture};
  }
  // Use the original timeout scene's anticipation, slip and rope-catch timings.
  function setbackMotion(t) {
    const actor = climbMotion(.28 + .07 * smooth(t / .18));
    const slip = smooth((t - .18) / .26);
    const catchBeat = Math.max(0, Math.min((t - .44) / .22, 1));
    const rebound = Math.sin(Math.PI * catchBeat);
    const settle = smooth((t - .59) / .28);
    const dx = -36 * slip + 10 * settle, dy = 100 * slip - 17 * rebound;
    actor.root.x += dx;
    actor.root.y += dy;
    actor.feet.forEach((foot, i) => {
      foot.x += dx + (i ? 13 : -6) * slip;
      foot.y += dy + (i ? 7 : -4) * slip;
    });
    actor.hands.forEach((hand, i) => {
      hand.x -= (i ? 9 : 19) * slip;
      hand.y += (i ? 18 : 30) * slip;
    });
    actor.posture.lean -= .12 * slip - .05 * settle;
    actor.posture.gaze += .09 * slip - .14 * settle;
    return actor;
  }
  function init(atlas) {rigs.walk=makeRig(atlas,1,walk);rigs.climb=makeRig(atlas,5,climb);}
  let lastPaint;
  function draw(mode,t) {
    const rigMode=mode==='setback'?'climb':mode;
    const plate=plates[rigMode];
    const night=document.body.dataset.light==='night';
    if(!rigs[rigMode]||!plate?.naturalWidth) return false;
    const w=surface.clientWidth,h=surface.clientHeight,dpr=Math.min(devicePixelRatio||1,2);
    if(!w||!h)return false;
    if(lastPaint && lastPaint.mode===mode && lastPaint.night===night && lastPaint.t===t &&
       lastPaint.w===w && lastPaint.h===h && lastPaint.dpr===dpr) return true;
    lastPaint={mode,t,w,h,dpr,night};
    if(surface.width!==Math.round(w*dpr)||surface.height!==Math.round(h*dpr)){
      surface.width=Math.round(w*dpr);surface.height=Math.round(h*dpr);
    }
    const actor=mode==='walk'?walkMotion(t):mode==='setback'?setbackMotion(t):climbMotion(t);
    const scale=Math.max(w/width,h/height)*(1.012+.016*smooth(t));
    const subject=Math.max(.5,Math.min(.72,.54+(w/h-1)*.13));
    const ox=Math.min(0,Math.max(w-width*scale,w*subject-actor.root.x*scale));
    const oy=Math.min(0,Math.max(h-height*scale,(h-height*scale)*.59));
    c.setTransform(dpr*scale,0,0,dpr*scale,dpr*ox,dpr*oy);
    c.drawImage(plate,0,0,width,height);
    if (night) {
      c.fillStyle = 'rgba(17,34,70,.60)';
      c.fillRect(0,0,width,height);
    }
    if(mode==='walk'){
      for(const foot of actor.feet){
        const ground=trailY(foot.x),alpha=.26*Math.max(0,1-(ground-foot.y)/26);
        c.save();c.translate(foot.x,ground+1);c.rotate(-.22);c.scale(22,4);
        const g=c.createRadialGradient(0,0,0,0,0,1);
        g.addColorStop(0,'rgba(31,27,24,'+alpha+')');g.addColorStop(1,'rgba(31,27,24,0)');
        c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
      }
    }else{
      const tie=P(actor.root.x-17,actor.root.y-13);
      c.beginPath();c.moveTo(1317,0);const slack = mode === 'setback' ? 48 * (1 - smooth((t - .18) / .26)) : 34;
      c.quadraticCurveTo(mix(1317,tie.x,.55)-slack,tie.y*.55,tie.x,tie.y);
      c.strokeStyle='#5e4332';c.lineWidth=3.5;c.stroke();c.strokeStyle='#dab47d';c.lineWidth=1.6;c.stroke();
    }
    if (night) c.filter = 'brightness(.85) saturate(.95)';
    renderPerson(rigs[rigMode],actor.root,actor.size,actor.feet,actor.hands,actor.tilt,actor.posture);
    c.filter = 'none';
    return true;
  }
  return {init,draw,failed(mode) { const plate = plates[mode === 'setback' ? 'climb' : mode]; return plate.complete && !plate.naturalWidth; }};
})();
