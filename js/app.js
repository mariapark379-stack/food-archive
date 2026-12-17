// 3D 장면 · 스크롤 이야기 · 공간 탐색
import {makeCharts} from './charts.js?v=20261218a';
const $ = id => document.getElementById(id);

export function startApp(T, RoundedBoxGeometry, D){
const {CATS,catOf,MONTHS,ym,FLAVORS,BUNDLE,orders,INTERVAL,SHOWN,useOf,USE_LABEL,isProv,anyProvisional,inIv,ivLabel,KEYWORDS,kwInfo,trendLines,TEX,CASES,checkInfo}=D;
const {chart,kwSummary}=makeCharts(D);
if($('prov')) $('prov').hidden=!anyProvisional;

/* ════════════ SCENE ════════════ */
const host=$('scene');
const renderer=new T.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true; renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.outputColorSpace=T.SRGBColorSpace; renderer.toneMapping=T.ACESFilmicToneMapping; renderer.toneMappingExposure=1.05;
host.append(renderer.domElement);
const scene=new T.Scene(); scene.background=new T.Color('#ffffff'); scene.fog=new T.Fog('#ffffff',400,500);
const SP=1.4, LEN=59*SP, STEP0=1.08, STEP1=1.35;
scene.add(new T.HemisphereLight(0xffffff,0xdedbd6,1.6));
const sun=new T.DirectionalLight(0xffffff,2.2);
sun.castShadow=true; sun.shadow.mapSize.set(4096,4096);
Object.assign(sun.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:1,far:140});
sun.shadow.radius=6; sun.shadow.bias=-.0005;
sun.target.position.set(0,0,-LEN/2); sun.position.set(-14,32,12).add(sun.target.position);
scene.add(sun,sun.target);
const fillL=new T.DirectionalLight(0xffffff,.7); fillL.position.set(18,10,-30); scene.add(fillL);
const floor=new T.Mesh(new T.PlaneGeometry(400,400),new T.ShadowMaterial({opacity:.1}));
floor.rotation.x=-Math.PI/2; floor.position.set(0,0,-LEN/2); floor.receiveShadow=true; scene.add(floor);

const loader=new T.TextureLoader(), aniso=renderer.capabilities.getMaxAnisotropy();
const LOOK={drink:{r:.08,c:1,o:.85,b:.08},ice:{r:.85,c:.1,b:.6},bakery:{r:.9,c:0,b:1},street:{r:.25,c:.9,b:.4},meal:{r:.55,c:.3,b:.8},fast:{r:.9,c:0,b:1.2}};
const baseMat={};
for(const c of CATS){
  const map=loader.load(TEX[c.key]); map.colorSpace=T.SRGBColorSpace; map.anisotropy=aniso;
  const L=LOOK[c.key];
  baseMat[c.key]=new T.MeshPhysicalMaterial({map,bumpMap:map,bumpScale:L.b,roughness:L.r,clearcoat:L.c,clearcoatRoughness:.2,
    transparent:(L.o??1)<1,opacity:L.o??1,emissive:new T.Color(c.color),emissiveIntensity:0,sheen:c.key==='ice'?.6:0,sheenColor:new T.Color('#fff')});
}
const geo=new RoundedBoxGeometry(1,1,1,4,.08);
const edgeGeo=new T.EdgesGeometry(new T.BoxGeometry(1.03,1.03,1.03));
const colX=(meal,ci)=>(meal==='Lunch'?-1:1)*(1.8+ci*1.6);
const stacks=new Map(), cubes=[];
let seed=11; const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
for(const o of orders){
  const ci=CATS.findIndex(c=>c.key===o.category);
  const k=o.monthIndex+'|'+o.meal+'|'+o.category;
  const lvl=stacks.get(k)??0; stacks.set(k,lvl+1);
  const m=new T.Mesh(geo,baseMat[o.category].clone());
  m.material.userData.base=m.material.opacity;
  m.castShadow=m.receiveShadow=true;
  o.x=colX(o.meal,ci); o.z=-o.monthIndex*SP; o.level=lvl;
  m.position.set(o.x,.5+lvl*STEP0,o.z);
  const edge=new T.LineSegments(edgeGeo,new T.LineBasicMaterial({color:0x151515,transparent:true,opacity:0,depthWrite:false}));
  edge.renderOrder=3; edge.visible=false; m.add(edge); o.edge=edge;
  Object.assign(o,{mesh:m,appear:0,fade:1,dim:1,lift:0,delay:o.monthIndex/59*.55+rnd()*.08});
  m.userData=o; cubes.push(m); scene.add(m);
}
const FIRST=orders[0];
const MAXH=Math.max(...stacks.values());

/* timeline */
const tl=new T.Group(); scene.add(tl);
tl.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0,.01,2),new T.Vector3(0,.01,-LEN-2)]),new T.LineBasicMaterial({color:0x9a9a9a})));
const tick=[]; MONTHS.forEach((m,i)=>{const w=m.endsWith('.01')?.45:.12;tick.push(new T.Vector3(-w,.01,-i*SP),new T.Vector3(w,.01,-i*SP));});
tl.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(tick),new T.LineBasicMaterial({color:0xc4c4c4})));
function textTex(text,size=64,weight=400,color='#1f1f1f'){
  const c=document.createElement('canvas'),x=c.getContext('2d'),f=`${weight} ${size}px Pretendard, Inter, Arial, sans-serif`;
  x.font=f; const w=Math.ceil(x.measureText(text).width)+size*.4; c.width=w; c.height=size*1.4;
  x.font=f; x.fillStyle=color; x.textBaseline='middle'; x.textAlign='center'; x.fillText(text,w/2,c.height/2);
  const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.anisotropy=aniso; return [t,w/c.height];
}
const sprites=[], floorLabels=[];
function label(text,pos,h,floorPos,floorH=h){
  const [t,ar]=textTex(text);
  const s=new T.Sprite(new T.SpriteMaterial({map:t,depthTest:false,transparent:true})); s.scale.set(h*ar,h,1); s.position.copy(pos); s.renderOrder=5; tl.add(s); sprites.push(s);
  if(floorPos){const p=new T.Mesh(new T.PlaneGeometry(floorH*ar,floorH),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));p.rotation.x=-Math.PI/2;p.position.copy(floorPos);p.visible=false;tl.add(p);floorLabels.push(p);}
}
for(const y of ['2022','2023','2024','2025','2026']){const i=MONTHS.indexOf(y+'.01');label(y,new T.Vector3(1.3,.2,-i*SP),.7,new T.Vector3(0,.02,-i*SP+.55),.7);}
label('2021',new T.Vector3(1.3,.2,0),.7,new T.Vector3(0,.02,.55),.7);
label('Lunch',new T.Vector3(-7,.2,3),1.1,new T.Vector3(-6,.02,2.6),1.1);
label('Dinner',new T.Vector3(7,.2,3),1.1,new T.Vector3(6,.02,2.6),1.1);

