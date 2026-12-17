'use strict';
/* =========================================================
   ドットで旅する 日本の歴史 ― 画面と操作
   ========================================================= */
const $ = (s, r = document) => r.querySelector(s);
function el(tag, attrs = {}, ...kids){
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})){
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style') e.style.cssText = v;
    else if (k === 'html') e.innerHTML = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value') e.value = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) e.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return e;
}
const PERSON_BY_ID = Object.fromEntries(PEOPLE.map(p => [p.id, p]));
const PERSON_BY_NAME = {};
for (const p of PEOPLE){ PERSON_BY_NAME[p.name] = p; for (const a of p.al || []) PERSON_BY_NAME[a] = p; }
const TERM_MAP = {};
for (const t of TERMS){ TERM_MAP[t.t] = t; for (const a of t.a || []) TERM_MAP[a] = t; }
const perOf = p => PERIOD_BY_ID[p.g] || PERIODS[0];
function lighten(hex, k = .72){ const n = parseInt(hex.slice(1), 16); const m = v => Math.round(v * (1 - k) + 240 * k); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => m(v).toString(16).padStart(2, '0')).join(''); }
const faceOf = p => Pixel.face(p.look, lighten(perOf(p).c));
const yearLabel = (y, yl) => yl || (y == null ? '' : y < 0 ? `紀元前${-y}年` : `${y}年`);
const NARR = '語り';

/* ===== 保存 ===== */
const STORE = 'nihonshi-v1';
const defaults = () => ({read: {}, pos: null, quizBest: 0, speed: 1, seen: {}});
const sv = (() => { try{ return Object.assign(defaults(), JSON.parse(localStorage.getItem(STORE) || '{}')); }catch(e){ return defaults(); } })();
const save = () => { try{ localStorage.setItem(STORE, JSON.stringify(sv)); }catch(e){} };

let toastT;
function toast(m){ let t = $('#toast'); if (!t){ t = el('div', {id: 'toast', class: 'toast'}); document.body.append(t); } t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2200); }

/* ===== 文中リンク（〔用語〕【人物】） ===== */
function richNodes(text){
  const out = [], re = /〔([^〕]+)〕|【([^】]+)】/g;
  let last = 0, m;
  while ((m = re.exec(text))){
    if (m.index > last) out.push({type: 'text', s: text.slice(last, m.index)});
    out.push(m[1] ? {type: 'term', s: m[1]} : {type: 'person', s: m[2]});
    last = re.lastIndex;
  }
  if (last < text.length) out.push({type: 'text', s: text.slice(last)});
  return out;
}
function richEl(text, cls = ''){
  const box = el('span', {class: cls});
  for (const n of richNodes(text)) box.append(n.type === 'text' ? n.s : linkEl(n));
  return box;
}
function linkEl(n){
  if (n.type === 'term') return el('a', {class: 'lk term', onclick: e => { e.stopPropagation(); termPopup(n.s); }}, n.s);
  return el('a', {class: 'lk person', onclick: e => { e.stopPropagation(); openName(n.s); }}, n.s);
}
function openName(name){ const p = PERSON_BY_NAME[name]; if (p && !p.anon) return personPopup(p); if (TERM_MAP[name]) return termPopup(name); }
const plain = text => text.replace(/[〔〕【】]/g, '');

/* ===== ポップアップ ===== */
function popup(content){
  const o = el('div', {class: 'pop-back', onclick: e => { if (e.target === o) o.remove(); }}, el('div', {class: 'pop'}, content, el('button', {class: 'btn ghost small close', onclick: () => o.remove()}, 'とじる')));
  document.body.append(o);
  return o;
}
function termPopup(name){
  const t = TERM_MAP[name];
  if (!t) return popup(el('div', {}, el('h3', {}, name), el('p', {}, '（辞典にまだ載っていません）')));
  sv.seen[t.t] = 1; save();
  const o = popup(el('div', {},
    el('div', {class: 'pop-cat'}, t.c),
    el('h3', {}, t.t, el('small', {}, `（${t.k}）`)),
    el('p', {class: 'pop-d'}, t.d),
    el('div', {class: 'row'},
      t.city ? el('button', {class: 'btn small', onclick: () => { o.remove(); go(`#/map?c=${t.city}${t.y != null ? '&y=' + t.y : ''}`); }}, '地図で見る') : null,
      el('button', {class: 'btn small', onclick: () => { o.remove(); go('#/term/' + encodeURIComponent(t.t)); }}, '辞典で くわしく'))));
}
function personPopup(p){
  const o = popup(el('div', {class: 'pp'},
    el('img', {class: 'face big', src: faceOf(p), alt: ''}),
    el('div', {},
      el('div', {class: 'pop-cat', style: `background:${perOf(p).c}`}, perOf(p).n),
      el('h3', {}, p.name, el('small', {}, `（${p.kana}）`)),
      el('div', {class: 'meta'}, p.life),
      el('p', {class: 'pop-d'}, p.role)),
    p.anon ? null : el('div', {class: 'row', style: 'width:100%'}, el('button', {class: 'btn small', onclick: () => { o.remove(); go('#/person/' + p.id); }}, '人物図鑑で くわしく'))));
}

/* ===== 画面の切り替え ===== */
let stopView = null;
function go(h){ if (location.hash === h) route(); else location.hash = h; }
function route(){
  if (stopView){ try{ stopView(); }catch(e){} stopView = null; }
  document.querySelectorAll('.pop-back,.rewind').forEach(x => x.remove());
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, qs] = raw.split('?');
  const [v, id] = path.split('/');
  const q = Object.fromEntries(new URLSearchParams(qs || ''));
  window.scrollTo(0, 0);
  if (v === 'chapters') return showChapters();
  if (v === 'story') return showStory(+id || 0, q.l ? +q.l : 0);
  if (v === 'map') return showMap(q);
  if (v === 'timeline') return showTimeline(q);
  if (v === 'trees') return showTrees();
  if (v === 'tree') return showTree(id);
  if (v === 'people') return showPeople(q.g);
  if (v === 'person') return showPerson(id);
  if (v === 'terms') return showTerms(q);
  if (v === 'term') return showTerm(decodeURIComponent(id || ''));
  if (v === 'quiz') return showQuiz();
  showHome();
}
window.addEventListener('hashchange', route);
const view = (...kids) => $('#app').replaceChildren(el('div', {class: 'view'}, ...kids));
const head = (title, back = '#/') => el('div', {class: 'top'}, el('button', {class: 'btn small', onclick: () => go(back)}, '‹ もどる'), el('h2', {}, title), el('button', {class: 'btn small', onclick: () => go('#/')}, 'ホーム'));

