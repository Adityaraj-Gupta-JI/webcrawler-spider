/* TextIndex — non-destructive word map (TreeWalker + Range). Page-space rects, no DOM mutation. */
(function (g) {
  'use strict';
  class TextIndex {
    constructor() { this.words = []; this.n = 0; }
    scan(top, bot) {
      const sx = scrollX, sy = scrollY, W = this.words, cache = new Map(), fonts = new Map();
      const range = document.createRange();
      const bad = (el) => {
        if (!el || el === document.body) return false;
        let r = cache.get(el);
        if (r !== undefined) return r;
        const cs = getComputedStyle(el);
        r = /^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA|SVG|CANVAS|SELECT)$/i.test(el.tagName) ||
          el.hasAttribute('data-crawler-ignore') || cs.position === 'fixed' || cs.position === 'sticky' ||
          cs.visibility === 'hidden' || cs.display === 'none' || bad(el.parentElement);
        cache.set(el, r);
        return r;
      };
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n = 0, id = 0, node;
      while ((node = walker.nextNode()) && n < 8000) {
        const el = node.parentElement;
        if (!el || !node.data.trim() || bad(el)) continue;
        const pr = el.getBoundingClientRect();
        if (!pr.width || pr.bottom + sy < top || pr.top + sy > bot) continue;
        let f = fonts.get(el);
        if (!f) {
          const cs = getComputedStyle(el);
          f = { font: `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, tt: cs.textTransform, ls: cs.letterSpacing };
          fonts.set(el, f);
        }
        id++;
        const re = /\S+/g; let m;
        while ((m = re.exec(node.data)) && n < 8000) {
          if (!/[\p{L}\p{N}]{3}/u.test(m[0])) continue;
          range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
          const r = range.getBoundingClientRect();
          if (r.width < 8 || r.height < 6 || r.bottom + sy < top || r.top + sy > bot) continue;
          const w = W[n] || (W[n] = {});
          w.x = r.left + sx; w.y = r.top + sy; w.w = r.width; w.h = r.height; w.id = id;
          w.text = f.tt === 'uppercase' ? m[0].toUpperCase() : f.tt === 'lowercase' ? m[0].toLowerCase() : m[0];
          w.font = f.font; w.ls = f.ls; n++;
        }
      }
      this.n = n;
    }
    /* Build a 1–3 word phrase on one line starting at word i. */
    phrase(i, out, maxW) {
      const W = this.words, a = W[i]; let e = a, k = i;
      const cnt = 1 + ((Math.random() * 3) | 0);
      let text = a.text;
      while (k - i + 1 < cnt && W[k + 1] && W[k + 1].id === a.id && Math.abs(W[k + 1].y - a.y) < 3 &&
        W[k + 1].x + W[k + 1].w - a.x <= maxW) { k++; e = W[k]; text += ' ' + e.text; }
      out.x = a.x; out.y = a.y; out.w = e.x + e.w - a.x; out.h = a.h;
      out.text = text; out.font = a.font; out.ls = a.ls;
    }
  }
  g.TextIndex = TextIndex;
})(window);
/* WebCrawler — procedural 2-bone IK spider that reads your page. Zero dependencies.
   const c = new WebCrawler({accent:'cyan'}); c.start(); c.pause(); c.setConfig({speed:1.5}); c.destroy(); */
(function (g) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, rnd = Math.random, cl = (v, a, b) => (v < a ? a : v > b ? b : v);
  const THEMES = { cyan: '#00f0ff', emerald: '#2dffa8', amber: '#ffb627' };
  const LAY = [[10, 7, 54, 34], [4, 7, 26, 52], [-4, 7, -12, 52], [-11, 7, -50, 42]]; // hipF,hipL,restF,restL
  const FEM = 32, TIB = 40, REACH = FEM + TIB - 0.5;
  const CEPH = [14, 0, 7, -8, -7, -9, -12, 0, -7, 9, 7, 8];
  const ABD = [0, 0, -8, -10, -26, -14, -40, -6, -44, 0, -40, 6, -26, 14, -8, 10];
  const poly = (c, a) => { c.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]); c.closePath(); };
  const ang = (a, b) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; else if (d < -PI) d += TAU; return d; };

  class WebCrawler {
    constructor(o) {
      this.o = Object.assign({ mode: 'autonomous', speed: 1, accent: 'cyan', scan: 1, trail: 60,
        inset: { top: 90, bottom: 30 }, respectReducedMotion: true }, o);
      this.idx = new g.TextIndex();
      this.host = document.createElement('div');
      this.host.setAttribute('data-crawler-ignore', '');
      this.host.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999';
      const sh = this.host.attachShadow({ mode: 'open' });
      this.cv = document.createElement('canvas');
      this.cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
      sh.appendChild(this.cv); document.body.appendChild(this.host);
      this.ctx = this.cv.getContext('2d');
      this.legs = [];
      for (let i = 0; i < 8; i++) {
        const p = i >> 1, L = LAY[p];
        this.legs.push({ sd: i & 1 ? 1 : -1, g: (p + (i & 1)) % 2, hf: L[0], hl: L[1], rf: L[2], rl: L[3],
          fx: 0, fy: 0, sx: 0, sy: 0, t: 0, step: false, lift: 0, pin: false, px: 0, py: 0, hx: 0, hy: 0, rx: 0, ry: 0, kx: 0, ky: 0 });
      }
      this.x = innerWidth * 0.3; this.y = scrollY + innerHeight * 0.45; this.h = 0; this.v = 0; this.ab = 0;
      this.tuck = 1; this.tuckT = 1; this.time = 0; this.state = 'WALK'; this.gx = this.x; this.gy = this.y;
      this.tg = null; this.tgo = { x: 0, y: 0, w: 0, h: 0, text: '', font: '', ls: '', asc: 0 };
      this.ba = 0; this.bx = 0; this.by = 0; this.bw = 0; this.bh = 0; this.timer = 0; this.dir = 1; this.lastI = -1;
      this.ax = 0; this.ay = 0; this.tcap = this.o.trail; this.trail = new Float32Array(this.tcap * 2);
      this.tn = 0; this.th = 0; this.ltx = 0; this.lty = 0; this.mx = new Float32Array(2); this.cor = new Float32Array(8);
      this.ptx = this.x; this.pty = this.y; this.run = false; this.raf = 0; this.last = 0; this.dpr = 1;
      this.rm = matchMedia('(prefers-reduced-motion: reduce)');
      this._tick = this._tick.bind(this);
      this._onScroll = () => { clearTimeout(this._st); this._st = setTimeout(() => this._rescan(), 150); };
      this._onResize = () => { this._resize(); this._rescan(); };
      this._onPtr = (e) => { this.ptx = e.pageX; this.pty = e.pageY; };
      addEventListener('scroll', this._onScroll, { passive: true });
      addEventListener('resize', this._onResize);
      addEventListener('pointermove', this._onPtr, { passive: true });
      this.ro = new ResizeObserver(() => this._rescan()); this.ro.observe(document.body);
      this._resize(); this._kin(); this._snap(); this._rescan(true);
    }
    /* ---------- public API ---------- */
    start(opt) {
      if (this.run) return this;
      if (this.o.respectReducedMotion && this.rm.matches && !(opt && opt.force)) { this._draw(); return this; }
      this.run = true; this.last = performance.now(); this.raf = requestAnimationFrame(this._tick); return this;
    }
    pause() { this.run = false; cancelAnimationFrame(this.raf); return this; }
    setConfig(c) { Object.assign(this.o, c); return this; }
    destroy() {
      this.pause(); clearTimeout(this._st); this.ro.disconnect();
      removeEventListener('scroll', this._onScroll); removeEventListener('resize', this._onResize);
      removeEventListener('pointermove', this._onPtr); this.host.remove();
    }
    /* ---------- internals ---------- */
    _resize() {
      const d = this.dpr = Math.min(devicePixelRatio || 1, 3);
      this.cv.width = (innerWidth * d) | 0; this.cv.height = (innerHeight * d) | 0;
    }
    _rescan(now) {
      const run = () => { const sy = scrollY, vh = innerHeight; this.idx.scan(sy - vh * 1.5, sy + vh * 2.5); };
      if (now) { (document.fonts ? document.fonts.ready : Promise.resolve()).then(run); return; }
      clearTimeout(this._rt); this._rt = setTimeout(run, 60);
    }
    _kin() { // hips + rest positions in page space
      const c = Math.cos(this.h), s = Math.sin(this.h), k = this.tuck, vx = c * this.v, vy = s * this.v;
      for (let i = 0; i < 8; i++) {
        const l = this.legs[i];
        l.hx = this.x + c * l.hf - s * l.hl * l.sd; l.hy = this.y + s * l.hf + c * l.hl * l.sd;
        const rf = l.rf * k, rl = l.rl * k * l.sd;
        l.rx = this.x + c * rf - s * rl + vx * 0.12; l.ry = this.y + s * rf + c * rl + vy * 0.12;
      }
    }
    _snap() { for (let i = 0; i < 8; i++) { const l = this.legs[i]; l.fx = l.rx; l.fy = l.ry; l.step = false; l.pin = false; l.lift = 0; } this.tn = 0; }
    _unpin() { for (let i = 0; i < 8; i++) this.legs[i].pin = false; }
    _tick(now) {
      if (!this.run) return;
      const dt = Math.min(0.05, (now - this.last) / 1000 || 0.016); this.last = now; this.time += dt;
      this._update(dt); this._draw(); this.raf = requestAnimationFrame(this._tick);
    }
    _move(gx, gy, vmax, dt) {
      const dx = gx - this.x, dy = gy - this.y, d = Math.hypot(dx, dy);
      const want = d > 3 ? Math.atan2(dy, dx) : this.h, df = ang(this.h, want);
      this.h += cl(df, -6 * dt, 6 * dt);
      const tv = vmax * cl(d / 70, 0, 1) * Math.max(0.1, Math.cos(df));
      this.v += cl(tv - this.v, -700 * dt, 450 * dt);
      this.x += Math.cos(this.h) * this.v * dt; this.y += Math.sin(this.h) * this.v * dt;
      return d;
    }
    _recover(st) {
      const sy = scrollY, vh = innerHeight;
      this._unpin(); this.tg = null; this.ba = 0; this.state = st; this.x = cl(this.x, 40, document.documentElement.clientWidth - 40);
      if (st === 'RAPPEL') { this.y = sy - 70; this.h = PI / 2; this.ay = sy - 700; this.ax = this.x; this.gy = sy + vh * 0.3; this.tuckT = 0.6; }
      else { this.y = sy + vh + 70; this.h = -PI / 2; this.gy = sy + vh * 0.72; this.gx = this.x; }
      this.v = 0; this._kin(); this._snap();
    }
    _pick() {
      const I = this.idx, sy = scrollY, vh = innerHeight, ins = this.o.inset, n = I.n;
      if (this.y > document.documentElement.scrollHeight - 260) this.dir = -1; else if (this.y < 200) this.dir = 1;
      let best = -1, bs = -1e9;
      for (let k = 0; k < 28 && n; k++) {
        const i = (rnd() * n) | 0, w = I.words[i], cy = w.y + w.h / 2;
        if (cy < sy + ins.top || cy > sy + vh - ins.bottom) continue;
        const d = Math.hypot(w.x + w.w / 2 - this.x, cy - this.y);
        if (d < 70) continue;
        let sc = -Math.abs(d - 260) * 0.4 + rnd() * 70 + ((cy - this.y) * this.dir > 0 ? 60 : 0);
        if (Math.abs(i - this.lastI) < 4) sc -= 200;
        if (sc > bs) { bs = sc; best = i; }
      }
      this.ba = 0;
      if (best < 0) {
        this.tg = null; this.gx = 60 + rnd() * (innerWidth - 120); this.gy = sy + ins.top + rnd() * (vh - ins.top - ins.bottom); return;
      }
      this.lastI = best; const t = this.tg = this.tgo; I.phrase(best, t, 150);
      const c = this.ctx; c.font = t.font; if ('letterSpacing' in c) c.letterSpacing = t.ls === 'normal' ? '0px' : t.ls;
      const m = c.measureText('M'); t.asc = m.fontBoundingBoxAscent || t.h * 0.8;
      const cx = t.x + t.w / 2, cy = t.y + t.h / 2; let ux = this.x - cx, uy = this.y - cy; const L = Math.hypot(ux, uy) || 1; ux /= L; uy /= L;
      const e = Math.min(t.w / 2 / (Math.abs(ux) + 1e-6), t.h / 2 / (Math.abs(uy) + 1e-6));
      this.gx = cx + ux * (e + 36); this.gy = cy + uy * (e + 36);
    }
    _grip() { // snap front tarsi onto the nearest box corners / near edge
      const t = this.tg, C = this.cor, L = this.legs;
      C[0] = t.x; C[1] = t.y; C[2] = t.x + t.w; C[3] = t.y; C[4] = t.x + t.w; C[5] = t.y + t.h; C[6] = t.x; C[7] = t.y + t.h;
      let a = -1, b = -1, da = 1e9, db = 1e9;
      for (let i = 0; i < 4; i++) {
        const d = Math.hypot(C[i * 2] - this.x, C[i * 2 + 1] - this.y);
        if (d < da) { db = da; b = a; da = d; a = i; } else if (d < db) { db = d; b = i; }
      }
      const fx = t.x + t.w / 2 - this.x, fy = t.y + t.h / 2 - this.y, fl = Math.hypot(fx, fy) || 1;
      const lat = (i) => (-fy * (C[i * 2] - this.x) + fx * (C[i * 2 + 1] - this.y)) / fl;
      const lc = lat(a) < lat(b) ? a : b, rc = lc === a ? b : a;
      const pin = (l, x, y) => {
        const d = Math.hypot(x - l.hx, y - l.hy), k = d > REACH * 0.95 ? (REACH * 0.95) / d : 1;
        l.px = l.hx + (x - l.hx) * k; l.py = l.hy + (y - l.hy) * k; l.pin = true;
      };
      const lx = C[lc * 2], ly = C[lc * 2 + 1], rx = C[rc * 2], ry = C[rc * 2 + 1];
      pin(L[0], lx, ly); pin(L[1], rx, ry);
      pin(L[2], lx + (rx - lx) * 0.3, ly + (ry - ly) * 0.3); pin(L[3], lx + (rx - lx) * 0.7, ly + (ry - ly) * 0.7);
    }
    _update(dt) {
      const o = this.o, sp = o.speed, sy = scrollY, vh = innerHeight; dt *= 1;
      if (this.state !== 'RAPPEL' && this.state !== 'SCURRY') {
        if (this.y < sy - 120) this._recover('RAPPEL'); else if (this.y > sy + vh + 120) this._recover('SCURRY');
      }
      this.tuck += (this.tuckT - this.tuck) * Math.min(1, dt * 5);
      const st = this.state;
      if (st === 'WALK') {
        if (o.mode === 'cursor-steer') { this.tg = null; this.gx = this.ptx; this.gy = this.pty; }
        else if (!this.tg && Math.hypot(this.gx - this.x, this.gy - this.y) < 8) this._pick();
        const d = this._move(this.gx, this.gy, 95 * sp, dt);
        if (d < 7 && o.mode !== 'cursor-steer') {
          if (this.tg) { this.state = 'READ'; this.timer = (0.9 + rnd() * 0.9) / Math.max(0.5, sp); this.bx = this.x; this.by = this.y; this.bw = 0; this.bh = 0; this._grip(); }
          else this._pick();
        }
      } else if (st === 'READ') {
        this.v *= Math.max(0, 1 - dt * 10); const t = this.tg;
        this.h += ang(this.h, Math.atan2(t.y + t.h / 2 - this.y, t.x + t.w / 2 - this.x)) * Math.min(1, dt * 8);
        this.x += Math.cos(this.h) * this.v * dt; this.y += Math.sin(this.h) * this.v * dt;
        if ((this.timer -= dt) <= 0) { this._unpin(); this.state = 'WALK'; this.tg = null; this.gx = this.x; this.gy = this.y; this.fade = true; this._pick(); this.ba = 0.001; }
      } else if (st === 'RAPPEL') {
        this.h = PI / 2; this.x += Math.sin(this.time * 2) * 10 * dt;
        const rem = this.gy - this.y; this.v = Math.min(this.v + 900 * dt, 650 * sp, Math.max(40, rem * 5));
        this.y += this.v * dt; if (rem < 4) { this.state = 'WALK'; this.tuckT = 1; this._pick(); }
      } else if (st === 'SCURRY') {
        const d = this._move(this.gx, this.gy, 330 * sp, dt); if (d < 12) { this.state = 'WALK'; this._pick(); }
      }
      if (st !== 'READ') this.ba = Math.max(0, this.ba - dt * 4); else this.ba = Math.min(1, this.ba + dt * 5);
      this.bx += (this.tgo.x - 4 - this.bx) * Math.min(1, dt * 14); this.by += (this.tgo.y - 3 - this.by) * Math.min(1, dt * 14);
      this.bw += (this.tgo.w + 8 - this.bw) * Math.min(1, dt * 14); this.bh += (this.tgo.h + 6 - this.bh) * Math.min(1, dt * 14);
      this.ab += ang(this.ab, this.h) * Math.min(1, dt * 5) + Math.sin(this.time * 5) * 0.5 * dt * Math.min(1, this.v / 80);
      this._kin(); this._gait(dt, st === 'SCURRY' ? 2.4 : sp);
      const ab = this.ab, abx = this.x - Math.cos(ab) * 56, aby = this.y - Math.sin(ab) * 56;
      if (Math.hypot(abx - this.ltx, aby - this.lty) > 6) {
        this.trail[this.th * 2] = abx; this.trail[this.th * 2 + 1] = aby; this.th = (this.th + 1) % this.tcap;
        if (this.tn < this.tcap) this.tn++; this.ltx = abx; this.lty = aby;
      }
    }
    _gait(dt, mul) {
      const L = this.legs, M = this.mx; M[0] = M[1] = 0; let sg = -1;
      const begin = (l) => { l.step = true; l.t = 0; l.sx = l.fx; l.sy = l.fy; };
      if (this.state === 'RAPPEL') {
        for (let i = 0; i < 8; i++) { const l = L[i]; l.fx = l.rx + Math.sin(this.time * 9 + i) * 5; l.fy = l.ry + Math.cos(this.time * 8 + i) * 5; l.step = false; l.lift = 0.5; }
        return;
      }
      for (let i = 0; i < 8; i++) {
        const l = L[i];
        if (l.pin && Math.hypot(l.hx - l.px, l.hy - l.py) > REACH * 1.08) l.pin = false;
        if (l.pin && !l.step && Math.hypot(l.fx - l.px, l.fy - l.py) > 1.5) begin(l);
        if (!l.pin && !l.step && Math.hypot(l.fx - l.hx, l.fy - l.hy) > REACH) begin(l);
        if (l.step) { if (!l.pin) sg = l.g; }
        else if (!l.pin) { const d = Math.hypot(l.fx - l.rx, l.fy - l.ry); if (d > M[l.g]) M[l.g] = d; }
      }
      if (sg < 0 && Math.max(M[0], M[1]) > 22) {
        const g2 = M[1] > M[0] ? 1 : 0; for (let i = 0; i < 8; i++) if (L[i].g === g2 && !L[i].pin && !L[i].step) begin(L[i]);
      }
      for (let i = 0; i < 8; i++) {
        const l = L[i]; if (!l.step) continue;
        l.t += (dt * mul) / 0.17;
        const tx = l.pin ? l.px : l.rx + Math.cos(this.h) * this.v * 0.1, ty = l.pin ? l.py : l.ry + Math.sin(this.h) * this.v * 0.1;
        if (l.t >= 1) { l.fx = tx; l.fy = ty; l.step = false; l.lift = 0; }
        else { const u = l.t * l.t * (3 - 2 * l.t); l.fx = l.sx + (tx - l.sx) * u; l.fy = l.sy + (ty - l.sy) * u; l.lift = Math.sin(PI * l.t); }
      }
    }
    _draw() {
      const c = this.ctx, col = THEMES[this.o.accent] || THEMES.cyan, t = this.time, k = this.o.scan;
      c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight);
      c.translate(-scrollX, -scrollY); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = col; c.fillStyle = col;
      const ab = this.ab, abx = this.x - Math.cos(ab) * 56, aby = this.y - Math.sin(ab) * 56;
      // silk dragline
      const N = this.tn, cap = this.tcap, T = this.trail;
      for (let b = 0; b < 5; b++) {
        const j0 = (N * b / 5) | 0, j1 = (N * (b + 1) / 5) | 0; if (j1 <= j0) continue;
        c.beginPath();
        for (let j = j0; j <= j1 && j < N; j++) { const q = ((this.th - N + j + cap) % cap) * 2; j === j0 ? c.moveTo(T[q], T[q + 1]) : c.lineTo(T[q], T[q + 1]); }
        if (b === 4) c.lineTo(abx, aby);
        c.globalAlpha = 0.05 + b * 0.07; c.lineWidth = 1; c.stroke();
      }
      if (this.state === 'RAPPEL') { c.globalAlpha = 0.55; c.beginPath(); c.moveTo(this.ax, this.ay); c.lineTo(abx, aby); c.stroke(); }
      // scan box + re-rendered word (letters stay legible)
      const tg = this.tgo;
      if (this.ba > 0.01 && tg.text) {
        const a = this.ba, p = (Math.sin(t * 7) + 1) / 2;
        c.globalAlpha = 0.92 * a; c.fillStyle = '#07090e'; c.fillRect(tg.x - 1, tg.y, tg.w + 2, tg.h);
        c.globalAlpha = a; c.fillStyle = col; c.font = tg.font; if ('letterSpacing' in c) c.letterSpacing = tg.ls === 'normal' ? '0px' : tg.ls;
        c.textBaseline = 'alphabetic'; c.fillText(tg.text, tg.x, tg.y + tg.asc);
        const x = this.bx, y = this.by, w = this.bw, h = this.bh;
        c.globalAlpha = 0.09 * k * a; c.fillRect(x, y, w, h);
        c.lineWidth = 1; c.globalAlpha = 0.55 * k * a; c.strokeRect(x + 0.5, y + 0.5, w, h);
        c.globalAlpha = 0.28 * k * a * (1 - p); c.strokeRect(x - p * 3, y - p * 3, w + p * 6, h + p * 6);
        c.globalAlpha = 0.5 * k * a; const sx = x + ((t * 0.9) % 1) * w; c.beginPath(); c.moveTo(sx, y); c.lineTo(sx, y + h); c.stroke();
        c.globalAlpha = a; c.lineWidth = 2; c.beginPath(); const q = 7;
        c.moveTo(x, y + q); c.lineTo(x, y); c.lineTo(x + q, y); c.moveTo(x + w - q, y); c.lineTo(x + w, y); c.lineTo(x + w, y + q);
        c.moveTo(x + w, y + h - q); c.lineTo(x + w, y + h); c.lineTo(x + w - q, y + h); c.moveTo(x + q, y + h); c.lineTo(x, y + h); c.lineTo(x, y + h - q); c.stroke();
        if (this.state === 'READ') { c.globalAlpha = 0.3 * k; c.lineWidth = 1; c.beginPath(); c.moveTo(this.x, this.y); c.lineTo(x + w / 2, y + h / 2); c.stroke(); }
      }
      // legs (analytic 2-bone IK)
      const ch = Math.cos(this.h), sh = Math.sin(this.h);
      c.shadowColor = col; c.lineWidth = 1.5;
      for (let i = 0; i < 8; i++) {
        const l = this.legs[i]; let dx = l.fx - l.hx, dy = l.fy - l.hy, d = Math.hypot(dx, dy) || 1;
        if (d > REACH) { dx *= REACH / d; dy *= REACH / d; d = REACH; }
        const ux = dx / d, uy = dy / d, ca = cl((FEM * FEM + d * d - TIB * TIB) / (2 * FEM * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
        let kx = ux * ca - uy * sa, ky = ux * sa + uy * ca;
        const ox = -sh * l.sd, oy = ch * l.sd;
        if (kx * ox + ky * oy < 0) { kx = ux * ca + uy * sa; ky = -ux * sa + uy * ca; }
        const Kx = l.hx + kx * FEM + ox * l.lift * 10, Ky = l.hy + ky * FEM + oy * l.lift * 10, Fx = l.hx + dx, Fy = l.hy + dy;
        c.globalAlpha = 0.85; c.shadowBlur = 0; c.beginPath(); c.moveTo(l.hx, l.hy); c.lineTo(Kx, Ky); c.lineTo(Fx, Fy); c.stroke();
        c.shadowBlur = 8; c.globalAlpha = 1;
        c.beginPath(); c.arc(Kx, Ky, 2.6, 0, TAU); c.fillStyle = '#07090e'; c.fill(); c.stroke();
        c.beginPath(); c.arc(Fx, Fy, 1.8 + l.lift * 1.2 + (l.pin ? 1.2 : 0), 0, TAU); c.fillStyle = col; c.fill();
      }
      // abdomen
      c.shadowBlur = 0; c.save(); c.translate(this.x - Math.cos(ab) * 12, this.y - Math.sin(ab) * 12); c.rotate(ab);
      c.beginPath(); poly(c, ABD); c.globalAlpha = 0.9; c.fillStyle = '#080c14'; c.fill(); c.globalAlpha = 0.9; c.lineWidth = 1.2; c.stroke();
      c.globalAlpha = 0.45; c.lineWidth = 1; c.beginPath();
      c.moveTo(-10, -9); c.lineTo(-24, 0); c.lineTo(-10, 9); c.moveTo(-24, -12); c.lineTo(-37, 0); c.lineTo(-24, 12); c.stroke();
      c.shadowBlur = 10; c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 3); c.fillStyle = col; c.beginPath(); c.arc(-26, 0, 2.4, 0, TAU); c.fill(); c.restore();
      // cephalothorax + optics
      c.save(); c.translate(this.x, this.y); c.rotate(this.h); c.shadowBlur = 0;
      c.beginPath(); poly(c, CEPH); c.globalAlpha = 0.92; c.fillStyle = '#0a1019'; c.fill(); c.globalAlpha = 1; c.lineWidth = 1.4; c.stroke();
      const pu = (this.state === 'READ' ? 1.4 : 0.8) + Math.sin(t * 6) * 0.4; c.shadowBlur = 10; c.fillStyle = col;
      c.beginPath(); c.arc(9, -3.5, pu, 0, TAU); c.arc(9, 3.5, pu, 0, TAU); c.fill();
      c.shadowBlur = 0; c.globalAlpha = 0.5; c.lineWidth = 1; const sa2 = t * 2.2;
      c.beginPath(); c.arc(0, 0, 17, sa2, sa2 + 1.1); c.stroke(); c.beginPath(); c.arc(0, 0, 17, sa2 + PI, sa2 + PI + 1.1); c.stroke();
      c.restore(); c.globalAlpha = 1;
    }
  }
  g.WebCrawler = WebCrawler;
})(window);
