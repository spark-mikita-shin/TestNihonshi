'use strict';
/* =========================================================
   ドット絵：登場人物（32×64 の立ち絵・顔は立ち絵から切り出し）と、
   物語の背景アニメ（192×108）
   ========================================================= */
const Pixel = (() => {
  const shade = (h, k) => { const n = parseInt(h.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255; const f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return '#' + [f(r), f(g), f(b)].map(x => x.toString(16).padStart(2, '0')).join(''); };
  const mixHex = (a, b, t) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); const m = s => Math.round(((A >> s) & 255) * (1 - t) + ((B >> s) & 255) * t); return '#' + [m(16), m(8), m(0)].map(x => x.toString(16).padStart(2, '0')).join(''); };

  /* ================= 立ち絵 ================= */
  const SW = 32, SH = 64;
  const spriteCache = new Map();
  function sprite(look, v = 0){ // v: 0=ふつう 1=口あけ 2=まばたき
    const key = JSON.stringify(look) + '|' + v;
    if (spriteCache.has(key)) return spriteCache.get(key);
    const c = document.createElement('canvas'); c.width = SW; c.height = SH;
    const g = c.getContext('2d');
    const P = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const trap = (cx, y0, y1, hw0, hw1, col) => { for (let y = y0; y <= y1; y++){ const hw = Math.round(hw0 + (hw1 - hw0) * (y - y0) / Math.max(1, y1 - y0)); P(cx - hw, y, hw * 2, 1, col); } };
    const L = look, f = !!L.f, big = L.big ? 1 : 0;
    const sk = L.sk || (f ? '#f6d2b0' : '#f0c49c');
    const hc = L.hc || (L.old ? '#c8c4bc' : '#1e1a18');
    const C = L.c || '#888888', C2 = L.c2 || '#dddddd';
    const dark = shade(C, -.28), light = shade(C, .18);
    const acc = L.a || [];
    const has = k => acc.includes(k);
    const ink = '#1a1410';

    // ---------- うしろ髪・うしろの持ち物 ----------
    if (has('bow')) { for (let y = 12; y < 58; y++){ const dx = Math.round(Math.sin((y - 12) / 46 * Math.PI) * 3); P(3 - dx + 2, y, 1, 1, '#6a4020'); } P(5, 12, 1, 46, '#e8e0c8'); }
    if (['long', 'himiko'].includes(L.h)) P(8, 9, 16, L.h === 'long' ? 46 : 36, hc);
    if (L.h === 'sohatsu') P(5, 10, 5, 4, hc);
    if (L.h === 'emishi') P(6, 11, 4, 10, hc);

    // ---------- 体 ----------
    const neck = () => P(14, 22, 4, 2, shade(sk, -.15));
    const hand = (x, y) => P(x, y, 3, 2, sk);
    const feet = (col = ink) => { P(11, 61, 4, 2, col); P(17, 61, 4, 2, col); };
    const legs = (col, y0 = 48, y1 = 60) => { P(12, y0, 3, y1 - y0 + 1, col); P(17, y0, 3, y1 - y0 + 1, col); };
    const vcollar = (col = '#f4f0e4') => { for (let i = 0; i < 6; i++){ P(13 + Math.floor(i / 2), 23 + i, 1, 1, col); P(18 - Math.floor(i / 2), 23 + i, 1, 1, col); } };
    const roundCollar = () => { P(12, 23, 8, 1, dark); P(11, 24, 1, 1, dark); P(20, 24, 1, 1, dark); };
    const hakamaPleats = (y0, y1, col) => { for (let y = y0 + 2; y < y1; y += 1) { P(14, y, 1, 1, col); P(18, y, 1, 1, col); } };
    switch (L.o){
      case 'kanto': case 'jomon':
        neck(); trap(16, 23, 47, 7 + big, 9 + big, C); P(9, 33, 14, 2, C2);
        P(7, 25, 2, 13, sk); P(23, 25, 2, 13, sk); hand(6, 38); hand(23, 38);
        legs(sk, 48, 59); feet('#7a5a3a');
        if (L.o === 'jomon'){ for (let x = 9; x < 23; x += 3){ P(x, 28, 2, 1, C2); P(x + 1, 29, 1, 1, C2); P(x, 40, 2, 1, C2); P(x + 1, 41, 1, 1, C2); } for (let x = 8; x < 24; x += 2) g.clearRect(x, 47, 1, 1); }
        break;
      case 'kodai':
        neck(); trap(16, 23, 57, 8 + big, 10 + big, C); roundCollar();
        P(5, 25, 5, 19, dark); P(22, 25, 5, 19, dark); P(5, 42, 5, 2, C2); P(22, 42, 5, 2, C2);
        P(9, 35, 14, 2, '#2a2018'); P(15, 35, 2, 2, '#d8b040');
        P(10, 56, 12, 5, C2); feet();
        if (!has('shaku')){ hand(6, 44); hand(23, 44); }
        break;
      case 'sokutai':
        neck(); P(2, 24, 8, 26, C); P(22, 24, 8, 26, C); P(2, 24, 1, 26, dark); P(29, 24, 1, 26, dark);
        trap(16, 23, 50, 8 + big, 10 + big, C); roundCollar(); P(9, 36, 14, 2, '#18181e'); for (let x = 10; x < 22; x += 3) P(x, 36, 1, 1, '#d8b040');
        P(11, 51, 10, 9, '#f2eee4'); P(15, 51, 2, 9, '#d8d4ca'); feet();
        break;
      case 'kariginu':
        neck(); trap(16, 23, 44, 8 + big, 9 + big, C); roundCollar();
        P(4, 25, 6, 18, C); P(22, 25, 6, 18, C); P(4, 42, 6, 2, C2); P(22, 42, 6, 2, C2);
        trap(16, 44, 59, 9, 11, C2); P(15, 46, 2, 13, shade(C2, -.2)); feet(); hand(6, 44); hand(23, 44);
        break;
      case 'juni': {
        neck(); const cols = [C, C2, '#e8c860', '#f4f0e8', shade(C, -.3)];
        trap(16, 23, 62, 9, 14, C);
        for (let i = 0; i < 4; i++){ P(3 + i, 32, 1, 15, cols[i % cols.length]); P(28 - i, 32, 1, 15, cols[i % cols.length]); }
        P(4, 24, 5, 10, C); P(23, 24, 5, 10, C);
        for (let i = 0; i < 4; i++) P(3, 59 + i, 26, 1, cols[(i + 1) % cols.length]);
        for (let i = 0; i < 4; i++){ P(13 - i, 23 + i, 1, 6 - i, cols[i]); P(18 + i, 23 + i, 1, 6 - i, cols[i]); }
        break; }
      case 'kosode': case 'hakama':
        neck(); trap(16, 23, L.o === 'hakama' ? 40 : 61, 7 + big, 9 + big, C); vcollar(f ? '#f4e8e8' : '#f0ece0');
        P(5, 25, 5, 16, C); P(22, 25, 5, 16, C); P(5, 25, 1, 16, dark); hand(6, 41); hand(23, 41);
        if (L.o === 'hakama'){ trap(16, 36, 60, 8 + big, 11 + big, C2); hakamaPleats(37, 60, shade(C2, -.25)); P(9, 35, 14, 1, shade(C2, -.3)); feet(); }
        else { P(9, 33, 14, f ? 4 : 2, C2); if (f) P(19, 37, 3, 4, shade(C2, -.15)); P(9, 60, 14, 2, dark); feet(f ? '#c83a3a' : ink); }
        break;
      case 'hitatare':
        neck(); trap(16, 23, 38, 8 + big, 8 + big, C); vcollar();
        P(3, 24, 7, 20, C); P(22, 24, 7, 20, C); P(3, 24, 7, 1, dark); P(22, 24, 7, 1, dark);
        P(5, 30, 1, 1, C2); P(26, 30, 1, 1, C2); P(5, 38, 1, 1, C2); P(26, 38, 1, 1, C2);
        trap(16, 38, 60, 9 + big, 11 + big, C); hakamaPleats(39, 60, dark); P(10, 38, 12, 1, C2); feet(); hand(6, 44); hand(23, 44);
        break;
      case 'kamishimo':
        neck(); const under = L.c3 || '#3a3632';
        trap(16, 23, 40, 7 + big, 8 + big, under); vcollar();
        P(6, 26, 4, 15, under); P(22, 26, 4, 15, under); hand(6, 41); hand(23, 41);
        P(3 - big, 23, 26 + big * 2, 3, C); P(3 - big, 23, 26 + big * 2, 1, light);
        trap(16, 26, 38, 5, 3, C); P(13, 26, 6, 12, under); vcollar();
        P(10, 26, 3, 12, C); P(19, 26, 3, 12, C); P(11, 28, 1, 1, '#f4f0e0'); P(20, 28, 1, 1, '#f4f0e0');
        trap(16, 38, 60, 9 + big, 11 + big, C); hakamaPleats(39, 60, dark); feet();
        break;
      case 'yoroi': {
        neck(); const plate = '#3a3024';
        P(10, 24, 12, 15, plate); for (let y = 25; y < 39; y += 2) P(10, y, 12, 1, C);
        P(4, 23, 6, 14, plate); P(22, 23, 6, 14, plate); for (let y = 24; y < 37; y += 2){ P(4, y, 6, 1, C); P(22, y, 6, 1, C); }
        P(10, 24, 12, 1, C2); P(15, 27, 2, 2, C2);
        hand(6, 37); hand(23, 37); P(6, 35, 3, 2, '#2a2a2a'); P(23, 35, 3, 2, '#2a2a2a');
        P(8, 39, 16, 10, plate); for (let y = 40; y < 49; y += 2) P(8, y, 16, 1, C); P(12, 39, 1, 10, ink); P(19, 39, 1, 10, ink);
        legs('#2e2e32', 49, 60); P(12, 53, 3, 7, '#6a6a70'); P(17, 53, 3, 7, '#6a6a70'); feet();
        break; }
      case 'monk':
        neck(); trap(16, 23, 61, 8 + big, 10 + big, C); vcollar('#f0ece0');
        P(4, 25, 6, 19, C); P(22, 25, 6, 19, C); P(4, 25, 1, 19, dark); hand(6, 43); hand(23, 43);
        for (let i = 0; i < 18; i++) P(10 + Math.floor(i * .7), 23 + i, 4, 1, C2);
        P(9, 60, 14, 2, dark); feet('#6a5a40');
        break;
      case 'miko':
        neck(); trap(16, 23, 61, 8, 11, C); P(4, 25, 6, 18, C); P(22, 25, 6, 18, C); P(9, 34, 14, 2, C2); P(18, 36, 2, 10, C2);
        for (let i = 0; i < 7; i++) P(11 + i, 24 + Math.round(Math.abs(i - 3) * -.5 + 2), 1, 1, '#3aa060');
        hand(6, 43); hand(23, 43); P(8, 59, 16, 3, shade(C, -.15));
        break;
      case 'kodai_f':
        neck(); trap(16, 23, 38, 7, 9, C); vcollar('#f4ece4'); P(5, 25, 5, 15, C); P(22, 25, 5, 15, C); hand(6, 40); hand(23, 40);
        trap(16, 38, 61, 9, 12, '#f4ece0'); for (let x = 5; x < 28; x += 3) P(x, 40, 1, 22, C2);
        P(9, 37, 14, 2, C2); P(21, 39, 2, 14, shade(C2, -.2)); P(9, 22, 14, 1, shade(C2, .3));
        break;
      case 'emishi':
        neck(); trap(16, 23, 46, 8 + big, 9 + big, C); for (let y = 26; y < 46; y += 4) for (let x = 9; x < 23; x += 4) P(x + (y % 8 ? 2 : 0), y, 2, 2, C2);
        P(6, 25, 3, 14, C); P(23, 25, 3, 14, C); hand(6, 39); hand(23, 39); P(9, 34, 14, 2, '#3a2a1a');
        legs('#4a3a2a', 47, 58); P(11, 57, 4, 5, '#5a4030'); P(17, 57, 4, 5, '#5a4030');
        break;
      case 'cassock':
        neck(); trap(16, 23, 61, 8 + big, 10 + big, C); P(13, 23, 6, 2, C2); P(5, 25, 5, 17, C); P(22, 25, 5, 17, C); hand(6, 42); hand(23, 42);
        P(10, 35, 12, 1, '#a08860'); P(19, 36, 1, 10, '#a08860'); feet();
        break;
      case 'navy': case 'gunpuku': {
        neck(); trap(16, 23, 50, 8 + big, 9 + big, C); P(13, 23, 6, 2, L.o === 'navy' ? '#f4f4f4' : C);
        P(6, 25, 4, 17, C); P(22, 25, 4, 17, C); P(6, 40, 4, 1, C2); P(22, 40, 4, 1, C2); hand(6, 42); hand(23, 42);
        P(6, 23, 5, 2, C2); P(21, 23, 5, 2, C2);
        for (let y = 27; y < 49; y += 3){ if (L.o === 'navy'){ P(13, y, 1, 1, C2); P(18, y, 1, 1, C2); } else P(16, y, 1, 1, C2); }
        if (L.o === 'gunpuku'){ P(11, 28, 1, 2, '#c83a3a'); P(12, 28, 1, 2, '#e8c050'); P(10, 28, 1, 2, '#3a6ac8'); }
        legs(L.o === 'navy' ? '#e8e8ec' : C, 50, 60); g.clearRect(15, 50, 2, 11); feet();
        break; }
      case 'yofuku':
        neck(); trap(16, 23, 46, 8 + big, 9 + big, C); P(14, 23, 4, 7, '#f4f4f4'); P(15, 24, 2, 6, '#7a2a2a');
        P(12, 23, 2, 8, light); P(18, 23, 2, 8, light);
        P(6, 25, 4, 17, C); P(22, 25, 4, 17, C); hand(6, 42); hand(23, 42);
        legs(C, 46, 60); feet();
        break;
      default: neck(); trap(16, 23, 60, 8, 10, C); feet();
    }
    if (has('boots')){ P(11, 56, 4, 7, '#1e1a18'); P(17, 56, 4, 7, '#1e1a18'); }

    // ---------- 顔 ----------
    P(10, 10, 12, 11, sk); P(11, 21, 10, 1, sk); P(12, 22, 8, 1, shade(sk, -.06));
    P(9, 14, 1, 3, sk); P(22, 14, 1, 3, sk); P(10, 20, 1, 1, shade(sk, -.08)); P(21, 20, 1, 1, shade(sk, -.08));
    // 目
    const eyeC = '#1a1410', brow = L.old && !L.hc ? '#a8a49c' : shade(hc, .05);
    if (v === 2 || L.eye === 'closed'){ P(12, 16, 2, 1, eyeC); P(18, 16, 2, 1, eyeC); }
    else if (L.eye === 'big'){ P(12, 15, 1, 2, '#fff'); P(13, 15, 2, 2, eyeC); P(18, 15, 1, 2, '#fff'); P(19, 15, 2, 2, eyeC); }
    else { P(12, 15, 1, 2, '#f4f4f4'); P(13, 15, 1, 2, eyeC); P(18, 15, 1, 2, '#f4f4f4'); P(19, 15, 1, 2, eyeC); }
    if (f){ P(12, 14, 2, 1, eyeC); P(18, 14, 2, 1, eyeC); P(11, 18, 2, 1, '#f0a0a0'); P(19, 18, 2, 1, '#f0a0a0'); }
    if (L.eye === 'sharp'){ P(12, 12, 1, 1, brow); P(13, 13, 1, 1, brow); P(19, 12, 1, 1, brow); P(18, 13, 1, 1, brow); }
    else if (L.eye === 'big'){ P(11, 12, 4, 2, brow); P(17, 12, 4, 2, brow); }
    else if (!f){ P(12, 13, 2, 1, brow); P(18, 13, 2, 1, brow); }
    P(17, 17, 1, 2, shade(sk, -.16));
    if (L.old){ P(11, 17, 1, 1, shade(sk, -.12)); P(20, 17, 1, 1, shade(sk, -.12)); }
    // 口
    const lip = f ? '#c84a5a' : '#9a4a3a';
    if (v === 1){ P(15, 19, 3, 2, '#5a1a1a'); P(15, 19, 3, 1, lip); } else P(15, 20, 3, 1, lip);
    // ひげ
    const bc = L.old && !L.hc ? '#d8d4cc' : (L.bc || hc);
    switch (L.b){
      case 'mus': P(14, 18, 5, 1, bc); P(13, 19, 1, 1, bc); P(19, 19, 1, 1, bc); break;
      case 'thin': P(14, 18, 2, 1, bc); P(17, 18, 2, 1, bc); P(15, 22, 3, 2, bc); break;
      case 'goatee': P(15, 21, 3, 4, bc); break;
      case 'full': P(10, 17, 1, 5, bc); P(21, 17, 1, 5, bc); P(11, 19, 10, 4, bc); P(13, 18, 6, 1, bc); P(12, 23, 8, 1, bc); P(14, 24, 4, 1, bc); if (v === 1){ P(15, 19, 3, 2, '#5a1a1a'); } else P(15, 20, 3, 1, '#7a3a2a'); break;
      case 'kaiser': P(9, 14, 2, 7, bc); P(21, 14, 2, 7, bc); P(11, 18, 10, 1, bc); P(10, 19, 3, 2, bc); P(19, 19, 3, 2, bc); P(11, 20, 10, 2, bc); P(13, 22, 6, 2, bc); if (v === 1) P(15, 20, 3, 1, '#5a1a1a'); break;
    }

    // ---------- 髪・かぶりもの ----------
    const sakayaki = mixHex(sk, '#b8c8d8', .35);
    const sides = (y1 = 15) => { P(9, 10, 2, y1 - 9, hc); P(21, 10, 2, y1 - 9, hc); };
    switch (L.h){
      case 'mizura':
        P(10, 8, 12, 3, hc); P(9, 10, 2, 3, hc); P(21, 10, 2, 3, hc); P(16, 8, 1, 2, shade(hc, .2));
        for (const x of [5, 23]){ P(x, 12, 4, 9, hc); g.clearRect(x + 1, 14, 2, 5); P(x, 12, 4, 1, '#e8e0c8'); }
        break;
      case 'kanmuri':
        sides(13); P(10, 8, 12, 3, '#151518'); P(11, 4, 10, 5, '#151518'); P(13, 1, 6, 4, '#202026'); P(13, 1, 6, 1, '#34343c');
        P(7, 3, 6, 2, '#151518'); P(6, 4, 2, 2, '#151518'); P(10, 10, 12, 1, '#2a2a30');
        break;
      case 'eboshi':
        sides(14); P(10, 8, 12, 3, '#151518'); P(11, 3, 10, 6, '#151518'); P(10, 0, 8, 4, '#151518'); P(12, 5, 6, 1, '#2c2c32'); P(10, 10, 12, 1, '#26262c');
        break;
      case 'kabuto':
        P(9, 5, 14, 6, '#2a2a30'); P(11, 4, 10, 1, '#2a2a30'); P(10, 5, 12, 1, '#44444c'); P(8, 10, 16, 1, '#18181c');
        P(6, 9, 4, 5, C); P(22, 9, 4, 5, C); P(6, 9, 4, 1, C2); P(22, 9, 4, 1, C2);
        for (let i = 0; i < 8; i++){ P(12 - Math.floor(i / 2), 8 - i, 1, 1, '#e8c050'); P(19 + Math.floor(i / 2), 8 - i, 1, 1, '#e8c050'); }
        P(15, 6, 2, 3, '#e8c050');
        break;
      case 'chonmage':
        P(11, 8, 10, 3, sakayaki); P(9, 9, 3, 7, hc); P(20, 9, 3, 7, hc); P(10, 8, 1, 2, hc); P(21, 8, 1, 2, hc);
        P(13, 6, 7, 2, hc); P(12, 7, 2, 2, hc); P(13, 8, 2, 1, '#f0ece0');
        break;
      case 'sohatsu':
        P(10, 7, 12, 4, hc); for (const x of [10, 13, 17, 20]) P(x, 6, 2, 1, hc); sides(17); P(11, 11, 3, 1, hc); P(17, 11, 2, 1, hc);
        break;
      case 'zangiri':
        P(10, 8, 12, 3, hc); P(9, 9, 2, 6, hc); P(21, 9, 2, 6, hc); P(17, 8, 4, 1, shade(hc, .25)); P(11, 11, 4, 1, hc);
        break;
      case 'western':
        P(11, 9, 10, 1, hc); P(8, 10, 3, 9, hc); P(21, 10, 3, 9, hc); P(7, 12, 1, 5, hc); P(24, 12, 1, 5, hc); P(10, 18, 1, 3, hc); P(21, 18, 1, 3, hc);
        P(12, 10, 8, 1, shade(sk, .08));
        break;
      case 'bald':
        P(11, 9, 10, 2, sk); P(12, 8, 8, 1, sk); P(13, 9, 3, 1, shade(sk, .35));
        break;
      case 'tonsure':
        P(11, 9, 10, 2, sk); P(12, 8, 8, 1, sk); P(9, 11, 2, 6, hc); P(21, 11, 2, 6, hc); P(10, 10, 1, 2, hc); P(21, 10, 1, 2, hc);
        break;
      case 'zukin': {
        const hd = L.hood || '#e8e4d8';
        P(8, 6, 16, 5, hd); P(8, 6, 3, 18, hd); P(21, 6, 3, 18, hd); P(10, 21, 12, 3, hd); P(9, 6, 14, 1, shade(hd, .2)); P(8, 24, 16, 2, shade(hd, -.1));
        break; }
      case 'zukin_s':
        sides(14); P(10, 6, 12, 5, '#1e1e22'); P(11, 4, 10, 2, '#1e1e22'); P(12, 5, 8, 1, '#34343a');
        break;
      case 'ama': {
        const hd = L.c2 || '#e8e4d8';
        P(8, 7, 16, 4, hd); P(7, 9, 4, 18, hd); P(21, 9, 4, 18, hd); P(10, 22, 12, 2, hd); P(9, 7, 14, 1, shade(hd, .25));
        break; }
      case 'long':
        P(10, 8, 12, 3, hc); P(9, 9, 3, 16, hc); P(20, 9, 3, 16, hc); P(15, 8, 2, 2, shade(hc, .2)); P(12, 11, 2, 1, hc); P(18, 11, 2, 1, hc);
        break;
      case 'himiko':
        P(10, 7, 12, 4, hc); P(9, 9, 3, 14, hc); P(20, 9, 3, 14, hc); P(10, 9, 12, 1, '#c83a3a');
        for (const x of [11, 14, 17, 20]) P(x, 9, 1, 1, '#3aa060'); P(14, 4, 4, 3, hc); P(13, 5, 6, 1, '#e8c050');
        break;
      case 'kodai_f':
        P(10, 8, 12, 3, hc); sides(14); P(13, 3, 6, 5, hc); P(12, 4, 8, 2, hc); P(14, 3, 4, 1, '#e8c050'); P(19, 4, 2, 1, '#e8c050'); P(19, 5, 1, 3, '#e8c050');
        break;
      case 'yayoi_f':
        P(10, 8, 12, 3, hc); sides(15); P(17, 4, 5, 5, hc); P(17, 8, 5, 1, C2);
        break;
      case 'jomon':
        P(9, 7, 14, 4, hc); for (const x of [9, 12, 16, 20]) P(x, 6, 2, 1, hc); P(8, 9, 3, 10, hc); P(21, 9, 3, 10, hc); P(10, 10, 12, 1, '#c8603a');
        break;
      case 'emishi':
        P(10, 7, 12, 4, hc); sides(16); P(9, 10, 14, 1, C2); P(7, 10, 3, 3, hc);
        break;
      case 'child_f':
        P(10, 8, 12, 4, hc); P(9, 9, 3, 11, hc); P(20, 9, 3, 11, hc); P(11, 11, 10, 1, hc); P(13, 5, 6, 3, hc); P(19, 6, 2, 2, '#e04a6a');
        break;
      default: P(10, 8, 12, 3, hc); sides();
    }

    // ---------- 前の持ち物 ----------
    if (has('shaku')){ P(14, 36, 4, 2, sk); P(15, 28, 2, 10, '#f0e8d0'); P(15, 28, 2, 1, '#c8c0a8'); }
    if (has('tachi')){ for (let i = 0; i < 8; i++) P(21 + i, 40 + Math.floor(i * .8), 1, 1, '#2a2420'); P(20, 39, 2, 2, '#d8b040'); }
    if (has('katana')){ P(19, 36, 10, 1, '#1e1a18'); P(19, 37, 9, 1, '#3a2a20'); P(17, 36, 3, 1, '#d8c060'); P(17, 37, 2, 1, '#8a2a2a'); }
    if (has('sensu')){ P(24, 34, 3, 8, '#f4ecd0'); P(25, 34, 1, 8, '#8a6a3a'); P(24, 34, 3, 1, '#c84a3a'); }
    if (has('scroll')){ P(21, 39, 8, 3, '#f0e6c8'); P(20, 38, 2, 5, '#8a5a2a'); P(28, 38, 2, 5, '#8a5a2a'); }
    if (has('mirror')){ P(13, 27, 6, 6, '#c8a050'); P(12, 28, 8, 4, '#c8a050'); P(14, 28, 2, 2, '#fff4c0'); P(13, 27, 6, 1, '#8a6a30'); }
    if (has('cross')){ P(15, 26, 2, 7, '#e8c050'); P(13, 28, 6, 2, '#e8c050'); }
    if (has('tea')){ P(13, 37, 7, 3, '#4a3428'); P(14, 40, 5, 1, '#2a1e18'); P(14, 37, 5, 1, '#3a7a3a'); hand(11, 38); hand(19, 38); }
    if (has('brush')){ P(25, 33, 1, 9, '#8a6a3a'); P(25, 31, 1, 2, '#1a1410'); }
    if (has('book')){ P(13, 34, 7, 6, '#8a2a2a'); P(14, 35, 5, 4, '#f0e8d8'); hand(11, 37); hand(19, 37); }
    if (has('staff')){ P(27, 8, 1, 55, '#7a5a3a'); P(26, 6, 3, 3, '#c8a050'); }
    if (has('spear')){ P(27, 4, 1, 58, '#7a5a3a'); P(26, 0, 3, 5, '#c8c8d0'); }
    if (has('naginata')){ P(27, 8, 1, 55, '#5a3a20'); P(27, 0, 2, 8, '#d8d8e0'); P(28, 1, 1, 5, '#a8a8b0'); }
    if (has('gunbai')){ P(23, 30, 6, 7, '#2a2a2a'); P(24, 31, 4, 5, '#d8b040'); P(25, 37, 2, 5, '#5a3a20'); }
    if (has('hoe')){ P(27, 22, 1, 38, '#8a6a3a'); P(27, 58, 4, 2, '#8a8a8a'); }

    // ---------- ふちどり ----------
    const id = g.getImageData(0, 0, SW, SH), d = id.data, out = new Uint8ClampedArray(d);
    for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++){
      const i = (y * SW + x) * 4; if (d[i + 3]) continue;
      let n = false;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < SW && yy < SH && d[(yy * SW + xx) * 4 + 3]) n = true; }
      if (n){ out[i] = 26; out[i + 1] = 20; out[i + 2] = 16; out[i + 3] = 255; }
    }
    g.putImageData(new ImageData(out, SW, SH), 0, 0);
    spriteCache.set(key, c);
    return c;
  }
  /* 顔（立ち絵の頭の部分を切り出し） */
  const faceCache = new Map();
  function face(look, bg = '#e8d9b5'){
    const key = JSON.stringify(look) + bg;
    if (faceCache.has(key)) return faceCache.get(key);
    const c = document.createElement('canvas'); c.width = c.height = 26;
    const g = c.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, 26, 26);
    g.drawImage(sprite(look), 3, 0, 26, 26, 0, 1, 26, 26);
    const url = c.toDataURL(); faceCache.set(key, url); return url;
  }

  /* ================= 背景 ================= */
  const W = 192, H = 108;
  let g = null;
  const R = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const rnd = s => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const mix = mixHex;
  function sky(c1, c2, steps = 6, h = 60){ R(0, 0, W, H, c2); for (let i = 0; i < steps; i++) R(0, Math.floor(i * h / steps), W, Math.ceil(h / steps) + 1, mix(c1, c2, i / (steps - 1))); }
  function mountains(y, col, seed, amp = 18, step = 6){ g.fillStyle = col; for (let x = 0; x < W; x += step){ const h = Math.round(amp * (.5 + .5 * Math.sin(x * .05 + seed) * Math.cos(x * .021 + seed * 2))); g.fillRect(x, y - h, step, h + 70); } }
  function ground(y, c1, c2){ for (let yy = y; yy < H; yy += 3) R(0, yy, W, 3, ((yy - y) / 3 & 1) ? c1 : c2); }
  function water(y, t, c1 = '#2f6aa8', c2 = '#4a88c8'){
    for (let yy = y; yy < H; yy += 3) R(0, yy, W, 3, ((yy - y) / 3 & 1) ? c1 : c2);
    g.fillStyle = 'rgba(255,255,255,.45)';
    for (let i = 0; i < 18; i++){ const xx = (i * 37 + t * 12 * (1 + (i % 3))) % (W + 10) - 5, yy = y + 2 + (i * 7) % Math.max(4, H - y - 3); g.fillRect(Math.round(xx), Math.round(yy), 4, 1); }
  }
  function stars(n, t, h = 55){ for (let i = 0; i < n; i++){ const tw = (Math.sin(t * 2 + i) + 1) / 2; R(rnd(i) * W, rnd(i + 99) * h, 1, 1, `rgba(255,255,230,${.35 + tw * .65})`); } }
  function moon(x, y, r = 6, col = '#fff4c8'){ for (let yy = -r; yy <= r; yy++){ const w = Math.round(Math.sqrt(r * r - yy * yy)); R(x - w, y + yy, w * 2, 1, col); } }
  function petals(t, col = '#ffc0d0'){ for (let i = 0; i < 26; i++){ const p = (t * (.1 + rnd(i) * .08) + rnd(i + 5)) % 1; R(rnd(i + 9) * W + Math.sin(t * 2 + i) * 6 - p * 20, p * H, 2, 1, col); } }
  function snow(t, n = 50){ for (let i = 0; i < n; i++){ const p = (t * (.07 + rnd(i) * .06) + rnd(i + 3)) % 1; R(rnd(i + 7) * W + Math.sin(t + i) * 4, p * H, 1, 1, '#ffffff'); } }
  function rain(t, n = 60, col = 'rgba(200,220,240,.55)'){ for (let i = 0; i < n; i++){ const p = (t * 1.7 + rnd(i)) % 1; R(rnd(i + 2) * W - p * 8, p * H, 1, 4, col); } }
  function fire(x, y, t, s = 1, seed = 0){ for (let i = 0; i < 6 * s; i++){ const f = rnd(seed + i + Math.floor(t * 8) * 13), h = (2 + f * 6) * s; R(x + (i % 4) * 2 - 3 * s, y - h, 2, h, f > .6 ? '#ffd84a' : f > .3 ? '#ff8a2a' : '#e0402a'); } }
  function smoke(x, y, t, seed, col = '60,50,50'){ for (let i = 0; i < 5; i++){ const p = ((t * .4 + i * .2 + seed) % 1); R(x + Math.sin(p * 6 + seed) * 4, y - p * 30, 3 + p * 4, 3 + p * 4, `rgba(${col},${.5 * (1 - p)})`); } }
  function cloud(x, y, s = 1, col = 'rgba(255,255,255,.85)'){ R(x, y, 18 * s, 4 * s, col); R(x + 4 * s, y - 3 * s, 10 * s, 3 * s, col); }
  // 小さな人（背景用）
  function mini(x, y, col, o = {}){
    x = Math.round(x); y = Math.round(y);
    const step = o.walk ? (Math.floor(o.walk * 6) & 1) : 0;
    R(x + 1, y + 7, 1, 2 - step, '#2b1d14'); R(x + 3, y + 7, 1, 1 + step, '#2b1d14');
    R(x, y + 3, 5, 4, col); R(x + 1, y, 3, 3, o.skin || '#efc39a'); R(x + 1, y - 1, 3, 1, o.hat || '#2b1d14');
    if (o.spear){ R(x + 5, y - 4, 1, 12, '#8a6a3a'); R(x + 5, y - 6, 1, 2, '#ddd'); }
    if (o.flag){ R(x + 5, y - 9, 1, 17, '#3a2a1a'); R(x + 6, y - 9, 3, 7, o.flag); }
    if (o.gun){ R(x + 4, y + 3, 5, 1, '#3a2a1a'); }
  }
  function horse(x, y, col, rider, t){
    x = Math.round(x); y = Math.round(y); const k = Math.floor(t * 10) & 1;
    R(x, y + 3, 10, 4, col); R(x + 9, y, 3, 4, col); R(x + 11, y + 1, 2, 2, col);
    R(x + 1, y + 7, 1, 3 - k, shade(col, -.3)); R(x + 3, y + 7, 1, 2 + k, shade(col, -.3)); R(x + 7, y + 7, 1, 3 - k, shade(col, -.3)); R(x + 9, y + 7, 1, 2 + k, shade(col, -.3));
    R(x - 1, y + 3, 1, 3, shade(col, -.4));
    if (rider) mini(x + 3, y - 6, rider.col, rider);
  }
  function army(x0, y0, col, n, dir, t, o = {}){
    for (let i = 0; i < n; i++){
      const row = i % 4, ci = Math.floor(i / 4);
      const adv = o.adv ? Math.min(o.adv, (t * 8) % (o.adv + 20)) : 0;
      mini(x0 + dir * (ci * 8 + adv) + (row & 1) * 3, y0 + row * 6, o.body || '#4a4038', {walk: t + i * .1, spear: i % 3 === 0 && !o.gun, gun: o.gun, flag: i % 4 === 1 ? col : null, hat: o.hat});
    }
  }
  function pine(x, y, s = 1){ R(x + 4 * s, y + 6 * s, 2 * s, 8 * s, '#5a3a22'); R(x, y + 5 * s, 10 * s, 3 * s, '#2f5a3a'); R(x + 2 * s, y + 2 * s, 7 * s, 3 * s, '#3a6a44'); R(x + 4 * s, y, 4 * s, 2 * s, '#2f5a3a'); }
  function sakura(x, y, s = 1){ R(x + 4 * s, y + 6 * s, 2 * s, 8 * s, '#5a3a2a'); R(x, y + 2 * s, 10 * s, 5 * s, '#f4b8c8'); R(x + 2 * s, y, 6 * s, 2 * s, '#f8c8d4'); R(x + 1 * s, y + 3 * s, 2 * s, 1 * s, '#ffe0e8'); }
  function tree(x, y, leaf = '#3f7f4a', s = 1){ R(x + 3 * s, y + 6 * s, 2 * s, 6 * s, '#5a3a22'); R(x, y + 2 * s, 8 * s, 5 * s, leaf); R(x + 1 * s, y, 6 * s, 3 * s, leaf); R(x + 2 * s, y + 2 * s, 2 * s, 1 * s, shade(leaf, .25)); }
  function fuji(x, y, s = 1){ for (let i = 0; i < 26 * s; i++){ const w = 6 + i * 2.2; R(x - w / 2, y + i, w, 1, i < 7 * s ? '#f4f6fa' : '#5a6a8a'); } }
  // 和風の屋根
  function roof(x, y, w, col = '#3a3a44', h = 5){ for (let i = 0; i < h; i++){ const ex = Math.round((h - i) * .9); R(x - ex + i * 0, y + i, w + ex * 2 - 0, 1, i === h - 1 ? shade(col, -.2) : col); } R(x - h, y + h - 2, 2, 1, col); R(x + w + h - 2, y + h - 2, 2, 1, col); R(x - h - 1, y + h - 3, 1, 1, col); R(x + w + h, y + h - 3, 1, 1, col); }
  function hall(x, y, w, h, o = {}){ const pillar = o.pillar || '#b83a2a', wall = o.wall || '#f0e8d8'; R(x, y, w, h, wall); for (let px = x; px < x + w; px += 8) R(px, y, 2, h, pillar); R(x, y + h - 2, w, 2, '#6a5a4a'); roof(x - 2, y - 6, w + 4, o.roof || '#3a3a44', 6); }
  function pagoda(x, y, s = 1, col = '#b83a2a'){ for (let i = 0; i < 5; i++){ const w = (18 - i * 2) * s, yy = y - i * 9 * s; R(x - w / 2 + 2, yy, w - 4, 6 * s, '#e8dcc8'); R(x - w / 2 + 3, yy, 1, 6 * s, col); R(x + w / 2 - 4, yy, 1, 6 * s, col); roof(x - w / 2 + 1, yy - 4 * s, w - 2, '#34343c', 4); } R(x - .5, y - 52 * s, 1, 10 * s, '#c8a040'); }
  function torii(x, y, col = '#d0402a', s = 1){ R(x, y, 2 * s, 22 * s, col); R(x + 16 * s, y, 2 * s, 22 * s, col); R(x - 3 * s, y - 2 * s, 24 * s, 2 * s, '#2a2a2a'); R(x - 2 * s, y, 22 * s, 2 * s, col); R(x - 1 * s, y + 5 * s, 20 * s, 2 * s, col); }
  function tenshu(x, y, s = 1, o = {}){ const wall = o.wall || '#f4f2ec', rf = o.roof || '#3a3f4a';
    for (let i = 0; i < 8 * s; i++) R(x - 14 * s - (8 * s - i) * .6, y + i, 28 * s + (8 * s - i) * 1.2, 1, i % 3 ? '#8a8478' : '#7a7468');
    const tiers = o.tiers || 4;
    for (let i = 0; i < tiers; i++){ const w = (24 - i * 5) * s, yy = y - (i + 1) * 9 * s; R(x - w / 2, yy, w, 9 * s, wall); for (let k = 1; k < w / 5; k++) R(x - w / 2 + k * 5, yy + 3 * s, 2, 2, '#2a2a2a'); roof(x - w / 2, yy - 2, w, rf, 4); if (o.gold) R(x - w / 2 - 3, yy + 1, w + 6, 1, '#e8c050'); }
    const ty = y - tiers * 9 * s - 4; R(x - 5 * s, ty - 4, 2, 3, o.gold ? '#e8c050' : '#c8c8c8'); R(x + 4 * s, ty - 4, 2, 3, o.gold ? '#e8c050' : '#c8c8c8'); }
  function machiya(x, y, w, col = '#6a4a32'){ R(x, y, w, 14, col); for (let k = x + 2; k < x + w - 2; k += 3) R(k, y + 4, 1, 8, shade(col, -.3)); roof(x, y - 5, w, '#3a3a40', 5); R(x + 2, y + 1, w - 4, 2, '#e8dcc0'); }
  function noren(x, y, col){ R(x, y, 10, 5, col); R(x + 3, y, 1, 5, shade(col, -.3)); R(x + 6, y, 1, 5, shade(col, -.3)); }
  function lantern(x, y, t){ const fl = (Math.sin(t * 7 + x) + 1) / 2; R(x, y, 4, 6, fl > .4 ? '#ffd070' : '#ffb050'); R(x, y, 4, 1, '#2a2a2a'); R(x, y + 5, 4, 1, '#2a2a2a'); R(x - 3, y + 2, 10, 2, `rgba(255,200,100,${.15 + fl * .1})`); }
  function nobori(x, y, col, t, i = 0){ const wv = Math.round(Math.sin(t * 3 + i + x) * 1); R(x, y, 1, 20, '#3a2a1a'); R(x + 1, y + 1 + wv, 4, 12, col); R(x + 1, y + 1 + wv, 4, 1, shade(col, -.3)); }
  function boat(x, y, flag, o = {}){ x = Math.round(x); y = Math.round(y); R(x, y, 18, 3, '#6a4a2a'); R(x + 2, y + 3, 14, 2, '#4a3220'); R(x + 8, y - 10, 1, 10, '#3a2a1a'); R(x + 4, y - 9, 9, 7, o.sail || '#e8dcc0'); if (flag) R(x + 9, y - 13, 5, 3, flag); if (o.fire != null) fire(x + 9, y, o.fire, 1.3, x); }
  function mongolShip(x, y, t){ x = Math.round(x); y = Math.round(y); R(x, y, 30, 5, '#4a3a2a'); R(x + 2, y + 5, 26, 2, '#3a2a1a'); R(x - 2, y - 4, 6, 5, '#4a3a2a'); R(x + 26, y - 3, 6, 4, '#4a3a2a'); for (const m of [8, 18]){ R(x + m, y - 18, 1, 18, '#2a2018'); R(x + m - 5, y - 16, 11, 12, '#b8a888'); for (let k = 0; k < 4; k++) R(x + m - 5, y - 15 + k * 3, 11, 1, '#8a7a5a'); } }
  function blackShip(x, y, t){ x = Math.round(x); y = Math.round(y); R(x, y, 46, 7, '#1e1e24'); R(x + 3, y + 7, 40, 2, '#141418'); R(x, y + 2, 46, 1, '#e8e8e8'); for (let k = 4; k < 44; k += 5) R(x + k, y + 3, 2, 2, '#3a3a40');
    for (const m of [8, 22, 36]){ R(x + m, y - 24, 1, 24, '#2a2a2a'); R(x + m - 4, y - 20, 9, 1, '#2a2a2a'); R(x + m - 3, y - 13, 7, 1, '#2a2a2a'); }
    R(x + 15, y - 12, 4, 12, '#2a2a2a'); smoke(x + 16, y - 14, t, x * .1, '40,40,40'); R(x + 18, y - 3, 8, 8, '#3a3a3a'); R(x + 19, y - 2, 6, 6, '#5a5a5a'); R(x + 44, y - 4, 4, 3, '#c83a3a'); }
  function battleship(x, y, t, col = '#5a6070', flag = '#f4f4f4'){ x = Math.round(x); y = Math.round(y); R(x, y, 56, 6, col); R(x + 4, y + 6, 48, 2, shade(col, -.3)); R(x + 14, y - 6, 26, 6, shade(col, .1)); R(x + 20, y - 14, 4, 8, '#3a3a40'); R(x + 30, y - 14, 4, 8, '#3a3a40'); smoke(x + 22, y - 16, t, x * .1, '50,50,50'); smoke(x + 32, y - 16, t, x * .1 + .5, '50,50,50'); R(x + 4, y - 2, 10, 2, '#3a3a40'); R(x + 42, y - 2, 10, 2, '#3a3a40'); R(x + 27, y - 24, 1, 10, '#2a2a2a'); R(x + 28, y - 24, 5, 3, flag); }
  function cannonFlash(t, i){ const p = (t * 1.3 + i * .37) % 1; return p < .08; }

  const BANNER = {court: '#9a5ab0', court2: '#d8c060', tang: '#c83a3a', taira: '#d03a3a', genji: '#f4f4f4', bakufu: '#3a6ac8', ashikaga: '#5a9a3a', nancho: '#c86a2a', takeda: '#c83a3a', uesugi: '#3a5ab0', oda: '#e0b020', imagawa: '#8a5ab0', toyotomi: '#d0a020', akechi: '#6a6ad0', joseon: '#3a8a5a', tougun: '#3a6ac8', seigun: '#d03a3a', shinseifu: '#c83a5a', kyubakufu: '#3a5a8a', choshu: '#c84a3a', satsuma: '#2a2a2a'};
  const bc = k => BANNER[k] || '#d03a3a';

  const SCENES = {
    title(t){ sky('#3a2a5a', '#f6b070', 8, 70); moon(150, 20, 7, '#fff0c0'); fuji(60, 34, 1.4); mountains(80, '#4a3a5a', 1, 10); tenshu(150, 82, 1.1, {gold: true}); ground(82, '#4a5a3a', '#42523a');
      sakura(8, 58, 2); sakura(100, 66, 1); petals(t); },
    map(){},
    jomon(t){ sky('#9ac8e0', '#dff0f4', 5, 50); mountains(55, '#5a8a5a', 3, 14); for (let i = 0; i < 8; i++) tree(i * 26 - 4, 40 + (i % 2) * 4, '#3a7a3a', 2); ground(70, '#8a7a4a', '#7e6e42');
      for (const [x, y] of [[30, 58], [120, 60]]){ for (let i = 0; i < 14; i++) R(x + 10 - i, y + i, i * 2 + 2, 1, i % 3 ? '#9a7a4a' : '#8a6a3a'); R(x + 7, y + 10, 6, 5, '#3a2a1a'); }
      R(160, 40, 2, 30, '#6a4a2a'); R(168, 40, 2, 30, '#6a4a2a'); R(176, 40, 2, 30, '#6a4a2a'); R(158, 44, 22, 2, '#6a4a2a'); fire(90, 76, t, 1, 2); smoke(90, 70, t, .2); },
    yayoi(t){ sky('#a8d4f0', '#eef8ff', 4, 45); mountains(50, '#7aa07a', 6, 10);
      for (let y = 54; y < 76; y += 5){ R(0, y, W, 3, '#6aa848'); R(0, y + 3, W, 2, '#8a7040'); for (let x = (y * 3) % 7; x < W; x += 7) R(x, y, 1, 2, '#9ad060'); }
      R(140, 30, 2, 26, '#6a4a2a'); R(156, 30, 2, 26, '#6a4a2a'); R(136, 30, 26, 12, '#8a6a3a'); for (let i = 0; i < 8; i++) R(134 + i, 22 + i, 30 - i * 2, 1, '#c8a860'); R(138, 46, 22, 2, '#5a3a20');
      for (let x = 0; x < W; x += 4) R(x, 76, 2, 8, '#6a4a2a'); R(0, 79, W, 1, '#6a4a2a'); ground(84, '#9a8a5a', '#8e7e50'); },
    himiko(t){ R(0, 0, W, H, '#1a1428'); stars(30, t, 40); for (let x = 20; x < W; x += 50){ R(x, 30, 3, 60, '#6a4a2a'); }
      R(60, 28, 72, 4, '#8a6a3a'); for (let i = 0; i < 12; i++) R(56 + i, 14 + i, 80 - i * 2, 1, '#b89858'); R(70, 32, 52, 30, '#4a3424');
      fire(40, 86, t, 1.6, 1); fire(152, 86, t, 1.6, 9); const gl = (Math.sin(t * 2) + 1) / 2; R(0, 0, W, H, `rgba(255,140,60,${.06 + gl * .05})`); ground(86, '#3a2a1e', '#32241a');
      R(92, 40, 8, 8, '#c8a050'); R(94, 42, 2, 2, '#fff4c0'); },
    kofun(t){ sky('#a8d0f0', '#eef6fb', 4, 30); water(34, t, '#4a88b8', '#5a98c8');
      R(40, 42, 112, 32, '#4a88b8'); for (let r = 0; r < 18; r++){ const w = Math.round(Math.sqrt(18 * 18 - r * r)); R(110 - w, 58 - r, w * 2, r * 2 > 0 ? 1 : 1, '#5a9a4a'); R(110 - w, 58 + r, w * 2, 1, '#5a9a4a'); }
      for (let i = 0; i < 14; i++){ const w = 10 + i * 1.3; R(80 - i * 2.4, 58 - w / 2, 4, w, '#5a9a4a'); } R(102, 50, 16, 16, '#6aaa5a');
      ground(76, '#8aaa5a', '#7e9e50'); for (let x = 10; x < W; x += 14){ R(x, 80, 4, 8, '#c87a4a'); R(x, 79, 4, 2, '#a85a3a'); R(x + 1, 82, 1, 1, '#3a2a1a'); R(x + 3, 82, 1, 1, '#3a2a1a'); } },
    asuka(t){ sky('#a8cce8', '#eef4fa', 5, 50); mountains(58, '#7a9a7a', 4, 10); pagoda(150, 72, 1); hall(30, 54, 70, 18, {roof: '#3a3a44'}); ground(74, '#c8b88a', '#bcac7e'); R(0, 78, W, 1, '#a89870'); tree(110, 56, '#4a7a4a', 2); },
    palace(t){ R(0, 0, W, H, '#5a2a1e'); for (let x = 6; x < W; x += 30){ R(x, 6, 6, 86, '#c83a2a'); R(x + 1, 6, 2, 86, '#e05a3a'); } R(0, 4, W, 6, '#2a1a14'); for (let x = 0; x < W; x += 20) R(x + 6, 10, 10, 20, 'rgba(60,120,80,.25)');
      for (let x = 20; x < W; x += 30) for (let y = 12; y < 36; y += 2) R(x, y, 18, 1, y % 4 ? '#c8b070' : '#a89050'); R(0, 36, W, 2, '#2a6a4a');
      R(0, 86, W, 22, '#a88a5a'); for (let x = 0; x < W; x += 16) R(x, 86, 15, 1, '#c8a870'); R(0, 86, W, 1, '#6a5030'); },
    sea(t){ sky('#8ac0e8', '#e4f2fa', 5, 40); cloud(30, 14); cloud(120, 22, .8); water(44, t, '#2f6aa8', '#4a88c8'); boat(((t * 10) % (W + 40)) - 30, 64, null, {sail: '#f0e8d0'}); },
    seabattle(t, o){ sky('#9ab0c8', '#d8e4ee', 5, 40); water(42, t, '#2a5a8a', '#3a6a9a');
      const A = bc(o.a), B = bc(o.b);
      for (let i = 0; i < 4; i++) boat(10 + i * 18 + Math.sin(t + i) * 3, 52 + (i % 2) * 14, A);
      for (let i = 0; i < 4; i++) boat(110 + i * 18 + Math.sin(t + i + 1) * 3, 50 + (i % 2) * 14, B);
      for (let i = 0; i < 10; i++){ const p = (t * 1.5 + i * .1) % 1; R(80 + p * 30 * (i % 2 ? 1 : -1) + 15, 40 + i * 2 - Math.sin(p * 3.14) * 10, 2, 1, '#2a2a2a'); } },
    forest(t){ sky('#7a9a8a', '#c8dcd0', 5, 40); for (let l = 0; l < 3; l++) for (let i = 0; i < 12; i++) pine(i * 18 - 6 + l * 7, 24 + l * 14, 2 - l * .4 > 1 ? 2 : 1); ground(76, '#4a6a3a', '#42603a'); for (let i = 0; i < 10; i++){ const p = (t * .2 + i * .1) % 1; R(rnd(i) * W, 30 + p * 50, 2, 1, 'rgba(255,255,220,.5)'); } },
    battle(t, o){ sky('#9ac0e0', '#e0eef6', 5, 40); mountains(48, '#7a9a7a', 4, 12); ground(54, '#8aaa5a', '#7e9e50');
      const A = bc(o.a), B = bc(o.b);
      army(6, 56, A, 20, 1, t, {adv: 30}); army(W - 12, 56, B, 20, -1, t, {adv: 30});
      for (let i = 0; i < 6; i++){ nobori(14 + i * 10, 40, A, t, i); nobori(W - 20 - i * 10, 40, B, t, i); }
      for (let i = 0; i < 6; i++){ const p = (t * .5 + i * .2) % 1; R(84 + i * 4, 76 - p * 20, 6, 4, `rgba(180,160,120,${.5 * (1 - p)})`); }
      horse(74 + Math.sin(t) * 6, 66, '#e8e0d0', {col: A, spear: true}, t); horse(104 - Math.sin(t) * 6, 68, '#5a3a2a', {col: B, spear: true}, t + .5); },
    heijo(t){ sky('#a8cce8', '#f0f6fa', 5, 40); mountains(50, '#8aa08a', 9, 8); ground(52, '#d8c8a0', '#ccbc94');
      for (let k = 0; k < 4; k++) R(0, 58 + k * 9, W, 1, '#b8a880'); for (let x = 16; x < W; x += 32) R(x, 52, 1, 56, '#b8a880');
      hall(70, 34, 52, 18, {pillar: '#c83a2a'}); R(86, 42, 20, 10, '#3a2a1a'); hall(10, 60, 30, 10); hall(150, 60, 30, 10); tree(48, 46, '#4a7a4a', 1); tree(136, 46, '#4a7a4a', 1); },
    scroll(t){ R(0, 0, W, H, '#5a3a24'); for (let y = 0; y < H; y += 6) R(0, y, W, 1, '#4a2e1c'); R(30, 22, 132, 60, '#f4e8c8'); R(26, 20, 6, 64, '#8a5a2a'); R(160, 20, 6, 64, '#8a5a2a');
      const n = Math.floor((t * 6) % 48); for (let i = 0; i < n; i++){ const cx = 148 - Math.floor(i / 8) * 12, cy = 28 + (i % 8) * 6; R(cx, cy, 6, 4, '#2b1d14'); R(cx + 2, cy - 1, 2, 6, '#2b1d14'); } },
    daibutsu(t){ R(0, 0, W, H, '#2a1a14'); for (let x = 0; x < W; x += 24) R(x, 0, 5, H, '#5a2a1a'); const gl = (Math.sin(t * 1.5) + 1) / 2;
      for (let r = 34; r > 0; r -= 2) R(96 - r, 40 - r * .8, r * 2, 2, `rgba(255,210,120,${.03 + gl * .02})`);
      R(76, 30, 40, 54, '#b08a3a'); R(84, 14, 24, 20, '#b89040'); R(88, 10, 16, 6, '#7a5a2a'); R(90, 20, 3, 2, '#5a3a1a'); R(99, 20, 3, 2, '#5a3a1a'); R(94, 26, 4, 1, '#7a5a2a');
      R(66, 66, 60, 18, '#a88030'); R(84, 44, 8, 10, '#c8a050'); R(60, 84, 72, 8, '#6a4a2a'); for (let i = 0; i < 9; i++) R(60 + i * 8, 84, 7, 1, '#8a6a3a'); R(0, 92, W, 16, '#3a2a1e'); },
    farm(t){ sky('#a8d0f0', '#e8f4fc', 4, 40); mountains(45, '#7aa07a', 10, 10); for (let y = 50; y < H; y += 6){ R(0, y, W, 3, '#8a6a3a'); R(0, y + 3, W, 3, '#6a9a3a'); for (let x = (y * 7) % 10; x < W; x += 10) R(x, y + 2, 2, 2, '#9ac85a'); }
      for (let i = 0; i < 5; i++){ const x = 20 + i * 34 + Math.sin(t + i) * 3; mini(x, 56 + (i % 2) * 12, '#6a7a8a', {hat: '#c8a860'}); } },
    temple(t){ sky('#b8d0e0', '#eef4f8', 5, 45); mountains(54, '#8aa08a', 7, 10); hall(50, 48, 92, 26, {pillar: '#a8402a', roof: '#3a3a40'}); R(84, 58, 24, 16, '#3a2a1a'); ground(76, '#c8c0a8', '#bcb49c');
      for (let x = 0; x < W; x += 8) R(x, 76, 6, 1, '#a8a088'); pine(10, 50, 2); pine(160, 52, 2); smoke(30, 72, t, .3, '200,200,200'); },
    heian(t){ sky('#a8c8e8', '#f0f4fa', 5, 40); mountains(48, '#8aa08a', 2, 10); hall(20, 34, 110, 20, {pillar: '#c84a2a', roof: '#4a3a30'}); R(0, 54, W, 4, '#d8d0b8');
      water(58, t * .4, '#4a8ab8', '#5a9ac8'); R(120, 56, 30, 2, '#c84a2a'); for (let i = 0; i < 6; i++) R(118 + i * 6, 52 + Math.abs(i - 2.5) * 1.2, 4, 1, '#c84a2a');
      sakura(160, 30, 2); sakura(-4, 36, 2); petals(t); R(0, 84, W, 24, '#c8c0a0'); for (let x = 0; x < W; x += 6) R(x, 84 + (x % 12 ? 2 : 0), 4, 1, '#b0a888'); },
    emishi(t){ sky('#8aa0b8', '#d8e0ea', 5, 45); mountains(48, '#e8eef4', 5, 22); mountains(56, '#4a6a5a', 2, 12); for (let i = 0; i < 10; i++) pine(i * 20 - 4, 52, 1); ground(72, '#6a7a5a', '#627250'); snow(t, 30); },
    moon(t){ sky('#0e1430', '#2a2a50', 6, 60); stars(40, t, 50); moon(100, 22, 10, '#fff6d0'); R(0, 0, W, H, 'rgba(255,240,200,.03)'); hall(10, 50, 80, 18, {pillar: '#8a3a2a', roof: '#2a2830', wall: '#c8c0b0'});
      water(68, t * .3, '#1a2a4a', '#22345a'); for (let y = 70; y < H; y += 3) R(96 + Math.sin(t * 2 + y) * 2, y, 8, 1, 'rgba(255,246,208,.5)'); },
    misu(t){ R(0, 0, W, H, '#3a2a20'); R(0, 0, W, 70, '#5a4030'); for (let x = 0; x < W; x += 48){ R(x + 4, 6, 40, 60, '#c8b888'); for (let y = 8; y < 64; y += 2) R(x + 4, y, 40, 1, '#b0a070'); R(x + 4, 6, 40, 3, '#3a6a4a'); R(x + 22, 9, 4, 12, '#c83a3a'); }
      R(0, 66, W, 4, '#2a1a14'); R(0, 70, W, 38, '#7a5a3a'); for (let x = 0; x < W; x += 14) R(x, 70, 13, 38, x % 28 ? '#8a6a44' : '#7e6040'); moon(170, 18, 5, 'rgba(255,240,200,.6)'); R(150, 80, 20, 3, '#5a3a20'); R(152, 83, 2, 6, '#5a3a20'); R(166, 83, 2, 6, '#5a3a20'); },
    byodoin(t){ sky('#a8cce8', '#f0f6fa', 5, 40); mountains(46, '#8aa08a', 5, 8); R(60, 34, 72, 16, '#f0e8d8'); for (let x = 60; x < 132; x += 8) R(x, 34, 2, 16, '#c84a2a'); roof(58, 28, 76, '#3a3a40', 6); R(86, 22, 20, 12, '#f0e8d8'); roof(84, 16, 24, '#3a3a40', 6); R(95, 10, 2, 4, '#e8c050');
      R(30, 42, 30, 8, '#f0e8d8'); roof(28, 38, 34, '#3a3a40', 4); R(132, 42, 30, 8, '#f0e8d8'); roof(130, 38, 34, '#3a3a40', 4); water(52, t * .4, '#4a8ab8', '#5a9ac8');
      for (let y = 56; y < 80; y += 3) R(60 + Math.sin(t + y) * 1.5, y, 72, 1, 'rgba(200,80,60,.25)'); },
    march(t){ sky('#a8c8e0', '#e8f0f4', 5, 40); mountains(48, '#6a7a8a', 6, 20); mountains(58, '#5a6a5a', 7, 14, 4); ground(64, '#8a9a5a', '#7e8e50');
      for (let i = 0; i < 18; i++){ const x = ((i * 12 + t * 10) % (W + 40)) - 20; mini(x, 66 + (i % 2) * 7, '#4a4038', {walk: t + i * .2, flag: i % 5 === 0 ? '#e8e8e8' : null, spear: i % 2 === 0}); }
      for (let i = 0; i < 2; i++) horse(((t * 12 + i * 90) % (W + 40)) - 20, 86, '#8a6a4a', {col: '#3a3a3a'}, t); },
    itsukushima(t){ sky('#f0a878', '#fbe0c0', 6, 50); R(150, 14, 10, 10, '#fff0b0'); mountains(46, '#5a6a6a', 3, 18); water(50, t, '#c86a5a', '#d8806a'); torii(86, 54, '#e0402a', 1.3);
      hall(10, 40, 50, 10, {pillar: '#e0402a'}); for (let x = 12; x < 60; x += 6) R(x, 50, 1, 6, '#e0402a'); },
    night(t){ R(0, 0, W, H, '#0e0e1e'); stars(30, t, 40); R(0, 60, W, 48, '#1e1814'); for (let x = 0; x < W; x += 14) R(x, 60, 13, 48, x % 28 ? '#2a2018' : '#261c16'); R(80, 30, 32, 30, '#2a2a3a'); for (let y = 30; y < 60; y += 4) R(80, y, 32, 1, '#22222e');
      const fl = (Math.sin(t * 6) + 1) / 2; R(30, 50, 6, 10, '#d8c8a8'); R(31, 44 - fl, 4, 6 + fl, '#ffb03a'); R(32, 46, 2, 3, '#fff0a0'); R(0, 0, W, H, `rgba(255,170,80,${.04 + fl * .03})`); },
    kamakura(t){ sky('#9ac4e4', '#e6f2fa', 5, 40); mountains(52, '#5a8a5a', 8, 16); hall(66, 34, 60, 18, {pillar: '#d04a2a', roof: '#3a4038'}); R(84, 52, 24, 2, '#a89878');
      for (let i = 0; i < 10; i++) R(80 + i * 1, 54 + i * 2, 32 - i * 2, 2, i % 2 ? '#a8a090' : '#9a9282'); torii(34, 52, '#d04a2a', 1); ground(74, '#a8a088', '#9c947c'); pine(150, 50, 2); pine(4, 52, 2); },
    storm(t){ R(0, 0, W, H, '#1a2028'); for (let i = 0; i < 6; i++){ const x = (i * 40 + t * 30) % (W + 60) - 30; R(x, 10 + i * 5, 50, 6, 'rgba(60,70,80,.8)'); }
      if ((t % 3) < .12){ R(0, 0, W, H, 'rgba(255,255,255,.5)'); for (let i = 0; i < 8; i++) R(120 + i * 2 - i * i * .3, i * 6, 2, 6, '#fff'); }
      water(56, t * 3, '#1a3a5a', '#2a4a6a'); for (let i = 0; i < 3; i++){ const y = 60 + i * 12 + Math.sin(t * 4 + i) * 4; mongolShip(20 + i * 52, y, t); } rain(t, 90); },
    mongol(t){ sky('#8aa0b8', '#d0dce6', 5, 40); water(42, t, '#2a5a8a', '#3a6a9a'); for (let i = 0; i < 3; i++) mongolShip(90 + i * 34, 52 + (i % 2) * 6 + Math.sin(t + i) * 1.5, t);
      R(0, 66, 80, 42, '#c8b890'); for (let x = 0; x < 80; x += 6) R(x, 66, 5, 6, '#9a9080'); army(6, 74, '#e8e8e8', 12, 1, t, {});
      const p = (t % 2.5) / 2.5; if (p < .5){ const x = 100 - p * 140, y = 60 - Math.sin(p * 6.28) * 14; R(x, y, 4, 4, '#3a3a3a'); } else if (p < .62){ R(30, 66, 16, 10, 'rgba(255,200,80,.8)'); smoke(38, 70, t, 0); } },
    castle_old(t){ sky('#9ab8d0', '#e0eaf2', 5, 40); mountains(60, '#5a7a5a', 2, 26); for (let x = 50; x < 150; x += 4) R(x, 48 + Math.sin(x * .1) * 2, 3, 10, '#6a4a2a'); R(84, 34, 24, 16, '#7a5a3a'); roof(82, 28, 28, '#4a3a2a', 5); for (let i = 0; i < 4; i++) nobori(60 + i * 24, 32, '#e8e8e8', t, i); ground(76, '#6a7a4a', '#627242'); },
    burn(t){ sky('#2a0a0a', '#a83a1a', 6, 70); for (let i = 0; i < 6; i++){ machiya(i * 34, 64 + (i % 2) * 3, 30, '#4a3022'); }
      for (let i = 0; i < 10; i++){ fire(10 + i * 19, 64 + (i % 2) * 4, t, 1.5, i * 5); smoke(10 + i * 19, 50, t, i * .37); } ground(86, '#3a2010', '#2a1810'); },
    kinkaku(t, o){ const gin = o && o.gin; sky(gin ? '#b8c4d0' : '#9ac8ea', '#eef4f8', 5, 40); mountains(48, gin ? '#6a7a6a' : '#4a7a4a', 3, 16);
      const wall = gin ? '#6a5a48' : '#e8c050', wall2 = gin ? '#f0ece0' : '#f0d070';
      R(70, 50, 52, 12, gin ? '#f0ece0' : '#e8dcc0'); for (let x = 70; x < 122; x += 6) R(x, 50, 1, 12, gin ? '#5a4a3a' : '#8a6a3a'); roof(68, 44, 56, '#4a3a30', 6);
      R(76, 34, 40, 10, wall); for (let x = 76; x < 116; x += 6) R(x, 34, 1, 10, shade(wall, -.2)); roof(74, 28, 44, '#4a3a30', 6);
      if (!gin){ R(84, 20, 24, 8, wall2); roof(82, 14, 28, '#4a3a30', 6); R(95, 8, 2, 6, '#e8c050'); } else { R(95, 20, 2, 6, '#c8a860'); }
      water(62, t * .4, gin ? '#5a7a7a' : '#3a7a9a', gin ? '#6a8a8a' : '#4a8aaa'); for (let y = 64; y < 84; y += 2) R(76 + Math.sin(t * 2 + y) * 1.5, y, 40, 1, gin ? 'rgba(240,236,224,.25)' : 'rgba(232,192,80,.35)');
      pine(20, 46, 2); pine(150, 46, 2); tree(40, 62, '#3a6a3a', 1); },
    ginkaku(t){ SCENES.kinkaku(t, {gin: true}); },
    kyoto_fire(t, o){ SCENES.burn(t); const A = bc(o.a || 'tougun'), B = bc(o.b || 'seigun'); for (let i = 0; i < 4; i++){ nobori(10 + i * 10, 72, A, t, i); nobori(W - 16 - i * 10, 72, B, t, i); } },
    nanban(t){ sky('#9ac8e8', '#e8f4fa', 5, 40); water(44, t, '#2a6aa8', '#3a7ab8'); const x = 100 + Math.sin(t * .5) * 4;
      R(x, 58, 56, 8, '#5a3a20'); R(x + 4, 66, 48, 3, '#3a2410'); R(x - 4, 52, 12, 8, '#6a4a2a'); R(x + 48, 54, 10, 6, '#6a4a2a'); for (const m of [14, 28, 42]){ R(x + m, 26, 1, 32, '#3a2a1a'); R(x + m - 7, 30, 15, 10, '#f0e8d8'); R(x + m - 6, 42, 13, 8, '#f0e8d8'); R(x + m, 33, 1, 4, '#c83a3a'); R(x + m - 2, 34, 5, 1, '#c83a3a'); }
      R(0, 70, 90, 38, '#d8c8a0'); pine(10, 54, 2); pine(50, 58, 1); },
    teppo(t){ sky('#a8c8e0', '#e8f0f4', 5, 40); mountains(46, '#6a8a6a', 4, 12); ground(52, '#8aaa5a', '#7e9e50');
      for (let x = 70; x < 80; x += 1) if (x % 3 === 0) R(x, 54, 1, 30, '#6a4a2a'); R(68, 58, 14, 1, '#6a4a2a'); R(68, 70, 14, 1, '#6a4a2a');
      for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++){ const x = 40 - r * 8, y = 56 + i * 8; mini(x, y, '#3a3a40', {gun: true, hat: '#3a3a3a'}); if (cannonFlash(t, i + r * 6)){ R(x + 9, y + 2, 3, 3, '#ffe080'); } smoke(x + 12, y + 3, t, i * .3 + r, '220,220,220'); }
      for (let i = 0; i < 6; i++) horse(130 + ((t * 20 + i * 15) % 40) * -1 + i * 6, 58 + i * 7, '#6a4a3a', {col: '#c83a3a', flag: i % 2 ? '#c83a3a' : null}, t + i); },
    honnoji(t){ R(0, 0, W, H, '#100810'); stars(15, t, 30); hall(40, 44, 110, 26, {pillar: '#5a2a1a', roof: '#2a2228', wall: '#5a4a40'}); for (let i = 0; i < 12; i++){ fire(42 + i * 9, 48 + (i % 3) * 6, t, 1.6, i * 3); smoke(42 + i * 9, 36, t, i * .3); }
      R(0, 0, W, H, `rgba(255,90,30,${.12 + Math.sin(t * 9) * .03})`); ground(72, '#2a1810', '#221410'); for (let i = 0; i < 5; i++) nobori(10 + i * 7, 54, '#6a6ad0', t, i); },
    castle(t){ sky('#9ac8ea', '#eaf4fa', 5, 40); cloud(20, 12); mountains(60, '#7a9a7a', 11, 12); tenshu(96, 66, 1.2); for (let x = 30; x < 162; x += 4) R(x, 66, 3, 8, '#f0ece4'); roof(28, 62, 136, '#3a3f4a', 3); ground(76, '#8aaa5a', '#7e9e50'); sakura(4, 56, 2); },
    osaka(t){ sky('#e8a868', '#f8dcb0', 6, 50); mountains(64, '#7a6a5a', 5, 8); tenshu(96, 70, 1.3, {wall: '#2a2a30', roof: '#1a1a20', gold: true}); for (let x = 20; x < 172; x += 4) R(x, 70, 3, 6, '#2a2a30'); water(78, t * .3, '#4a6a8a', '#5a7a9a'); },
    tea(t){ R(0, 0, W, H, '#6a5a40'); R(0, 0, W, 70, '#b8a880'); for (let x = 0; x < W; x += 2) R(x, 0, 1, 70, x % 4 ? '#b0a078' : '#a89870'); R(130, 14, 32, 30, '#f4ecd8'); for (let i = 0; i < 4; i++){ R(130 + i * 8, 14, 1, 30, '#8a7a5a'); R(130, 14 + i * 8, 32, 1, '#8a7a5a'); }
      R(20, 10, 30, 50, '#9a8a68'); R(26, 14, 18, 30, '#f0e8d0'); R(33, 18, 4, 20, '#2a2a2a'); R(0, 70, W, 38, '#c8b878'); for (let x = 0; x < W; x += 32) R(x, 70, 1, 38, '#8a7a4a');
      R(84, 72, 14, 10, '#2a2420'); R(86, 70, 10, 2, '#3a3430'); smoke(90, 68, t, .2, '240,240,240'); },
    sekigahara(t, o){ sky('#c0c8c8', '#e4e8e8', 5, 50); mountains(52, '#8a9a8a', 6, 14); ground(56, '#8a9a5a', '#7e8e50'); const A = bc(o.a || 'tougun'), B = bc(o.b || 'seigun');
      army(6, 60, A, 24, 1, t, {adv: 26}); army(W - 12, 60, B, 24, -1, t, {adv: 26}); for (let i = 0; i < 8; i++){ nobori(6 + i * 9, 42, A, t, i); nobori(W - 12 - i * 9, 42, B, t, i); }
      for (let i = 0; i < 5; i++){ const x = ((i * 50 + t * 6) % (W + 60)) - 30; R(x, 46 + i * 6, 60, 5, 'rgba(240,240,240,.35)'); } },
    edo(t){ sky('#9ac8ea', '#eef6fa', 5, 40); fuji(150, 22, 1.2); for (let i = 0; i < 6; i++){ machiya(i * 34, 52, 32, i % 2 ? '#6a4a32' : '#5a3e2a'); noren(i * 34 + 11, 57, ['#3a5a8a', '#8a3a3a', '#3a6a4a'][i % 3]); }
      ground(66, '#c8b48a', '#bca87e'); for (let i = 0; i < 8; i++){ const dir = i % 2 ? 1 : -1, x = ((i * 31 + dir * t * 8) % (W + 20) + W + 20) % (W + 20) - 10; mini(x, 68 + (i % 3) * 5, ['#3a5a8a', '#8a5a3a', '#5a3a6a', '#3a6a5a'][i % 4], {walk: t + i}); } },
    hiroma(t){ R(0, 0, W, H, '#c8b480'); R(0, 0, W, 64, '#d8c8a0'); for (let x = 0; x < W; x += 32){ R(x, 4, 31, 58, '#e8d8a8'); R(x + 4, 20, 20, 3, '#2f5a3a'); R(x + 8, 14, 14, 6, '#3a6a44'); R(x + 13, 23, 3, 18, '#5a3a22'); R(x, 4, 1, 58, '#8a6a3a'); }
      for (let x = 0; x < W; x += 2) R(x, 0, 1, 4, '#5a3a22'); R(0, 62, W, 2, '#5a3a22'); R(0, 64, W, 44, '#c8b878'); for (let x = 0; x < W; x += 24) R(x, 64, 2, 44, '#2a3a2a'); for (let y = 80; y < H; y += 16) R(0, y, W, 1, '#a8984a'); },
    daimyo(t){ sky('#a8d0ee', '#eef6fa', 5, 40); fuji(40, 20, 1.3); mountains(56, '#7aa07a', 2, 8); pine(150, 40, 2); pine(170, 44, 2); ground(60, '#d8c49a', '#ccb88e');
      for (let i = 0; i < 18; i++){ const x = ((i * 11 + t * 6) % (W + 40)) - 20; if (i === 8){ R(x - 2, 64, 12, 8, '#2a2a2a'); R(x - 3, 63, 14, 1, '#c8a040'); R(x - 6, 67, 20, 1, '#5a3a22'); } else mini(x, 64 + (i % 2) * 6, '#2a3a5a', {walk: t + i, spear: i % 3 === 0, flag: i % 7 === 0 ? '#f4f4f4' : null}); } },
    shimabara(t){ sky('#8a8aa0', '#c8c8d4', 5, 40); water(56, t, '#3a5a7a', '#4a6a8a'); R(40, 30, 110, 26, '#8a8278'); for (let x = 40; x < 150; x += 4) R(x, 28, 3, 4, '#7a7268'); for (let i = 0; i < 6; i++){ R(52 + i * 16, 18, 1, 12, '#3a2a1a'); R(53 + i * 16, 18, 6, 6, '#f4f4f4'); R(55 + i * 16, 19, 2, 4, '#c83a3a'); R(54 + i * 16, 20, 4, 1, '#c83a3a'); }
      for (let i = 0; i < 10; i++){ const p = (t * .8 + i * .1) % 1; R(10 + p * 30, 70 - Math.sin(p * 3.14) * 30, 1, 1, '#2a2a2a'); } army(4, 80, '#3a3a3a', 16, 1, t, {gun: true}); },
    dejima(t){ sky('#9ac8ea', '#eaf4fa', 5, 36); mountains(40, '#5a8a5a', 3, 14); for (let i = 0; i < 6; i++) machiya(i * 34, 34, 30, '#7a5a3a'); water(48, t, '#2a6aa8', '#3a7ab8');
      for (let r = 0; r < 16; r++){ const w = 40 + r * 1.5; R(70 - w / 2 + 20, 60 + r, w, 1, '#c8b890'); } hall(70, 54, 36, 8, {pillar: '#f4f4f4', wall: '#c84a3a'}); R(108, 44, 1, 16, '#3a2a1a'); R(109, 44, 4, 1, '#c83a3a'); R(109, 45, 4, 1, '#f4f4f4'); R(109, 46, 4, 1, '#3a5ab8');
      const x = 140 + Math.sin(t * .5) * 3; R(x, 66, 40, 6, '#5a3a20'); for (const m of [10, 22, 32]){ R(x + m, 44, 1, 22, '#3a2a1a'); R(x + m - 5, 47, 11, 12, '#f0e8d8'); } },
    pond(t){ sky('#bcd8c0', '#eef6ee', 5, 40); for (let i = 0; i < 6; i++) tree(i * 34, 30, '#4a7a4a', 2); water(56, t * .3, '#3a6a5a', '#4a7a6a'); R(20, 60, 18, 3, '#3a7a4a'); R(140, 74, 14, 2, '#3a7a4a');
      const p = (t % 4) / 4; if (p < .25){ const r = p * 60; R(90 - r, 70, r * 2, 1, 'rgba(255,255,255,.6)'); R(90 - r * .6, 72, r * 1.2, 1, 'rgba(255,255,255,.4)'); } R(86, 66 - (p < .05 ? 4 : 0), 3, 2, p < .05 ? '#5a8a3a' : 'rgba(0,0,0,0)'); pine(150, 40, 2); },
    kurofune(t){ sky('#8aa0b8', '#d8e2ea', 5, 40); mountains(40, '#5a7a6a', 6, 10); water(42, t, '#2a4a6a', '#3a5a7a'); blackShip(90 + Math.sin(t * .4) * 2, 58, t); blackShip(20 + Math.sin(t * .4 + 1) * 2, 50, t + 1);
      for (let i = 0; i < 4; i++) boat(140 + i * 12, 82 + (i % 2) * 6 + Math.sin(t + i) * 1, null, {sail: '#f0e8d0'}); },
    snow(t){ sky('#c8ccd4', '#e8eaee', 5, 50); R(30, 30, 140, 30, '#e8e8ec'); for (let x = 30; x < 170; x += 4) R(x, 28, 3, 4, '#f4f4f8'); roof(78, 14, 44, '#4a4a54', 6); R(80, 20, 40, 18, '#f4f2ec'); R(90, 24, 20, 14, '#3a3030'); R(0, 60, W, 48, '#f0f2f6'); for (let y = 62; y < H; y += 6) R(0, y, W, 1, '#e0e4ea'); snow(t, 90); },
    kyoto_night(t){ R(0, 0, W, H, '#141428'); stars(25, t, 30); moon(160, 18, 6); for (let i = 0; i < 6; i++) machiya(i * 34, 44, 32, '#3a2a24'); for (let i = 0; i < 6; i++) lantern(i * 34 + 14, 46, t); R(0, 58, W, 50, '#2a2420'); for (let x = 0; x < W; x += 10) R(x, 58 + (x % 20 ? 0 : 1), 8, 1, '#3a3028'); R(0, 0, W, H, 'rgba(255,190,110,.03)'); },
    boshin(t, o){ sky('#b0b8c0', '#e0e4e8', 5, 44); mountains(48, '#7a8a7a', 5, 12); ground(54, '#8a9a5a', '#7e8e50'); const A = bc(o.a || 'shinseifu'), B = bc(o.b || 'kyubakufu');
      army(6, 58, '#2a2a34', 20, 1, t, {gun: true, hat: '#1a1a1a'}); army(W - 12, 58, '#4a4a5a', 20, -1, t, {gun: true});
      nobori(28, 36, '#c83a3a', t, 0); R(30, 38, 3, 3, '#e8c050'); for (let i = 0; i < 4; i++){ nobori(40 + i * 10, 40, A, t, i); nobori(W - 20 - i * 10, 40, B, t, i); }
      for (let i = 0; i < 4; i++){ if (cannonFlash(t, i)) R(60 + i * 20, 70, 4, 3, '#ffe080'); smoke(62 + i * 20, 70, t, i * .3, '200,200,200'); } },
    meiji(t){ sky('#a8c8e0', '#eef4f8', 5, 40); for (let i = 0; i < 3; i++){ const x = i * 66; R(x + 4, 20, 54, 40, '#b8604a'); for (let yy = 22; yy < 60; yy += 3) R(x + 4, yy, 54, 1, '#a8503c'); for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) R(x + 10 + k * 12, 26 + j * 11, 6, 7, '#e8ecf0'); R(x + 2, 18, 58, 3, '#e8e0d0'); }
      ground(60, '#9a9488', '#908a7e'); for (const x of [30, 100, 170]){ R(x, 40, 1, 22, '#2a2a2a'); lantern(x - 1, 36, t); }
      const tx = ((t * 20) % (W + 80)) - 60; R(tx, 76, 22, 8, '#1e1e24'); R(tx + 2, 70, 6, 6, '#1e1e24'); R(tx + 16, 72, 4, 4, '#1e1e24'); smoke(tx + 4, 68, t, .2, '80,80,80'); for (let k = 0; k < 3; k++) R(tx + 26 + k * 18, 76, 16, 8, '#6a2a2a'); R(0, 84, W, 2, '#5a5a5a');
      const rx = W - ((t * 10) % (W + 30)); R(rx, 90, 10, 6, '#2a2a2a'); R(rx + 2, 96, 3, 3, '#5a3a22'); mini(rx - 7, 88, '#3a3a5a', {walk: t}); },
    port(t){ sky('#9ac8ea', '#eef6fa', 5, 40); water(48, t, '#2a6aa8', '#3a7ab8'); R(0, 66, W, 42, '#a89a80'); for (let x = 0; x < W; x += 6) R(x, 66, 5, 2, '#8a7c62'); blackShip(110 + Math.sin(t * .4) * 2, 50, t);
      for (let i = 0; i < 3; i++) R(10 + i * 26, 40, 22, 26, ['#d8d0c0', '#b8604a', '#e8e0d0'][i]); },
    ship_war(t){ sky('#8a98a8', '#c8d2dc', 5, 40); water(42, t * 1.5, '#2a4058', '#344a62'); battleship(10 + Math.sin(t * .5) * 2, 60, t, '#5a6070', '#f4f4f4'); battleship(120 - Math.sin(t * .5) * 2, 52, t + 1, '#4a4a54', '#3a5ab0');
      for (let i = 0; i < 4; i++){ if (cannonFlash(t, i)) R(60 + i * 12, 56, 4, 3, '#ffe080'); const p = (t + i * .3) % 1; R(70 + p * 50, 52 - Math.sin(p * 3.14) * 16, 2, 2, '#2a2a2a'); } R(140 + Math.sin(t * 3) * 2, 72, 6, 10, 'rgba(255,255,255,.6)'); },
    diet(t){ R(0, 0, W, H, '#6a2a2a'); for (let x = 0; x < W; x += 24){ R(x + 2, 0, 4, 86, '#c8a860'); R(x + 3, 0, 1, 86, '#e8d090'); } R(0, 0, W, 8, '#3a1a1a'); for (let i = 0; i < 3; i++){ const x = 40 + i * 56, sw = Math.sin(t * 1.5 + i) * 1; R(x + sw, 8, 1, 10, '#c8a860'); R(x - 6 + sw, 18, 13, 4, '#e8c860'); for (let k = 0; k < 4; k++) R(x - 5 + k * 3 + sw, 22, 1, 2, `rgba(255,240,180,${.5 + Math.sin(t * 5 + k) * .3})`); }
      R(70, 40, 52, 30, '#3a2a1a'); R(72, 42, 48, 26, '#5a3a22'); R(86, 30, 20, 10, '#c8a860'); R(94, 32, 4, 4, '#e8c050'); R(0, 86, W, 22, '#8a2a2a'); for (let x = 0; x < W; x += 12) R(x, 86, 6, 22, '#7a2424'); },
  };

  function drawScene(ctx, name, t, o = {}){
    g = ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    (SCENES[name] || SCENES.title)(t, o);
  }
  return {sprite, face, drawScene, W, H, SW, SH, scenes: Object.keys(SCENES), shade};
})();