/* ===== 舞台（背景＋登場人物） ===== */
const SPR = 4; // 立ち絵の拡大率
function castPositions(n){ return n === 1 ? [480] : n === 2 ? [290, 670] : [190, 480, 770]; }
function sceneCanvas(getState){
  const cv = el('canvas', {class: 'stage-cv', width: 960, height: 540});
  const ctx = cv.getContext('2d');
  const off = el('canvas', {width: Pixel.W, height: Pixel.H}), oc = off.getContext('2d');
  let raf = 0; const t0 = performance.now();
  const enter = new Map(); let prevCast = [];
  const loop = now => {
    raf = requestAnimationFrame(loop);
    const st = getState(), t = (now - t0) / 1000;
    if (st.scene === 'map'){
      ctx.fillStyle = '#22466a'; ctx.fillRect(0, 0, 960, 540);
      const v = MapRender.fitView(960, 540);
      MapRender.render(ctx, 960, 540, v, {cell: 8, year: st.mapYear, highlight: st.city, t, cities: 'major', slot: 'stage'});
    } else {
      Pixel.drawScene(oc, st.scene, t, st);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, 0, 0, 960, 540);
    }
    // 登場人物
    const cast = st.cast || [];
    for (const id of cast) if (!prevCast.includes(id)) enter.set(id, now);
    prevCast = cast.slice();
    const xs = castPositions(cast.length);
    cast.forEach((id, i) => {
      const p = PERSON_BY_ID[id]; if (!p) return;
      const speaking = st.speaker === id;
      let x = xs[i];
      const e = enter.get(id), k = e ? Math.min(1, (now - e) / 380) : 1;
      if (k < 1) x += (x < 480 ? -1 : 1) * (1 - k) * (1 - k) * 340;
      const faceLeft = cast.length === 1 ? false : (xs[i] > 480 || (xs[i] === 480 && st.speaker && cast.indexOf(st.speaker) === 0));
      const talking = speaking && st.talking && (Math.floor(now / 120) & 1);
      const blink = ((now / 1000 + i * 1.7) % 3.6) < .12;
      const spr = Pixel.sprite(p.look, talking ? 1 : blink ? 2 : 0);
      const bob = speaking ? Math.round(Math.abs(Math.sin(now / 260)) * -4) : 0;
      const w = Pixel.SW * SPR, h = Pixel.SH * SPR, y = 532 - h + bob;
      ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(x - 44, 526, 88, 8);
      ctx.save();
      if (!speaking) ctx.filter = st.speaker ? 'brightness(.6) saturate(.7)' : 'brightness(.85)';
      if (faceLeft){ ctx.translate(x, 0); ctx.scale(-1, 1); ctx.drawImage(spr, -w / 2, y, w, h); }
      else ctx.drawImage(spr, x - w / 2, y, w, h);
      ctx.restore();
      if (speaking){
        const my = y - 30 + Math.round(Math.sin(now / 200) * 4);
        ctx.fillStyle = '#1e1a2a'; ctx.fillRect(x - 17, my - 4, 34, 8); ctx.fillRect(x - 11, my + 4, 22, 6); ctx.fillRect(x - 5, my + 10, 10, 6);
        ctx.fillStyle = '#ffd75e'; ctx.fillRect(x - 14, my - 1, 28, 4); ctx.fillRect(x - 8, my + 3, 16, 4); ctx.fillRect(x - 3, my + 7, 6, 5);
      }
    });
    if (st.fxT && now - st.fxT < 600 && st.fx === 'flash'){ ctx.fillStyle = `rgba(255,255,255,${.85 * (1 - (now - st.fxT) / 600)})`; ctx.fillRect(0, 0, 960, 540); }
  };
  raf = requestAnimationFrame(loop);
  return {cv, stop: () => cancelAnimationFrame(raf)};
}
function miniMap(getState, onTap){
  const cv = el('canvas', {class: 'mini-cv', width: 220, height: 220, onclick: onTap});
  const ctx = cv.getContext('2d');
  let raf = 0;
  const v = MapRender.fitView(220, 220);
  const loop = now => {
    raf = requestAnimationFrame(loop);
    const st = getState();
    let vv = v;
    if (st.city && CITIES[st.city] && ['busan', 'hakusukinoe'].includes(st.city)) vv = MapRender.fitView(220, 220, 30.2, 45.6, 125.5, 146);
    ctx.fillStyle = '#22466a'; ctx.fillRect(0, 0, 220, 220);
    MapRender.render(ctx, 220, 220, vv, {cell: 4, year: st.mapYear, highlight: st.city, hlLabel: false, t: now / 1000, regionLabels: false, cities: 'none', slot: 'mini'});
  };
  raf = requestAnimationFrame(loop);
  return {cv, stop: () => cancelAnimationFrame(raf)};
}

/* ===== ホーム ===== */
function showHome(){
  const readN = Object.keys(sv.read).length;
  const nextCh = sv.pos ? sv.pos.ch : (CHAPTERS.find(c => !sv.read[c.id]) || CHAPTERS[0]).id;
  const named = PEOPLE.filter(p => !p.anon);
  const today = named[(new Date().getDate() * 7 + new Date().getMonth()) % named.length];
  const st = {scene: 'title', cast: ['nobunaga', 'himiko', 'ryoma'], speaker: null};
  const sc = sceneCanvas(() => st);
  stopView = sc.stop;
  view(
    el('div', {class: 'hero'}, sc.cv, el('div', {class: 'hero-title'}, el('div', {class: 'sub'}, 'ドットで旅する'), el('h1', {}, '日本の歴史'))),
    el('div', {class: 'box progress-box'},
      el('div', {class: 'prow'}, el('span', {}, `物語の進み具合：${readN} / ${CHAPTERS.length} 章`), el('span', {}, `${Math.round(readN / CHAPTERS.length * 100)}%`)),
      el('div', {class: 'pstrip'}, PERIODS.filter(p => CHAPTERS.some(c => c.era === p.id)).map(p => {
        const chs = CHAPTERS.filter(c => c.era === p.id), done = chs.filter(c => sv.read[c.id]).length;
        return el('i', {style: `flex:${chs.length};background:${done === chs.length ? p.c : lighten(p.c, .55)}`, title: p.n}, el('span', {}, p.n.replace('時代', '')));
      })),
      el('button', {class: 'btn big gold', onclick: () => go(`#/story/${nextCh}${sv.pos && sv.pos.ch === nextCh ? '?l=' + sv.pos.line : ''}`)},
        sv.pos ? `▶ つづきから（${CHAPTERS[nextCh].title}）` : '▶ 物語を はじめる')),
    el('div', {class: 'menu-grid'},
      menuBtn('物語（目次）', `全${CHAPTERS.length}章・人物の会話`, '#/chapters', 'scroll'),
      menuBtn('年表', '時代ごとの できごと', '#/timeline', 'time'),
      menuBtn('家系図', `${TREES.length}つの 一族`, '#/trees', 'tree'),
      menuBtn('地図', '場所と 勢力の うつりかわり', '#/map', 'map'),
      menuBtn('人物図鑑', `${PEOPLE.filter(p => !p.anon).length}人の プロフィール`, '#/people', 'face'),
      menuBtn('用語辞典', `${TERMS.length}語を 解説`, '#/terms', 'book'),
      menuBtn('クイズ', `ベスト ${sv.quizBest}/10`, '#/quiz', 'q')),
    el('div', {class: 'box today', onclick: () => go('#/person/' + today.id)},
      el('div', {class: 'pop-cat'}, 'きょうの 歴史人物'),
      el('div', {class: 'today-in'}, el('img', {class: 'face', src: faceOf(today), alt: ''}),
        el('div', {}, el('h3', {}, today.name), el('p', {}, `${today.life}・${today.role}`), el('span', {class: 'more'}, 'タップで くわしく')))),
    el('p', {class: 'foot'}, 'オフラインでも つかえます。会話は史実をもとにした創作です。地図の海岸線・勢力図は おおよその形です。'));
}
function menuBtn(t, s, h, ic){ return el('button', {class: 'mbtn', onclick: () => go(h)}, el('span', {class: 'ic ic-' + ic}), el('b', {}, t), el('small', {}, s)); }