/* ── 사회 관심 입자 (보드 5-⑦: 색 = 카테고리, 진하기 = 그달 유행 구간에 있는 그 카테고리 키워드 수) ── */
function dotTex(){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.55,'#ffffffcc');g.addColorStop(1,'#fff0');x.fillStyle=g;x.fillRect(0,0,64,64);return new T.CanvasTexture(c);}
const DOT=dotTex();
const flow=[]; // {mi,cat,kws}
for(let mi=0;mi<60;mi++) for(const c of CATS){
  const kws=KEYWORDS.filter(k=>!BUNDLE.has(k)&&kwInfo[k].cat===c.key&&inIv(INTERVAL[k],mi));
  if(kws.length) flow.push({mi,cat:c.key,kws});
}
const PMETA=[], pBase=[], pDir=[];
for(const f of flow){
  const ci=CATS.findIndex(c=>c.key===f.cat);
  const n=26*f.kws.length;
  for(let i=0;i<n;i++){
    const side=i%2?1:-1;
    pBase.push(side*(1.8+ci*1.6)+(rnd()-.5)*2.2, .3+rnd()*5.5, -f.mi*SP+(rnd()-.5)*1.6);
    const a=rnd()*Math.PI*2; pDir.push(Math.cos(a),.4+rnd(),Math.sin(a),rnd()*6.28);
    PMETA.push(f);
  }
}
const PN=PMETA.length;
const pGeo=new T.BufferGeometry();
const pPos=new Float32Array(PN*3), pCol=new Float32Array(PN*3), pColBase=new Float32Array(PN*3);
PMETA.forEach((f,i)=>{const c=new T.Color(catOf(f.cat).color);pColBase.set([c.r,c.g,c.b],i*3);});
pGeo.setAttribute('position',new T.BufferAttribute(pPos,3)); pGeo.setAttribute('color',new T.BufferAttribute(pCol,3));
const particles=new T.Points(pGeo,new T.PointsMaterial({size:.26,map:DOT,vertexColors:true,transparent:true,opacity:.85,depthWrite:false,sizeAttenuation:true}));
particles.frustumCulled=false; particles.renderOrder=2; scene.add(particles);

/* ── 분해 입자: 유행 구간 안 큐브가 같은 색 입자로 흩어짐 (사양 ⑦) ── */
const dissolvers=cubes.filter(c=>c.userData.inTrend&&!c.userData.hold);
const DK=22, DN=dissolvers.length*DK;
const dGeo=new T.BufferGeometry(), dPos=new Float32Array(DN*3), dCol=new Float32Array(DN*3), dDir=new Float32Array(DN*3);
for(let i=0;i<DN;i++){const a=rnd()*Math.PI*2,b=rnd()*Math.PI-.3;dDir.set([Math.cos(a)*Math.cos(b),Math.abs(Math.sin(b))+.2,Math.sin(a)*Math.cos(b)],i*3);}
dGeo.setAttribute('position',new T.BufferAttribute(dPos,3)); dGeo.setAttribute('color',new T.BufferAttribute(dCol,3));
const dPoints=new T.Points(dGeo,new T.PointsMaterial({size:.22,map:DOT,vertexColors:true,transparent:true,depthWrite:false}));
dPoints.frustumCulled=false; scene.add(dPoints);

/* ── 맛 유행 띠 (보드 6-⑥: 카테고리 흐름과 섞지 않고 시간축 위 별도 띠) ── */
const bands=[], bandGroup=new T.Group(); scene.add(bandGroup);
FLAVORS.forEach((tag,r)=>{
  // 띠 = 데이터랩 유행 구간. use가 trend면 진하게, check(확인 중)면 옅게, 상시형·계절 반복은 띠 없음
  const x=-11.6-r*.7, iv=SHOWN[tag]||null, use=useOf(tag), k=use==='trend'?1:.4;
  const mat=new T.MeshBasicMaterial({color:0x2a2a2a,transparent:true,opacity:.16*k,depthWrite:false});
  const meshes=[];
  for(const [s0,e0] of (iv||[])){
    const s=Math.max(s0,0)-.45, e=(e0===null?59:Math.min(e0,59))+.45;
    if(e>s){ const m=new T.Mesh(new T.PlaneGeometry(.46,(e-s)*SP),mat); m.rotation.x=-Math.PI/2; m.position.set(x,.015,-(s+e)/2*SP); bandGroup.add(m); meshes.push(m); }
  }
  const mesh=meshes[0]||null;
  const base=new T.Mesh(new T.PlaneGeometry(.46,LEN+.9),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.035,depthWrite:false}));
  base.rotation.x=-Math.PI/2; base.position.set(x,.01,-LEN/2); bandGroup.add(base);
  const cnt=orders.filter(o=>o.tags.includes(tag)).length;
  const [t,ar]=textTex(`${tag} ${cnt}`,56,500,use==='trend'?'#1f1f1f':'#aaaaaa');
  const lab=new T.Mesh(new T.PlaneGeometry(.42*ar,.42),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}));
  lab.rotation.set(-Math.PI/2,0,Math.PI/2); lab.position.set(x,.02,1+.42*ar/2); bandGroup.add(lab);
  const b={tag,iv,use,k,mesh,meshes,base,lab,mat,cnt}; bands.push(b);
  for(const o of [...meshes,base,lab]) o.userData.band=b;
});
const bandHits=bands.flatMap(b=>[...b.meshes,b.base,b.lab]);

