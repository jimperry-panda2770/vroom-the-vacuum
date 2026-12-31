'use strict';
/* Makes a small picture of the app's own screen by painting its parts again. The same file can be used in any app.
   It can only see this page. Every word, photo, drawing and QR code is covered, except inside a part marked data-safe.
   Mark only what never changes from person to person, such as button names and headings the app wrote itself.
   Anything marked data-private is covered even inside a safe part, and boxes people type in are always drawn empty.
   An app that shows nothing private can set APP.pictures = 'open', and then only data-private is covered.
   Snapshot.take(skip)  paints what's showing now, with any open pop-ups. skip: a selector for menus and messages to leave out
   Snapshot.data(max)   gives back the last picture as text no longer than max, or '' if there isn't one */
const Snapshot = (() => {
  let last = null;
  const num = v => parseFloat(v) || 0, clear = c => !c || c === 'none' || c === 'transparent' || /^rgba.*, 0\)$/.test(c);
  const covered = () => self.APP?.pictures !== 'open'; // an app that forgets the setting is covered
  function words(g, node, s, safe) {
    const t = node.data, range = document.createRange(), lines = [];
    for (const m of t.matchAll(/\S+/g)) {
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length); const r = range.getBoundingClientRect(); if (!r.width) continue;
      const l = lines.at(-1); if (l && Math.abs(l.top - r.top) < 3) { l.text += ' ' + m[0]; l.right = r.right; } else lines.push({ text: m[0], right: r.right, left: r.left, top: r.top, height: r.height });
    }
    if (!safe) { g.save(); g.globalAlpha *= .35; g.fillStyle = s.color; for (const l of lines) { g.fillRect(l.left, l.top + l.height * .2, Math.max(l.right - l.left, 4), l.height * .6); } g.restore(); return; }
    g.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; g.fillStyle = s.color; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    for (const l of lines) { const f = g.measureText(l.text); g.fillText(l.text, l.left, l.top + (l.height + f.fontBoundingBoxAscent - f.fontBoundingBoxDescent) / 2); }
  }
  const outline = el => { // the simple shapes used in icons and game pieces
    const a = n => num(el.getAttribute(n)); let p = new Path2D();
    if (el.tagName === 'path') p = new Path2D(el.getAttribute('d')); else if (el.tagName === 'rect') p.roundRect(a('x'), a('y'), a('width'), a('height'), a('rx')); else if (el.tagName === 'circle') p.arc(a('cx'), a('cy'), a('r'), 0, 7); else if (el.tagName === 'ellipse') p.ellipse(a('cx'), a('cy'), a('rx'), a('ry'), 0, 0, 7); else return null;
    return p;
  };
  function shape(g, el, k) {
    const m = el.getScreenCTM?.(), s = getComputedStyle(el), p = outline(el); if (!m || !p || s.display === 'none' || el.closest('defs, clipPath, mask')) return;
    const place = at => g.setTransform(at.a * k, at.b * k, at.c * k, at.d * k, at.e * k, at.f * k);
    g.save();
    for (let up = el; up && up.tagName !== 'svg'; up = up.parentElement) { // cut to the same outline, and as see-through, as on the page
      g.globalAlpha *= num(getComputedStyle(up).opacity); const cut = /^url\(#(.+)\)$/.exec(up.getAttribute('clip-path') || '');
      if (cut) { const all = new Path2D(); for (const c of document.getElementById(cut[1])?.children || []) { const o = outline(c); if (o) all.addPath(o); } place(up.getScreenCTM()); g.clip(all); }
    }
    place(m);
    if (!clear(s.fill)) { g.fillStyle = s.fill; g.fill(p, s.fillRule); } if (!clear(s.stroke)) { g.strokeStyle = s.stroke; g.lineWidth = num(s.strokeWidth); g.lineCap = s.strokeLinecap; g.lineJoin = s.strokeLinejoin; g.stroke(p); } g.restore();
  }
  function paint(g, el, skip, k, safe) {
    if (skip && el.matches(skip) || /^(SCRIPT|STYLE)$/.test(el.tagName) || el.checkVisibility?.() === false && getComputedStyle(el).display !== 'contents') return;
    safe ||= el.matches('[data-safe]');
    const s = getComputedStyle(el); if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') return;
    const r = el.getBoundingClientRect(), box = new Path2D(), b = num(s.borderTopWidth), round = Math.min(num(s.borderTopLeftRadius) * (/%$/.test(s.borderTopLeftRadius) ? r.width / 100 : 1), r.width / 2, r.height / 2);
    g.save(); g.globalAlpha *= num(s.opacity); if (s.filter && s.filter !== 'none') g.filter = s.filter; box.roundRect(r.left, r.top, r.width, r.height, round);
    if (!clear(s.backgroundColor)) { g.fillStyle = s.backgroundColor; g.fill(box); }
    if (el.isContentEditable || el.matches('[data-private]') || !safe && /^(CANVAS|IMG|VIDEO|OBJECT|svg)$/.test(el.tagName)) { g.fillStyle = '#888'; g.fill(box); g.restore(); return; }
    if (s.overflow !== 'visible' || /^(CANVAS|IMG)$/.test(el.tagName)) g.clip(box);
    if (el.tagName === 'CANVAS' && el.width && el.height || el.tagName === 'IMG' && el.naturalWidth) g.drawImage(el, r.left, r.top, r.width, r.height);
    if (el.tagName === 'svg') el.querySelectorAll('*').forEach(x => shape(g, x, k));
    else if (!/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) for (const n of [...el.childNodes].filter(n => n.nodeType !== 1 || !n.matches('dialog')).sort((a, c) => layer(a) - layer(c))) if (n.nodeType === 1) paint(g, n, skip, k, safe); else if (n.nodeType === 3 && n.data.trim()) words(g, n, s, safe);
    const side = n => num(s[`border${n}Width`]) && s[`border${n}Style`] !== 'none' && !clear(s[`border${n}Color`]) ? num(s[`border${n}Width`]) : 0, [t, e, d, f] = ['Top', 'Right', 'Bottom', 'Left'].map(side);
    if (t && t === e && t === d && t === f) { g.setLineDash(s.borderTopStyle === 'dashed' ? [b * 2, b * 2] : []); g.strokeStyle = s.borderTopColor; g.lineWidth = b; const p = new Path2D(); p.roundRect(r.left + b / 2, r.top + b / 2, r.width - b, r.height - b, Math.max(0, round - b / 2)); g.stroke(p); }
    else for (const [w, n, x, y, wide, high] of [[t, 'Top', r.left, r.top, r.width, t], [e, 'Right', r.right - e, r.top, e, r.height], [d, 'Bottom', r.left, r.bottom - d, r.width, d], [f, 'Left', r.left, r.top, f, r.height]]) if (w) { g.fillStyle = s[`border${n}Color`]; g.fillRect(x, y, wide, high); } // a line on one side only
    g.restore();
  }
  const layer = n => n.nodeType === 1 ? num(getComputedStyle(n).zIndex) : 0;
  const sized = (from, k) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(from.width * k)); c.height = Math.max(1, Math.round(from.height * k)); return c; };
  return {
    take(skip = '') {
      try { const w = innerWidth, h = innerHeight, k = Math.min(1, Math.sqrt(3e5 / (w * h))), c = sized({ width: w, height: h }, k), g = c.getContext('2d'); g.scale(k, k); const safe = !covered(), back = getComputedStyle(document.documentElement);
        g.fillStyle = clear(back.backgroundColor) ? '#fff' : back.backgroundColor; g.fillRect(0, 0, w, h);
        paint(g, document.body, skip, k, safe);
        for (const d of document.querySelectorAll('dialog[open]')) if (!skip || !d.matches(skip)) { g.fillStyle = '#0008'; g.fillRect(0, 0, w, h); paint(g, d, skip, k, safe || !!d.parentElement.closest('[data-safe]')); } // pop-ups lie on top
        last = c; return true; }
      catch { last = null; return false; } // no picture is better than an error in the middle of a game
    },
    has: () => !!last,
    covered,
    data(max = 45000) {
      if (!last) return '';
      try { for (const k of [1, .8, .6, .4]) { const c = sized(last, k), g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(last, 0, 0, c.width, c.height); for (const q of [.75, .6, .45]) { const t = c.toDataURL('image/jpeg', q); if (t.startsWith('data:image/jpeg') && t.length <= max) return t; } } } catch { /* no picture */ }
      return '';
    }
  };
})();