/* ===== 目次 ===== */
function showChapters(){
  let lastEra = null;
  view(head('物語（目次）'),
    el('p', {class: 'note center'}, '歴史上の人物たちの会話で、日本の歴史の流れを たどろう。'),
    CHAPTERS.map(c => {
      const p = PERIOD_BY_ID[c.era], hdr = c.era !== lastEra ? el('div', {class: 'era-h', style: `background:${p.c}`}, p.n, el('small', {}, p.r)) : null;
      lastEra = c.era;
      const speakers = [...new Set(c.lines.map(l => l[0]).filter(w => w !== 'n'))].slice(0, 4);
      return [hdr, el('button', {class: 'box chap' + (sv.read[c.id] ? ' done' : ''), onclick: () => go('#/story/' + c.id)},
        el('div', {class: 'chap-no', style: `background:${sv.read[c.id] ? '' : p.c}`}, sv.read[c.id] ? '✔' : c.id),
        el('div', {class: 'chap-m'}, el('b', {}, c.title), el('small', {}, `${c.years}・会話 ${c.lines.length}`)),
        el('div', {class: 'chap-faces'}, speakers.map(w => PERSON_BY_ID[w] ? el('img', {src: faceOf(PERSON_BY_ID[w]), alt: ''}) : null)))];
    }));
}