/* ════════════ CAMERAS ════════════ */
const ortho=new T.OrthographicCamera(-1,1,1,-1,.1,500), persp=new T.PerspectiveCamera(60,1,.05,220), tmpCam=new T.OrthographicCamera(-1,1,1,-1,.1,500);
const ISO=new T.Vector3(34,30,22).normalize();
let W=1,H=1;
const cur={pos:new T.Vector3(40,60,40),tgt:new T.Vector3(0,0,0),h:20,up:new T.Vector3(0,1,0)};
const goal={pos:new T.Vector3(),tgt:new T.Vector3(),h:20,up:new T.Vector3(0,1,0)};
function boxOf(list,pad=0){const b=new T.Box3();for(const o of list){b.expandByPoint(new T.Vector3(o.x-.6,0,o.z-.6));b.expandByPoint(new T.Vector3(o.x+.6,.5+(o.level+1)*STEP0,o.z+.6));}b.min.subScalar(pad);b.max.addScalar(pad);return b;}
function fitIso(box,off=0,pad=1.12){
  const c=box.getCenter(new T.Vector3());
  tmpCam.position.copy(c).addScaledVector(ISO,100); tmpCam.up.set(0,1,0); tmpCam.lookAt(c); tmpCam.updateMatrixWorld(); tmpCam.matrixWorldInverse.copy(tmpCam.matrixWorld).invert();
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9; const v=new T.Vector3(), cc=c.clone().applyMatrix4(tmpCam.matrixWorldInverse);
  for(let i=0;i<8;i++){v.set(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z).applyMatrix4(tmpCam.matrixWorldInverse);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);}
  const a=W/H, usable=Math.max(.35,1-off);
  const h=Math.max(y1-y0,(x1-x0)/(a*usable))*pad;
  const right=new T.Vector3().setFromMatrixColumn(tmpCam.matrixWorld,0), up=new T.Vector3().setFromMatrixColumn(tmpCam.matrixWorld,1);
  const cx=(x0+x1)/2-cc.x, cy=(y0+y1)/2-cc.y;
  goal.tgt.copy(c).addScaledVector(right,cx-off*h*a/2).addScaledVector(up,cy);
  goal.pos.copy(goal.tgt).addScaledVector(ISO,100); goal.h=h; goal.up.set(0,1,0);
}
const panelOff=()=>W>820?Math.min(.42,470/W):0;
const ALLBOX=boxOf(orders,.5); ALLBOX.min.x=-17.5;

/* ════════════ STORY ════════════ */
const sections=[...document.querySelectorAll('.step')];
const story={white:2,bg:'',step:'intro',sec:null,p:0,month:-1,introOn:false,kw:null,tag:null,ending:0,bands:0,particlesTo:-1,pick:null};
// chapter nav
sections.forEach((s,i)=>{const b=document.createElement('button');b.innerHTML=`<span>${s.dataset.title}</span><i></i>`;b.onclick=()=>scrollTo({top:s.offsetTop+(i?innerHeight*.4:0),behavior:'smooth'});$('chapters').append(b);});
$('legendRow').innerHTML=CATS.map(c=>`<span><i style="background:${c.color}"></i>${c.ko}</span>`).join('');

document.querySelectorAll('[data-step="case"]').forEach(sec=>{
  const kw=sec.dataset.kw, [title,body]=CASES[kw];
  sec.querySelector('.caseBody').innerHTML=`<h2>${title} <span class="dash">—</span> ${kw}</h2><p>${body}</p>${kwSummary(kw)}<p class="muted">검색 관심도: 네이버 데이터랩 검색어트렌드, 일간 값의 월별 중앙값 · 키워드별 정점 = 100</p>`;
});
// flavor chips (hover = band highlight)
$('flavorChips').innerHTML=FLAVORS.map(t=>`<button data-tag="${t}"><i style="background:#2a2a2a;opacity:${useOf(t)==='trend'?1:.25}"></i>${t} ${orders.filter(o=>o.tags.includes(t)).length}</button>`).join('');
$('flavorChips').querySelectorAll('button').forEach(b=>{b.onmouseenter=()=>story.tag=b.dataset.tag;b.onmouseleave=()=>story.tag=null;b.onfocus=b.onmouseenter;b.onblur=b.onmouseleave;});
// audience chips
const kwSorted=[...KEYWORDS].sort((a,b)=>kwInfo[b].list.length-kwInfo[a].list.length);
$('pickChips').innerHTML=kwSorted.map(k=>`<button data-kw="${k}" class="${BUNDLE.has(k)?'nodata':''}"><i style="background:${catOf(kwInfo[k].cat).color}"></i>${k}</button>`).join('');
$('pickChips').querySelectorAll('button').forEach(b=>b.onclick=()=>{
  const k=b.dataset.kw; story.pick=story.pick===k?null:k;
  $('pickChips').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.kw===story.pick)));
  $('pickResult').innerHTML=story.pick?`<h2 style="font-size:20px;margin:6px 0 8px">${k}</h2>${kwSummary(k)}<p class="big" style="font-size:17px!important;margin-top:10px">당신의 ${k}는요?<br>유행이 지난 뒤에도 남아 있을까요?</p>`:'<p class="muted">메뉴를 고르면 그 음식의 유행 구간과 제 주문이 함께 나옵니다.</p>';
});
// ending counts
const nRemain=orders.filter(o=>!o.inTrend).length, nGone=orders.filter(o=>o.inTrend&&!o.hold).length, nHold=orders.filter(o=>o.hold).length;
$('endcount').innerHTML=`<div><b>${nRemain}</b>남은 큐브</div><div><b>${nGone}</b>흩어진 큐브</div><div><b>${nHold}</b>판단 보류</div>`;

