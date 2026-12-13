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