/* ===== 物語（会話） ===== */
function stateAt(ch, li){
  const s = {scene: ch.scene, city: null, year: null, yl: null, a: null, b: null, cast: []};
  for (let i = 0; i <= li && i < ch.lines.length; i++){
    const [w, , o = {}] = ch.lines[i];
    if (o.s) s.scene = o.s;
    if (o.a) s.a = o.a; if (o.b) s.b = o.b;
    if (o.m) s.city = o.m;
    if (o.y != null){ s.year = o.y; s.yl = o.yl || null; } else if (o.yl){ s.yl = o.yl; s.year = null; }
    if (o.on) s.cast = o.on.slice();
    if (w !== 'n' && !s.cast.includes(w)){ s.cast.push(w); while (s.cast.length > 3){ const k = s.cast.findIndex(x => x !== w); s.cast.splice(k, 1); } }
  }
  s.speaker = ch.lines[li] && ch.lines[li][0] !== 'n' ? ch.lines[li][0] : null;
  s.mapYear = s.year ?? ch.y;
  return s;
}
function showStory(ci, li){
  const ch = CHAPTERS[ci];
  if (!ch) return go('#/chapters');
  const per = PERIOD_BY_ID[ch.era];
  let idx = Math.min(li, ch.lines.length - 1), typing = null, auto = false, autoT = 0, ended = false;
  let st = stateAt(ch, idx);
  const sc = sceneCanvas(() => st);
  const mm = miniMap(() => st, () => go(`#/map?c=${st.city || ''}&y=${st.mapYear}`));
  const badge = el('div', {class: 'badge'});
  const place = el('div', {class: 'place'});
  const intro = el('div', {class: 'intro', hidden: true});
  const box = el('div', {class: 'dlg'});
  const prog = el('span', {class: 'prog'});
  const pbar = el('i');
  const autoB = el('button', {class: 'btn small', onclick: () => { auto = !auto; autoB.classList.toggle('on', auto); if (auto && !typing) scheduleAuto(); }}, 'オート');
  let introT = 0;
  stopView = () => { sc.stop(); mm.stop(); clearTimeout(autoT); clearTimeout(introT); if (typing) cancelAnimationFrame(typing.raf); };
  view(
    el('div', {class: 'top'},
      el('button', {class: 'btn small', onclick: () => go('#/chapters')}, '‹ 目次'),
      el('h2', {class: 'ch-title'}, ch.title),
      el('button', {class: 'btn small rw', onclick: () => rewind(ci, idx)}, '◀◀ ふりかえり')),
    el('div', {class: 'eraband', style: `--pc:${per.c}`}, el('b', {}, per.n), el('span', {}, ch.years), el('div', {class: 'lbar'}, pbar)),
    el('div', {class: 'stage'}, sc.cv, badge, place, intro, el('div', {class: 'mini'}, mm.cv, el('span', {}, 'タップで地図'))),
    box,
    el('div', {class: 'ctrl'},
      el('button', {class: 'btn small', onclick: () => step(-1)}, '◀ もどる'),
      el('button', {class: 'btn small', onclick: showLog}, 'ログ'),
      el('button', {class: 'btn small', onclick: showCast}, '人物'),
      autoB, prog,
      el('button', {class: 'btn small gold', onclick: () => step(1)}, 'つぎへ ▶')));
  box.addEventListener('click', () => step(1));

  function renderLine(fwd){
    ended = false;
    st = stateAt(ch, idx);
    const [who, text, o = {}] = ch.lines[idx];
    if (o.fx){ st.fx = o.fx; st.fxT = performance.now(); }
    sv.pos = {ch: ci, line: idx}; save();
    badge.textContent = yearLabel(st.year, st.yl) || ch.years;
    place.textContent = st.city ? `◆ ${CITIES[st.city][0]}` : '';
    place.hidden = !st.city;
    prog.textContent = `${idx + 1} / ${ch.lines.length}`;
    pbar.style.width = `${(idx + 1) / ch.lines.length * 100}%`;
    const txt = el('div', {class: 'txt'});
    if (who === 'n'){
      box.replaceChildren(el('div', {class: 'bubble narr'}, el('div', {class: 'bb'}, el('div', {class: 'nm'}, '― ' + NARR + ' ―'), txt)));
    } else {
      const p = PERSON_BY_ID[who];
      const side = st.cast.indexOf(who) >= Math.ceil(st.cast.length / 2) && st.cast.length > 1 ? 'r' : 'l';
      box.replaceChildren(el('div', {class: 'bubble ' + side},
        el('img', {class: 'face', src: p ? faceOf(p) : '', alt: '', onclick: e => { e.stopPropagation(); if (p) personPopup(p); }}),
        el('div', {class: 'bb'}, el('div', {class: 'nm'}, p ? p.name : who, p && !p.anon ? el('small', {}, p.role) : null), txt)));
      // 初登場の紹介
      const first = ch.lines.findIndex(l => l[0] === who);
      if (fwd && first === idx && p) showIntro(p);
    }
    typeText(txt, text);
  }
  function showIntro(p){
    clearTimeout(introT);
    intro.replaceChildren(el('img', {src: faceOf(p), alt: ''}), el('div', {}, el('small', {}, '登場'), el('b', {}, p.name), el('span', {}, p.life.length > 14 ? p.role : p.life)));
    intro.hidden = false; intro.classList.remove('out');
    introT = setTimeout(() => { intro.classList.add('out'); introT = setTimeout(() => intro.hidden = true, 400); }, 2400);
  }
  function typeText(target, text){
    if (typing) cancelAnimationFrame(typing.raf);
    const segs = [];
    for (const n of richNodes(text)){
      if (n.type === 'text'){ const tn = document.createTextNode(''); target.append(tn); segs.push({node: tn, full: n.s}); }
      else { const a = linkEl(n); a.textContent = ''; target.append(a); segs.push({node: a, full: n.s}); }
    }
    const total = segs.reduce((s, x) => s + x.full.length, 0);
    const cps = [70, 38, 20][sv.speed ?? 1] || 38;
    const start = performance.now();
    st.talking = true;
    const done = () => { typing = null; st.talking = false; if (auto) scheduleAuto(); };
    const tick = now => {
      const k = Math.min(total, Math.floor((now - start) / 1000 * cps));
      let rest = k;
      for (const s of segs){ const n = Math.min(s.full.length, rest); s.node.textContent = s.full.slice(0, n); rest -= n; }
      if (k < total) typing.raf = requestAnimationFrame(tick); else done();
    };
    typing = {raf: requestAnimationFrame(tick), finish(){ cancelAnimationFrame(this.raf); for (const s of segs) s.node.textContent = s.full; done(); }};
  }
  function scheduleAuto(){ clearTimeout(autoT); autoT = setTimeout(() => { if (auto) step(1); }, 1500 + plain(ch.lines[idx][1]).length * 25); }
  function step(d){
    clearTimeout(autoT);
    if (d > 0 && typing){ typing.finish(); return; }
    if (ended){ if (d < 0) renderLine(false); return; }
    const ni = idx + d;
    if (ni < 0) return;
    if (ni >= ch.lines.length) return endCard();
    idx = ni; renderLine(d > 0);
  }
  function endCard(){
    ended = true; auto = false; autoB.classList.remove('on');
    st.speaker = null; st.talking = false;
    sv.read[ci] = true;
    const nxt = CHAPTERS[ci + 1];
    sv.pos = nxt ? {ch: ci + 1, line: 0} : null;
    save();
    const terms = [...new Set(ch.lines.flatMap(l => [...l[1].matchAll(/〔([^〕]+)〕/g)].map(m => m[1])))];
    box.replaceChildren(el('div', {class: 'endcard', onclick: e => e.stopPropagation()},
      el('div', {class: 'end-h'}, '★ この章の まとめ ★'),
      el('ul', {}, ch.summary.map(s => el('li', {}, s))),
      ch.memo ? el('div', {class: 'nt memo'}, el('b', {}, '史実メモ'), ch.memo) : null,
      el('div', {class: 'kw'}, el('div', {class: 'kw-h'}, 'この章の キーワード（タップで解説）'), terms.map(t => el('a', {class: 'lk term', onclick: () => termPopup(t)}, t))),
      el('div', {class: 'row'},
        nxt ? el('button', {class: 'btn gold', onclick: () => go('#/story/' + nxt.id)}, `次へ：${nxt.title}`) : el('button', {class: 'btn gold', onclick: () => go('#/quiz')}, 'クイズに ちょうせん'),
        el('button', {class: 'btn', onclick: () => go(`#/map?y=${ch.y}`)}, 'この時代の 地図'),
        el('button', {class: 'btn', onclick: () => go(`#/timeline?p=${ch.era}`)}, '年表で見る'),
        el('button', {class: 'btn ghost', onclick: () => { idx = 0; renderLine(true); }}, 'もう一度'))));
    prog.textContent = 'おわり';
  }
  function showLog(){
    popup(el('div', {class: 'log'}, el('h3', {}, 'ログ（ここまでの会話）'),
      ch.lines.slice(0, idx + 1).map(([w, t]) => el('div', {class: 'log-l'}, el('b', {}, w === 'n' ? NARR : (PERSON_BY_ID[w]?.name || w)), richEl(t)))));
  }
  function showCast(){
    const ids = [...new Set(ch.lines.map(l => l[0]).filter(w => w !== 'n'))];
    const o = popup(el('div', {}, el('h3', {}, 'この章の 登場人物'),
      el('div', {class: 'cast-list'}, ids.map(id => { const p = PERSON_BY_ID[id]; return el('button', {class: 'cast-i', onclick: () => { o.remove(); personPopup(p); }}, el('img', {class: 'face', src: faceOf(p), alt: ''}), el('div', {}, el('b', {}, p.name), el('small', {}, `${p.life}・${p.role}`))); }))));
  }
  renderLine(true);
}