function readStory(){
  const mid=H*.5; let sec=sections[0];
  for(const s of sections){const r=s.getBoundingClientRect(); if(r.top<=mid) sec=s;}
  const r=sec.getBoundingClientRect();
  const p=T.MathUtils.clamp((-r.top)/Math.max(1,r.height-H),0,1);
  return {sec,p};
}
let lastGoalKey='';
function applyStory(dt){
  const {sec,p}=readStory();
  const step=sec.dataset.step; story.step=step; story.p=p;
  if(sec!==story.sec){
    story.sec=sec;
    sections.forEach(s=>s.classList.toggle('active',s===sec));
    $('chapters').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-current',String(sections[i]===sec)));
  }
  for(const sub of sec.querySelectorAll('.sub')){
    const subs=[...sec.querySelectorAll('.sub')]; const i=subs.indexOf(sub);
    const a=+sub.dataset.at, b=subs[i+1]?+subs[i+1].dataset.at:2;
    sub.classList.toggle('on',p>=a&&p<b);
  }
  // per-step targets
  const idx=sections.indexOf(sec);
  const endIdx=sections.findIndex(s=>s.dataset.step==='ending'), flavorIdx=sections.findIndex(s=>s.dataset.step==='flavor');
  story.introOn = step==='intro' && p>.32;
  story.month = step==='intro' ? -1 : step==='timeline' ? p*61-1 : 99;
  story.particlesTo = step==='intro' ? -1 : step==='timeline' ? p*61-1 : 99;
  story.kw = step==='case' ? sec.dataset.kw : step==='audience' ? story.pick : null;
  const eT = idx<endIdx ? 0 : idx>endIdx ? 1 : T.MathUtils.clamp((p-.12)/.5,0,1);
  story.ending = eT;
  story.bands = idx>=flavorIdx ? 1 : 0;
  // 질문 섹션: 뒷배경 화이트 (큐브가 나타나면 아래쪽만 열어 큐브를 보여줌)
  tl.visible = step!=='intro';
  const wT = step==='intro' ? (story.introOn ? 1 : 2) : 0;
  story.white += (wT-story.white)*Math.min(1,dt*6);
  const w=story.white, a1=Math.min(1,w)*.96, a2=Math.max(0,w-1)*.96;
  const bg = w<.01 ? 'none' : `linear-gradient(to bottom, rgba(255,255,255,${a1}) 0%, rgba(255,255,255,${a1}) 46%, rgba(255,255,255,${a2}) 64%, rgba(255,255,255,${a2}) 100%)`;
  if(bg!==story.bg){ story.bg=bg; $('whiteout').style.background=bg; }
  $('privacy').classList.toggle('off', step!=='intro');   // 안내문구는 시작 화면에서만
  // HUD + intro caption
  const showHud = step==='timeline';
  $('hud').hidden=!showHud;
  if(showHud){ const m=T.MathUtils.clamp(Math.floor(story.month),0,59); $('hudM').textContent=ym(m); $('hudC').textContent=`주문한 날 ${orders.filter(o=>o.monthIndex<=m).length} / 243`; }
  const cap=$('introCaption');
  cap.style.opacity = story.introOn ? 1 : 0;
  if(story.introOn && !cap.innerHTML) cap.innerHTML=`<b>${FIRST.date} · ${FIRST.meal==='Lunch'?'점심':'저녁'} · ${FIRST.keyword}</b><br>첫 번째 큐브입니다. 큐브 하나는 그 음식을 주문한 하루입니다.`;
  // camera goals
  const off=panelOff();
  if(step==='intro'){ const key='intro'+W+H; if(key!==lastGoalKey){ lastGoalKey=key; const b=boxOf([FIRST],2.2); fitIso(b,0,1); goal.h=Math.max(goal.h,9);
      const upV=new T.Vector3().setFromMatrixColumn(tmpCam.matrixWorld,1); goal.tgt.addScaledVector(upV,goal.h*.2); goal.pos.copy(goal.tgt).addScaledVector(ISO,100); } }
  else if(step==='timeline'){
    lastGoalKey='';
    const m=T.MathUtils.clamp(story.month,0,59);
    const b=new T.Box3(new T.Vector3(-11,0,-(m+2.5)*SP),new T.Vector3(11,MAXH*1.1,-(m-13)*SP));
    fitIso(b,off,1.02);
  } else {
    const key=step+(story.kw||'')+W+H+(step==='flavor'?'f':'');
    if(key!==lastGoalKey){ lastGoalKey=key;
      if(story.kw){ fitIso(boxOf(kwInfo[story.kw].list,2.5),off,1.25); }
      else { fitIso(ALLBOX,off,1.02); }
    }
  }
}

/* ════════════ EXPLORE ════════════ */
let app='story', mode='iso', prevMode='iso', month=20;
const AX={x:[1,0,0,'Side'],y:[0,1,0,'Top'],z:[0,0,1,'Front']};
const hiddenCats=new Set(), hiddenMeals=new Set();
const ex={particles:true,bands:true,taste:false};
const sel=$('monthSel'); MONTHS.forEach((m,i)=>sel.add(new Option(m,i)));
for(const c of CATS){
  const b=document.createElement('button'); b.setAttribute('aria-pressed','true');
  b.innerHTML=`<img src="${TEX[c.key]}" alt=""><span>${c.en}<small>${c.ko}</small></span><span>${orders.filter(o=>o.category===c.key).length}</span>`;
  b.onclick=()=>{hiddenCats.has(c.key)?hiddenCats.delete(c.key):hiddenCats.add(c.key);b.setAttribute('aria-pressed',String(!hiddenCats.has(c.key)));updateTotal();};
  $('legend').append(b);
}
const tot=document.createElement('div'); tot.className='total'; $('legend').append(tot);
const shown=o=>!hiddenCats.has(o.category)&&!hiddenMeals.has(o.meal);
function updateTotal(){tot.textContent=orders.filter(shown).length+' cubes';}
updateTotal();
document.querySelectorAll('.chip[data-meal]').forEach(b=>b.onclick=()=>{const m=b.dataset.meal;hiddenMeals.has(m)?hiddenMeals.delete(m):hiddenMeals.add(m);b.setAttribute('aria-pressed',String(!hiddenMeals.has(m)));updateTotal();});
const toggle=(id,k)=>$(id).onclick=()=>{ex[k]=!ex[k];$(id).setAttribute('aria-pressed',String(ex[k]));};
toggle('fParticles','particles'); toggle('fBands','bands'); toggle('fTaste','taste');

