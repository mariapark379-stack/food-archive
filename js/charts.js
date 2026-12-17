// 키워드별 그래프: 검색 관심도 곡선(데이터랩, 정점 = 100) + 유행 구간 음영 + 내 주문(사각형)
export function makeCharts(D){
const {INTERVAL,SHOWN,SERIES,TREND,useOf,USE_LABEL,orders,kwInfo,catOf,MONTHS,ym,ivLabel,checkInfo,SERIES_ALL,ALL_MIN,ALL_MAX}=D;

function chart(kw,{tag=null,w=340,h=150}={}){
  const key=tag||kw, use=useOf(key), ivs=SHOWN[key], series=SERIES[key];
  const list=tag?orders.filter(o=>o.tags.includes(tag)):kwInfo[kw].list;
  const color=tag?'#1f1f1f':catOf(kwInfo[kw].cat).color;
  const x=i=>18+i*(w-30)/59, base=h-26, TOP=30, sq=Math.min(6,(w-30)/60-1);   // TOP: 라벨과 음영 사이 여백
  const y=v=>base-(v/100)*(base-TOP-2);
  const per=new Array(60).fill(0); list.forEach(o=>per[o.monthIndex]++);
  let s=`<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${key} 검색 관심도와 내 주문">`;
  // 유행 구간 음영 (trend 진하게, check 옅게)
  let label=null, outside=[];
  if(ivs){
    for(const [s0,e0] of ivs){
      const a=Math.max(s0,0), b=e0===null?59:Math.min(e0,59);
      if(b<0||a>59){ outside.push([s0,e0]); continue; }
      const rx=x(a)-sq/2-1, rw=x(b)-x(a)+sq+2;
      s+=`<rect x="${rx}" y="${TOP}" width="${rw}" height="${base-TOP}" fill="#1f1f1f" opacity="${use==='trend'?.1:.045}"/>`;
      if(!label) label={cx:Math.min(Math.max(rx+rw/2,52),w-52)};
    }
  }
  const tagText = use==='trend' ? '유행 구간' : use==='check' ? (checkInfo(key)?.label||'유행 구간 · 확인 중') : USE_LABEL[use];
  if(label) s+=`<text x="${label.cx}" y="${TOP-8}" font-size="9" fill="#666" text-anchor="middle">${tagText}</text>`;
  else s+=`<text x="18" y="${TOP-8}" font-size="9" fill="${use==='trend'?'#666':'#999'}">${outside.length?`← ${tagText} ${ivLabel(outside)}`:tagText}</text>`;
  if(label&&outside.length) s+=`<text x="18" y="${TOP+10}" font-size="8.5" fill="#999">← ${ivLabel(outside)}</text>`;
  // 검색 관심도 곡선
  if(series){
    s+=`<line x1="${x(0)}" x2="${x(59)}" y1="${y(50)}" y2="${y(50)}" stroke="#bbb" stroke-dasharray="2 3"/>`;
    s+=`<text x="${w-6}" y="${y(50)-3}" font-size="8" fill="#aaa" text-anchor="end">50</text>`;
    const pts=series.map((v,i)=>v==null?null:`${x(i).toFixed(1)},${y(v).toFixed(1)}`).filter(Boolean).join(' ');
    s+=`<polyline points="${pts}" fill="none" stroke="#1f1f1f" stroke-width="1.3" stroke-linejoin="round" opacity=".75"/>`;
  }
  // 내 주문
  per.forEach((n,i)=>{for(let k=0;k<n;k++) s+=`<rect x="${x(i)-sq/2}" y="${base-(k+1)*(sq+1)}" width="${sq}" height="${sq}" rx="1" fill="${color}"/>`;});
  s+=`<line x1="12" x2="${w-6}" y1="${base+.5}" y2="${base+.5}" stroke="#bbb"/>`;
  ['2022','2023','2024','2025','2026'].forEach(yy=>{const i=MONTHS.indexOf(yy+'.01');s+=`<line x1="${x(i)}" x2="${x(i)}" y1="${base}" y2="${base+4}" stroke="#bbb"/><text x="${x(i)}" y="${base+15}" font-size="9.5" fill="#888" text-anchor="middle">${yy}</text>`;});
  return s+'</svg>';
}
// 확인 필요 갈래의 작은 그래프: 같은 갈래 키워드들의 전체 기간(2016~) 곡선 + 옅은 구간 음영
function mini(kw,cur){
  const w=104,h=46,top=14,base=h-4, span=Math.max(1,ALL_MAX-ALL_MIN);
  const x=i=>2+(i-ALL_MIN)/span*(w-4), y=v=>base-(v/100)*(base-top);
  const ser=SERIES_ALL[kw]||[], t=TREND[kw];
  let g=`<svg viewBox="0 0 ${w} ${h}" class="mini${kw===cur?' on':''}" role="img" aria-label="${kw} 검색 관심도 2016–2026">`;
  for(const [a,b] of (t?.intervals||[])) g+=`<rect x="${x(a)}" y="${top}" width="${Math.max(1.5,x(b)-x(a))}" height="${base-top}" fill="#1f1f1f" opacity=".1"/>`;
  g+=`<polyline points="${ser.filter(p=>!isNaN(p[1])).map(([i,v])=>x(i).toFixed(1)+','+y(v).toFixed(1)).join(' ')}" fill="none" stroke="#1f1f1f" stroke-width="${kw===cur?1.2:.8}" opacity="${kw===cur?.9:.55}"/>`;
  g+=`<text x="2" y="9" font-size="9" fill="${kw===cur?'#1f1f1f':'#888'}" font-weight="${kw===cur?600:400}">${kw}</text></svg>`;
  return g;
}
function checkNote(ci,cur){
  return `<div class="fn"><p><b>※ ${ci.name}</b> ${ci.fn}</p><div class="minis">${ci.members.map(k=>mini(k,cur)).join('')}</div><p class="fn-axis">같은 갈래 키워드 · 2016 – 2026 검색 관심도 · 음영 = 정점의 절반을 넘은 구간</p></div>`;
}
function legend(){return `<div class="chart-legend"><span><i class="ln"></i>검색 관심도 (정점 = 100)</span><span><i class="sq"></i>내 주문</span></div>`;}

function kwSummary(kw){
  const k=kwInfo[kw], c=catOf(k.cat), t=k.t;
  const grey=['bundle','pending','always','seasonal','check'].includes(k.branch);
  const ivText = k.iv ? ivLabel(k.iv) : (k.shown ? ivLabel(k.shown)+' (확인 중)' : '없음');
  return `<span class="verdict" style="background:${grey?'#999':'#1f1f1f'}">${k.label}</span>${k.note?` <span class="muted">${k.note}</span>`:''}
  <dl class="facts"><dt>카테고리</dt><dd>${c.ko}</dd><dt>주문한 날</dt><dd>${k.list.length}일 · ${ym(k.first)} – ${ym(k.last)}</dd>
  ${t?`<dt>검색 정점</dt><dd>${t.peak.replace('-','.')}</dd>`:''}<dt>유행 구간</dt><dd>${ivText}</dd></dl>${chart(kw)}${t?legend():''}${k.check?checkNote(k.check,kw):''}${articleList(k.articles)}`;
}
// 기사 각주 (data/articles.json): 제목 + 매체·날짜 + 원문 링크. summary는 직접 쓴 문장만(선택).
function articleList(list){
  if(!list||!list.length) return '';
  return `<div class="notes"><div class="notes-h">각주 · 왜 유행했나</div>${list.map(a=>a.none?`<p><span>※ ${a.summary}</span></p>`:`<p><a href="${a.url}" target="_blank" rel="noopener">${a.title}</a><br><span>${a.outlet} · ${a.date}</span>${a.summary?`<br>${a.summary}`:''}</p>`).join('')}</div>`;
}
return {chart,kwSummary,checkNote};
}