/* ===== ふりかえり（時を 少し もどす） ===== */
function rewind(ci, li){
  const cv = el('canvas', {class: 'rw-cv', width: 960, height: 540});
  const ctx = cv.getContext('2d');
  const off = el('canvas', {width: Pixel.W, height: Pixel.H}), oc = off.getContext('2d');
  const list = el('div', {class: 'rw-list', hidden: true});
  let raf = 0;
  const o = el('div', {class: 'rewind'}, el('div', {class: 'rw-in'}, el('div', {class: 'rw-stage'}, cv), list,
    el('button', {class: 'btn small close', onclick: () => { cancelAnimationFrame(raf); o.remove(); }}, 'とじる')));
  document.body.append(o);
  const seq = CHAPTERS.slice(Math.max(0, ci - 6), ci + 1).reverse();
  const t0 = performance.now(), per = .7, total = seq.length * per + .5;
  const yl = c => c.y < 0 ? `前${-c.y}` : String(c.y);
  const loop = now => {
    const t = (now - t0) / 1000;
    if (t < total){
      raf = requestAnimationFrame(loop);
      const k = Math.min(seq.length - 1, Math.floor(t / per)), c = seq[k];
      Pixel.drawScene(oc, c.scene === 'map' ? 'title' : c.scene, 10 - t * 6, {});
      ctx.imageSmoothingEnabled = false; ctx.drawImage(off, 0, 0, 960, 540);
      const sp = [...new Set(c.lines.map(l => l[0]).filter(w => w !== 'n'))].slice(0, 2);
      sp.forEach((id, i) => { const p = PERSON_BY_ID[id]; const s = Pixel.sprite(p.look); ctx.drawImage(s, i ? 620 : 220, 276, 128, 256); });
      ctx.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < 540; y += 6) ctx.fillRect(0, y, 960, 2);
      const ny = (t * 900) % 540; ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(0, ny, 960, 18);
      ctx.fillStyle = 'rgba(20,10,30,.35)'; ctx.fillRect(0, 0, 960, 540);
      ctx.font = '64px DotGothic16, monospace'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.fillText('◀◀ REWIND', 40, 90);
      ctx.font = '88px DotGothic16, monospace'; ctx.textAlign = 'right'; ctx.fillStyle = '#ffd75e'; ctx.fillText(`${yl(c)}年`, 920, 500);
      ctx.font = '38px DotGothic16, monospace'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.fillText(c.title, 40, 500);
    } else {
      const c = CHAPTERS[ci];
      Pixel.drawScene(oc, c.scene === 'map' ? 'title' : c.scene, 0, {});
      ctx.drawImage(off, 0, 0, 960, 540); ctx.fillStyle = 'rgba(20,10,30,.55)'; ctx.fillRect(0, 0, 960, 540);
      ctx.font = '56px DotGothic16, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd75e'; ctx.fillText('ここまでの あらすじ', 480, 290);
      list.hidden = false;
    }
  };
  raf = requestAnimationFrame(loop);
  list.append(...CHAPTERS.slice(0, ci + 1).reverse().map(c => el('div', {class: 'rw-item' + (c.id === ci ? ' cur' : '')},
    el('div', {class: 'rw-h'}, el('b', {}, c.title), el('small', {}, c.years)),
    el('ul', {}, c.summary.map(s => el('li', {}, s))),
    el('button', {class: 'btn small', onclick: () => { cancelAnimationFrame(raf); o.remove(); go('#/story/' + c.id); }}, c.id === ci ? 'この章の はじめから' : 'この章を 読みなおす'))));
}