function orthoGoal(){
  if(mode==='walk') return;
  const a=W/H;
  if(mode==='iso'){ const m=month; fitIso(new T.Box3(new T.Vector3(-17,0,-(m+8)*SP),new T.Vector3(11,MAXH*1.2,-(m-14)*SP)),0,1.0); return; }
  const [x,y,z]=AX[mode];
  if(mode==='y'){goal.tgt.set(-2.5,0,-LEN/2);goal.h=Math.max(LEN+10,36/a);goal.up.set(0,0,-1);}
  else if(mode==='x'){goal.tgt.set(0,MAXH*.5,-LEN/2);goal.h=Math.max(16,(LEN+14)/a);goal.up.set(0,1,0);}
  else {goal.tgt.set(0,MAXH*.5+.6,-month*SP);goal.h=Math.max(MAXH+6,30/a);goal.up.set(0,1,0);}
  goal.pos.copy(goal.tgt).addScaledVector(new T.Vector3(x,y,z),120);
}
const walk={x:0,z:0,yaw:0,pitch:-.06,eye:1.5}; let walkIntro=0; const introFrom={pos:new T.Vector3(),q:new T.Quaternion()}; const keys=new Set();
// 같은 뷰 버튼을 다시 누르면 2021.11 시작점으로 되돌림 (11.20 피드백)
function resetView(){
  goToMonth(0);
  if(mode==='walk'){ walk.x=0; walk.z=2.5; walk.yaw=0; walk.pitch=-.06; walkIntro=0; }
  orthoGoal();
  const btn=document.querySelector(`#seg [data-mode="${mode}"]`);
  if(btn){ btn.classList.remove('pulse'); void btn.offsetWidth; btn.classList.add('pulse'); }
}
function setMode(next){
  if(next===mode){ resetView(); return; }
  if(next==='walk'){ goToMonth(0);   // Walk는 어디서 들어가든 2021.11 시작점에서
    prevMode=mode==='walk'?'iso':mode; walk.x=0; walk.z=-month*SP+2.5; walk.yaw=0; walk.pitch=-.06;
    persp.position.copy(ortho.position).sub(cur.tgt).setLength(18).add(new T.Vector3(0,0,-month*SP)); persp.lookAt(0,0,-month*SP);
    introFrom.pos.copy(persp.position); introFrom.q.copy(persp.quaternion); walkIntro=.0001; }
  mode=next; keys.clear(); clearTip();
  const w=mode==='walk';
  document.querySelectorAll('#seg [data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  ['minimap','keys','esc','walkDate'].forEach(id=>$(id).hidden=!w);
  $('exhint').hidden=w; $('filters').hidden=w;
  $('exhint').textContent=mode==='iso'?'스크롤로 월 이동 · 카메라를 누르면 Walk':mode==='z'?'스크롤로 월 단면 이동':'스크롤로 월 이동';
  scene.fog.near=w?18:400; scene.fog.far=w?70:500;
  for(const s of sprites) s.visible=!w&&mode!=='y';
  for(const p of floorLabels) p.visible=w||mode==='y';
  orthoGoal();
}
function goToMonth(i,fromWalk=false){
  month=T.MathUtils.clamp(i,0,59); sel.value=month;
  if(mode==='walk'&&!fromWalk) walk.z=-month*SP+2.5;
  $('walkDate').textContent=ym(month)+' · '+orders.filter(o=>o.monthIndex===month&&shown(o)).length+'일';
  orthoGoal();
}
// 이야기 ↔ 공간 전환: 흰 로딩 화면으로 덮은 뒤 장면을 한 번에 바꾸고 걷어냄
// (카메라·큐브가 되감기듯 움직이는 '역재생' 느낌을 없앰, 11.20 피드백)
let snap=0, busy=false;
function curtain(text,swap){
  if(busy) return; busy=true;
  $('curtainText').textContent=text; $('curtain').classList.add('on'); clearTip();
  setTimeout(()=>{
    swap(); snap=3;                      // 다음 3프레임은 보간 없이 목표 상태로 바로
    setTimeout(()=>{ $('curtain').classList.remove('on'); busy=false; },380);
  },340);
}
function enterExplore(){
  curtain('공간으로 이동',()=>{
    app='explore'; document.body.classList.add('explore'); tl.visible=true; $('whiteout').style.background='none'; story.bg='none'; $('detail').hidden=true; detailKw=null;
    scrollTo(0,0); mode=''; setMode('iso'); goToMonth(0);
  });
}
function enterStory(){
  curtain('이야기로 돌아가기',()=>{
    if(mode==='walk') setMode('iso');
    app='story'; document.body.classList.remove('explore'); $('detail').hidden=true; detailKw=null; lastGoalKey='';
    for(const s of sprites) s.visible=true; for(const p of floorLabels) p.visible=false; scene.fog.near=400; scene.fog.far=500;
    const o=sections.find(s=>s.dataset.step==='outro'); scrollTo(0,o.offsetTop+innerHeight*.2);
  });
}
$('toExplore').onclick=enterExplore; $('toExplore2').onclick=enterExplore; $('toStory').onclick=enterStory;
document.querySelectorAll('#seg [data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
sel.onchange=()=>goToMonth(+sel.value);
// 카메라 핀: 시간축 시작점(2021.11)에 고정, 누르면 그 입구에서 Walk 시작
$('pinDate').textContent=ym(0)+' 시작점에서';
$('pin').onclick=()=>{ goToMonth(0); setMode('walk'); };
$('esc').onclick=()=>setMode(prevMode);

/* ════════════ INTERACTION ════════════ */
const ray=new T.Raycaster(); ray.params.Points.threshold=.35; const ptr=new T.Vector2();
let hovered=null, hoverBand=null, drag=null, detailKw=null;
function clearTip(){$('tip').hidden=true;hovered=null;hoverBand=null;renderer.domElement.style.cursor='';}
const camNow=()=>app==='explore'&&mode==='walk'?persp:ortho;
function showTip(html,x,y){const t=$('tip');t.innerHTML=html;t.hidden=false;t.style.left=Math.min(x,W-t.offsetWidth+10)+'px';t.style.top=Math.max(y-14,t.offsetHeight+6)+'px';}
function pick(e){
  const r=host.getBoundingClientRect(); ptr.set((e.clientX-r.left)/W*2-1,1-(e.clientY-r.top)/H*2);
  ray.setFromCamera(ptr,camNow());
  const cubeHit=ray.intersectObjects(cubes.filter(c=>c.visible&&c.userData.appear>.5&&c.material.opacity>.25),false)[0];
  if(cubeHit) return {cube:cubeHit.object};
  if(bandGroup.visible&&bandsVis>.5){const b=ray.intersectObjects(bandHits,false)[0]; if(b) return {band:b.object.userData.band};}
  if(particles.visible&&partVis>.3){const ph=ray.intersectObject(particles)[0]; if(ph&&pVisible[ph.index]) return {flow:PMETA[ph.index]};}
  return null;
}
let lastMoved=false;
renderer.domElement.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,moved:false};});
addEventListener('pointerup',()=>{lastMoved=!!drag?.moved;drag=null;});
renderer.domElement.addEventListener('pointermove',e=>{
  if(drag&&e.buttons&&(Math.abs(e.clientX-drag.x)+Math.abs(e.clientY-drag.y))>3){
    drag.moved=true;
    if(app==='explore'&&mode==='walk'){walk.yaw-=e.movementX*.004;walk.pitch=T.MathUtils.clamp(walk.pitch-e.movementY*.003,-1,.6);}
    clearTip(); return;
  }
  const h=pick(e); hovered=null; hoverBand=null;
  if(!h){clearTip();return;}
  renderer.domElement.style.cursor='pointer';
  if(h.cube){
    hovered=h.cube; const o=h.cube.userData, c=catOf(o.category);
    // 툴팁 순서(사양 ⑤): 주문일·점심/저녁 → 음식 키워드 → 앱 메뉴명·수량 → 맛 태그 → 그달 유행 여부
    showTip(`<b>${o.date} · ${o.meal==='Lunch'?'점심':'저녁'}</b><br>${o.keyword} <span class="t">· ${c.ko}</span><br>${o.menu}${o.tags.length?`<br>맛 태그: ${o.tags.join(', ')}`:''}<br><span class="t">${trendLines(o)}</span>`,e.clientX,e.clientY);
  } else if(h.band){
    hoverBand=h.band; const b=h.band;
    showTip(`<b>맛 유행 · ${b.tag}</b><br>${b.use==='trend'?'유행 구간 '+ivLabel(b.iv):b.use==='check'?'유행 구간 '+ivLabel(b.iv)+' · '+(checkInfo(b.tag)?.label||'확인 중')+(checkInfo(b.tag)?`<br><span class="t">※ ${checkInfo(b.tag).fn}</span>`:''):USE_LABEL[b.use]}<br><span class="t">이 맛이 들어간 내 큐브 ${b.cnt}개</span>`,e.clientX,e.clientY);
  } else if(h.flow){
    const f=h.flow; showTip(`<b>${ym(f.mi)} · ${catOf(f.cat).ko}</b><br>유행 구간에 있는 음식: ${f.kws.join(', ')}<br><span class="t">네이버 데이터랩 검색어트렌드</span>`,e.clientX,e.clientY);
  }
});
renderer.domElement.addEventListener('pointerleave',clearTip);
renderer.domElement.addEventListener('click',e=>{
  if(lastMoved){lastMoved=false;return;}
  const h=pick(e);
  if(h?.cube){ const o=h.cube.userData; detailKw=o.keyword;
    $('detail').innerHTML=`<button class="close" aria-label="닫기">×</button><h3>${o.keyword}</h3><div class="meta">${catOf(o.category).ko} · ${o.date} ${o.time} ${o.meal==='Lunch'?'점심':'저녁'}</div>${kwSummary(o.keyword)}`;
    $('detail').querySelector('.close').onclick=()=>{$('detail').hidden=true;detailKw=null;}; $('detail').hidden=false; }
  else { $('detail').hidden=true; detailKw=null; }
});
let wheelAcc=0;
host.addEventListener('wheel',e=>{
  if(app!=='explore') return;
  e.preventDefault();
  if(mode==='walk'){walk.z=T.MathUtils.clamp(walk.z+e.deltaY*.01,-LEN-1,4);return;}
  wheelAcc+=e.deltaY*(e.deltaMode===1?16:1);
  if(Math.abs(wheelAcc)>=40){goToMonth(month+Math.sign(wheelAcc));wheelAcc=0;}
},{passive:false});
const KEYMAP={w:'ArrowUp',a:'ArrowLeft',s:'ArrowDown',d:'ArrowRight',W:'ArrowUp',A:'ArrowLeft',S:'ArrowDown',D:'ArrowRight'};
addEventListener('keydown',e=>{
  if(e.key==='Escape'){ if(!$('detail').hidden){$('detail').hidden=true;detailKw=null;return;} if(app==='explore'&&mode==='walk'){setMode(prevMode);return;} }
  if(app!=='explore'||e.target.tagName==='SELECT') return;
  const k=KEYMAP[e.key]||e.key;
  if(mode==='walk'&&k.startsWith('Arrow')){e.preventDefault();keys.add(k);updKeys();}
  else if(k==='ArrowUp'||k==='ArrowRight'){e.preventDefault();goToMonth(month+1);}
  else if(k==='ArrowDown'||k==='ArrowLeft'){e.preventDefault();goToMonth(month-1);}
});
addEventListener('keyup',e=>{keys.delete(KEYMAP[e.key]||e.key);updKeys();});
addEventListener('blur',()=>{keys.clear();updKeys();});
function updKeys(){document.querySelectorAll('#keys .key').forEach(k=>k.classList.toggle('on',keys.has(k.dataset.k)));}
document.querySelectorAll('#keys .key').forEach(k=>{k.addEventListener('pointerdown',()=>{keys.add(k.dataset.k);updKeys();});['pointerup','pointerleave'].forEach(ev=>k.addEventListener(ev,()=>{keys.delete(k.dataset.k);updKeys();}));});

