/*
 * Prizma — kurallar ve seviye üretici.
 *
 * Tahta kare bir ızgaradır. Her ok tek hücrededir ve bir yöne bakar. Oka
 * dokunulunca o yönde ilerler:
 *   - ayna (/ ya da \) oku 90° döndürür;
 *   - numaralı aynalar çarka bağlıdır: çark sonucu /, \ ya da boş (ayna yok);
 *   - portal kapısına giren ok eşindeki kapıdan aynı yönde çıkar;
 *   - bomba karesinden geçen ok bombayı alır, yolundaki taşları ve okları kırar;
 *   - taş ve başka bir ok yolu keser (çarpma, can gider);
 *   - tahtadan çıkarken kenarın rengi okun rengiyle aynı olmalıdır.
 *
 * Çarktan gelen güçler:
 *   - bomb  : bu atışta ok bomba taşır (taşları ve okları kırar);
 *   - ghost : görünmezlik, ok taşlardan ve oklardan değmeden geçer
 *             (aynalar ve portallar yine çalışır);
 *   - portal: seçilen ok doğrudan kendi renginin kapısından çıkar.
 *
 * Kenar renkleri ilerledikçe artar: 1–15 tek renk, 16–30 iki renk (üst-alt /
 * sol-sağ), 31–50 üç renk, 51+ dört renk.
 *
 * Seviyeler ters sırayla kurulur. Çözüm "aşamalar"dan oluşur; her aşamada
 * çarka bağlı aynalar belli bir düzendedir. Son aşamanın son oku ilk
 * yerleştirilir; her yeni okun yolu, o düzende ve o ana kadar yerleştirilen
 * oklara karşı açık olmak zorundadır. Kayıtlı çözüm (aşama düzenleri ve ok
 * sırası) böylece her zaman geçerlidir. Bir oku kaldırmak başka bir okun
 * yolunu kapatmaz; oyuncu kilitlenmez, yalnızca çevirme hakkı tükenebilir.
 *
 * Aynı seviye numarası herkeste aynı tahtayı üretir.
 * Tarayıcıda window.Prizma, Node'da require() ile kullanılır.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Prizma = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DIRS = ['U', 'R', 'D', 'L'];
  const STEP = { U: [-1, 0], D: [1, 0], L: [0, -1], R: [0, 1] };
  const BOUNCE = {
    '/': { R: 'U', U: 'R', L: 'D', D: 'L' },
    '\\': { R: 'D', D: 'R', L: 'U', U: 'L' },
  };
  const ORIENT = ['/', '\\', '.'];
  const POWERS = ['bomb', 'ghost', 'portal'];

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashLevel(n, salt) {
    let h = Math.imul((n >>> 0) + 0x9e37 * (salt | 0), 2654435761) >>> 0;
    h ^= h >>> 16;
    h = Math.imul(h, 0x45d9f3b) >>> 0;
    h ^= h >>> 16;
    return h >>> 0;
  }

  /* Kenar renkleri: renk sayısına göre her kenarın renk numarası. */
  function sideColors(k) {
    if (k <= 1) return { U: 0, R: 0, D: 0, L: 0 };
    if (k === 2) return { U: 0, D: 0, L: 1, R: 1 };
    if (k === 3) return { U: 0, D: 1, L: 2, R: 2 };
    return { U: 0, R: 1, D: 2, L: 3 };
  }

  /* Seviye numarasına göre zorluk. Yeni bir öğe ilk kez çıktığında "intro" dolu gelir. */
  const INTROS = {
    1: 'mirror',
    4: 'reel2',
    6: 'stone',
    9: 'reel3',
    11: 'bomb',
    16: 'colors2',
    21: 'ghost',
    31: 'colors3',
    36: 'gates',
    41: 'big',
    51: 'colors4',
  };

  function params(n) {
    n = Math.max(1, n | 0);
    const colors = n <= 15 ? 1 : n <= 30 ? 2 : n <= 50 ? 3 : 4;
    const size = n <= 40 ? 6 : 7;
    const big = size === 7;
    return {
      n,
      size,
      colors,
      slots: n < 4 ? 1 : n < 9 ? 2 : 3,
      fixed: (n <= 2 ? 1 : n <= 10 ? 2 : 3) + (big ? 1 : 0),
      stones: n < 6 ? 0 : Math.min(1 + Math.floor((n - 6) / 8), big ? 5 : 4),
      bombTiles: n < 11 ? 0 : n < 41 ? 1 : 2,
      gates: n >= 36 ? 1 : 0,
      arrows: Math.min(5 + Math.floor(n / 5), big ? 15 : 12),
      phases: n <= 2 ? 1 : n <= 10 ? 2 : n <= 25 ? 3 : 4,
      powers: POWERS.filter((p) => (p === 'bomb' ? n >= 11 : p === 'ghost' ? n >= 21 : n >= 31)),
      intro: INTROS[n] || null,
    };
  }

  const key = (r, c) => r + ',' + c;

  /*
   * Bir okun yolunu izler.
   *   level : { size, sides, tiles, slots }
   *   state : { arrows: [kalan oklar], slotState: ['/', '\\', '.'], tiles?: canlı karo kopyası }
   *   opts  : { power: 'bomb' | 'ghost' | null, gen: true (üretici: bomba karesi duvar sayılır) }
   * Dönen: { ok, end: 'edge'|'arrow'|'stone'|'loop', side, dir, bounces, pts, events, len }
   *   pts    : [{ r, c, jump? }] hücre koordinatlarında kırılma noktaları (son nokta çıkış/çarpma noktası)
   *   events : [{ at, type: 'pick'|'breakStone'|'breakArrow', r, c, arrow? }] (at: yol uzunluğu, hücre birimi)
   */
  function trace(level, state, arrow, opts) {
    opts = opts || {};
    const tiles = state.tiles || level.tiles;
    const ghost = opts.power === 'ghost';
    let bomb = opts.power === 'bomb';
    const occ = new Map();
    for (const a of state.arrows) if (a !== arrow) occ.set(key(a.r, a.c), a);
    const gone = new Set();
    const pts = [{ r: arrow.r, c: arrow.c }];
    const events = [];
    const seen = new Set();
    let r = arrow.r, c = arrow.c, d = arrow.d, bounces = 0, len = 0, slotsTouched = 0;
    for (let guard = 0; guard < 400; guard++) {
      const [dr, dc] = STEP[d];
      const nr = r + dr, nc = c + dc;
      if (nr < 0 || nr >= level.size || nc < 0 || nc >= level.size) {
        pts.push({ r: r + dr * 0.5, c: c + dc * 0.5 });
        len += 0.5;
        return { ok: level.sides[d] === arrow.col, end: 'edge', side: d, dir: d, bounces, pts, events, len, bomb, slotsTouched };
      }
      const k = key(nr, nc);
      const tile = tiles[k];
      const hit = occ.get(k);
      if (hit && !gone.has(k)) {
        if (bomb) { gone.add(k); events.push({ at: len + 1, type: 'breakArrow', r: nr, c: nc, arrow: hit }); }
        else if (!ghost) {
          pts.push({ r: r + dr * 0.32, c: c + dc * 0.32 });
          return { ok: false, end: 'arrow', dir: d, bounces, pts, events, len: len + 0.32, bomb, hit, slotsTouched };
        }
      }
      if (tile && tile.t === 'stone' && !gone.has(k)) {
        if (bomb) { gone.add(k); events.push({ at: len + 1, type: 'breakStone', r: nr, c: nc }); }
        else if (!ghost) {
          pts.push({ r: r + dr * 0.32, c: c + dc * 0.32 });
          return { ok: false, end: 'stone', dir: d, bounces, pts, events, len: len + 0.32, bomb, slotsTouched };
        }
      }
      r = nr; c = nc; len += 1;
      const loopKey = k + d;
      if (seen.has(loopKey)) {
        pts.push({ r, c });
        return { ok: false, end: 'loop', dir: d, bounces, pts, events, len, bomb, slotsTouched };
      }
      seen.add(loopKey);
      if (!tile) continue;
      if (tile.t === 'bomb' && !ghost && !gone.has(k)) {
        if (opts.gen) {
          pts.push({ r: r - dr * 0.68, c: c - dc * 0.68 });
          return { ok: false, end: 'stone', dir: d, bounces, pts, events, len, bomb, slotsTouched };
        }
        gone.add(k);
        bomb = true;
        events.push({ at: len, type: 'pick', r, c });
        continue;
      }
      let m = null;
      if (tile.t === 'mirror') m = tile.m;
      else if (tile.t === 'slot') { slotsTouched++; m = state.slotState[tile.i]; if (m === '.') m = null; }
      if (m) { pts.push({ r, c }); d = BOUNCE[m][d]; bounces++; continue; }
      if (tile.t === 'gate') {
        const [tr, tc] = tile.to;
        pts.push({ r, c });
        pts.push({ r: tr, c: tc, jump: true });
        r = tr; c = tc;
        seen.add(key(r, c) + d);
      }
    }
    return { ok: false, end: 'loop', dir: d, bounces, pts, events, len, bomb, slotsTouched };
  }

  /* Bir atışın tahtaya etkisini uygular: ok(lar) çıkar, kırılan taşlar ve alınan bombalar silinir. */
  function apply(level, state, arrow, result) {
    const removed = new Set([arrow]);
    for (const e of result.events) {
      if (e.type === 'breakArrow') removed.add(e.arrow);
      if (e.type === 'breakStone' || e.type === 'pick') delete state.tiles[key(e.r, e.c)];
    }
    state.arrows = state.arrows.filter((a) => !removed.has(a));
    return removed;
  }

  function newState(level) {
    return {
      arrows: level.arrows.map((a) => ({ ...a })),
      slotState: level.slots.map(() => '.'),
      tiles: JSON.parse(JSON.stringify(level.tiles)),
    };
  }

  /* Seviye üretimi */
  function generate(n, seedSalt) {
    const P = params(n);
    const rnd = mulberry32(hashLevel(n, seedSalt || 0));
    const ri = (k) => Math.floor(rnd() * k);
    const sides = sideColors(P.colors);
    let best = null;

    for (let attempt = 0; attempt < 60; attempt++) {
      const S = P.size;
      const tiles = {};
      const free = (r, c) => !tiles[key(r, c)];
      const pickCell = (inner) => {
        for (let g = 0; g < 200; g++) {
          const lo = inner ? 1 : 0, span = inner ? S - 2 : S;
          const r = lo + ri(span), c = lo + ri(span);
          if (free(r, c)) return [r, c];
        }
        return null;
      };
      const slots = [];
      for (let i = 0; i < P.slots; i++) {
        const p = pickCell(true); if (!p) break;
        tiles[key(p[0], p[1])] = { t: 'slot', i };
        slots.push(key(p[0], p[1]));
      }
      for (let i = 0; i < P.fixed; i++) {
        const p = pickCell(true); if (!p) break;
        tiles[key(p[0], p[1])] = { t: 'mirror', m: rnd() < 0.5 ? '/' : '\\' };
      }
      for (let i = 0; i < P.gates; i++) {
        const a = pickCell(true); if (!a) break;
        tiles[key(a[0], a[1])] = { t: 'gate', to: null, id: i };
        let b = null;
        for (let g = 0; g < 100; g++) {
          const p = pickCell(true);
          if (p && Math.abs(p[0] - a[0]) + Math.abs(p[1] - a[1]) >= 3) { b = p; break; }
        }
        if (!b) { delete tiles[key(a[0], a[1])]; break; }
        tiles[key(a[0], a[1])].to = b;
        tiles[key(b[0], b[1])] = { t: 'gate', to: a, id: i };
      }
      for (let i = 0; i < P.stones; i++) {
        const p = pickCell(false); if (!p) break;
        tiles[key(p[0], p[1])] = { t: 'stone' };
      }
      for (let i = 0; i < P.bombTiles; i++) {
        const p = pickCell(true); if (!p) break;
        tiles[key(p[0], p[1])] = { t: 'bomb' };
      }

      // Aşama düzenleri: art arda iki aşama aynı olmasın, ilk aşama "hepsi boş" olmasın.
      const configs = [];
      for (let p = 0; p < P.phases; p++) {
        let cfg;
        for (let g = 0; g < 30; g++) {
          cfg = slots.map(() => ORIENT[ri(3)]);
          const prev = configs[p - 1];
          if (prev && cfg.join('') === prev.join('')) continue;
          if (p === 0 && cfg.every((x) => x === '.')) continue;
          break;
        }
        configs.push(cfg);
      }

      const level = { n, size: S, colors: P.colors, sides, tiles, slots };
      const perPhase = [];
      for (let p = 0; p < P.phases; p++) perPhase.push(Math.floor(P.arrows / P.phases) + (p < P.arrows % P.phases ? 1 : 0));

      const placed = []; // ters sırada
      const order = [];  // { id, phase }
      const colorCount = new Array(P.colors).fill(0);
      let id = 0, specificCount = 0;
      for (let p = P.phases - 1; p >= 0; p--) {
        const state = { arrows: placed, slotState: configs[p] };
        for (let k = 0; k < perPhase[p]; k++) {
          const cands = [];
          for (let r = 0; r < S; r++) for (let c = 0; c < S; c++) {
            if (tiles[key(r, c)] || placed.some((a) => a.r === r && a.c === c)) continue;
            for (const d of DIRS) {
              const probe = { r, c, d, col: -1 };
              const res = trace(level, state, probe, { gen: true });
              if (res.end !== 'edge') continue;
              const col = sides[res.side];
              // Bu ok, daha önce yerleştirilen (sonra atılacak) okların yolunu kesiyor mu?
              let blocks = 0;
              for (const a of placed) {
                const ar = trace(level, { arrows: placed.concat([{ r, c, d, col }]), slotState: configs[a.phase] }, a, { gen: true });
                if (ar.end === 'arrow') blocks++;
              }
              // Yalnızca kendi aşamasının düzeninde çıkabilen oklar çarkı önemli kılar.
              let elsewhere = 0;
              for (let q = 0; q < configs.length; q++) {
                if (q === p || configs[q].join('') === configs[p].join('')) continue;
                const other = trace(level, { arrows: placed, slotState: configs[q] }, probe, { gen: true });
                if (other.end === 'edge' && sides[other.side] === col) elsewhere++;
              }
              const tight = n <= 10 ? 1 : 3.5;
              let score = res.bounces * 3 + res.slotsTouched * 2 + Math.min(blocks, 2) * 2 + rnd() * 2.5;
              score += (configs.length > 1 ? (elsewhere === 0 ? tight : -elsewhere * tight * 0.6) : 0);
              if (res.bounces === 0) score -= 2;
              if (P.colors > 1) score -= colorCount[col] * 0.8;
              cands.push({ r, c, d, col, score, phase: p, specific: configs.length > 1 && elsewhere === 0 && res.slotsTouched > 0 });
            }
          }
          if (!cands.length) break;
          cands.sort((a, b) => b.score - a.score);
          // Zor seviyelerde okların en az üçte biri yalnızca kendi aşamasının çark düzeninde çıkabilsin.
          let pool = cands;
          if (n > 10 && specificCount < Math.ceil((placed.length + 1) * 0.4)) {
            const only = cands.filter((x) => x.specific);
            if (only.length) pool = only;
          }
          const pick = pool[Math.min(pool.length - 1, ri(3))];
          if (pick.specific) specificCount++;
          const arrow = { id: id++, r: pick.r, c: pick.c, d: pick.d, col: pick.col, phase: p };
          // Daha önce yerleştirilmiş okların yolunu bu ok kesmemeli mi? Kesebilir: o oklar sonra atılır.
          placed.push(arrow);
          colorCount[pick.col]++;
          order.push(arrow.id);
        }
      }

      const arrows = placed.map((a) => ({ id: a.id, r: a.r, c: a.c, d: a.d, col: a.col }));
      const phaseOf = Object.fromEntries(placed.map((a) => [a.id, a.phase]));
      const solution = [];
      for (let p = 0; p < P.phases; p++) {
        const ids = order.slice().reverse().filter((x) => phaseOf[x] === p);
        if (ids.length) solution.push({ config: configs[p], arrows: ids });
      }
      const out = {
        n, size: S, colors: P.colors, sides, tiles, slots,
        arrows,
        solution,
        spins: 2 + solution.length * 2,
        powers: P.powers,
        intro: P.intro,
      };
      const score = arrows.length + (verify(out) ? 100 : 0);
      if (!best || score > best.score) best = { score, level: out };
      if (arrows.length >= P.arrows && score >= 100) break;
    }
    return best.level;
  }

  /* Kayıtlı çözümü baştan oynatır; her atış doğru kenardan çıkmalıdır. */
  function verify(level) {
    const st = newState(level);
    for (const step of level.solution) {
      st.slotState = step.config.slice();
      for (const id of step.arrows) {
        const a = st.arrows.find((x) => x.id === id);
        if (!a) return false;
        const res = trace(level, st, a, { gen: true });
        if (!res.ok) return false;
        apply(level, st, a, res);
      }
    }
    return st.arrows.length === 0;
  }

  return { DIRS, STEP, BOUNCE, POWERS, params, sideColors, trace, apply, newState, generate, verify, mulberry32 };
});