/* ===== 地図 ===== */
function showMap(q){
  let ei = MAP_ERAS.indexOf(MapRender.eraFor(q.y != null && q.y !== '' ? +q.y : 1600)), focus = q.c || null, playing = false;
  const cv = el('canvas', {class: 'map-cv'});
  const ctx = cv.getContext('2d');
  const yl = el('div', {class: 'yl'});
  const legend = el('div', {class: 'legend'});
  const slider = el('input', {type: 'range', min: '0', max: String(MAP_ERAS.length - 1), value: String(ei), class: 'slider'});
  const playB = el('button', {class: 'btn small gold'}, '▶ 時を すすめる');
  const sheet = el('div', {class: 'sheet', hidden: true});
  $('#app').replaceChildren(el('div', {class: 'mapview'},
    el('div', {class: 'top map-top'}, el('button', {class: 'btn small', onclick: () => history.length > 1 ? history.back() : go('#/')}, '‹ もどる'), el('h2', {}, '地図と勢力図'),
      el('div', {class: 'zm'}, el('button', {class: 'btn small', onclick: () => zoom(1.4)}, '＋'), el('button', {class: 'btn small', onclick: () => zoom(1 / 1.4)}, '－'))),
    el('div', {class: 'map-wrap'}, cv, yl, legend, sheet),
    el('div', {class: 'map-ctrl'}, el('div', {class: 'srow'}, el('span', {}, '古代'), slider, el('span', {}, '明治')), el('div', {class: 'row'}, playB,
      el('button', {class: 'btn small', onclick: () => { focus = null; v = null; sheet.hidden = true; }}, 'ぜんたい'),
      el('button', {class: 'btn small', onclick: () => go('#/timeline')}, '年表')))));
  let v = null, W = 0, H = 0, dpr = 1, raf = 0, lastT = 0;
  const fit = () => { const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); };
  function zoom(k, cx = W / 2, cy = H / 2){
    const [la, lo] = MapRender.toGeo(v, W, H, cx, cy);
    v.s = Math.max(10, Math.min(160, v.s * k));
    const [x, y] = MapRender.proj(la, lo);
    v.cx = x - (cx - W / 2) / v.s; v.cy = y - (cy - H / 2) / v.s;
  }
  const pinsNow = () => { const e = MAP_ERAS[ei], nx = MAP_ERAS[ei + 1]; const s = new Set(EVENTS.filter(x => (ei === 0 || x.y >= e.y) && (!nx || x.y < nx.y)).map(x => x.city)); if (focus) s.add(focus); return s; };
  function loop(now){
    raf = requestAnimationFrame(loop);
    if (!W) fit();
    if (!v){
      v = MapRender.fitView(W, H);
      if (H > W * 1.3){ const [x, y] = MapRender.proj(36.4, 136.2); v.s *= 1.15; v.cx = x; v.cy = y; }
      if (focus && CITIES[focus]){ const [x, y] = MapRender.proj(CITIES[focus][1], CITIES[focus][2]); v.s *= 2.2; v.cx = x; v.cy = y; openSheet(focus); }
    }
    if (playing && now - lastT > 1400){ lastT = now; if (ei >= MAP_ERAS.length - 1){ playing = false; playB.textContent = '▶ 時を すすめる'; } else { ei++; slider.value = ei; } }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#22466a'; ctx.fillRect(0, 0, W, H);
    const era = MapRender.render(ctx, W, H, v, {cell: 5, era: MAP_ERAS[ei], pins: pinsNow(), highlight: focus, t: now / 1000});
    const e = MAP_ERAS[ei], p = periodOf(e.y);
    if (yl.dataset.k !== String(ei)){ yl.dataset.k = ei; yl.replaceChildren(el('b', {}, yearLabel(e.y, e.y < 0 ? '紀元前3世紀ごろ' : e.y === 400 ? '4〜5世紀' : null)), el('span', {}, `${p.n}｜${e.name}`)); }
    if (legend.dataset.y !== String(era.y)){ legend.dataset.y = era.y; legend.replaceChildren(...era.regions.map(r => el('span', {}, el('i', {style: `background:${r.c}`}), r.n))); }
  }
  function openSheet(city){
    const evs = EVENTS.filter(e => e.city === city);
    const terms = TERMS.filter(t => t.city === city);
    sheet.hidden = false;
    sheet.replaceChildren(...[
      el('div', {class: 'sh-h'}, el('b', {}, `◆ ${CITIES[city][0]}`), el('button', {class: 'btn small ghost', onclick: () => { sheet.hidden = true; focus = null; }}, '×')),
      evs.length ? evs.map(e => el('div', {class: 'sh-ev'}, el('span', {class: 'yr'}, yearLabel(e.y, e.yl)), el('span', {class: 'tt'}, e.t),
        el('button', {class: 'btn small', onclick: () => go(storyLink(e))}, '物語へ'))) : el('p', {class: 'note'}, 'この場所の できごとは 年表にありません。'),
      terms.length ? el('div', {class: 'sh-t'}, '関連用語：', terms.map(t => el('a', {class: 'lk term', onclick: () => termPopup(t.t)}, t.t))) : null].flat().filter(Boolean));
  }
  const pts = new Map(); let gest = null, moved = false;
  const snap = () => ({v: {...v}, p: new Map([...pts].map(([k, p]) => [k, {...p}]))});
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, {x: e.offsetX, y: e.offsetY}); gest = snap(); moved = false; });
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId) || !gest) return;
    pts.set(e.pointerId, {x: e.offsetX, y: e.offsetY});
    const ids = [...pts.keys()];
    if (ids.length === 1){
      const a = gest.p.get(ids[0]), b = pts.get(ids[0]); if (!a) return;
      if (Math.hypot(b.x - a.x, b.y - a.y) > 5) moved = true;
      v.cx = gest.v.cx - (b.x - a.x) / v.s; v.cy = gest.v.cy - (b.y - a.y) / v.s;
    } else {
      moved = true;
      const [i, j] = ids, a1 = gest.p.get(i), a2 = gest.p.get(j), b1 = pts.get(i), b2 = pts.get(j); if (!a1 || !a2) return;
      const k = Math.hypot(b1.x - b2.x, b1.y - b2.y) / (Math.hypot(a1.x - a2.x, a1.y - a2.y) || 1);
      const mx = (a1.x + a2.x) / 2, my = (a1.y + a2.y) / 2, nx = (b1.x + b2.x) / 2, ny = (b1.y + b2.y) / 2;
      const wx = gest.v.cx + (mx - W / 2) / gest.v.s, wy = gest.v.cy + (my - H / 2) / gest.v.s;
      v.s = Math.max(10, Math.min(160, gest.v.s * k)); v.cx = wx - (nx - W / 2) / v.s; v.cy = wy - (ny - H / 2) / v.s;
    }
  });
  const up = e => {
    pts.delete(e.pointerId);
    if (!moved && e.type === 'pointerup'){
      let best = null, bd = 30;
      for (const id of pinsNow()){ const c = CITIES[id], [x, y] = MapRender.toScreen(v, W, H, c[1], c[2]); const d = Math.hypot(x - e.offsetX, y - 8 - e.offsetY); if (d < bd){ bd = d; best = id; } }
      if (best){ focus = best; openSheet(best); }
    }
    gest = pts.size ? snap() : null;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.offsetX, e.offsetY); }, {passive: false});
  slider.addEventListener('input', () => { ei = +slider.value; playing = false; playB.textContent = '▶ 時を すすめる'; });
  playB.onclick = () => { playing = !playing; if (playing && ei >= MAP_ERAS.length - 1){ ei = 0; slider.value = 0; } lastT = performance.now(); playB.textContent = playing ? '❚❚ とめる' : '▶ 時を すすめる'; };
  const ro = new ResizeObserver(() => fit()); ro.observe(cv);
  raf = requestAnimationFrame(loop);
  stopView = () => { cancelAnimationFrame(raf); ro.disconnect(); };
}
function storyLink(e){
  const ch = CHAPTERS[e.ch]; if (!ch) return '#/chapters';
  const li = ch.lines.findIndex(l => l[2] && l[2].y === e.y);
  return `#/story/${e.ch}${li > 0 ? '?l=' + li : ''}`;
}

/* ===== 年表 ===== */
function showTimeline(q){
  const sections = PERIODS.map(p => {
    const evs = EVENTS.filter(e => periodOf(e.y).id === p.id);
    const chs = CHAPTERS.filter(c => c.era === p.id);
    return el('section', {class: 'tl-sec', id: 'per-' + p.id, style: `--pc:${p.c}`},
      el('div', {class: 'tl-head'}, el('b', {}, p.n), el('small', {}, p.r)),
      el('p', {class: 'tl-desc'}, p.d),
      chs.length ? el('div', {class: 'tl-chs'}, chs.map(c => el('button', {class: 'btn small chip', onclick: () => go('#/story/' + c.id)}, `第${c.id}章 ${c.title}`))) : null,
      el('div', {class: 'tl'}, evs.map(e => el('div', {class: 'tl-ev'},
        el('span', {class: 'yr'}, yearLabel(e.y, e.yl)),
        el('span', {class: 'tt'}, e.t, el('small', {}, CITIES[e.city][0])),
        el('span', {class: 'bt'},
          el('button', {class: 'btn tiny', onclick: () => go(storyLink(e))}, '物語'),
          el('button', {class: 'btn tiny', onclick: () => go(`#/map?c=${e.city}&y=${e.y}`)}, '地図'))))));
  });
  view(head('年表'),
    el('div', {class: 'era-chips'}, PERIODS.map(p => el('button', {class: 'echip', style: `background:${p.c}`, onclick: () => document.getElementById('per-' + p.id).scrollIntoView({behavior: 'smooth', block: 'start'})}, p.n.replace('時代', '')))),
    el('p', {class: 'note center'}, '「物語」でその場面へ、「地図」でその場所へ とびます。'),
    sections);
  if (q && q.p) setTimeout(() => { const s = document.getElementById('per-' + q.p); if (s) s.scrollIntoView({block: 'start'}); }, 50);
}

