'use strict';
/* Makes a small picture of the app's own screen by painting its parts again. The same file can be used in any app.
   It can only see this page. Anything marked data-private, and anything typed into a box, is left out.
   Snapshot.take(skip)  paints what's showing now. skip: a selector for menus and messages to leave out
   Snapshot.data(max)   gives back the last picture as text no longer than max, or '' if there isn't one */
const Snapshot = (() => {
  let last = null;
  const num = v => parseFloat(v) || 0, clear = c => !c || c === 'none' || c === 'transparent' || /, 0\)$/.test(c);
  function words(g, node, s) {
    const t = node.data, range = document.createRange(), lines = [];
    for (const m of t.matchAll(/\S+/g)) {
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length); const r = range.getBoundingClientRect(); if (!r.width) continue;
      const l = lines.at(-1); if (l && Math.abs(l.top - r.top) < 3) l.text += ' ' + m[0]; else lines.push({ text: m[0], left: r.left, top: r.top, height: r.height });
    }
    g.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; g.fillStyle = s.color; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    for (const l of lines) { const f = g.measureText(l.text); g.fillText(l.text, l.left, l.top + (l.height + f.fontBoundingBoxAscent - f.fontBoundingBoxDescent) / 2); }
  }
  function shape(g, el, k) { // the simple shapes used in icons
    const m = el.getScreenCTM?.(), s = getComputedStyle(el), a = n => num(el.getAttribute(n)); if (!m || s.display === 'none') return; let p = new Path2D();
    if (el.tagName === 'path') p = new Path2D(el.getAttribute('d')); else if (el.tagName === 'rect') p.roundRect(a('x'), a('y'), a('width'), a('height'), a('rx')); else if (el.tagName === 'circle') p.arc(a('cx'), a('cy'), a('r'), 0, 7); else if (el.tagName === 'ellipse') p.ellipse(a('cx'), a('cy'), a('rx'), a('ry'), 0, 0, 7); else return;
    g.save(); g.setTransform(m.a * k, m.b * k, m.c * k, m.d * k, m.e * k, m.f * k);
    if (!clear(s.fill)) { g.fillStyle = s.fill; g.fill(p); } if (!clear(s.stroke)) { g.strokeStyle = s.stroke; g.lineWidth = num(s.strokeWidth); g.lineCap = s.strokeLinecap; g.lineJoin = s.strokeLinejoin; g.stroke(p); } g.restore();
  }
  function paint(g, el, skip, k) {
    if (skip && el.matches(skip) || /^(SCRIPT|STYLE|INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
    const s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') return;
    const r = el.getBoundingClientRect(), box = new Path2D(), b = num(s.borderTopWidth), round = Math.min(num(s.borderTopLeftRadius) * (/%$/.test(s.borderTopLeftRadius) ? r.width / 100 : 1), r.width / 2, r.height / 2);
    g.save(); g.globalAlpha *= num(s.opacity); if (s.filter && s.filter !== 'none') g.filter = s.filter; box.roundRect(r.left, r.top, r.width, r.height, round);
    if (!clear(s.backgroundColor)) { g.fillStyle = s.backgroundColor; g.fill(box); }
    if (el.matches('[data-private]')) { g.fillStyle = '#888'; g.fill(box); g.restore(); return; }
    if (s.overflow !== 'visible' || /^(CANVAS|IMG)$/.test(el.tagName)) g.clip(box);
    if (el.tagName === 'CANVAS' && el.width && el.height || el.tagName === 'IMG' && el.naturalWidth) g.drawImage(el, r.left, r.top, r.width, r.height);
    if (el.tagName === 'svg') el.querySelectorAll('*').forEach(x => shape(g, x, k));
    else for (const n of [...el.childNodes].filter(n => n.nodeType !== 1 || !n.matches('dialog')).sort((a, c) => layer(a) - layer(c))) if (n.nodeType === 1) paint(g, n, skip, k); else if (n.nodeType === 3 && n.data.trim()) words(g, n, s);
    if (b && s.borderTopStyle !== 'none' && !clear(s.borderTopColor)) { g.setLineDash(s.borderTopStyle === 'dashed' ? [b * 2, b * 2] : []); g.strokeStyle = s.borderTopColor; g.lineWidth = b; const p = new Path2D(); p.roundRect(r.left + b / 2, r.top + b / 2, r.width - b, r.height - b, Math.max(0, round - b / 2)); g.stroke(p); }
    g.restore();
  }
  const layer = n => n.nodeType === 1 ? num(getComputedStyle(n).zIndex) : 0;
  const sized = (from, k) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(from.width * k)); c.height = Math.max(1, Math.round(from.height * k)); return c; };
  return {
    take(skip = '') {
      try { const w = innerWidth, h = innerHeight, k = Math.min(1, Math.sqrt(3e5 / (w * h))), c = sized({ width: w, height: h }, k), g = c.getContext('2d'); g.scale(k, k); paint(g, document.body, skip, k); last = c; return true; }
      catch { last = null; return false; } // no picture is better than an error in the middle of a game
    },
    has: () => !!last,
    data(max = 45000) {
      if (!last) return '';
      try { for (const k of [1, .8, .6, .4]) { const c = sized(last, k), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(last, 0, 0, c.width, c.height); for (const q of [.75, .6, .45]) { const t = c.toDataURL('image/jpeg', q); if (t.startsWith('data:image/jpeg') && t.length <= max) return t; } } } catch { /* no picture */ }
      return '';
    }
  };
})();
