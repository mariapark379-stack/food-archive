// data/ 폴더의 파일을 읽어 웹에서 쓰는 형태로 바꿉니다.
// 사회 데이터: 네이버 데이터랩 검색어트렌드를 키워드별 엑셀로 직접 내려받아 월별 중앙값으로 정리(각 키워드 정점 = 100).
//   trend_monthly.csv  행 = 월(2016-01~2026-11), 열 = 키워드 46개
//   trend.json         키워드별 정점·유행 구간·판정과 웹에서의 쓰임(use)
//     use: trend    = 유행 구간으로 사용 (입자, 분해, 세 갈래 판정에 반영)
//          check    = 여러 번 오름·긴 구간·짧은 급등 등 확인 필요 → 표시만, 판정에는 쓰지 않음
//          seasonal = 계절 반복(빙수·딸기라떼) → 유행으로 보지 않음
//          always   = 상시형(일상 음식) → 유행 구간 없음

const START = { y: 2021, m: 11 };                 // monthIndex 0 = 2021.11
export const ym = i => { const d = new Date(START.y, START.m - 1 + i, 1); return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0'); };
const toIndex = s => { const [y, m] = s.split(/[.-]/).map(Number); return (y - START.y) * 12 + (m - START.m); };

async function getJSON(path) {
  const r = await fetch(path);
  if (!r.ok) throw new Error(path + ' 을(를) 읽을 수 없습니다 (' + r.status + ')');
  return r.json();
}
async function getCSV(path) {
  const r = await fetch(path);
  if (!r.ok) return null;
  const text = (await r.text()).replace(/^﻿/, '').trim();
  const [head, ...lines] = text.split(/\r?\n/);
  return { cols: head.split(',').map(s => s.trim()), rows: lines.map(l => l.split(',')) };
}

export async function loadData() {
  const [rawOrders, foods, articles, trend, monthly] = await Promise.all([
    getJSON('data/orders.json'), getJSON('data/foods.json'),
    getJSON('data/articles.json?v=20261218a').catch(() => []), getJSON('data/trend.json'), getCSV('data/trend_monthly.csv'),
  ]);
  const CATS = foods.categories;
  const catByKo = Object.fromEntries(CATS.map(c => [c.ko, c.key]));
  const catOf = k => CATS.find(c => c.key === k);
  const MONTHS = Array.from({ length: 60 }, (_, i) => ym(i));
  const FLAVORS = foods.flavors;
  const BUNDLE = new Set(foods.bundle);

  const orders = rawOrders.map(o => ({
    monthIndex: toIndex(o.date.slice(0, 7)), meal: o.meal === '저녁' ? 'Dinner' : 'Lunch',
    category: catByKo[o.category], keyword: o.keyword, date: o.date, time: o.time, menu: o.menu, tags: o.tags || [],
  }));

  // 월별 곡선: SERIES[키워드][monthIndex] (화면 구간 0~59)
  const SERIES = {};
  if (monthly) {
    const idx = monthly.rows.map(r => toIndex(r[0].trim()));
    monthly.cols.forEach((col, ci) => {
      if (!ci) return;
      const arr = new Array(60).fill(null);
      monthly.rows.forEach((r, ri) => { const m = idx[ri]; if (m >= 0 && m < 60) arr[m] = Number(r[ci]); });
      SERIES[col] = arr;
    });
  }

  // 전체 기간 곡선(2016.01~): 확인 필요 갈래별 작은 그래프에 사용
  const SERIES_ALL = {}; let ALL_MIN = 0, ALL_MAX = 59;
  if (monthly) {
    const idx = monthly.rows.map(r => toIndex(r[0].trim()));
    ALL_MIN = Math.min(...idx); ALL_MAX = Math.max(...idx);
    monthly.cols.forEach((col, ci) => { if (ci) SERIES_ALL[col] = monthly.rows.map((r, ri) => [idx[ri], Number(r[ci])]); });
  }

  // 유행 구간: 판정에 쓰는 것(INTERVAL)과 표시만 하는 것(SHOWN)
  const T = trend;
  const INTERVAL = {}, SHOWN = {};
  for (const [k, v] of Object.entries(T)) {
    const ivs = v.intervals.map(([s, e]) => [s, e >= 60 ? null : e]);   // 2026.11까지 이어지면 진행 중
    if (v.use === 'trend') INTERVAL[k] = ivs;
    if (v.use === 'trend' || v.use === 'check') SHOWN[k] = ivs;
  }
  const useOf = k => BUNDLE.has(k) ? 'bundle' : (T[k]?.use || 'pending');
  const inIv = (ivs, mi) => !!ivs && ivs.some(([s, e]) => mi >= s && (e === null || mi <= e));
  const ivLabel = ivs => ivs ? ivs.map(([s, e]) => s === e ? ym(s) : `${ym(s)} – ${e === null ? '진행 중' : ym(e)}`).join(', ') : '';
  const isProv = () => false;
  const anyProvisional = false;
  const USE_LABEL = {
    bundle: '사회 데이터 없음 (묶음 분류)', pending: '데이터랩 수집 전',
    always: '상시형 · 일상 음식이라 유행 구간 없음', seasonal: '계절 반복 · 유행으로 보지 않음', check: '유행 구간 확인 중',
  };

  // 확인 필요(check) 키워드를 작은 갈래로 나누고, 갈래마다 짧은 각주를 붙입니다.
  const CHECK_GROUPS = {
    multi: { name: '여러 번 오름', fn: '검색 관심도가 한 번이 아니라 여러 번 정점의 절반을 넘었습니다. 계절·행사로 되풀이된 것인지 한 번의 유행인지 아직 가르지 못해 판정에서 뺐습니다.' },
    long:  { name: '긴 구간', fn: '정점의 절반을 넘은 기간이 1년 넘게 이어졌습니다. 짧게 끓어오른 유행보다 서서히 자리 잡은 음식에 가까울 수 있어 유행 구간으로 단정하지 않았습니다.' },
    spike: { name: '짧은 급등', fn: '한두 달만 갑자기 치솟았습니다. 방송·광고 같은 일회성 화제일 수 있어, 근거가 되는 기사를 찾기 전까지 유행으로 세지 않았습니다.' },
    flavor:{ name: '맛 태그', fn: '맛 이름은 여러 음식에 두루 쓰여, 검색 곡선이 실제 맛 유행을 그대로 보여주는지 확인이 더 필요합니다.' },
  };
  const CHECK_EXTRA = {
    '밤': '‘밤’은 음식이 아닌 뜻으로도 많이 검색되어 검색어를 다시 정하는 중입니다.',
    '소금': '‘소금’은 음식이 아닌 맥락으로도 많이 검색되어 검색어를 다시 정하는 중입니다.',
  };
  const checkGroupOf = k => {
    const v = T[k]; if (!v || v.use !== 'check') return null;
    if (FLAVORS.includes(k) && !/확인/.test(v.verdict)) return 'flavor';
    if (/여러 번/.test(v.verdict)) return 'multi';
    if (/긴 구간/.test(v.verdict)) return 'long';
    if (/짧은 급등/.test(v.verdict)) return 'spike';
    return 'flavor';
  };
  const CHECK_MEMBERS = {};
  for (const k of Object.keys(T)) { const g = checkGroupOf(k); if (g) (CHECK_MEMBERS[g] ||= []).push(k); }
  const checkInfo = k => { const g = checkGroupOf(k); if (!g) return null; const G = CHECK_GROUPS[g]; return { key: g, members: CHECK_MEMBERS[g], name: G.name, label: '확인 필요 · ' + G.name, fn: G.fn + (CHECK_EXTRA[k] ? ' ' + CHECK_EXTRA[k] : '') }; };
  const useText = k => { const ci = checkInfo(k); return ci ? ci.label : USE_LABEL[useOf(k)]; };

  const KEYWORDS = [...new Set(orders.map(o => o.keyword))];
  const kwInfo = {};
  for (const kw of KEYWORDS) {
    const list = orders.filter(o => o.keyword === kw).sort((a, b) => a.monthIndex - b.monthIndex);
    const first = list[0].monthIndex, last = list[list.length - 1].monthIndex;
    const use = useOf(kw), ivs = INTERVAL[kw];
    const ci = checkInfo(kw);
    let branch = use, label = ci ? ci.label : USE_LABEL[use], note = '';
    if (use === 'trend') {
      const hit = ivs.find(([s, e]) => first >= s && (e === null || first <= e));
      if (hit && hit[1] === null) { branch = 'hold'; label = '진행 중 · 판단 보류'; }
      else if (hit) { if (last <= hit[1] + 3) { branch = 'ended'; label = '유행과 함께 끝난 것'; } else { branch = 'left'; label = '유행이 남긴 취향'; } }
      else { branch = 'mine'; label = '원래 내 취향'; note = first < ivs[0][0] ? '유행보다 먼저 시작' : '유행이 지난 뒤 시작'; }
    }
    kwInfo[kw] = { list, first, last, iv: ivs || null, shown: SHOWN[kw] || null, use, branch, label, note, cat: list[0].category, t: T[kw] || null, articles: articles.filter(a => a.keyword === kw), check: ci };
  }
  for (const o of orders) {
    o.kwTrend = inIv(INTERVAL[o.keyword], o.monthIndex);
    o.tagTrend = o.tags.filter(t => inIv(INTERVAL[t], o.monthIndex));
    const ongoing = ivs => ivs.some(([s, e]) => e === null && o.monthIndex >= s);
    const endedHit = (o.kwTrend && !ongoing(INTERVAL[o.keyword])) || o.tagTrend.some(t => !ongoing(INTERVAL[t]));
    // 확인 필요(check) 키워드·맛의 구간 안 주문 → 판단 보류(반투명), 유행으로도 취향으로도 세지 않음
    o.checkHit = (useOf(o.keyword) === 'check' && inIv(SHOWN[o.keyword], o.monthIndex)) || o.tags.some(t => useOf(t) === 'check' && inIv(SHOWN[t], o.monthIndex));
    o.inTrend = o.kwTrend || o.tagTrend.length > 0 || o.checkHit;
    o.hold = o.inTrend && !endedHit;
  }
  function trendLines(o) {
    const out = [];
    const u = useOf(o.keyword);
    if (u === 'trend') out.push(o.kwTrend ? `그달 유행 중 (${o.keyword})` : '그달 유행 구간 밖');
    else out.push(useText(o.keyword));
    for (const t of o.tags) {
      const tu = useOf(t);
      out.push(tu === 'trend' ? (inIv(INTERVAL[t], o.monthIndex) ? `맛 유행 중 (${t})` : `${t}: 유행 구간 밖`) : `${t}: ${useText(t)}`);
    }
    return out.join(' · ');
  }
  const TEX = Object.fromEntries(CATS.map(c => [c.key, c.texture]));
  return { CATS, catOf, MONTHS, ym, FLAVORS, BUNDLE, orders, INTERVAL, SHOWN, SERIES, TREND: T, useOf, USE_LABEL, isProv, anyProvisional, inIv, ivLabel, KEYWORDS, kwInfo, trendLines, TEX, CASES: foods.cases, articles, checkInfo, useText, SERIES_ALL, ALL_MIN, ALL_MAX };
}
