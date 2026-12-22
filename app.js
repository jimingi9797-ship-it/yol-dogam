/* ═══════════════════════════════════════════════════════════════
   yol 도감 — 실시간 GBIF · Paleobiology Database · Wikipedia 연동
   ═══════════════════════════════════════════════════════════════ */
(() => {
'use strict';

const META = window.YOL_META;
const CURATED = window.YOL_CURATED;
const BK = META.backbone;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ── 분류 메타 파생 ─────────────────────────────────────────── */
const CAT_BY_ID = new Map(META.categories.map(c => [c.id, c]));
const SUB_BY_ID = new Map();
META.categories.forEach(c => c.subs.forEach(s => SUB_BY_ID.set(s.id, { ...s, cat: c.id, catKo: c.ko })));
const CURATED_BY_ID = new Map(CURATED.map(c => [c.id, c]));
const CURATED_BY_SCI = new Map();
CURATED.forEach(c => {
  if (!CURATED_BY_SCI.has(c.sci.toLowerCase())) CURATED_BY_SCI.set(c.sci.toLowerCase(), c);
});
const FEATURED_ORDER = ['tyrannosaurus', 'diplodocus', 'hatzegopteryx', 'homo_sapiens', 'lion', 'great_white_shark', 'tardigrade', 'trilobita', 'ammonoidea', 'mammuthus', 'triceratops', 'spinosaurus', 'ginkgo', 'amanita', 'bacteriophage', 'sars_cov_2'];
const FEATURED = FEATURED_ORDER.map(id => CURATED_BY_ID.get(id)).filter(Boolean)
  .concat(CURATED.filter(c => c.featured && !FEATURED_ORDER.includes(c.id)));

/* 대표 종 전용 레트로 도트 캐릭터 스프라이트 (assets/pixel/manifest.js) */
const PIXEL_SPRITES = window.YOL_PIXEL_SPRITES || {};
function pixelSpriteOf(it) {
  if (!it) return null;
  const id = it.curatedId || it.id;
  return (id && PIXEL_SPRITES[id]) ? PIXEL_SPRITES[id] : null;
}

/* 색상/라벨 helpers */
const statusKo = s => (s === 'extinct' ? '멸종' : s === 'extant' ? '현존' : '확인중');
const statusCls = s => (s === 'extinct' ? 'badge-extinct' : s === 'extant' ? 'badge-extant' : 'badge-unknown');
function catKo(id) { const c = CAT_BY_ID.get(id); return c ? c.ko : ''; }
function subKo(id) { const s = SUB_BY_ID.get(id); return s ? s.ko : ''; }
function catSubLabel(it) {
  if (it.curatedId) {
    const c = CURATED_BY_ID.get(it.curatedId);
    if (c) return `${catKo(c.cat)} · ${subKo(c.sub)}`;
  }
  if (it.sub && SUB_BY_ID.get(it.sub)) {
    const s = SUB_BY_ID.get(it.sub);
    return `${s.catKo} · ${s.ko}`;
  }
  if (it.cat && it.catKo) return it.catKo;
  if (it.cat) return catKo(it.cat);
  return '실시간 DB';
}
function viewerTitle(it) {
  const s = (it.sci || '').trim();
  return (s.split(' ')[0] || it.ko || '').replace(/[()]/g, '');
}

/* ── 상태 ───────────────────────────────────────────────────── */
const state = {
  query: '',
  cat: 'all',
  sub: 'all',
  period: 'all',
  status: 'all',
  showAllSubs: false,
  dot: false,
  dotRes: 96,
  showcaseIndex: 0,
  curatedLimit: 24,
  totalSpecies: null,
  live: { mode: 'idle', title: '', query: '', subId: null, items: [], loading: false, loadingMore: false, error: null, offset: 0, total: null, canMore: false, more: null, note: '' },
  modal: null,
  _curatedFull: [],
  _liveVisible: []
};
try {
  state.dot = localStorage.getItem('yol_dot') === '1';
  const r = +(localStorage.getItem('yol_dot_res') || 96);
  if ([64, 96, 128].includes(r)) state.dotRes = r;
} catch (e) {}

/* ── 네트워크 (메모리 캐시 + 타임아웃) ──────────────────────── */
const netCache = new Map();
async function getJSON(url, opts = {}) {
  if (netCache.has(url)) return netCache.get(url);
  const timeout = opts.timeout || 18000;
  const p = (async () => {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeout);
    try {
      const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  })();
  netCache.set(url, p);
  try {
    return await p;
  } catch (e) {
    netCache.delete(url);
    throw e;
  }
}

/* ── 지질시대 문자열 (PBDB) ─────────────────────────────────── */
const PERIOD_BOUNDS = [
  ['paleozoic', 538.8, 251.902, '고생대'],
  ['triassic', 251.902, 201.4, '트라이아스기'],
  ['jurassic', 201.4, 145.0, '쥐라기'],
  ['cretaceous', 145.0, 66.0, '백악기'],
  ['paleogene', 66.0, 23.03, '팔레오기'],
  ['neogene', 23.03, 2.58, '네오기'],
  ['pleistocene', 2.58, 0.0117, '플라이스토세'],
  ['holocene', 0.0117, 0.0, '홀로세/현재']
];
const PERIOD_ORDER = ['precambrian', 'paleozoic', 'triassic', 'jurassic', 'cretaceous', 'paleogene', 'neogene', 'pleistocene', 'holocene'];
const PRECAMBRIAN_NAMES = [
  [4000, '명왕누대'], [2500, '시생누대'], [1600, '고원생대'], [1000, '중원생대'],
  [720, '토니아기'], [635, '크리오제니아기'], [538.8, '에디아카라기']
];
function fmtMa(ma) {
  const man = Math.round(ma * 100);
  if (man >= 10000) {
    const eok = Math.floor(man / 10000), rem = man % 10000;
    return `${eok}억` + (rem ? ` ${rem.toLocaleString('ko-KR')}만` : '');
  }
  if (man <= 0) return '0만';
  return `${man.toLocaleString('ko-KR')}만`;
}
function periodOfMa(ma) {
  if (ma == null) return null;
  for (const [key, hi, lo, label] of PERIOD_BOUNDS) {
    if (lo <= ma && ma < hi) return { key, label, hi, lo };
  }
  if (ma > 538.8) {
    for (const [lim, nm] of PRECAMBRIAN_NAMES) {
      if (ma > lim) return { key: 'precambrian', label: nm, hi: Math.min(lim, 4600), lo: 538.8 };
    }
  }
  return null;
}
function periodKeysForMa(fea, lla) {
  if (fea == null || lla == null) return [];
  const hi = Math.max(fea, lla), lo = Math.min(fea, lla);
  const keys = [];
  if (hi > 538.8) keys.push('precambrian');
  for (const [key, bHi, bLo] of PERIOD_BOUNDS) {
    if (lo < bHi && hi >= bLo) keys.push(key);
  }
  return [...new Set(keys)];
}
function periodKeysFromStages(tei, tli, fea, lla) {
  const si = META.stageInfo;
  const i1 = si[tei], i2 = si[tli || tei];
  if (i1 && i2) {
    let a = PERIOD_ORDER.indexOf(i1[0]), b = PERIOD_ORDER.indexOf(i2[0]);
    if (a < 0 || b < 0) return periodKeysForMa(fea, lla);
    if (a > b) [a, b] = [b, a];
    return PERIOD_ORDER.slice(a, b + 1);
  }
  return periodKeysForMa(fea, lla);
}
function periodLabelFromPbdb(pb, isExtant) {
  if (!pb) return isExtant ? '홀로세/현재 (현존)' : null;
  if (isExtant) {
    return (pb.fea != null && pb.fea <= 2.58) ? '플라이스토세 ~ 현재 (현존)' : '홀로세/현재 (현존)';
  }
  const fea = pb.fea, lla = pb.lla;
  if (fea == null || lla == null) return null;
  const si = META.stageInfo;
  const i1 = si[pb.tei], i2 = si[pb.tli || pb.tei];
  let head;
  if (i1 && i2) {
    if (i1[1] === i2[1]) {
      const part = (i1[2] && i2[2] && i1[2] === i2[2]) ? ' ' + i1[2] : '';
      head = i1[1] + part;
    } else {
      const l2 = i2[1] === '홀로세/현재' ? '홀로세' : i2[1];
      head = `${i1[1]} ~ ${l2}`;
    }
  } else {
    const p1 = periodOfMa(fea);
    const p2 = periodOfMa(lla > 0 ? lla : 0.005);
    if (!p1 || !p2) return null;
    if (p1.key === p2.key) {
      const mid = (p1.hi + p1.lo) / 2;
      let part = '';
      if (p1.hi > p1.lo + 0.02 && p1.hi < 4600) {
        if (fea > mid && lla > mid) part = ' 전기';
        else if (fea < mid && lla < mid) part = ' 후기';
      }
      head = p1.label + part;
    } else {
      const l2 = p2.label === '홀로세/현재' ? '홀로세' : p2.label;
      head = `${p1.label} ~ ${l2}`;
    }
  }
  let tail;
  if (lla <= 0.0001) tail = `약 ${fmtMa(fea)} 년 전~홀로세`;
  else if (Math.abs(fea - lla) < 0.01) tail = `약 ${fmtMa(fea)} 년 전`;
  else tail = `약 ${fmtMa(fea)}~${fmtMa(lla)} 년 전`;
  return `${head} (${tail})`;
}

/* ── 위키백과 / 위키데이터 / PBDB 배치 조회 ─────────────────── */
async function wikiBatch(lang, titles, size = 400) {
  const out = {};
  const uniq = [...new Set((titles || []).filter(Boolean))].slice(0, 40);
  for (let i = 0; i < uniq.length; i += 20) {
    const chunk = uniq.slice(i, i + 20);
    const p = new URLSearchParams({
      action: 'query', format: 'json', origin: '*',
      prop: 'extracts|pageimages|pageprops', inprop: 'url',
      exintro: '1', explaintext: '1', exlimit: '20', pithumbsize: String(size),
      titles: chunk.join('|'), redirects: '1'
    });
    let d;
    try { d = await getJSON(`https://${lang}.wikipedia.org/w/api.php?${p}`); } catch (e) { continue; }
    const q = d.query || {};
    const norm = {}, redir = {}, pages = {};
    (q.normalized || []).forEach(n => { norm[n.from] = n.to; });
    (q.redirects || []).forEach(n => { redir[n.from] = n.to; });
    Object.values(q.pages || {}).forEach(pg => { pages[pg.title] = pg; });
    chunk.forEach(t => {
      let cur = norm[t] || t;
      cur = redir[cur] || cur;
      const pg = pages[cur];
      if (pg && !pg.missing) {
        out[t] = {
          title: pg.title,
          qid: (pg.pageprops && pg.pageprops.wikibase_item) || null,
          extract: (pg.extract || '').trim(),
          thumb: (pg.thumbnail && pg.thumbnail.source) || null,
          url: pg.fullurl || null
        };
      }
    });
  }
  return out;
}

async function wikidataBatch(qids) {
  const out = {};
  const uniq = [...new Set((qids || []).filter(Boolean))];
  for (let i = 0; i < uniq.length; i += 45) {
    const chunk = uniq.slice(i, i + 45);
    const p = new URLSearchParams({
      action: 'wbgetentities', ids: chunk.join('|'), props: 'sitelinks|labels|claims',
      languages: 'ko|en', sitefilter: 'kowiki|enwiki', format: 'json', origin: '*'
    });
    let d;
    try { d = await getJSON('https://www.wikidata.org/w/api.php?' + p); } catch (e) { continue; }
    for (const [id, e] of Object.entries(d.entities || {})) {
      if (e.missing !== undefined) continue;
      const claims = e.claims || {};
      const claimVal = prop => {
        const sn = claims[prop] && claims[prop][0] && claims[prop][0].mainsnak;
        const dv = sn && sn.datavalue && sn.datavalue.value;
        if (dv == null) return null;
        if (typeof dv === 'object') return dv.id || dv.text || null;
        return dv;
      };
      out[id] = {
        koLabel: (e.labels && e.labels.ko && e.labels.ko.value) || null,
        kowiki: (e.sitelinks && e.sitelinks.kowiki && e.sitelinks.kowiki.title) || null,
        enwiki: (e.sitelinks && e.sitelinks.enwiki && e.sitelinks.enwiki.title) || null,
        P18: claimVal('P18'), P846: claimVal('P846'), P225: claimVal('P225')
      };
    }
  }
  return out;
}

async function koreanWikiFromEn(enPages) {
  const qids = [...new Set(Object.values(enPages || {}).map(p => p.qid).filter(Boolean))];
  const wd = qids.length ? await wikidataBatch(qids).catch(() => ({})) : {};
  const koTitles = [...new Set(Object.values(wd).map(w => w.kowiki).filter(Boolean))].slice(0, 20);
  const koPages = koTitles.length ? await wikiBatch('ko', koTitles, 500).catch(() => ({})) : {};
  return { wd, koPages };
}

async function pbdbLookup(names) {
  const out = {};
  const uniq = [...new Set((names || []).map(n => (n || '').trim()).filter(Boolean))];
  const fetchChunk = async chunk => {
    const p = new URLSearchParams({ taxon_name: chunk.join(','), show: 'app,class' });
    try {
      const d = await getJSON('https://paleobiodb.org/data1.2/taxa/list.json?' + p, { timeout: 20000 });
      for (const r of (d.records || [])) {
        const k = (r.nam || '').toLowerCase();
        if (k && !out[k]) out[k] = r;
      }
    } catch (e) {}
  };
  for (let i = 0; i < uniq.length; i += 8) await fetchChunk(uniq.slice(i, i + 8));
  const missingGenera = [...new Set(uniq.filter(n => !out[n.toLowerCase()] && n.includes(' ')).map(n => n.split(' ')[0]))]
    .filter(g => !out[g.toLowerCase()]);
  for (let i = 0; i < missingGenera.length; i += 8) await fetchChunk(missingGenera.slice(i, i + 8));
  return out;
}
function pickPbdb(map, name) {
  if (!name || !map) return null;
  const l = name.toLowerCase();
  return map[l] || (l.includes(' ') ? map[l.split(' ')[0]] : null) || null;
}

/* ── 설명/분류 텍스트 ───────────────────────────────────────── */
function tidyExtract(text) {
  return String(text || '')
    .replace(/\s*\([^()]*\)/g, '')
    .replace(/\s*\[[^\[\]]*\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
function firstSentence(text, maxLen = 126) {
  if (!text) return '';
  let t = tidyExtract(text);
  if (t.length < 8) return '';
  let cut = t.length;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (ch === '.' && (i + 1 === t.length || t[i + 1] === ' ')) { cut = i + 1; break; }
  }
  let s = t.slice(0, cut).trim();
  if (s.length > maxLen) s = s.slice(0, maxLen - 1).replace(/\s+\S*$/, '') + '…';
  return s;
}
function buildClassText(rec) {
  if (!rec) return '';
  const t = META.taxonKo || {};
  const parts = [];
  for (const k of ['kingdom', 'phylum', 'class', 'order', 'family']) {
    const v = rec[k];
    if (!v || /^NO_/.test(v)) continue;
    const ko = t[v] || v;
    if (!parts.includes(ko)) parts.push(ko);
  }
  return parts.join(' · ');
}
function liveCategory(obj) {
  const { gb, pb, cur } = obj;
  if (cur) return cur.cat;
  const k = (gb && gb.kingdom) || '';
  if (/Plantae/i.test(k)) return 'plant';
  if (/Fungi/i.test(k)) return 'fungi';
  if (/Bacteria|Archaea|Viruses|Protozoa|Chromista/i.test(k)) return 'microbe';
  if (/Animalia/i.test(k)) {
    const extinct = (pb && pb.ext === '0') || (gb && gb.extinct === true);
    if (extinct) return 'paleo';
    const cl = (gb && (gb.class || '')) || '';
    const ph = (gb && gb.phylum) || '';
    if (/Mammalia|Aves|Reptilia|Squamata|Amphibia|Actinopterygii|Elasmobranchii|Myliobatiformes/.test(cl)) return 'animal';
    if (ph === 'Chordata') return 'animal';
    return 'invertebrate';
  }
  if (pb) return 'paleo';
  return null;
}

/* ── 공통 종 아이템 조립 ────────────────────────────────────── */
function assembleItem(o) {
  const cur = o.curated || null;
  const gb = o.gbif || null;
  const pb = o.pbdb || null;
  const en = o.en || null;
  const w = o.w || null;
  const koPg = o.koPg || null;

  const sci = (cur && cur.sci) || o.canonicalName || (gb && (gb.canonicalName || gb.scientificName)) || (pb && pb.nam) || '';
  const sciFull = (gb && gb.scientificName) || (pb && pb.nam) || sci;

  // 멸종/현존/확인중
  let status = cur ? cur.status : null;
  if (!status) {
    if (pb && pb.ext === '1') status = 'extant';
    else if (pb && pb.ext === '0') status = 'extinct';
    else if (gb && gb.extinct === true) status = 'extinct';
    else if (gb && gb.extinct === false) status = 'extant';
    else status = 'unknown';
  }
  // 생존 시기
  let period = cur ? cur.period : null;
  let periodKeys = cur && cur.periodKeys ? [...cur.periodKeys] : [];
  if (!period) {
    if (pb && pb.fea != null && pb.lla != null) {
      period = periodLabelFromPbdb(pb, status === 'extant') || '시기 정보 미제공';
      periodKeys = status === 'extant' ? ['holocene'] : periodKeysFromStages(pb.tei, pb.tli, pb.fea, pb.lla);
    } else if (status === 'extant') {
      period = '홀로세/현재 (현존)'; periodKeys = ['holocene'];
    } else {
      period = '시기 정보 미제공';
    }
  }
  // 국문명
  const ko = (cur && cur.ko) || (w && w.koLabel) || (koPg && koPg.title) || sci || (pb && pb.nam) || '이름 미확인';
  // 설명 (검증된 문서 요약 → 분류 줄)
  const clsRec = gb ? gb : (pb ? { kingdom: pb.kgl, phylum: pb.phl, class: pb.cll, order: pb.odl, family: pb.fml } : null);
  const classText = buildClassText(clsRec);
  let desc = (cur && cur.desc) || firstSentence(koPg && koPg.extract) || firstSentence(en && en.extract) || '';
  if (!desc) desc = classText ? classText : '설명 미제공 (실시간 DB 분류 데이터)';
  // 이미지 (실제 사진만)
  let image = (cur && cur.image) || (koPg && koPg.thumb) || (en && en.thumb) || null;
  if (!image && w && w.P18) {
    image = 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(w.P18) + '?width=500';
  }
  // 출처 링크
  const wikiUrl = (cur && cur.wiki) || (koPg && koPg.url) || (en && en.url) || null;
  const gbifUrl = (cur && cur.gbifUrl) || (gb && gb.key ? `https://www.gbif.org/species/${gb.key}` : null);
  const pbdbUrl = (cur && cur.pbdbUrl) || (pb && pb.oid ? `https://paleobiodb.org/classic/basicTaxonInfo?taxon_no=${pb.oid}` : null);
  const cat = liveCategory({ gb, pb, cur });

  return {
    key: cur ? 'c:' + cur.id : (o.source === 'gbif' && gb && gb.key ? 'g:' + gb.key : (pb && pb.oid ? 'p:' + pb.oid : 'x:' + sci + ':' + Math.random())),
    source: o.source,
    curatedId: cur ? cur.id : null,
    ko, sci, sciFull, desc,
    size: (cur && cur.size) || null,
    status, period, periodKeys,
    image,
    imageCredit: (cur && cur.imageCredit) || null,
    imageLicense: (cur && cur.imageLicense) || null,
    imagePage: (cur && cur.imagePage) || null,
    wiki: wikiUrl, gbifUrl, pbdbUrl,
    wikidataUrl: en && en.qid ? `https://www.wikidata.org/wiki/${en.qid}` : null,
    classText,
    cat, sub: cur ? cur.sub : null,
    gbifKey: gb && gb.key ? gb.key : null,
    pbdbOid: pb && pb.oid ? pb.oid : null
  };
}

function wikiDocItem(wc) {
  return {
    key: 'w:' + (wc.qid || wc.title),
    source: 'wiki', curatedId: null,
    ko: wc.title, sci: '', sciFull: '',
    desc: firstSentence(wc.extract, 140) || '한국어 위키백과 문서 요약',
    status: 'unknown', period: '시기 정보 미제공', periodKeys: [],
    image: wc.thumb || null, imageCredit: null, imageLicense: null, imagePage: null,
    wiki: wc.url || null, gbifUrl: null, pbdbUrl: null, wikidataUrl: wc.qid ? `https://www.wikidata.org/wiki/${wc.qid}` : null,
    classText: '한국어 위키백과 문서', cat: null, sub: null, gbifKey: null, pbdbOid: null, isWikiDoc: true
  };
}

/* ── 실시간 조회 ────────────────────────────────────────────── */
const PBDB_INTERVAL = { precambrian: 'Ediacaran', paleozoic: 'Paleozoic', triassic: 'Triassic', jurassic: 'Jurassic', cretaceous: 'Cretaceous', paleogene: 'Paleogene', neogene: 'Neogene', pleistocene: 'Pleistocene', holocene: 'Holocene' };
const BIRD_ORDERS = new Set(['Aves', 'Galliformes', 'Strigiformes', 'Charadriiformes', 'Passeriformes', 'Anseriformes', 'Accipitriformes', 'Pelecaniformes', 'Sphenisciformes', 'Columbiformes', 'Falconiformes', 'Psittaciformes', 'Gruiformes', 'Suliformes', 'Podicipediformes', 'Procellariiformes', 'Cuculiformes', 'Coraciiformes', 'Piciformes', 'Apodiformes']);

function gbifRelevant(results, q) {
  const ql = (q || '').toLowerCase().trim();
  const tokens = ql.split(/\s+/).filter(t => t.length >= 3);
  if (!ql) return results;
  const scored = results.map((r, i) => {
    const n = ((r.canonicalName || r.scientificName || '')).toLowerCase();
    let s = 9;
    if (n === ql) s = 0;
    else if (n.startsWith(ql)) s = 1;
    else if (tokens.length && tokens.every(t => n.includes(t))) s = 2;
    else if (tokens.length && tokens.some(t => n.includes(t))) s = 3;
    else if (n.includes(ql)) s = 4;
    return { r, i, s };
  }).filter(x => x.s < 9);
  scored.sort((a, b) => a.s - b.s || a.i - b.i);
  return scored.map(x => x.r);
}

async function gbifTextSearch(q, offset = 0, opts = {}) {
  const p = { datasetKey: BK, q: q, limit: 24, offset: offset };
  if (opts.speciesOnly) { p.rank = 'SPECIES'; p.status = 'ACCEPTED'; }
  const d = await getJSON('https://api.gbif.org/v1/species/search?' + new URLSearchParams(p));
  let results = d.results || [];
  if (opts.speciesOnly) results = gbifRelevant(results, q);
  return { results, count: d.count || 0 };
}

async function gbifBrowse(key, offset = 0) {
  const d = await getJSON(`https://api.gbif.org/v1/species/search?datasetKey=${BK}&highertaxonKey=${key}&rank=SPECIES&status=ACCEPTED&limit=24&offset=${offset}`);
  return { results: d.results || [], count: d.count || 0 };
}

async function gbifRecord(key) {
  try { return await getJSON(`https://api.gbif.org/v1/species/${key}`); } catch (e) { return null; }
}

async function enrichFromGbif(results) {
  const raw = (results || []).filter(r => r && (r.canonicalName || r.scientificName)).slice(0, 24);
  if (!raw.length) return [];
  const names = raw.map(r => (r.canonicalName || r.scientificName || '').trim());
  const [pbdbMap, enPages] = await Promise.all([
    pbdbLookup(names).catch(() => ({})),
    wikiBatch('en', names, 500).catch(() => ({}))
  ]);
  const { wd, koPages } = await koreanWikiFromEn(enPages).catch(() => ({ wd: {}, koPages: {} }));
  return raw.map((r, i) => {
    const canonical = names[i];
    const cur = CURATED_BY_SCI.get(canonical.toLowerCase()) || null;
    const en = enPages[canonical] || null;
    const w = en && en.qid ? wd[en.qid] : null;
    const koPg = w && w.kowiki ? koPages[w.kowiki] : null;
    const pb = pickPbdb(pbdbMap, canonical);
    return assembleItem({ source: 'gbif', gbif: r, curated: cur, pbdb: pb, en, w, koPg, canonicalName: canonical });
  });
}

async function enrichFromPbdb(records) {
  const recs = (records || []).filter(r => r && r.nam).slice(0, 24);
  if (!recs.length) return [];
  const names = recs.map(r => r.nam);
  const enPages = await wikiBatch('en', names, 500).catch(() => ({}));
  const { wd, koPages } = await koreanWikiFromEn(enPages).catch(() => ({ wd: {}, koPages: {} }));
  return recs.map(rec => {
    const cur = CURATED_BY_SCI.get(rec.nam.toLowerCase()) || null;
    const en = enPages[rec.nam] || null;
    const w = en && en.qid ? wd[en.qid] : null;
    const koPg = w && w.kowiki ? koPages[w.kowiki] : null;
    return assembleItem({ source: 'pbdb', curated: cur, pbdb: rec, en, w, koPg, canonicalName: rec.nam });
  });
}

async function fetchSubItems(sub, offset = 0) {
  if (sub.pbdb) {
    const p = { base_name: sub.pbdb, rank: 'species', limit: '24', offset: String(offset), show: 'app,class', order: 'n_occs.desc' };
    if (state.period !== 'all' && PBDB_INTERVAL[state.period]) p.interval = PBDB_INTERVAL[state.period];
    const d = await getJSON('https://paleobiodb.org/data1.2/taxa/list.json?' + new URLSearchParams(p), { timeout: 25000 });
    let recs = d.records || [];
    if (sub.id === 'dinosaur') {
      recs = recs.filter(r => !(r.cll === 'Aves' || BIRD_ORDERS.has(r.odl)));
    }
    const seen = new Set();
    recs = recs.filter(r => {
      const k = (r.nam || '').toLowerCase();
      if (!k || seen.has(k)) return false;
      seen.add(k); return true;
    });
    const items = await enrichFromPbdb(recs);
    return {
      kind: 'pbdb', more: { type: 'pbdb', subId: sub.id },
      items, total: null, canMore: (d.records || []).length >= 24 && offset < 216
    };
  }
  if (sub.gbifKey) {
    const d = await gbifBrowse(sub.gbifKey, offset);
    const items = await enrichFromGbif(d.results || []);
    return {
      kind: 'gbif', more: { type: 'gbifBrowse', subId: sub.id },
      items, total: d.count || 0, canMore: (d.count || 0) > offset + 24 && offset < 100000
    };
  }
  if (sub.q) {
    const d = await gbifTextSearch(sub.q, offset);
    const items = await enrichFromGbif(d.results || []);
    return {
      kind: 'gbifSearch', more: { type: 'gbifSearch', name: sub.q },
      items, total: d.count || 0, canMore: (d.count || 0) > offset + 24 && offset < 100000
    };
  }
  return { kind: 'none', more: null, items: [], total: 0, canMore: false };
}

async function runBrowseSub(sub, opts = {}) {
  const append = !!opts.append;
  if (!append) {
    state.live = {
      mode: 'browse', title: `${sub.ko} — 실시간 DB 탐색`, query: '', subId: sub.id,
      items: [], loading: true, loadingMore: false, error: null, offset: 0, total: null, canMore: false, more: null, note: ''
    };
    renderLive();
  } else {
    state.live.loadingMore = true;
    renderLive();
  }
  try {
    const offset = append ? state.live.offset : 0;
    const res = await fetchSubItems(sub, offset);
    const fresh = res.items.filter(it => !it.curatedId); // 대표 종은 위 큐레이션 카드에 이미 표시
    if (append) {
      const seen = new Set(state.live.items.map(it => it.key));
      state.live.items.push(...fresh.filter(it => !seen.has(it.key)));
    } else {
      state.live.items = fresh;
    }
    state.live.offset = offset + 24;
    state.live.total = res.total;
    state.live.canMore = !!res.canMore;
    state.live.more = res.more;
    state.live.loading = false; state.live.loadingMore = false;
    state.live.note = sub.note || '';
    if (!fresh.length && !append) {
      state.live.note = '이 세부 분류의 실시간 DB 결과가 없거나 제한적입니다. 위 대표 종을 참고해 주세요.';
    }
  } catch (e) {
    state.live.loading = false; state.live.loadingMore = false;
    state.live.error = '실시간 DB 요청에 실패했습니다. 잠시 후 다시 시도해 주세요.';
  }
  renderLive(); renderFilterStatus();
}

async function resolveTaxon(query) {
  const q = query.trim();
  const curatedHits = matchCurated(q);
  if (curatedHits.length) {
    return { names: [...new Set(curatedHits.map(c => c.sci))], primary: curatedHits[0].sci, curatedHit: curatedHits[0], source: 'curated' };
  }
  if (/^[A-Za-z0-9][A-Za-z0-9 .'\-()]*$/.test(q) && /[A-Za-z]/.test(q)) {
    return { names: [q], primary: q, source: 'latin' };
  }
  try {
    const s = await getJSON('https://ko.wikipedia.org/w/api.php?' + new URLSearchParams({ action: 'query', list: 'search', srsearch: q, srlimit: '3', format: 'json', origin: '*' }));
    const titles = ((s.query && s.query.search) || []).map(x => x.title);
    for (const t of titles.slice(0, 2)) {
      try {
        const sum = await getJSON('https://ko.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(t));
        if (!sum || sum.type === 'disambiguation') continue;
        let p225 = null;
        if (sum.wikibase_item) {
          const wd = await getJSON('https://www.wikidata.org/w/api.php?' + new URLSearchParams({ action: 'wbgetentities', ids: sum.wikibase_item, props: 'claims', format: 'json', origin: '*' }));
          const ent = wd.entities && wd.entities[sum.wikibase_item];
          const c = ent && ent.claims && ent.claims.P225 && ent.claims.P225[0];
          const v = c && c.mainsnak && c.mainsnak.datavalue && c.mainsnak.datavalue.value;
          if (typeof v === 'string' && v) p225 = v;
        }
        const wikiCard = {
          title: sum.title, extract: sum.extract || '',
          thumb: (sum.thumbnail && sum.thumbnail.source) || null,
          url: (sum.content_urls && sum.content_urls.desktop && sum.content_urls.desktop.page) || ('https://ko.wikipedia.org/wiki/' + encodeURIComponent(t)),
          qid: sum.wikibase_item || null
        };
        if (p225) return { names: [p225], primary: p225, wikiCard, source: 'kowiki' };
        return { names: [q], primary: null, wikiCard, source: 'kowiki-doc' };
      } catch (e) { /* 다음 제목 시도 */ }
    }
  } catch (e) {}
  return { names: [q], primary: q, source: 'raw' };
}

function matchCurated(q) {
  const nq = q.trim().toLowerCase();
  if (!nq) return [];
  return CURATED.filter(c => (c.ko + ' ' + c.sci + ' ' + (c.aliases || []).join(' ')).toLowerCase().includes(nq));
}

async function curatedRelatedSearch(cur) {
  // 큐레이션 대표 종이 속한 분류(속/과/문 등)의 다른 종을 GBIF에서 실시간으로 불러온다
  let browseKey = null;
  if (cur.gbifKey) {
    if (['GENUS', 'FAMILY', 'ORDER', 'CLASS', 'PHYLUM', 'KINGDOM'].includes(cur.gbifRank)) {
      browseKey = cur.gbifKey;
    } else {
      const rec = await gbifRecord(cur.gbifKey);
      if (rec && (rec.genusKey || rec.parentKey)) browseKey = rec.genusKey || rec.parentKey;
    }
  }
  if (browseKey) {
    const d = await gbifBrowse(browseKey, 0);
    let items = (await enrichFromGbif(d.results || [])).filter(it => !it.curatedId);
    if (items.length) {
      state.live.items = items;
      state.live.total = d.count;
      state.live.offset = 24;
      state.live.canMore = (d.count || 0) > 24;
      state.live.more = { type: 'gbifBrowse', key: browseKey };
      return true;
    }
  }
  // 분류 탐색 결과가 없으면 학명으로 텍스트 검색
  const gb = await gbifTextSearch(cur.sci, 0, { speciesOnly: true }).catch(() => ({ results: [], count: 0 }));
  let items = [];
  if (gb.results && gb.results.length) items = (await enrichFromGbif(gb.results)).filter(it => !it.curatedId);
  state.live.items = items;
  state.live.total = gb.count || null;
  state.live.offset = 24;
  state.live.canMore = (gb.count || 0) > 24;
  state.live.more = { type: 'gbifSearch', name: cur.sci };
  return items.length > 0;
}

async function runLiveSearch(q) {
  const query = q.trim();
  if (!query) return;
  state.query = query;
  state.curatedLimit = 48;
  state.live = { mode: 'search', title: `“${query}” 실시간 검색 결과`, query, subId: null, items: [], loading: true, loadingMore: false, error: null, offset: 0, total: null, canMore: false, more: null, note: '' };
  renderCurated(); renderFilterStatus(); renderLive();

  try {
    const isLatin = /[A-Za-z]/.test(query);
    const termSubId = !isLatin ? META.termMap[query] : null;
    let usedBrowse = false;
    let items = [];

    if (termSubId) {
      // 한국어 분류명(예: 바이러스, 공룡) → 해당 세부 분류 실시간 탐색
      const sub = SUB_BY_ID.get(termSubId);
      if (sub) {
        const res = await fetchSubItems(sub, 0).catch(() => null);
        if (res && res.items.length) {
          items = res.items.filter(it => !it.curatedId);
          state.live.more = res.more; state.live.total = res.total; state.live.canMore = res.canMore;
          state.live.offset = 24;
          state.live.title = `“${query}” — ${sub.ko} 실시간 탐색`;
          state.live.note = sub.note || '한국어 분류명에 해당하는 실시간 DB 결과입니다.';
          state.live.items = items;
          usedBrowse = true;
        }
      }
    } else {
      const resolved = await resolveTaxon(query);
      if (resolved.curatedHit) {
        usedBrowse = await curatedRelatedSearch(resolved.curatedHit, query);
        if (usedBrowse) state.live.note = `‘${resolved.curatedHit.ko}’이(가) 속한 분류의 다른 종을 실시간 DB에서 불러왔습니다.`;
      } else {
        let gb = { results: [], count: 0 };
        if (resolved.primary) {
          gb = await gbifTextSearch(resolved.primary, 0, { speciesOnly: true }).catch(() => ({ results: [], count: 0 }));
          if ((!gb.results || !gb.results.length) && resolved.primary !== query) {
            gb = await gbifTextSearch(query, 0, { speciesOnly: true }).catch(() => gb);
          }
        }
        if (gb.results && gb.results.length) {
          const enriched = await enrichFromGbif(gb.results);
          items = enriched.filter(it => !it.curatedId);
        }
        if (resolved.wikiCard) {
          const doc = wikiDocItem(resolved.wikiCard);
          const already = items.some(it => it.ko === doc.ko || (it.sci && it.sci.toLowerCase() === (resolved.wikiCard.title || '').toLowerCase()));
          const curHit = matchCurated(query).length > 0;
          if (!already && !curHit) items.unshift(doc);
        }
        if (!usedBrowse) {
          state.live.total = gb.count || null;
          state.live.canMore = (gb.count || 0) > 24 && !!resolved.primary;
          state.live.offset = 24;
          state.live.more = resolved.primary ? { type: 'gbifSearch', name: resolved.primary } : null;
        }
      }
    }
    if (!usedBrowse) state.live.items = items;
    state.live.loading = false;
    if (!items.length) state.live.note = '검색 결과가 없습니다. 학명(예: Panthera leo)이나 다른 한국어 이름으로 검색해 보세요.';
  } catch (e) {
    state.live.loading = false;
    state.live.error = '실시간 DB 요청에 실패했습니다. 잠시 후 다시 시도해 주세요.';
  }
  renderLive(); renderFilterStatus();
  requestAnimationFrame(() => {
    const target = $('#curated');
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
}

async function runRandomExplore() {
  state.query = '';
  if (searchInput) searchInput.value = '';
  state.live = { mode: 'random', title: '🎲 무작위 종 탐험', query: '', subId: null, items: [], loading: true, loadingMore: false, error: null, offset: 0, total: state.totalSpecies || null, canMore: false, more: { type: 'random' }, note: 'GBIF Backbone Taxonomy의 승인 종 전체에서 무작위로 뽑았습니다.' };
  renderCurated(); renderFilterStatus(); renderLive();
  try {
    let count = state.totalSpecies;
    if (!count) {
      const c = await getJSON(`https://api.gbif.org/v1/species/search?datasetKey=${BK}&rank=SPECIES&status=ACCEPTED&limit=1`);
      count = c.count || 2000000;
      state.totalSpecies = count;
    }
    const offset = Math.floor(Math.random() * Math.max(1, Math.min(count, 100000) - 30));
    const d = await getJSON(`https://api.gbif.org/v1/species/search?datasetKey=${BK}&rank=SPECIES&status=ACCEPTED&limit=16&offset=${offset}`);
    const enriched = await enrichFromGbif(d.results || []);
    state.live.items = enriched;
    state.live.loading = false;
    state.live.total = count;
    state.live.canMore = true;
  } catch (e) {
    state.live.loading = false;
    state.live.error = '무작위 종을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.';
  }
  renderLive(); renderFilterStatus();
  const target = $('#live');
  if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function loadMoreLive() {
  const live = state.live;
  if (!live.more || live.loadingMore) return;
  if (live.more.type === 'gbifBrowse' && live.more.key) {
    live.loadingMore = true; renderLive();
    try {
      const d = await gbifBrowse(live.more.key, live.offset);
      const enriched = await enrichFromGbif(d.results || []);
      const fresh = enriched.filter(it => !it.curatedId);
      const seen = new Set(live.items.map(it => it.key));
      live.items.push(...fresh.filter(it => !seen.has(it.key)));
      live.offset += 24;
      live.canMore = (d.count || 0) > live.offset && live.offset < 100000;
    } catch (e) { live.canMore = false; }
    live.loadingMore = false; renderLive();
    return;
  }
  if (live.more.type === 'pbdb' || live.more.type === 'gbifBrowse' || live.more.type === 'gbifSearch') {
    if (live.more.type === 'gbifSearch' && !live.more.subId) {
      // 검색 더 보기 (GBIF 텍스트 검색)
      live.loadingMore = true; renderLive();
      try {
        const d = await gbifTextSearch(live.more.name, live.offset);
        const enriched = await enrichFromGbif(d.results || []);
        const fresh = enriched.filter(it => !it.curatedId);
        const seen = new Set(live.items.map(it => it.key));
        live.items.push(...fresh.filter(it => !seen.has(it.key)));
        live.offset += 24;
        live.canMore = (d.count || 0) > live.offset && live.offset < 100000;
      } catch (e) { live.canMore = false; }
      live.loadingMore = false; renderLive();
      return;
    }
    if (live.more.subId) {
      const sub = SUB_BY_ID.get(live.more.subId);
      if (sub) return runBrowseSub(sub, { append: true });
    }
  }
  if (live.more.type === 'random') {
    live.loadingMore = true; renderLive();
    try {
      const count = state.totalSpecies || 2000000;
      const offset = Math.floor(Math.random() * Math.max(1, Math.min(count, 100000) - 30));
      const d = await getJSON(`https://api.gbif.org/v1/species/search?datasetKey=${BK}&rank=SPECIES&status=ACCEPTED&limit=16&offset=${offset}`);
      const enriched = await enrichFromGbif(d.results || []);
      const seen = new Set(live.items.map(it => it.key));
      live.items.push(...enriched.filter(it => !seen.has(it.key)));
    } catch (e) { live.canMore = false; }
    live.loadingMore = false; renderLive();
  }
}

/* ── 필터 적용 ──────────────────────────────────────────────── */
function filteredCuratedList() {
  let list = state.query ? matchCurated(state.query) : CURATED.slice();
  list = list.filter(c => {
    if (state.cat !== 'all' && c.cat !== state.cat) return false;
    if (state.sub !== 'all' && c.sub !== state.sub) return false;
    if (state.period !== 'all' && !(c.periodKeys || []).includes(state.period)) return false;
    if (state.status !== 'all' && c.status !== state.status) return false;
    return true;
  });
  return list;
}
function filteredLiveItems() {
  return (state.live.items || []).filter(it => {
    if (state.status !== 'all' && it.status !== state.status) return false;
    if (state.period !== 'all' && !(it.periodKeys || []).includes(state.period)) return false;
    if (state.cat !== 'all' && it.cat && it.cat !== state.cat) return false;
    if (state.cat !== 'all' && !it.cat && it.source !== 'wiki') return false;
    if (state.sub !== 'all' && it.sub && it.sub !== state.sub) return false;
    return true;
  });
}

/* ── 렌더: 필터 칩 ──────────────────────────────────────────── */
function renderChips() {
  // 대분류
  const catWrap = $('#catChips');
  let catHtml = `<button type="button" class="chip ${state.cat === 'all' ? 'active' : ''}" data-cat="all">전체 보기</button>`;
  META.categories.forEach(c => {
    const n = CURATED.filter(x => x.cat === c.id).length;
    catHtml += `<button type="button" class="chip ${state.cat === c.id ? 'active' : ''}" data-cat="${c.id}">${c.emoji} ${esc(c.ko)} <small>${n}</small></button>`;
  });
  catWrap.innerHTML = catHtml;

  // 세부 분류
  const subWrap = $('#subChips');
  const subCountLabel = $('#subCountLabel');
  const allSubsBtn = $('#allSubsBtn');
  let subHtml = '';
  if (state.cat === 'all' && !state.showAllSubs) {
    subCountLabel.textContent = '— 대분류를 선택하거나 전체 보기';
    allSubsBtn.style.display = '';
    allSubsBtn.textContent = '세부 분류 83개 모두 보기 ▾';
    if (state.sub !== 'all') {
      const s = SUB_BY_ID.get(state.sub);
      subHtml += `<button type="button" class="chip active" data-sub="${state.sub}">${esc(s ? s.ko : state.sub)} ✕</button>`;
    } else {
      subHtml += `<span class="sub-hint">대분류를 고르면 세부 분류가 여기에 나타납니다.</span>`;
    }
  } else {
    allSubsBtn.style.display = state.cat === 'all' ? '' : 'none';
    allSubsBtn.textContent = state.showAllSubs ? '세부 분류 접기 ▴' : '세부 분류 83개 모두 보기 ▾';
    if (state.cat === 'all') {
      subCountLabel.textContent = `83개 분류 · 전체`;
      META.categories.forEach(c => {
        subHtml += `<div class="sub-group-label">${c.emoji} ${esc(c.ko)}</div>`;
        c.subs.forEach(s => {
          subHtml += `<button type="button" class="chip ${state.sub === s.id ? 'active' : ''}" data-sub="${s.id}">${esc(s.ko)}</button>`;
        });
      });
    } else {
      const cat = CAT_BY_ID.get(state.cat);
      subCountLabel.textContent = `${cat.ko} · ${cat.subs.length}개 분류`;
      subHtml += `<button type="button" class="chip ${state.sub === 'all' ? 'active' : ''}" data-sub="all">전체</button>`;
      cat.subs.forEach(s => {
        subHtml += `<button type="button" class="chip ${state.sub === s.id ? 'active' : ''}" data-sub="${s.id}">${esc(s.ko)}</button>`;
      });
    }
  }
  subWrap.innerHTML = subHtml;

  // 시기
  const periodWrap = $('#periodChips');
  let pHtml = `<button type="button" class="chip ${state.period === 'all' ? 'active' : ''}" data-period="all">전체 시기</button>`;
  META.periods.forEach(p => {
    pHtml += `<button type="button" class="chip ${state.period === p.id ? 'active' : ''}" data-period="${p.id}">${esc(p.ko)}</button>`;
  });
  periodWrap.innerHTML = pHtml;

  // 멸종 여부
  const stWrap = $('#statusChips');
  let sHtml = `<button type="button" class="chip ${state.status === 'all' ? 'active' : ''}" data-status="all">전체</button>`;
  META.statuses.forEach(s => {
    sHtml += `<button type="button" class="chip ${state.status === s.id ? 'active' : ''}" data-status="${s.id}">${esc(s.ko)}</button>`;
  });
  stWrap.innerHTML = sHtml;
}

/* ── 렌더: 카드 ─────────────────────────────────────────────── */
function cardHTML(it, idx, listName) {
  const img = it.image
    ? `<img class="species-img" src="${esc(it.image)}" alt="${esc(it.ko)} (${esc(it.sci)}) 실제 사진" loading="lazy" decoding="async" onerror="this.closest('.img-frame').classList.add('no-img')">`
    : '';
  const noImg = it.image ? '' : ' no-img';
  const px = it.image ? pixelSpriteOf(it) : null;
  const pxImg = px ? `<img class="species-pixel" src="${esc(px.file)}" alt="" aria-hidden="true" loading="lazy" decoding="async" onerror="this.closest('.img-frame').classList.remove('has-pixel')">` : '';
  const kindLabel = px ? '전용 도트' : '도트 필터';
  return `<article class="card" data-list="${listName}" data-idx="${idx}" tabindex="0" role="button" aria-label="${esc(it.ko)} 상세 보기">
    <div class="card-media">
      <div class="img-frame${noImg}${px ? ' has-pixel' : ''}">
        ${img}
        <canvas class="species-dot" aria-hidden="true"></canvas>
        ${pxImg}
        <div class="img-none"><span>사진 없음</span><small>위키백과 · Wikimedia Commons · GBIF 미등록</small></div>
        <span class="badge ${statusCls(it.status)} card-badge">${statusKo(it.status)}</span>
        <span class="dot-kind-mini">${kindLabel}</span>
      </div>
    </div>
    <button class="dot-btn card-dot-btn" type="button" data-dot-toggle="1">도트로 변환</button>
    <div class="card-body">
      <h3 class="card-ko">${esc(it.ko)}</h3>
      ${it.sci && it.sci !== it.ko ? `<div class="card-sci"><i>${esc(it.sci)}</i></div>` : ''}
      <p class="card-desc">${esc(it.desc)}</p>
      <p class="card-period"><span class="period-label">생존 시기</span>${esc(it.period)}</p>
      <div class="card-foot">
        <span class="tag">${esc(catSubLabel(it))}</span>
        <span class="tag">${esc(sourceLabel(it))}</span>
      </div>
    </div>
  </article>`;
}
function sourceLabel(it) {
  const arr = [];
  if (it.wiki) arr.push('Wiki');
  if (it.gbifUrl) arr.push('GBIF');
  if (it.pbdbUrl) arr.push('PBDB');
  return arr.join(' · ') || '실시간 DB';
}

function renderCurated() {
  const full = filteredCuratedList();
  state._curatedFull = full;
  const shown = full.slice(0, state.curatedLimit);
  const grid = $('#curatedGrid');
  if (!shown.length) {
    grid.innerHTML = `<div class="empty-note">${state.query ? `“${esc(state.query)}”에 맞는 큐레이션 대표 종이 없습니다. 아래 <b>실시간 DB 결과</b>를 확인해 보세요.` : '현재 필터에 맞는 대표 종이 없습니다. 필터를 바꾸거나 <b>전체 보기</b>를 눌러 보세요.'}</div>`;
  } else {
    grid.innerHTML = shown.map((it, i) => cardHTML(it, i, 'curated')).join('');
  }
  hookGridImages(grid);
  $('#curatedMore').hidden = full.length <= shown.length;
  const title = $('#curatedTitle');
  if (state.query) title.textContent = `“${state.query}” 대표 종`;
  else if (state.sub !== 'all') title.textContent = `${subKo(state.sub)} 대표 종`;
  else if (state.cat !== 'all') title.textContent = `${catKo(state.cat)} 대표 종`;
  else if (state.period !== 'all' || state.status !== 'all') title.textContent = '조건에 맞는 대표 종';
  else title.textContent = '큐레이션 대표 종';
  $('#curatedCount').innerHTML = `<b>${shown.length}</b>종 표시 / 전체 ${CURATED.length}종`;
  if (state.dot) drawDotsIn(grid);
}

function renderLive() {
  const live = state.live;
  const grid = $('#liveGrid');
  const status = $('#liveStatus');
  const more = $('#liveMore');
  const titleEl = $('#liveTitle');
  const countEl = $('#liveCount');

  titleEl.textContent = live.title || '실시간 DB 결과';

  if (live.loading) {
    status.hidden = false;
    status.className = 'live-status';
    status.innerHTML = `<span class="spinner" aria-hidden="true"></span><span>GBIF · Paleobiology Database · Wikipedia에서 실시간으로 불러오는 중…</span>`;
    grid.innerHTML = '';
    more.hidden = true;
    countEl.textContent = '';
    $('#liveNote').style.display = '';
    return;
  }
  if (live.error) {
    status.hidden = false;
    status.className = 'live-status error';
    status.innerHTML = `<span>⚠ ${esc(live.error)}</span>`;
    grid.innerHTML = '';
    more.hidden = true;
    countEl.textContent = '';
    return;
  }
  if (live.mode === 'idle') {
    status.hidden = true;
    countEl.textContent = '';
    grid.innerHTML = `<div class="empty-note">아직 실시간 조회 전입니다.<br>위 <b>검색창</b>에 이름을 입력하거나(예: 티라노사우루스, 사람, 사자, 물곰, 대장균, 바이러스) <b>대분류·세부 분류</b>를 선택하면 GBIF · Paleobiology DB · Wikipedia에서 바로 불러옵니다.</div>`;
    more.hidden = true;
    return;
  }

  status.hidden = true;
  const visible = filteredLiveItems();
  state._liveVisible = visible;

  const bits = [];
  bits.push(`<b>${visible.length}</b>종 표시`);
  if (live.total) bits.push(`API 총 <b>${Number(live.total).toLocaleString('ko-KR')}</b>종`);
  if (live.items.length > visible.length) bits.push(`전체 조회 ${live.items.length}종 중 필터 적용`);
  countEl.innerHTML = bits.join(' · ');

  if (!visible.length) {
    grid.innerHTML = `<div class="empty-note">${live.items.length ? '현재 시기·멸종·대분류 필터에 맞는 실시간 결과가 없습니다. 필터를 바꿔 보세요.' : (live.note ? esc(live.note) : '실시간 결과가 없습니다.')}</div>`;
  } else {
    grid.innerHTML = visible.map((it, i) => cardHTML(it, i, 'live')).join('');
  }
  hookGridImages(grid);
  if (state.dot) drawDotsIn(grid);
  more.hidden = !(live.canMore && visible.length);
  more.textContent = live.loadingMore ? '불러오는 중…' : '실시간 DB 결과 더 보기';
  more.disabled = !!live.loadingMore;
}

function renderFilterStatus() {
  const el = $('#filterStatus');
  const parts = [];
  if (state.query) parts.push(`검색어 “${esc(state.query)}”`);
  if (state.cat !== 'all') parts.push(`대분류 ${esc(catKo(state.cat))}`);
  if (state.sub !== 'all') parts.push(`세부 분류 ${esc(subKo(state.sub))}`);
  if (state.period !== 'all') parts.push(`시기 ${esc((META.periods.find(p => p.id === state.period) || {}).ko || state.period)}`);
  if (state.status !== 'all') parts.push(`멸종 여부 ${esc(statusKo(state.status))}`);
  const cond = parts.length ? ` · 필터: ${parts.join(' / ')}` : ' · 필터 없음 (전체 보기)';
  el.innerHTML = `표시 중 — 대표 종 <b>${state._curatedFull.length}</b>종 · 실시간 DB <b>${state._liveVisible.length}</b>종${cond}`;
}

/* ── 렌더: 쇼케이스 / 모달 ─────────────────────────────────── */
function linksHTML(it) {
  const out = [];
  if (it.wiki) out.push(`<a class="${it.source === 'gbif' ? '' : 'primary'}" href="${esc(it.wiki)}" target="_blank" rel="noopener">위키백과 문서 ↗</a>`);
  if (it.gbifUrl) out.push(`<a class="${it.source === 'gbif' ? 'primary' : ''}" href="${esc(it.gbifUrl)}" target="_blank" rel="noopener">GBIF ↗</a>`);
  if (it.pbdbUrl) out.push(`<a class="${it.source === 'pbdb' ? 'primary' : ''}" href="${esc(it.pbdbUrl)}" target="_blank" rel="noopener">Paleobiology DB ↗</a>`);
  if (it.wikidataUrl && !it.wiki) out.push(`<a href="${esc(it.wikidataUrl)}" target="_blank" rel="noopener">Wikidata ↗</a>`);
  return out.join('');
}
function setPeriodEl(el, period) {
  el.innerHTML = `<span class="period-label">생존 시기</span><span class="period-text">${esc(period || '시기 정보 미제공')}</span>`;
}
function setFrameImage(frame, it) {
  const img = frame.querySelector('.species-img');
  const canvas = frame.querySelector('.species-dot');
  let pxImg = frame.querySelector('.species-pixel');
  const px = pixelSpriteOf(it);
  frame.classList.remove('no-img');
  frame.classList.toggle('has-pixel', !!px);
  if (px) {
    if (!pxImg) {
      pxImg = document.createElement('img');
      pxImg.className = 'species-pixel';
      pxImg.alt = '';
      pxImg.setAttribute('aria-hidden', 'true');
      pxImg.decoding = 'async';
      pxImg.onerror = () => { frame.classList.remove('has-pixel'); if (state.dot && img.complete && img.naturalWidth) drawDotForFrame(frame); };
      frame.appendChild(pxImg);
    }
    if (pxImg.getAttribute('src') !== px.file) pxImg.setAttribute('src', px.file);
  } else if (pxImg) {
    pxImg.removeAttribute('src');
  }
  if (it.image) {
    if (img.getAttribute('src') !== it.image) img.setAttribute('src', it.image);
    img.alt = `${it.ko} (${it.sci}) 실제 사진`;
    img.onload = () => { if (state.dot) drawDotForFrame(frame); };
  } else {
    img.removeAttribute('src');
    img.alt = '';
    frame.classList.add('no-img');
  }
  if (canvas) { canvas.width = canvas.width; }
  if (state.dot) drawDotForFrame(frame);
}
let _dotScratch = null;
function boxSmoothRGB(imgData) {
  const { data, width: w, height: h } = imgData;
  const src = new Uint8ClampedArray(data);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy; if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx; if (xx < 0 || xx >= w) continue;
          const j = (yy * w + xx) * 4;
          const wt = (dx === 0 && dy === 0) ? 2 : 1;
          r += src[j] * wt; g += src[j + 1] * wt; b += src[j + 2] * wt; n += wt;
        }
      }
      const i = (y * w + x) * 4;
      data[i] = r / n; data[i + 1] = g / n; data[i + 2] = b / n;
    }
  }
}
function drawDotForFrame(frame) {
  if (frame.classList.contains('has-pixel')) return; // 대표 종은 전용 도트 캐릭터 스프라이트로 변신
  const img = frame.querySelector('.species-img');
  const canvas = frame.querySelector('.species-dot');
  if (!img || !canvas || !img.naturalWidth || !img.naturalHeight) return;
  const res = state.dotRes;
  const w = res;
  const h = Math.max(1, Math.round(res * img.naturalHeight / img.naturalWidth));
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  try {
    // 1) 축소 전 노이즈 정리: 4배 중간 해상도에서 3×3 박스 스무딩 → 다운샘플
    const iw = Math.max(w, Math.min(img.naturalWidth, w * 4));
    const ih = Math.max(1, Math.round(iw * img.naturalHeight / img.naturalWidth));
    if (!_dotScratch) _dotScratch = document.createElement('canvas');
    const sc = _dotScratch;
    sc.width = iw; sc.height = ih;
    const sctx = sc.getContext('2d', { willReadFrequently: true });
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'high';
    sctx.clearRect(0, 0, iw, ih);
    sctx.drawImage(img, 0, 0, iw, ih);
    try { const sid = sctx.getImageData(0, 0, iw, ih); boxSmoothRGB(sid); sctx.putImageData(sid, 0, 0); } catch (e) { /* 오염 캔버스면 스무딩 생략 */ }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(sc, 0, 0, w, h);
    const id = ctx.getImageData(0, 0, w, h);
    stylizeDotFilter(id);
    ctx.putImageData(id, 0, 0);
  } catch (e) { /* 캔버스 오염 시 무시 */ }
}

/* ── 사진 기반 일러스트 도트 필터 (일반 DB 종용) ──────────────
   사전 스무딩 → 채도·대비 보정 → 코너 배경 감지(아이보리 #F3EFE2 정리) →
   Median-cut + K-means 14색 팔레트 → 4×4 Bayer 약한 디더링 →
   Sobel 외곽선(#1B1B18 1px 잉크) → image-rendering:pixelated 업스케일 */
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function medianCutPalette(px, n, k) {
  let boxes = [[...Array(n).keys()]];
  const range = (box, c) => {
    let lo = 255, hi = 0;
    for (let i = 0; i < box.length; i++) { const v = px[box[i] * 3 + c]; if (v < lo) lo = v; if (v > hi) hi = v; }
    return hi - lo;
  };
  while (boxes.length < k) {
    let bi = -1, bestRange = -1, bestCh = 0;
    for (let b = 0; b < boxes.length; b++) {
      if (boxes[b].length < 2) continue;
      for (let c = 0; c < 3; c++) {
        const rg = range(boxes[b], c);
        if (rg > bestRange) { bestRange = rg; bi = b; bestCh = c; }
      }
    }
    if (bi < 0 || bestRange < 2) break;
    const box = boxes[bi];
    box.sort((a, b) => px[a * 3 + bestCh] - px[b * 3 + bestCh]);
    const mid = box.length >> 1;
    boxes.splice(bi, 1, box.slice(0, mid), box.slice(mid));
  }
  return boxes.filter(b => b.length).map(box => {
    let r = 0, g = 0, bl = 0;
    for (let i = 0; i < box.length; i++) { const p = box[i] * 3; r += px[p]; g += px[p + 1]; bl += px[p + 2]; }
    return [r / box.length, g / box.length, bl / box.length];
  });
}
function kmeansRefine(px, n, cent, iters) {
  const k = cent.length;
  for (let it = 0; it < iters; it++) {
    const sr = new Float32Array(k), sg = new Float32Array(k), sb = new Float32Array(k);
    const cnt = new Int32Array(k);
    for (let i = 0; i < n; i++) {
      const r = px[i * 3], g = px[i * 3 + 1], b = px[i * 3 + 2];
      let best = 0, bd = Infinity;
      for (let c = 0; c < k; c++) {
        const q = cent[c];
        const d = (r - q[0]) * (r - q[0]) + (g - q[1]) * (g - q[1]) + (b - q[2]) * (b - q[2]);
        if (d < bd) { bd = d; best = c; }
      }
      sr[best] += r; sg[best] += g; sb[best] += b; cnt[best]++;
    }
    let moved = 0;
    for (let c = 0; c < k; c++) {
      if (!cnt[c]) continue;
      const nr = sr[c] / cnt[c], ng = sg[c] / cnt[c], nb = sb[c] / cnt[c];
      moved += Math.abs(nr - cent[c][0]) + Math.abs(ng - cent[c][1]) + Math.abs(nb - cent[c][2]);
      cent[c] = [nr, ng, nb];
    }
    if (moved < 1.5) break;
  }
  return cent;
}
function stylizeDotFilter(imgData) {
  const { data, width: w, height: h } = imgData;
  const n = w * h;
  if (!n) return;
  const px = new Float32Array(n * 3);
  const SAT = 1.32, CON = 1.10;
  for (let i = 0; i < n; i++) {
    const p = i * 4, r = data[p], g = data[p + 1], b = data[p + 2];
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    const r2 = l + (r - l) * SAT, g2 = l + (g - l) * SAT, b2 = l + (b - l) * SAT;
    px[i * 3] = Math.max(0, Math.min(255, (r2 - 128) * CON + 128));
    px[i * 3 + 1] = Math.max(0, Math.min(255, (g2 - 128) * CON + 128));
    px[i * 3 + 2] = Math.max(0, Math.min(255, (b2 - 128) * CON + 128));
  }
  // 4) 코너 배경 감지: 네 모서리가 거의 같은 밝은 무채색이면 그 배경만 아이보리(#F3EFE2)로 보수적 정리
  const cs = Math.min(4, w, h);
  const corner = (x0, y0) => {
    let r = 0, g = 0, b = 0, c = 0;
    for (let y = y0; y < y0 + cs; y++) for (let x = x0; x < x0 + cs; x++) { const p = (y * w + x) * 3; r += px[p]; g += px[p + 1]; b += px[p + 2]; c++; }
    return [r / c, g / c, b / c];
  };
  const corners = [corner(0, 0), corner(w - cs, 0), corner(0, h - cs), corner(w - cs, h - cs)];
  let spread = 0;
  for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
    spread = Math.max(spread, Math.abs(corners[a][0] - corners[b][0]), Math.abs(corners[a][1] - corners[b][1]), Math.abs(corners[a][2] - corners[b][2]));
  }
  const br = (corners[0][0] + corners[1][0] + corners[2][0] + corners[3][0]) / 4;
  const bg = (corners[0][1] + corners[1][1] + corners[2][1] + corners[3][1]) / 4;
  const bb = (corners[0][2] + corners[1][2] + corners[2][2] + corners[3][2]) / 4;
  const bgLum = 0.299 * br + 0.587 * bg + 0.114 * bb;
  const bgChroma = Math.max(br, bg, bb) - Math.min(br, bg, bb);
  if (spread < 28 && bgLum > 190 && bgChroma < 34) {
    for (let i = 0; i < n; i++) {
      const p = i * 3;
      const dr = px[p] - br, dg = px[p + 1] - bg, db = px[p + 2] - bb;
      if (dr * dr + dg * dg + db * db < 36 * 36) { px[p] = 243; px[p + 1] = 239; px[p + 2] = 226; }
    }
  }
  // 2) 팔레트: Median-cut 씨앗 14색 + K-means 다듬기 → 4×4 Bayer 약한 디더링 후 배정
  const palette = kmeansRefine(px, n, medianCutPalette(px, n, 14), 6);
  const idx = new Uint8Array(n);
  const DITHER = 13;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x, p = i * 3;
      const off = (BAYER4[(y & 3) * 4 + (x & 3)] / 15 - 0.5) * DITHER;
      const r = px[p] + off, g = px[p + 1] + off, b = px[p + 2] + off;
      let best = 0, bd = Infinity;
      for (let c = 0; c < palette.length; c++) {
        const q = palette[c];
        const d = (r - q[0]) * (r - q[0]) + (g - q[1]) * (g - q[1]) + (b - q[2]) * (b - q[2]);
        if (d < bd) { bd = d; best = c; }
      }
      idx[i] = best;
    }
  }
  // 3) Sobel 외곽선 검출 → 진한 차콜 잉크(#1B1B18) 1px 픽셀 아웃라인
  const qlum = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const c = palette[idx[i]];
    qlum[i] = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  }
  const at = (x, y) => qlum[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  const blur = new Float32Array(n);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      blur[y * w + x] = (
        at(x - 1, y - 1) + at(x, y - 1) + at(x + 1, y - 1) +
        at(x - 1, y) + 2 * at(x, y) + at(x + 1, y) +
        at(x - 1, y + 1) + at(x, y + 1) + at(x + 1, y + 1)
      ) / 10;
    }
  }
  const bat = (x, y) => blur[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  const mag = new Float32Array(n);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const gx = -bat(x - 1, y - 1) - 2 * bat(x - 1, y) - bat(x - 1, y + 1) + bat(x + 1, y - 1) + 2 * bat(x + 1, y) + bat(x + 1, y + 1);
      const gy = -bat(x - 1, y - 1) - 2 * bat(x, y - 1) - bat(x + 1, y - 1) + bat(x - 1, y + 1) + 2 * bat(x, y + 1) + bat(x + 1, y + 1);
      mag[y * w + x] = Math.sqrt(gx * gx + gy * gy) / 6;
    }
  }
  const sorted = Array.from(mag).sort((a, b) => a - b);
  const edgeThreshold = Math.max(26, sorted[Math.floor(n * 0.92)] || 26);
  for (let i = 0; i < n; i++) {
    const p = i * 4;
    if (mag[i] >= edgeThreshold) {
      data[p] = 27; data[p + 1] = 27; data[p + 2] = 24; // #1B1B18
    } else {
      const c = palette[idx[i]];
      data[p] = Math.round(c[0]); data[p + 1] = Math.round(c[1]); data[p + 2] = Math.round(c[2]);
    }
    data[p + 3] = 255;
  }
}
function drawDotsIn(root) {
  if (!state.dot) return;
  (root || document).querySelectorAll('.img-frame').forEach(frame => {
    if (frame.classList.contains('no-img')) return;
    const img = frame.querySelector('.species-img');
    if (img && img.complete && img.naturalWidth > 0) drawDotForFrame(frame);
  });
}
function hookGridImages(root) {
  root.querySelectorAll('.img-frame .species-img').forEach(img => {
    if (img.dataset.hooked) return;
    img.dataset.hooked = '1';
    img.addEventListener('load', () => {
      if (state.dot) {
        const f = img.closest('.img-frame');
        if (f) drawDotForFrame(f);
      }
    });
  });
}