/* ===== 家系図 ===== */
function treeNames(node, out = []){ if (!node) return out; out.push(node.n, ...(node.sp || [])); (node.c || []).forEach(c => treeNames(c, out)); return out; }
const treesFor = p => TREES.filter(t => { const names = [...treeNames(t.root), ...treeNames(t.root2)]; return names.includes(p.name) || (p.al || []).some(a => names.includes(a)); });
function showTrees(){
  view(head('家系図'),
    el('p', {class: 'note center'}, '一族の つながりを見ると、歴史の「なぜ？」が見えてきます。'),
    TREES.map(t => {
      const faces = [...new Set([...treeNames(t.root), ...treeNames(t.root2)])].map(n => PERSON_BY_NAME[n]).filter(Boolean).slice(0, 5);
      return el('button', {class: 'box tree-card', onclick: () => go('#/tree/' + t.id)},
        el('div', {class: 'tc-m'}, el('b', {}, t.title), el('small', {}, t.sub)),
        el('div', {class: 'chap-faces'}, faces.map(p => el('img', {src: faceOf(p), alt: ''}))));
    }));
}
function treeNode(node){
  const card = (name, extra = {}) => {
    const p = PERSON_BY_NAME[name], t = TERM_MAP[name];
    return el('button', {class: 'tcard' + (p ? ' has' : '') + (extra.gap ? ' gap' : ''), onclick: () => { if (p) personPopup(p); else if (t) termPopup(name); }},
      extra.no ? el('i', {class: 'no'}, extra.no) : null,
      p ? el('img', {src: faceOf(p), alt: ''}) : null,
      el('b', {}, name), extra.note ? el('small', {}, extra.note) : null);
  };
  const pair = el('div', {class: 'tpair'}, card(node.n, node), ...(node.sp || []).flatMap(s => [el('span', {class: 'eq'}, '＝'), card(s)]));
  return el('li', {}, pair, node.c && node.c.length ? el('ul', {}, node.c.map(treeNode)) : null);
}
function showTree(id){
  const t = TREES.find(x => x.id === id);
  if (!t) return go('#/trees');
  let z = 1;
  const inner = el('div', {class: 'tree'}, el('ul', {class: 'root'}, treeNode(t.root)), t.root2 ? el('div', {class: 'tree-sep'}, '▼ 北条氏（政子の実家）') : null, t.root2 ? el('ul', {class: 'root'}, treeNode(t.root2)) : null);
  const wrap = el('div', {class: 'tree-wrap'}, inner);
  const setZ = k => { z = Math.max(.4, Math.min(1.6, z * k)); inner.style.zoom = z; };
  view(head('家系図', '#/trees'),
    el('div', {class: 'box'}, el('h3', {}, t.title, el('small', {class: 'sub'}, ` ${t.sub}`)), el('p', {class: 'tdesc'}, t.desc),
      el('div', {class: 'legend-row'}, el('span', {}, el('i', {class: 'lg-p'}), '人物図鑑あり（タップ）'), el('span', {}, el('i', {class: 'lg-n'}, '1'), '将軍などの代数'), el('span', {}, '＝ 夫婦'))),
    el('div', {class: 'row zrow'}, el('button', {class: 'btn small', onclick: () => setZ(1.2)}, '＋ 大きく'), el('button', {class: 'btn small', onclick: () => setZ(1 / 1.2)}, '－ 小さく'), el('span', {class: 'note'}, '横にスクロールできます')),
    wrap);
  requestAnimationFrame(() => { if (wrap.scrollWidth > wrap.clientWidth) wrap.scrollLeft = (wrap.scrollWidth - wrap.clientWidth) / 2; });
}

/* ===== 人物図鑑 ===== */
function showPeople(gsel){
  const cur = gsel || 'all';
  const groups = PERIODS.filter(p => PEOPLE.some(x => !x.anon && x.g === p.id));
  const list = PEOPLE.filter(p => !p.anon && (cur === 'all' || p.g === cur));
  view(head('人物図鑑'),
    el('div', {class: 'tabs'}, el('button', {class: 'btn small' + (cur === 'all' ? ' on' : ''), onclick: () => go('#/people')}, 'すべて'),
      groups.map(p => el('button', {class: 'btn small' + (cur === p.id ? ' on' : ''), style: `--fc:${p.c}`, onclick: () => go('#/people?g=' + p.id)}, p.n.replace('時代', '')))),
    el('div', {class: 'pgrid'}, list.map(p => el('button', {class: 'pcard', onclick: () => go('#/person/' + p.id)},
      el('img', {class: 'face', src: faceOf(p), alt: ''}),
      el('b', {}, p.name), el('small', {}, p.life),
      el('i', {class: 'fbar', style: `background:${perOf(p).c}`})))));
}
function chaptersMentioning(p){
  const keys = [p.name, ...(p.al || [])];
  return CHAPTERS.filter(c => c.lines.some(([w, t]) => w === p.id || keys.some(k => t.includes(k))));
}
function showPerson(id){
  const p = PERSON_BY_ID[id];
  if (!p || p.anon) return go('#/people');
  const chs = chaptersMentioning(p), trees = treesFor(p);
  const big = el('canvas', {class: 'fullbody', width: Pixel.SW, height: Pixel.SH});
  big.getContext('2d').drawImage(Pixel.sprite(p.look), 0, 0);
  const lines = CHAPTERS.flatMap(c => c.lines.map((l, i) => ({c, i, l}))).filter(x => x.l[0] === p.id);
  const quote = lines.length ? lines[Math.floor(lines.length / 2)] : null;
  view(head('人物図鑑', '#/people?g=' + p.g),
    el('div', {class: 'box person'},
      el('div', {class: 'ph'}, big,
        el('div', {}, el('div', {class: 'pop-cat', style: `background:${perOf(p).c}`}, perOf(p).n),
          el('h2', {}, p.name), el('div', {class: 'kana'}, p.kana), el('div', {class: 'role'}, p.role),
          el('table', {class: 'info'},
            el('tr', {}, el('th', {}, '生没年'), el('td', {}, p.life)),
            p.al ? el('tr', {}, el('th', {}, '別名'), el('td', {}, p.al.join('・'))) : null))),
      el('h3', {}, 'どんな人？'), el('p', {}, p.desc),
      quote ? el('div', {class: 'quote', onclick: () => go(`#/story/${quote.c.id}?l=${quote.i}`)}, el('img', {class: 'face', src: faceOf(p), alt: ''}), el('div', {}, el('small', {}, `第${quote.c.id}章より`), richEl(plain(quote.l[1])))) : null),
    trees.length ? el('div', {class: 'box'}, el('h3', {}, '家系図'), trees.map(t => el('button', {class: 'btn small chip', onclick: () => go('#/tree/' + t.id)}, t.title))) : null,
    chs.length ? el('div', {class: 'box'}, el('h3', {}, '登場する章'), chs.map(c => el('button', {class: 'btn small chip', onclick: () => go('#/story/' + c.id)}, `第${c.id}章 ${c.title}`))) : null);
}