const mm=$('minimap').getContext('2d');
function drawMinimap(){
  mm.clearRect(0,0,440,352); mm.save(); mm.translate(220,176); mm.rotate(-Math.PI/7.5);
  const s=3.4,P=(x,z)=>[x*s*1.5,(z+LEN/2)*s];
  mm.strokeStyle='#cfcfcf';mm.lineWidth=2;mm.beginPath();mm.moveTo(...P(0,4));mm.lineTo(...P(0,-LEN-4));mm.stroke();
  for(const o of orders){if(o.level||!shown(o))continue;const[x,y]=P(o.x,o.z);mm.fillStyle=catOf(o.category).color;mm.fillRect(x-4,y-4,8,8);}
  const[px,py]=P(walk.x,walk.z);mm.fillStyle='#111';mm.beginPath();mm.arc(px,py,8,0,7);mm.fill();
  mm.translate(px,py);mm.rotate(-walk.yaw);mm.beginPath();mm.moveTo(0,-26);mm.lineTo(-9,-12);mm.lineTo(9,-12);mm.closePath();mm.fillStyle='#444';mm.fill();mm.restore();
}

/* ════════════ LOOP ════════════ */
const clock=new T.Clock(), eul=new T.Euler(0,0,0,'YXZ'), tq=new T.Quaternion(), tv=new T.Vector3(), white=new T.Color('#ffffff'), tc=new T.Color();
let E=0, bandsVis=0, partVis=0; const pVisible=new Uint8Array(PN);
const easeBack=t=>{const c1=1.70158,c3=c1+1;return t<=0?0:1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2);};
function resize(){W=innerWidth;H=innerHeight;renderer.setSize(W,H,false);persp.aspect=W/H;persp.updateProjectionMatrix();lastGoalKey='';if(app==='explore')orthoGoal();}
addEventListener('resize',resize);
function frame(){
  const dtr=Math.min(clock.getDelta(),.05), time=performance.now()/1000;
  const dt = snap>0 ? 10 : dtr;           // 전환 직후: 모든 보간을 즉시 완료
  const k = snap>0 ? 1 : 1-Math.pow(.002,dt);
  // global state
  let appearMonth, partTo, kwF=null, tagF=hoverBand?hoverBand.tag:null, eT, bandsT, partT;
  if(app==='story'){
    applyStory(dt);
    appearMonth=story.month; partTo=story.particlesTo; kwF=story.kw||detailKw; tagF=tagF||story.tag; eT=story.ending; bandsT=story.bands; partT=1;
  } else {
    appearMonth=99; partTo=99; kwF=detailKw; eT=ex.taste?1:0; bandsT=ex.bands?1:0; partT=ex.particles?1:0;
  }
  E+=(eT-E)*Math.min(1,dt*(app==='story'?10:2.5));
  bandsVis+=(bandsT-bandsVis)*Math.min(1,dt*5); partVis+=(partT-partVis)*Math.min(1,dt*5);
  const step=STEP0+(STEP1-STEP0)*E;
  // cubes
  let dIdx=0;
  for(const c of cubes){
    const o=c.userData;
    const aT = app==='story'&&story.step==='intro' ? (story.introOn&&o===FIRST?1:0) : (o.monthIndex<=appearMonth?1:0);
    o.appear+=(aT-o.appear)*Math.min(1,dt*(aT?6:12));
    o.fade+=((app==='explore'&&!shown(o)?0:1)-o.fade)*Math.min(1,dt*8);
    let dimT=1;
    if(hovered) dimT=c===hovered?1:.6;                                  // 사양 ⑤
    else if(tagF) dimT=o.tags.includes(tagF)?1:.3;                      // 사양 ⑥
    else if(kwF) dimT=o.keyword===kwF?1:.14;
    else if(app==='explore'&&mode==='z') dimT=o.monthIndex===month?1:.06;
    o.dim+=(dimT-o.dim)*Math.min(1,dt*9);
    o.lift+=((c===hovered?.15:0)-o.lift)*Math.min(1,dt*12);
    const local = o.inTrend&&!o.hold ? T.MathUtils.clamp(E*1.7-o.delay,0,1) : 0;   // ⑦ 분해
    const remain = !o.inTrend ? E : 0;                                            // ⑧ 남음
    const hold = o.hold ? E : 0;
    const pop=easeBack(o.appear);
    const s=Math.max(.001,pop*(1+.25*remain)*(1-.5*local));
    c.scale.setScalar(s);
    const half=.5*(1+.25*remain);
    c.position.y=half+o.level*step+(1-Math.min(1,o.appear*1.3))*2.2+o.lift;
    const op=c.material.userData.base*o.fade*o.dim*(1-local)*(1-.4*hold)*Math.min(1,o.appear*2);
    c.material.opacity=op; c.material.transparent=op<.999; c.material.depthWrite=op>.5;
    c.material.emissiveIntensity=.28*remain;
    c.visible=op>.01||local>0; c.castShadow=op>.5;
    // 외곽선: 호버·맛 하이라이트·남은 큐브(선명)·흩어진 큐브 흔적(15%)
    let eo=0;
    if(c===hovered) eo=1;
    else if(tagF&&o.tags.includes(tagF)&&o.fade>.5) eo=.9;
    else if(local>0) eo=.15*local*o.fade*Math.min(1,o.dim*1.5);
    else if(remain>0) eo=.55*remain*o.fade*o.dim;
    o.edge.material.opacity=eo; o.edge.visible=eo>.01&&o.appear>.5;
    o.edge.scale.setScalar(local>0?1/s:1);
    // 분해 입자
    if(o.inTrend&&!o.hold){
      const col=tc.set(catOf(o.category).color);
      for(let j=0;j<DK;j++,dIdx++){
        const live=local>0&&local<.995&&o.fade>.5;
        const ee=1-Math.pow(1-local,2);
        if(live){ dPos[dIdx*3]=o.x+dDir[dIdx*3]*ee*2.8+(rnd()-.5)*.02; dPos[dIdx*3+1]=c.position.y+dDir[dIdx*3+1]*ee*2.4+ee*1.2; dPos[dIdx*3+2]=o.z+dDir[dIdx*3+2]*ee*2.8; }
        else { dPos[dIdx*3+1]=-999; }
        const f=Math.pow(local,1.4); dCol[dIdx*3]=col.r+(1-col.r)*f; dCol[dIdx*3+1]=col.g+(1-col.g)*f; dCol[dIdx*3+2]=col.b+(1-col.b)*f;
      }
    }
  }
  dGeo.attributes.position.needsUpdate=true; dGeo.attributes.color.needsUpdate=true;
  // 사회 관심 입자
  for(let i=0;i<PN;i++){
    const f=PMETA[i], on=f.mi<=partTo+.5 && (app!=='explore'||!hiddenCats.has(f.cat));
    pVisible[i]=on?1:0;
    const ph=pDir[i*4+3], b=i*3;
    const sc=E*5;
    pPos[b]=pBase[b]+Math.sin(time*.5+ph)*.35+pDir[i*4]*sc;
    pPos[b+1]=pBase[b+1]+Math.sin(time*.8+ph*1.3)*.25+pDir[i*4+1]*sc;
    pPos[b+2]=pBase[b+2]+Math.cos(time*.4+ph)*.35+pDir[i*4+2]*sc;
    let fadeW = on ? Math.max(1-partVis, E*.85) : 1; // 0 = 카테고리 색, 1 = 배경(흰색)
    if(kwF&&!f.kws.includes(kwF)) fadeW=Math.max(fadeW,.75);
    if(!on){ pPos[b+1]=-999; }
    pCol[b]=pColBase[b]+(1-pColBase[b])*fadeW; pCol[b+1]=pColBase[b+1]+(1-pColBase[b+1])*fadeW; pCol[b+2]=pColBase[b+2]+(1-pColBase[b+2])*fadeW;
  }
  pGeo.attributes.position.needsUpdate=true; pGeo.attributes.color.needsUpdate=true;
  // 맛 띠
  bandGroup.visible=bandsVis>.02;
  for(const b of bands){ const hl=tagF===b.tag; b.mat.opacity=(hl?.55:.16*b.k)*bandsVis; b.base.material.opacity=.035*bandsVis; b.lab.material.opacity=bandsVis; }
  // camera
  let cam;
  if(app==='explore'&&mode==='walk'){
    const mx=(keys.has('ArrowRight')?1:0)-(keys.has('ArrowLeft')?1:0), mz=(keys.has('ArrowDown')?1:0)-(keys.has('ArrowUp')?1:0);
    if(mx||mz){const sp=5*dtr/Math.hypot(mx,mz);walk.x+=(mx*Math.cos(walk.yaw)+mz*Math.sin(walk.yaw))*sp;walk.z+=(-mx*Math.sin(walk.yaw)+mz*Math.cos(walk.yaw))*sp;}
    walk.x=T.MathUtils.clamp(walk.x,-1.3,1.3); walk.z=T.MathUtils.clamp(walk.z,-LEN-1,4);
    const m=T.MathUtils.clamp(Math.round(-walk.z/SP),0,59); if(m!==month) goToMonth(m,true);
    eul.set(walk.pitch,walk.yaw,0); tq.setFromEuler(eul); tv.set(walk.x,walk.eye+(keys.size?Math.sin(time*4)*.025:0),walk.z);
    if(walkIntro>0&&walkIntro<1){walkIntro=Math.min(1,walkIntro+dt/1.4);const e=1-Math.pow(1-walkIntro,3);persp.position.lerpVectors(introFrom.pos,tv,e);persp.quaternion.slerpQuaternions(introFrom.q,tq,e);}
    else{persp.position.copy(tv);persp.quaternion.copy(tq);}
    cam=persp; drawMinimap();
  } else {
    cur.pos.lerp(goal.pos,k); cur.tgt.lerp(goal.tgt,k); cur.h+=(goal.h-cur.h)*k; cur.up.lerp(goal.up,k).normalize();
    const a=W/H; ortho.left=-cur.h*a/2; ortho.right=cur.h*a/2; ortho.top=cur.h/2; ortho.bottom=-cur.h/2;
    ortho.position.copy(cur.pos); ortho.up.copy(cur.up); ortho.lookAt(cur.tgt); ortho.updateProjectionMatrix(); cam=ortho;
  }
  // 점 크기: 정사영에서는 픽셀 단위라 월드 크기 → 픽셀로 환산
  const pxPerUnit = cam===ortho ? H/cur.h : 1;
  particles.material.size=.3*pxPerUnit*(cam===ortho?1:1); dPoints.material.size=.24*pxPerUnit;
  renderer.render(scene,cam);
  // walk pin
  if(app==='explore'&&mode==='iso'&&$('detail').hidden){const p=new T.Vector3(0,0,0).project(ortho);const v=Math.abs(p.x)<.9&&Math.abs(p.y)<.85;$('pin').hidden=!v;if(v){$('pin').style.left=((p.x+1)*W/2)+'px';$('pin').style.top=((1-p.y)*H/2+8)+'px';}}
  else $('pin').hidden=true;
  if(snap>0) snap--;
  requestAnimationFrame(frame);
}
resize();
applyStory(0); cur.pos.copy(goal.pos); cur.tgt.copy(goal.tgt); cur.h=goal.h*1.4;
requestAnimationFrame(frame);
window.__fa={get app(){return app},get mode(){return mode},story,orders,kwInfo,setMode,enterExplore,enterStory};
}
