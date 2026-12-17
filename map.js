'use strict';
/* =========================================================
   ドット地図（おおまかな日本列島・勢力図）
   ・海岸線は おおよその形（湾などは省略）
   ・勢力図は 年ごとの「代表地点」から いちばん近い勢力で色分け（目安）
   ========================================================= */
const MapRender = (() => {
  const LON0 = 124, LAT0 = 46, KX = .82;
  const proj = (lat, lon) => [(lon - LON0) * KX, LAT0 - lat];
  const unproj = (x, y) => [LAT0 - y, x / KX + LON0];
  const JP = [
    // 本州
    [[33.95, 130.9], [34.4, 131.4], [34.9, 132.1], [35.4, 132.7], [35.55, 133.3], [35.5, 134.2], [35.65, 134.8], [35.75, 135.2], [35.5, 135.7], [35.65, 136.05], [36.2, 136.1], [36.6, 136.6], [37.1, 136.7], [37.5, 137.3], [37.3, 137.35], [37.0, 137.0], [36.75, 137.2], [37.05, 137.9], [37.9, 139.0], [38.5, 139.5], [38.9, 139.8], [39.7, 140.0], [39.95, 139.7], [40.5, 140.0], [41.2, 140.3], [41.15, 140.7], [40.85, 140.85], [41.25, 141.15], [41.45, 141.45], [40.6, 141.5], [39.6, 142.05], [38.9, 141.65], [38.3, 141.5], [38.2, 140.95], [37.0, 141.0], [36.3, 140.6], [35.7, 140.85], [35.15, 140.35], [34.9, 139.85], [35.15, 139.65], [35.3, 139.3], [34.6, 138.85], [35.0, 138.6], [34.6, 138.2], [34.65, 137.7], [34.6, 137.0], [34.85, 136.85], [34.6, 136.55], [34.3, 136.85], [33.9, 136.3], [33.45, 135.75], [33.95, 135.1], [34.25, 135.15], [34.65, 135.4], [34.65, 135.1], [34.75, 134.7], [34.55, 133.9], [34.45, 133.4], [34.35, 132.45], [34.15, 132.2], [34.0, 131.8], [33.95, 131.2]],
    // 九州
    [[33.9, 130.95], [33.6, 130.4], [33.5, 129.95], [33.3, 129.55], [32.75, 129.8], [32.55, 129.95], [32.5, 130.35], [32.3, 130.35], [32.1, 130.2], [31.4, 130.2], [31.2, 130.55], [31.0, 130.85], [31.4, 131.1], [31.9, 131.45], [32.6, 131.7], [33.25, 131.65], [33.6, 131.75], [33.6, 131.2]],
    // 四国
    [[33.35, 132.0], [33.85, 132.7], [34.05, 133.0], [34.35, 134.05], [34.2, 134.6], [33.95, 134.65], [33.25, 134.15], [33.5, 133.55], [32.75, 133.0], [33.2, 132.5]],
    // 北海道
    [[41.75, 140.7], [41.9, 140.1], [42.6, 139.85], [43.2, 141.0], [43.9, 141.6], [45.4, 141.7], [45.5, 141.95], [44.0, 144.25], [44.3, 145.3], [43.35, 145.6], [42.95, 144.4], [41.95, 143.25], [42.6, 141.6], [42.3, 140.95], [42.1, 140.5], [41.95, 140.9], [41.75, 141.05]],
    // 島々
    [[34.6, 134.98], [34.3, 134.95], [34.2, 134.75], [34.4, 134.72]], // 淡路島
    [[38.3, 138.5], [38.0, 138.2], [37.8, 138.3], [38.05, 138.55]], // 佐渡
    [[34.7, 129.48], [34.3, 129.4], [34.12, 129.2], [34.5, 129.25]], // 対馬
    [[33.85, 129.75], [33.72, 129.78], [33.75, 129.65]], // 壱岐
    [[30.85, 131.05], [30.35, 131.0], [30.4, 130.88], [30.75, 130.92]], // 種子島
    [[30.45, 130.5], [30.25, 130.65], [30.22, 130.4]], // 屋久島
  ];
  const KR = [[47, 123], [47, 139], [45.5, 137.5], [43.9, 135.5], [42.8, 133.0], [43.1, 131.9], [42.3, 130.7], [41.0, 129.7], [39.8, 127.5], [38.8, 128.1], [38.3, 128.6], [37.2, 129.4], [36.5, 129.5], [35.5, 129.4], [35.1, 129.0], [34.6, 127.5], [34.4, 126.3], [35.0, 126.5], [36.0, 126.6], [36.8, 126.5], [37.7, 126.1], [38.0, 124.7], [39.8, 124.3], [40.0, 123]];
  const LAKE = [[35.45, 136.1], [35.25, 136.2], [35.0, 135.9], [35.2, 135.95]];
  function inPoly(poly, lat, lon){
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++){
      const [yi, xi] = poly[i], [yj, xj] = poly[j];
      if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }
  const landType = (lat, lon) => { if (inPoly(LAKE, lat, lon)) return 0; for (const p of JP) if (inPoly(p, lat, lon)) return 1; if (inPoly(KR, lat, lon)) return 2; return 0; };
  const eraFor = y => { let e = MAP_ERAS[0]; for (const x of MAP_ERAS) if (x.y <= y) e = x; return e; };
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

  function fitView(W, H, lat0 = 30.2, lat1 = 45.6, lon0 = 128.6, lon1 = 146){
    const [x0, y0] = proj(lat1, lon0), [x1, y1] = proj(lat0, lon1);
    const s = Math.min(W / (x1 - x0), H / (y1 - y0));
    return {cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, s};
  }
  const toScreen = (v, W, H, lat, lon) => { const [x, y] = proj(lat, lon); return [W / 2 + (x - v.cx) * v.s, H / 2 + (y - v.cy) * v.s]; };
  const toGeo = (v, W, H, sx, sy) => unproj(v.cx + (sx - W / 2) / v.s, v.cy + (sy - H / 2) / v.s);

  const caches = new Map();
  function render(ctx, W, H, v, opt = {}){
    const cell = opt.cell || 4, gw = Math.ceil(W / cell), gh = Math.ceil(H / cell);
    const era = opt.era || eraFor(opt.year ?? 1600);
    const key = [W, H, v.cx.toFixed(3), v.cy.toFixed(3), v.s.toFixed(3), cell, era.y, opt.noTerr].join('|');
    const slot = opt.slot || 'main';
    let cache = caches.get(slot);
    if (!cache || cache.key !== key){
      const off = document.createElement('canvas'); off.width = gw; off.height = gh;
      const g = off.getContext('2d'), img = g.createImageData(gw, gh), d = img.data;
      const seeds = [];
      era.regions.forEach(r => r.s.forEach(([la, lo]) => { const [x, y] = proj(la, lo); seeds.push({x, y, c: hex(r.c)}); }));
      const sea1 = [40, 84, 128], sea2 = [34, 76, 118], kr1 = [176, 168, 150], kr2 = [168, 160, 142], plain = [214, 196, 150];
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++){
        const [lat, lon] = toGeo(v, W, H, (i + .5) * cell, (j + .5) * cell);
        const tp = landType(lat, lon), ch = (i + j) & 1;
        let col;
        if (tp === 0) col = ch ? sea1 : sea2;
        else if (tp === 2) col = ch ? kr1 : kr2;
        else if (opt.noTerr) col = plain;
        else {
          const [x, y] = proj(lat, lon);
          let best = seeds[0], bd = 1e9;
          for (const s of seeds){ const dd = (s.x - x) ** 2 + (s.y - y) ** 2; if (dd < bd){ bd = dd; best = s; } }
          const k = ch ? 1 : .93;
          col = best.c.map(c => Math.round((c * .62 + 225 * .38) * k));
        }
        const p = (j * gw + i) * 4; d[p] = col[0]; d[p + 1] = col[1]; d[p + 2] = col[2]; d[p + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      cache = {key, off};
      caches.set(slot, cache);
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cache.off, 0, 0, gw * cell, gh * cell);
    const F = 'DotGothic16, monospace';
    const label = (s, x, y, size, col, out = '#1e1a2a') => {
      ctx.font = `${size}px ${F}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = Math.max(2, size / 5); ctx.strokeStyle = out; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y);
    };
    if (opt.regionLabels !== false && !opt.noTerr && v.s >= 30){
      for (const r of era.regions){
        const [x, y] = toScreen(v, W, H, ...r.s[0]);
        if (x > 0 && x < W && y > 0 && y < H) label(r.n, x, y - 14, Math.max(11, Math.min(15, v.s * .3)), '#fffaf0', r.c);
      }
    }
    const majors = v.s > 45 ? ['heian', 'edo', 'kamakura', 'nara', 'osaka'] : ['heian', 'edo'];
    const showAll = opt.cities === 'all' || v.s > 60;
    if (opt.cities !== 'none'){
      for (const [id, [nm, la, lo]] of Object.entries(CITIES)){
        const hl = opt.highlight === id, major = majors.includes(id);
        if (!hl && !major && !showAll && !(opt.pins && opt.pins.has(id))) continue;
        const [x, y] = toScreen(v, W, H, la, lo);
        if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
        ctx.fillStyle = '#1e1a2a'; ctx.fillRect(Math.round(x) - 3, Math.round(y) - 3, 6, 6);
        ctx.fillStyle = major ? '#ffd75e' : '#fffaf0'; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 4, 4);
        if (!hl && (major || showAll)) label(nm, x, y + 12, major ? 13 : 11, '#fffaf0');
        else if (!hl && opt.pins && opt.pins.has(id) && v.s > 34) label(nm, x, y + 11, 10, '#fffaf0');
      }
    }
    if (opt.pins){
      for (const id of opt.pins){
        const c = CITIES[id]; if (!c) continue;
        const [x, y] = toScreen(v, W, H, c[1], c[2]);
        drawPin(ctx, x, y, opt.highlight === id ? '#d9332f' : '#e0a020', opt.highlight === id ? 1.1 : .6, opt.t || 0);
      }
    }
    if (opt.highlight && CITIES[opt.highlight]){
      const c = CITIES[opt.highlight], [x, y] = toScreen(v, W, H, c[1], c[2]);
      const r = 10 + (Math.sin((opt.t || 0) * 5) + 1) * 4;
      ctx.strokeStyle = '#d9332f'; ctx.lineWidth = 3; ctx.strokeRect(x - r, y - r, r * 2, r * 2);
      if (!opt.pins) drawPin(ctx, x, y, '#d9332f', 1.3, opt.t || 0);
      if (opt.hlLabel !== false) label(c[0], x, y + 16, 15, '#ffffff', '#d9332f');
    }
    return era;
  }
  function drawPin(ctx, x, y, col, k, t){
    const s = Math.round(3 * k), bob = Math.round(Math.sin(t * 4 + x) * 1.5);
    x = Math.round(x); y = Math.round(y) + bob;
    ctx.fillStyle = '#1e1a2a'; ctx.fillRect(x - 1, y - 9 * s, 2, 9 * s);
    ctx.fillRect(x - 4 * s, y - 13 * s, 8 * s, 6 * s);
    ctx.fillStyle = col; ctx.fillRect(x - 3 * s, y - 12 * s, 6 * s, 4 * s);
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(x - 3 * s, y - 12 * s, 2 * s, s);
  }
  return {render, fitView, toScreen, toGeo, proj, eraFor};
})();