/* ===== 用語辞典 ===== */
function showTerms(q){
  let cat = q.c || 'すべて', word = q.q || '';
  const listBox = el('div', {class: 'tlist'});
  const draw = () => {
    const w = word.trim();
    const items = TERMS.filter(t => (cat === 'すべて' || t.c === cat) && (!w || t.t.includes(w) || t.k.includes(w) || t.d.includes(w) || (t.a || []).some(a => a.includes(w))));
    listBox.replaceChildren(...(items.length ? items.map(t => el('button', {class: 'term-row', onclick: () => go('#/term/' + encodeURIComponent(t.t))},
      el('b', {}, t.t), el('small', {}, t.k), el('span', {class: 'cat'}, t.c), sv.seen[t.t] ? el('i', {class: 'seen'}, '既読') : null)) : [el('p', {class: 'note center'}, '見つかりませんでした')]));
  };
  const chips = el('div', {class: 'tabs wrap'});
  const drawChips = () => chips.replaceChildren(...['すべて', ...TERM_CATS].map(c => el('button', {class: 'btn small' + (cat === c ? ' on' : ''), onclick: () => { cat = c; drawChips(); draw(); }}, c)));
  drawChips();
  const seenN = TERMS.filter(t => sv.seen[t.t]).length;
  view(head('用語辞典'),
    el('div', {class: 'note center'}, `既読 ${seenN} / ${TERMS.length} 語`),
    el('input', {class: 'inp', type: 'search', placeholder: 'ことばを さがす（例：幕府、条約、かな）', value: word, oninput: e => { word = e.target.value; draw(); }}),
    chips, listBox);
  draw();
}
function showTerm(name){
  const t = TERM_MAP[name];
  if (!t) return go('#/terms');
  sv.seen[t.t] = 1; save();
  const keys = [t.t, ...(t.a || [])];
  const chs = CHAPTERS.filter(c => c.lines.some(([, s]) => keys.some(k => s.includes(`〔${k}〕`))));
  const related = TERMS.filter(x => x !== t && x.c === t.c && (t.y == null || x.y == null || Math.abs(x.y - t.y) < 200)).slice(0, 10);
  view(head('用語辞典', '#/terms'),
    el('div', {class: 'box term'},
      el('div', {class: 'pop-cat'}, t.c),
      el('h2', {}, t.t), el('div', {class: 'kana'}, t.k + (t.a ? `（別名：${t.a.join('・')}）` : '')),
      t.y != null ? el('div', {class: 'tyear', style: `background:${periodOf(t.y).c}`}, `${periodOf(t.y).n}｜${yearLabel(t.y)}`) : null,
      el('p', {class: 'big-p'}, t.d),
      el('div', {class: 'row'}, t.city ? el('button', {class: 'btn small', onclick: () => go(`#/map?c=${t.city}${t.y != null ? '&y=' + t.y : ''}`)}, '地図で見る') : null,
        t.y != null ? el('button', {class: 'btn small', onclick: () => go('#/timeline?p=' + periodOf(t.y).id)}, '年表で見る') : null)),
    chs.length ? el('div', {class: 'box'}, el('h3', {}, '出てくる章'), chs.map(c => el('button', {class: 'btn small chip', onclick: () => { const li = c.lines.findIndex(([, s]) => keys.some(k => s.includes(`〔${k}〕`))); go(`#/story/${c.id}${li > 0 ? '?l=' + li : ''}`); }}, `第${c.id}章 ${c.title}`))) : null,
    related.length ? el('div', {class: 'box'}, el('h3', {}, `ほかの「${t.c}」`), related.map(x => el('button', {class: 'btn small chip', onclick: () => go('#/term/' + encodeURIComponent(x.t))}, x.t))) : null);
}

/* ===== クイズ ===== */
function showQuiz(){
  const qs = [...QUIZ].sort(() => Math.random() - .5).slice(0, 10);
  let i = 0, score = 0;
  const miss = [], body = el('div');
  view(head('日本史クイズ'), body);
  const draw = () => {
    if (i >= qs.length){
      if (score > sv.quizBest){ sv.quizBest = score; save(); }
      body.replaceChildren(el('div', {class: 'box center'},
        el('div', {class: 'qs-big'}, `${score} / ${qs.length}`),
        el('p', {}, score === 10 ? '満点！ 日本史マスターだね！' : score >= 7 ? 'すばらしい！ かなり くわしいね。' : score >= 4 ? 'いい調子！ 物語を読みなおすと もっと分かるよ。' : 'まずは物語を読んでみよう！'),
        el('div', {class: 'row', style: 'justify-content:center'}, el('button', {class: 'btn gold', onclick: () => showQuiz()}, 'もう一度'), el('button', {class: 'btn', onclick: () => go('#/')}, 'ホームへ'))),
        miss.length ? el('div', {class: 'box'}, el('h3', {}, 'ふりかえり'), miss.map(m => el('div', {class: 'qm'}, el('b', {}, m.q), el('div', {}, `答え：${m.a}`), el('small', {}, richEl(m.ex))))) : null);
      return;
    }
    const q = qs[i], opts = [q.a, ...q.w].sort(() => Math.random() - .5);
    const exp = el('div', {class: 'qexp', hidden: true});
    const btns = opts.map(o => el('button', {class: 'btn qopt', onclick: () => {
      btns.forEach(b => { b.disabled = true; if (b.textContent === q.a) b.classList.add('ok'); });
      if (o === q.a) score++; else { btns.find(b => b.textContent === o).classList.add('ng'); miss.push(q); }
      exp.hidden = false;
      exp.replaceChildren(el('b', {}, o === q.a ? '正解！' : `ざんねん… 答えは「${q.a}」`), el('p', {}, richEl(q.ex)),
        el('button', {class: 'btn gold', onclick: () => { i++; draw(); }}, i + 1 >= qs.length ? '結果を見る' : '次の問題'));
    }}, o));
    body.replaceChildren(el('div', {class: 'box'},
      el('div', {class: 'qn'}, `第${i + 1}問 / ${qs.length}`),
      el('div', {class: 'qq'}, q.q),
      el('div', {class: 'qopts'}, btns), exp));
  };
  draw();
}

/* ===== 起動 ===== */
window.addEventListener('load', () => {
  route();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
});