function renderShowcase() {
  if (!FEATURED.length) return;
  const list = FEATURED;
  const i = ((state.showcaseIndex % list.length) + list.length) % list.length;
  const it = CURATED_BY_ID.get(list[i].id);
  const title = viewerTitle(it);
  $('#scEyebrow').textContent = `대표 종 · ${catKo(it.cat)} — ${subKo(it.sub)}`;
  $('#scTitle').textContent = title;
  $('#scSub').innerHTML = `${esc(it.ko)} · <i>${esc(it.sci)}</i>`;
  const wm = $('#scWatermark');
  wm.className = 'sc-watermark ' + it.status;
  wm.innerHTML = `<span>${esc(title)}</span>`;
  setFrameImage($('#scFrame'), {
    image: it.image, ko: it.ko, sci: it.sci, curatedId: it.id
  });
  const cap = $('#scCaption');
  if (it.size) { cap.textContent = it.size; cap.hidden = false; } else { cap.textContent = ''; cap.hidden = true; }
  $('#scBadge').className = 'badge ' + statusCls(it.status);
  $('#scBadge').textContent = statusKo(it.status);
  $('#scCounter').textContent = `${String(i + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
  $('#scKo').textContent = it.ko;
  $('#scSci').innerHTML = `<i>${esc(it.sci)}</i>`;
  $('#scDesc').textContent = it.desc;
  setPeriodEl($('#scPeriod'), it.period);
  const item = CURATED_ITEM_VIEW(it);
  $('#scLinks').innerHTML = linksHTML(item);
  $('#scClass').textContent = item.classText || '';
  const ring = $('#scRing');
  if (ring) ring.setAttribute('stroke-dashoffset', String(185.35 * (1 - (i + 1) / list.length)));
  $('#scProgress').innerHTML = list.map((c, k) =>
    `<button type="button" role="tab" aria-selected="${k === i}" aria-label="${esc(c.ko)}" data-sc-index="${k}" class="${k === i ? 'active' : ''}"></button>`
  ).join('');
  refreshDotNotes();
  if (state.dot) {
    drawDotForFrame($('#scFrame'));
    playSpritePop($('#scFrame'), 0);
  }
}
function CURATED_ITEM_VIEW(c) {
  const rec = c.classification || null;
  return {
    source: 'curated', wiki: c.wiki || null, gbifUrl: c.gbifUrl || null, pbdbUrl: c.pbdbUrl || null,
    wikidataUrl: null, classText: buildClassText(rec) || (c.enwiki ? '' : '')
  };
}

function modalList(listName) {
  if (listName === 'curated') return (state._curatedFull || []).map(CURATED_ITEM_MODAL);
  if (listName === 'live') return state._liveVisible || [];
  if (listName === 'featured') return FEATURED.map(CURATED_ITEM_MODAL);
  return [];
}
function CURATED_ITEM_MODAL(c) {
  return {
    ...c, source: 'curated', key: 'c:' + c.id, curatedId: c.id,
    wiki: c.wiki, gbifUrl: c.gbifUrl, pbdbUrl: c.pbdbUrl,
    classText: buildClassText(c.classification), catSub: `${catKo(c.cat)} · ${subKo(c.sub)}`
  };
}
function openModal(listName, idx) {
  const list = modalList(listName);
  if (!list.length) return;
  const i = Math.max(0, Math.min(idx, list.length - 1));
  state.modal = { listName, list, idx: i };
  $('#modal').hidden = false;
  document.body.classList.add('modal-open');
  renderModal();
  const panel = document.querySelector('.modal-panel');
  if (panel) panel.scrollTop = 0;
}
function closeModal() {
  state.modal = null;
  $('#modal').hidden = true;
  document.body.classList.remove('modal-open');
}
function renderModal() {
  if (!state.modal) return;
  const { list, idx } = state.modal;
  const it = list[((idx % list.length) + list.length) % list.length];
  const title = viewerTitle(it);
  $('#mEyebrow').textContent = catSubLabel(it) + (it.source === 'wiki' ? ' — 위키백과 문서' : it.source === 'gbif' ? ' — GBIF 실시간' : it.source === 'pbdb' ? ' — Paleobiology DB 실시간' : '');
  $('#mTitle').textContent = title;
  $('#mSub').innerHTML = `${esc(it.ko)}${it.sci ? ` · <i>${esc(it.sci)}</i>` : ''}`;
  const wm = $('#mWatermark');
  wm.className = 'sc-watermark ' + (it.status || 'unknown');
  wm.innerHTML = `<span>${esc(title)}</span>`;
  setFrameImage($('#mFrame'), it);
  const mcap = $('#mCaption');
  if (it.size) { mcap.textContent = it.size; mcap.hidden = false; } else { mcap.textContent = ''; mcap.hidden = true; }
  $('#mBadge').className = 'badge ' + statusCls(it.status);
  $('#mBadge').textContent = statusKo(it.status);
  $('#mCounter').textContent = `${String(idx + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
  $('#mKo').textContent = it.ko;
  $('#mSci').innerHTML = it.sci ? `<i>${esc(it.sci)}</i>${it.sciFull && it.sciFull !== it.sci ? ` <span class="sci-full">(${esc(it.sciFull)})</span>` : ''}` : '';
  $('#mDesc').textContent = it.desc;
  setPeriodEl($('#mPeriod'), it.period);
  $('#mLinks').innerHTML = linksHTML(it);
  $('#mClass').textContent = it.classText || '';
  $('#mCredit').innerHTML = creditHTML(it);
  refreshDotNotes();
  if (state.dot) {
    drawDotForFrame($('#mFrame'));
    playSpritePop($('#mFrame'), 0);
  }
}
function creditHTML(it) {
  const bits = [];
  if (it.curatedId) {
    bits.push(`이미지: Wikimedia Commons${it.imageCredit ? ' · ' + esc(it.imageCredit) : ''}${it.imageLicense ? ' · ' + esc(it.imageLicense) : ''}${it.imagePage ? ` · <a href="${esc(it.imagePage)}" target="_blank" rel="noopener">파일 페이지 ↗</a>` : ''}`);
  } else if (it.image) {
    bits.push('이미지 출처: 위키백과 / Wikimedia Commons / Wikidata에 등록된 실제 사진');
  } else {
    bits.push('이미지: 위키백과 · Wikimedia Commons · GBIF에 등록된 사진 없음(임의 그림으로 채우지 않음)');
  }
  if (pixelSpriteOf(it)) {
    bits.push('도트 캐릭터: 이 대표 종을 위해 도감 전용으로 새로 그린 레트로 픽셀 스프라이트(배경 투명)이며, ‘도트로 변환’을 누르면 실제 사진에서 이 캐릭터로 변신합니다.');
  } else {
    bits.push('‘도트로 변환’은 이 실제 사진을 브라우저 캔버스에서 사전 스무딩 → 14색 팔레트(K-means) 양자화 → 약한 4×4 Bayer 디더링 → Sobel 외곽선(#1B1B18) → 코너 배경 아이보리 정리를 거치는 사진 기반 일러스트 도트 필터로 즉시 변환한 것입니다.');
  }
  return bits.join('<br>');
}

/* ── 도트 변환 ──────────────────────────────────────────────── */
function applyDotState(noPop) {
  document.body.classList.toggle('dot-on', state.dot);
  const lbl = state.dot ? '원본 사진 보기' : '도트로 변환';
  document.querySelectorAll('.dot-btn').forEach(b => { b.textContent = lbl; });
  document.querySelectorAll('.dot-res').forEach(r => { r.hidden = !state.dot; });
  document.querySelectorAll('.dot-res button').forEach(b => b.classList.toggle('active', +b.dataset.res === state.dotRes));
  const top = $('#dotToggleTop');
  if (top) {
    top.textContent = state.dot ? '원본 사진 보기' : '도트로 변환';
    top.setAttribute('aria-pressed', state.dot ? 'true' : 'false');
  }
  refreshDotNotes();
  if (state.dot) {
    drawDotsIn(document);
    if (!noPop) playSpritePop(document, 1);
  }
}
function dotKindText(it) {
  if (pixelSpriteOf(it)) return '대표 종 · 전용 도트 캐릭터';
  const isCurated = !!(it && (it.curatedId || it.id));
  return isCurated ? '전용 스프라이트 준비 중인 대표 종 · 사진 기반 도트 필터' : '일반 DB 종 · 사진 기반 도트 필터';
}
function refreshDotNotes() {
  const fe = FEATURED.length ? FEATURED[((state.showcaseIndex % FEATURED.length) + FEATURED.length) % FEATURED.length] : null;
  const scDed = !!pixelSpriteOf(fe);
  const scNote = $('#scDotNote'), scRes = $('#scDotRes');
  if (scNote) {
    scNote.hidden = !state.dot;
    scNote.textContent = dotKindText(fe);
    scNote.classList.toggle('dedicated', scDed);
  }
  if (scRes) scRes.hidden = !state.dot || scDed;
  const mNote = $('#mDotNote'), mRes = $('#mDotRes');
  if (mNote && mRes) {
    let mit = null;
    if (state.modal && state.modal.list && state.modal.list.length) {
      const len = state.modal.list.length;
      mit = state.modal.list[((state.modal.idx % len) + len) % len];
    }
    const mDed = !!pixelSpriteOf(mit);
    mNote.hidden = !(state.dot && state.modal);
    if (state.modal) {
      mNote.textContent = dotKindText(mit);
      mNote.classList.toggle('dedicated', mDed);
    }
    mRes.hidden = !(state.dot && state.modal) || mDed;
  }
}
function playSpritePop(root, stagger) {
  const frames = (root || document).querySelectorAll('.img-frame.has-pixel');
  frames.forEach((f, i) => {
    const delay = stagger ? Math.min(i, 11) * 28 : 0;
    f.classList.remove('sprite-pop');
    void f.offsetWidth;
    f.style.setProperty('--pop-delay', delay + 'ms');
    f.classList.add('sprite-pop');
    window.setTimeout(() => f.classList.remove('sprite-pop'), 580 + delay);
  });
}
function toggleDot(force) {
  state.dot = typeof force === 'boolean' ? force : !state.dot;
  try { localStorage.setItem('yol_dot', state.dot ? '1' : '0'); } catch (e) {}
  applyDotState();
}

/* ── 상단 실시간 총 종 수 ───────────────────────────────────── */
async function loadDbCount() {
  const el = $('#dbCount');
  const note = $('#dbCountNote');
  try {
    const d = await getJSON(`https://api.gbif.org/v1/species/search?datasetKey=${BK}&rank=SPECIES&status=ACCEPTED&limit=1`);
    if (d && typeof d.count === 'number') {
      state.totalSpecies = d.count;
      el.textContent = d.count.toLocaleString('ko-KR');
      note.textContent = 'GBIF Backbone 승인 종 · 실시간 · Paleobiology DB · Wikipedia';
      return;
    }
  } catch (e) {}
  try {
    const d = await getJSON(`https://api.gbif.org/v1/species/search?rank=SPECIES&status=ACCEPTED&limit=1`);
    if (d && typeof d.count === 'number') {
      state.totalSpecies = d.count;
      el.textContent = d.count.toLocaleString('ko-KR');
      note.textContent = 'GBIF 승인 종 · 실시간';
      return;
    }
  } catch (e) {}
  el.textContent = '—';
  note.textContent = 'GBIF 실시간 연결 실패';
}

/* ── 이벤트 ─────────────────────────────────────────────────── */
let searchInput;
function initQuickChips() {
  const wrap = $('#quickChips');
  wrap.innerHTML = META.quickSearches.map(q => `<button type="button" class="chip quick" data-quick="${esc(q)}">${esc(q)}</button>`).join('');
}

function submitSearch(q) {
  const query = (q || '').trim();
  if (!query) return;
  if (searchInput) searchInput.value = query;
  // 검색 시 분류 필터가 검색을 가리지 않도록 시기/멸종 필터는 유지하되 세부 분류는 유지(대표 종 필터)
  runLiveSearch(query);
}

function resetAllView() {
  state.query = '';
  state.cat = 'all'; state.sub = 'all'; state.period = 'all'; state.status = 'all';
  state.showAllSubs = false;
  state.curatedLimit = 24;
  if (searchInput) searchInput.value = '';
  state.live = { mode: 'idle', title: '', query: '', subId: null, items: [], loading: false, loadingMore: false, error: null, offset: 0, total: null, canMore: false, more: null, note: '' };
  renderChips(); renderCurated(); renderLive(); renderFilterStatus();
}

function wireEvents() {
  searchInput = $('#searchInput');
  $('#searchForm').addEventListener('submit', e => {
    e.preventDefault();
    submitSearch(searchInput.value);
  });
  $('#quickChips').addEventListener('click', e => {
    const b = e.target.closest('[data-quick]');
    if (b) submitSearch(b.dataset.quick);
  });
  $('#randomBtn').addEventListener('click', () => runRandomExplore());
  $('#brandLink').addEventListener('click', e => {
    e.preventDefault();
    resetAllView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  // 필터 칩 위임
  $('#catChips').addEventListener('click', e => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    const cat = b.dataset.cat;
    state.cat = cat;
    if (cat === 'all') { state.sub = 'all'; state.showAllSubs = false; }
    else if (state.sub !== 'all' && SUB_BY_ID.get(state.sub).cat !== cat) state.sub = 'all';
    state.curatedLimit = 24;
    renderChips(); renderCurated(); renderFilterStatus();
    if (state.query) { renderLive(); }
  });
  $('#subChips').addEventListener('click', e => {
    const b = e.target.closest('[data-sub]');
    if (!b) return;
    const sid = b.dataset.sub;
    if (sid === 'all') { state.sub = 'all'; renderChips(); renderCurated(); if (state.query) renderLive(); renderFilterStatus(); return; }
    state.sub = sid;
    const s = SUB_BY_ID.get(sid);
    if (s) state.cat = s.cat;
    state.showAllSubs = state.cat === 'all' ? state.showAllSubs : false;
    state.curatedLimit = 24;
    renderChips(); renderCurated();
    if (state.query) { renderLive(); renderFilterStatus(); }
    else { renderFilterStatus(); runBrowseSub(s).then(() => { const t = $('#live'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }); }
  });
  $('#allSubsBtn').addEventListener('click', () => {
    state.showAllSubs = !state.showAllSubs;
    if (state.showAllSubs && state.cat !== 'all') state.cat = 'all';
    renderChips();
  });
  $('#periodChips').addEventListener('click', e => {
    const b = e.target.closest('[data-period]');
    if (!b) return;
    state.period = b.dataset.period;
    state.curatedLimit = 24;
    renderChips(); renderCurated(); renderFilterStatus();
    if (state.live.mode === 'browse' && state.live.subId) {
      const sub = SUB_BY_ID.get(state.live.subId);
      if (sub && sub.pbdb) { runBrowseSub(sub); return; }
    }
    renderLive(); renderFilterStatus();
  });
  $('#statusChips').addEventListener('click', e => {
    const b = e.target.closest('[data-status]');
    if (!b) return;
    state.status = b.dataset.status;
    state.curatedLimit = 24;
    renderChips(); renderCurated(); renderLive(); renderFilterStatus();
  });

  $('#curatedMore').addEventListener('click', () => {
    state.curatedLimit += 24;
    renderCurated();
    renderFilterStatus();
  });
  $('#liveMore').addEventListener('click', loadMoreLive);

  // 카드 클릭 / 도트 버튼 / 쇼케이스 도트 / 모달
  document.addEventListener('click', e => {
    const dotBtn = e.target.closest('[data-dot-toggle]');
    if (dotBtn) { e.preventDefault(); e.stopPropagation(); toggleDot(); return; }
    const resBtn = e.target.closest('.dot-res button[data-res]');
    if (resBtn) {
      state.dotRes = +resBtn.dataset.res;
      try { localStorage.setItem('yol_dot_res', String(state.dotRes)); } catch (err) {}
      applyDotState(true);
      return;
    }
    const card = e.target.closest('.card');
    if (card) {
      const name = card.dataset.list;
      if (name === 'curated') openModal('curated', +card.dataset.idx);
      else if (name === 'live') openModal('live', +card.dataset.idx);
      return;
    }
    const dotResBtn = e.target.closest('.dot-res button');
    if (dotResBtn && dotResBtn.dataset.res) {
      state.dotRes = +dotResBtn.dataset.res;
      applyDotState(true);
    }
    const scDot = e.target.closest('[data-sc-dot]');
    if (scDot) { toggleDot(); return; }
    const scIdx = e.target.closest('[data-sc-index]');
    if (scIdx) { state.showcaseIndex = +scIdx.dataset.scIndex; renderShowcase(); return; }
    if (e.target.closest('[data-close]')) { closeModal(); return; }
  });

  // 쇼케이스 버튼
  $('#scPrev').addEventListener('click', () => { state.showcaseIndex = (state.showcaseIndex - 1 + FEATURED.length) % FEATURED.length; renderShowcase(); });
  $('#scNext').addEventListener('click', () => { state.showcaseIndex = (state.showcaseIndex + 1) % FEATURED.length; renderShowcase(); });
  $('#scDotBtn').addEventListener('click', () => toggleDot());
  $('#dotToggleTop').addEventListener('click', () => toggleDot());

  // 모달 버튼
  $('#mPrev').addEventListener('click', () => { if (!state.modal) return; state.modal.idx = (state.modal.idx - 1 + state.modal.list.length) % state.modal.list.length; renderModal(); });
  $('#mNext').addEventListener('click', () => { if (!state.modal) return; state.modal.idx = (state.modal.idx + 1) % state.modal.list.length; renderModal(); });
  $('#mDotBtn').addEventListener('click', () => toggleDot());

  // 카드 키보드 접근
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && state.modal) { closeModal(); return; }
    if (state.modal && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      const len = state.modal.list.length;
      state.modal.idx = (state.modal.idx + (e.key === 'ArrowRight' ? 1 : -1) + len) % len;
      renderModal();
      e.preventDefault();
      return;
    }
    if (!state.modal && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && document.activeElement === document.body) {
      state.showcaseIndex = (state.showcaseIndex + (e.key === 'ArrowRight' ? 1 : -1) + FEATURED.length) % FEATURED.length;
      renderShowcase();
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('card')) {
      const card = document.activeElement;
      e.preventDefault();
      if (card.dataset.list === 'curated') openModal('curated', +card.dataset.idx);
      else if (card.dataset.list === 'live') openModal('live', +card.dataset.idx);
    }
  });
}

/* ── 시작 ───────────────────────────────────────────────────── */
function init() {
  initQuickChips();
  wireEvents();
  renderChips();
  renderShowcase();
  renderCurated();
  renderLive();
  renderFilterStatus();
  applyDotState();
  loadDbCount();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

})();
