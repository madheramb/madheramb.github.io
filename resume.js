/* Resume: switch between the creative canvas and the ATS-friendly CV. Downloads and prints are
   always the ATS version. In the creative view, Remix lets visitors move and resize the frames
   like in Figma. The text stays locked, and nothing is saved or sent. */
(() => {
  const body = document.body;
  const EN = (el) => el.dataset.en ?? el.textContent;   // on the French page the English is kept in data-en, so skills still match
  const STILL = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Creative / ATS switch ----------
  const btns = [...document.querySelectorAll('.mode-switch [data-mode]')];
  function setMode(m, focus) {
    body.dataset.mode = m;
    btns.forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m));
    try { sessionStorage.setItem('hp-cv-mode', m); } catch (e) {}
    if (focus) document.getElementById(m === 'ats' ? 'resume' : 'creative').scrollIntoView({ behavior: STILL() ? 'auto' : 'smooth', block: 'start' });
  }
  let start = 'creative';
  try { const v = new URLSearchParams(location.search).get('v'); start = v === 'ats' || v === 'creative' ? v : sessionStorage.getItem('hp-cv-mode') || 'creative'; } catch (e) {}
  setMode(start);
  btns.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));

  // print and download always give the ATS version, so show it first
  document.querySelectorAll('[data-print]').forEach((b) => b.addEventListener('click', () => {
    if (body.dataset.mode !== 'ats') { setMode('ats'); setTimeout(() => print(), 350); } else print();
  }));
  document.querySelectorAll('[data-download]').forEach((a) => a.addEventListener('click', () => { if (body.dataset.mode !== 'ats') setMode('ats'); }));

  // ---------- Creative canvas ----------
  const board = document.querySelector('.board');
  if (!board) return;
  const frames = [...board.querySelectorAll('.cf')];
  const inspect = document.querySelector('.inspect');
  const remixBtn = document.querySelector('.remix');
  const num = (f, k) => parseFloat(f.style.getPropertyValue('--' + k));
  const orig = frames.map((f) => ({ f, x: num(f, 'x'), y: num(f, 'y'), w: num(f, 'w'), h: num(f, 'h') }));
  const canRemix = () => matchMedia('(min-width: 1100px)').matches;
  let remix = false, sel = null, z = 10;

  const TIP = inspect ? inspect.textContent : '';
  function say(t) { if (inspect) inspect.textContent = t || TIP; }   // an empty message brings the tip back, so the note is never blank
  function fit() {
    // the board grows to hold every frame
    const bottom = Math.max(...frames.map((f) => num(f, 'y') + num(f, 'h')));
    board.style.setProperty('--board-h', bottom + 72 + 'px');
  }
  // frames grow to fit their content, so nothing scrolls inside a frame
  let custom = false;   // true once a visitor moves or resizes something in Remix
  function need(f) {
    const b = f.querySelector('.cf-body'), prev = b.style.height;
    b.style.height = 'auto';
    const h = b.offsetHeight;
    b.style.height = prev;
    return Math.ceil((h + 22) / 8) * 8;
  }
  function layout() {
    if (!canRemix()) return;
    if (custom) {   // keep the visitor's arrangement, just make sure nothing is cut off
      frames.forEach((f) => { const n = need(f); if (n > num(f, 'h')) { f.style.setProperty('--h', n); sizeTag(f); } });
      return fit();
    }
    const P = orig.filter((o) => !o.f.classList.contains('off')).map((o) => {
      o.f.style.setProperty('--x', o.x); o.f.style.setProperty('--w', o.w);
      return { o, f: o.f, x: o.x, w: o.w, y: 0, h: Math.max(o.h, need(o.f)) };
    });
    const over = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w;
    const placed = [];
    [...new Set(P.map((p) => p.o.y))].sort((a, b) => a - b).forEach((ry) => {
      const row = P.filter((p) => p.o.y === ry);
      row.forEach((p) => { p.y = Math.max(0, ...placed.filter((q) => over(p, q)).map((q) => q.y + q.h + 24)); });
      const top = Math.max(...row.map((p) => p.y));
      row.forEach((p) => { p.y = top; });
      placed.push(...row);
    });
    // stretch each frame down to the next one, so the columns line up
    const bottom = Math.max(...P.map((p) => p.y + p.h));
    P.forEach((p) => {
      const below = P.filter((q) => q !== p && q.y > p.y && over(p, q)).map((q) => q.y);
      const limit = below.length ? Math.min(...below) - 24 : bottom;
      if (limit - p.y > p.h) p.h = limit - p.y;
    });
    P.forEach((p) => { p.f.style.setProperty('--y', p.y); p.f.style.setProperty('--h', p.h); sizeTag(p.f); });
    fit();
  }
  board.addEventListener('toggle', () => layout(), true);
  function show(f) {
    if (!f) return say(remix ? 'Remix on · drag a frame, or pull a corner to resize' : '');
    say(`${f.dataset.name} · X ${num(f, 'x')}  Y ${num(f, 'y')}  W ${num(f, 'w')}  H ${num(f, 'h')}`);
  }
  function select(f) {
    if (sel) { sel.classList.remove('sel'); if (sel._layer && !presenting()) sel._layer.classList.remove('on'); }
    sel = f;
    if (f && f._layer) f._layer.classList.add('on');
    if (f) { f.classList.add('sel'); f.style.zIndex = ++z; }
    show(f);
  }
  function setRemix(on) {
    if (on) stopPresent();
    remix = on && canRemix();
    body.classList.toggle('remixing', remix);
    remixBtn?.setAttribute('aria-pressed', remix);
    frames.forEach((f) => { f.tabIndex = remix ? 0 : -1; f.setAttribute('aria-roledescription', remix ? 'movable frame' : 'frame'); });
    if (!remix) select(null); else show(sel);
    if (on && !canRemix()) say('Remix needs a wider screen.');
  }
  remixBtn?.addEventListener('click', () => setRemix(!remix));

  // add Figma-style corner handles and a size tag to each frame
  frames.forEach((f) => {
    f.insertAdjacentHTML('beforeend', '<i class="hd nw" data-h="nw"></i><i class="hd ne" data-h="ne"></i><i class="hd sw" data-h="sw"></i><i class="hd se" data-h="se"></i><span class="cf-size" aria-hidden="true"></span>');
    f.setAttribute('aria-label', `${f.dataset.name} frame`);
  });
  const sizeTag = (f) => { const t = f.querySelector('.cf-size'); if (t) t.textContent = `${num(f, 'w')} × ${num(f, 'h')}`; };
  frames.forEach(sizeTag);

  const snap = (v) => Math.round(v / 8) * 8;
  const MIN_W = 200, MIN_H = 120, MAX_W = 1000;
  board.addEventListener('pointerdown', (e) => {
    if (!remix) return;
    const f = e.target.closest('.cf');
    if (!f) { select(null); return; }
    if (e.target.closest('a, button, summary')) return;          // links stay clickable
    e.preventDefault();
    select(f);
    const handle = e.target.closest('.hd');
    const s = { px: e.clientX, py: e.clientY, x: num(f, 'x'), y: num(f, 'y'), w: num(f, 'w'), h: num(f, 'h') };
    f.setPointerCapture(e.pointerId);
    f.classList.add(handle ? 'resizing' : 'moving');
    const move = (ev) => {
      const dx = ev.clientX - s.px, dy = ev.clientY - s.py;
      if (!handle) {
        f.style.setProperty('--x', Math.max(0, Math.min(MAX_W - s.w, snap(s.x + dx))));
        f.style.setProperty('--y', Math.max(0, snap(s.y + dy)));
      } else {
        const h = handle.dataset.h;
        let { x, y, w, h: hh } = s;
        if (h.includes('e')) w = s.w + dx;
        if (h.includes('s')) hh = s.h + dy;
        if (h.includes('w')) { w = s.w - dx; x = s.x + dx; }
        if (h.includes('n')) { hh = s.h - dy; y = s.y + dy; }
        w = Math.max(MIN_W, snap(w));
        f.style.setProperty('--w', w);
        hh = Math.max(MIN_H, need(f), snap(hh));   // never shorter than the text inside
        if (h.includes('w')) x = s.x + s.w - w;
        if (h.includes('n')) y = s.y + s.h - hh;
        x = Math.max(0, x); y = Math.max(0, y); w = Math.min(w, MAX_W - x);
        f.style.setProperty('--x', x); f.style.setProperty('--y', y); f.style.setProperty('--w', w); f.style.setProperty('--h', hh);
        sizeTag(f);
      }
      custom = true;
      show(f); fit(); redraw();
    };
    const up = () => { f.classList.remove('moving', 'resizing'); f.removeEventListener('pointermove', move); f.removeEventListener('pointerup', up); f.removeEventListener('pointercancel', up); };
    f.addEventListener('pointermove', move); f.addEventListener('pointerup', up); f.addEventListener('pointercancel', up);
  });

  // keyboard: arrows move the selected frame, Shift + arrows resize it, Escape lets go
  board.addEventListener('focusin', (e) => { const f = e.target.closest('.cf'); if (remix && f) select(f); });
  board.addEventListener('keydown', (e) => {
    if (!remix || !sel || !e.key.startsWith('Arrow') && e.key !== 'Escape') return;
    if (e.key === 'Escape') { const f = sel; select(null); f.blur(); return; }
    e.preventDefault();
    const d = 8, f = sel;
    const dx = e.key === 'ArrowLeft' ? -d : e.key === 'ArrowRight' ? d : 0, dy = e.key === 'ArrowUp' ? -d : e.key === 'ArrowDown' ? d : 0;
    if (e.shiftKey) {
      f.style.setProperty('--w', Math.max(MIN_W, Math.min(MAX_W - num(f, 'x'), num(f, 'w') + dx)));
      f.style.setProperty('--h', Math.max(MIN_H, need(f), num(f, 'h') + dy));
      sizeTag(f);
    } else {
      f.style.setProperty('--x', Math.max(0, Math.min(MAX_W - num(f, 'w'), num(f, 'x') + dx)));
      f.style.setProperty('--y', Math.max(0, num(f, 'y') + dy));
    }
    custom = true;
    show(f); fit(); redraw();
  });

  // reset: everything back where it was
  document.querySelector('.reset')?.addEventListener('click', () => {
    orig.forEach(({ f, x, y, w, h }) => { ['x', 'y', 'w', 'h'].forEach((k, i) => f.style.setProperty('--' + k, [x, y, w, h][i])); f.style.zIndex = ''; sizeTag(f); });
    frames.forEach((f) => { if (f.classList.contains('off')) setHidden(f, false); });
    clearTrace();
    board.dataset.theme = 'paper';
    custom = false; select(null); setRole('all'); layout();
    say('Layout reset');
  });

  // a link straight to a frame (resume.html#cv-awards): the desk is laid out by script, so go there once it has settled
  if (/^#cv-\w+$/.test(location.hash)) addEventListener('load', () => setTimeout(() => {
    const f = document.getElementById(location.hash.slice(1)); if (!f) return;
    f.style.scrollMarginTop = '96px'; f.scrollIntoView({ block: 'start' });
    f.classList.add('hl'); setTimeout(() => f.classList.remove('hl'), 1800);
  }, 350));

  // ---------- Layers panel (wide screens) ----------
  const list = document.querySelector('.ly-list');
  const EYE = '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  const EYE_OFF = '<svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/></svg>';
  function setHidden(f, off) {
    f.classList.toggle('off', off);
    if (!off) reveal(f);
    layout();
    if (f._layer) {
      f._layer.classList.toggle('hidden', off);
      const e = f._layer.querySelector('.ly-eye');
      e.setAttribute('aria-pressed', !off); e.innerHTML = off ? EYE_OFF : EYE;
      e.setAttribute('aria-label', `${off ? 'Show' : 'Hide'} ${f.dataset.name}`);
    }
    if (off && sel === f) select(null);
    clearTrace();
    say(`${f.dataset.name} ${off ? 'hidden · Reset brings it back' : 'is back'}`);
  }
  if (list) frames.forEach((f) => {
    const li = document.createElement('li');
    li.innerHTML = `<button type="button" class="ly-go">${f.dataset.name}</button><button type="button" class="ly-eye" aria-pressed="true" aria-label="Hide ${f.dataset.name}">${EYE}</button>`;
    f._layer = li;
    li.addEventListener('mouseenter', () => f.classList.add('hl'));
    li.addEventListener('mouseleave', () => f.classList.remove('hl'));
    li.querySelector('.ly-go').addEventListener('click', () => {
      if (f.classList.contains('off')) setHidden(f, false);
      f.scrollIntoView({ behavior: STILL() ? 'auto' : 'smooth', block: 'center' });
      if (remix) select(f);
      else { f.classList.add('hl'); setTimeout(() => f.classList.remove('hl'), 1400); show(f); }
    });
    li.querySelector('.ly-eye').addEventListener('click', () => setHidden(f, !f.classList.contains('off')));
    list.append(li);
  });

  // ---------- Trace: from a skill or an impact note to the lines that prove it ----------
  const svg = board.querySelector('.trace');
  const NS = 'http://www.w3.org/2000/svg';
  let traced = null, pinned = null;
  let skyLight = () => {}, nbShow = () => {};
  const targets = () => [...board.querySelectorAll('.tl ul li, .pc, .pt-sh, .ltr p:not([class])')].filter((el) => !el.closest('.cf.off'));
  const nameOf = (src) => src.classList.contains('note')
    ? `${src.querySelector('b').textContent} ${[...src.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim()}`
    : (src.querySelector('sup') ? src.firstChild.textContent : src.textContent).trim();
  function clearTrace() {
    pinned = null; skyLight(null);
    if (!traced) return;
    traced.src.setAttribute('aria-pressed', 'false');
    board.querySelectorAll('.hit').forEach((h) => h.classList.remove('hit'));
    nbShow();
    board.classList.remove('tracing');
    svg.replaceChildren();
    traced = null;
  }
  function trace(src) {
    const again = traced && traced.src === src;
    clearTrace();
    if (again) { say(''); return; }
    let re; try { re = new RegExp(src.dataset.find, 'i'); } catch (e) { return; }
    const hits = targets().filter((el) => re.test(EN(el)));
    hits.forEach((h) => { h.classList.add('hit'); const d = h.closest('details'); if (d) d.open = true; });
    nbShow();
    src.setAttribute('aria-pressed', 'true');
    board.classList.add('tracing');
    traced = { src, hits };
    // inside each frame, scroll so its first match shows
    const seen = new Set();
    hits.forEach((h) => {
      const b = h.closest('.cf-body');
      if (b && !seen.has(b) && b.scrollHeight > b.clientHeight) { seen.add(b); b.scrollTop += h.getBoundingClientRect().top - b.getBoundingClientRect().top - 14; }
    });
    const n = hits.length;
    say(n ? `${nameOf(src)} · found in ${n} ${n === 1 ? 'place' : 'places'} on this CV` : `${nameOf(src)}`);
    draw();
    if (!canRemix() && hits[0]) hits[0].scrollIntoView({ behavior: STILL() ? 'auto' : 'smooth', block: 'center' });
  }
  function draw() {
    svg.replaceChildren();
    if (!traced || !canRemix()) return;
    const B = board.getBoundingClientRect(), s = traced.src.getBoundingClientRect();
    const X = (v) => v - B.left, Y = (v) => v - B.top;
    traced.hits.forEach((h) => {
      const r = h.getBoundingClientRect(), fb = h.closest('.cf-body').getBoundingClientRect();
      if (r.bottom < fb.top + 8 || r.top > fb.bottom - 8) return;   // scrolled out of its frame
      const ry = Math.min(Math.max(r.top + 10, fb.top + 8), fb.bottom - 8);
      let a, b, c1, c2;
      if (s.left > r.right + 10) {            // target to the left
        a = { x: X(s.left), y: Y(s.top + s.height / 2) }; b = { x: X(r.right) + 4, y: Y(ry) };
        const d = (a.x - b.x) / 2; c1 = { x: a.x - d, y: a.y }; c2 = { x: b.x + d, y: b.y };
      } else if (s.right < r.left - 10) {     // target to the right
        a = { x: X(s.right), y: Y(s.top + s.height / 2) }; b = { x: X(r.left) - 4, y: Y(ry) };
        const d = (b.x - a.x) / 2; c1 = { x: a.x + d, y: a.y }; c2 = { x: b.x - d, y: b.y };
      } else {                                // above or below
        const down = r.top > s.bottom, cx = s.left + s.width / 2;
        a = { x: X(cx), y: Y(down ? s.bottom : s.top) };
        b = { x: X(Math.min(Math.max(cx, r.left + 24), r.right - 24)), y: Y(down ? r.top : r.bottom) + (down ? -3 : 3) };
        const d = (b.y - a.y) / 2; c1 = { x: a.x, y: a.y + d }; c2 = { x: b.x, y: b.y - d };
      }
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', `M${a.x} ${a.y}C${c1.x} ${c1.y} ${c2.x} ${c2.y} ${b.x} ${b.y}`);
      const halo = p.cloneNode(); halo.setAttribute('class', 'halo');
      svg.append(halo, p);
      const len = Math.ceil(p.getTotalLength());
      p.style.setProperty('--len', len); halo.style.setProperty('--len', len);
      const dot = (pt, cls) => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y); c.setAttribute('r', cls ? 4.5 : 4); if (cls) c.setAttribute('class', cls); svg.append(c); };
      dot(a); dot(b, 'tip');
    });
  }
  let drawQ = 0;
  const redraw = () => { if (traced && !drawQ) drawQ = requestAnimationFrame(() => { drawQ = 0; draw(); }); };
  board.addEventListener('scroll', redraw, true);
  board.addEventListener('toggle', redraw, true);
  addEventListener('resize', redraw);
  board.querySelectorAll('[data-find]').forEach((b) => { if (!b.closest('.tsp-w')) b.addEventListener('click', () => trace(b)); });

  // ---------- Present: Heramb's cursor walks you through the frames ----------
  const pbar = document.querySelector('.pbar');
  const guide = board.querySelector('.guide'), gsay = guide.querySelector('.g-say'), pnow = pbar.querySelector('.pb-now');
  let pi = 0;
  const live = () => frames.filter((f) => !f.classList.contains('off'));
  const presenting = () => body.classList.contains('presenting');
  function present(i) {
    const fs = live(); if (!fs.length) return stopPresent();
    pi = (i + fs.length) % fs.length;
    const f = fs[pi];
    frames.forEach((x) => { x.classList.toggle('on', x === f); if (x._layer) x._layer.classList.toggle('on', x === f); });
    gsay.textContent = f.dataset.note || f.dataset.name;
    gsay.dataset.step = `${pi + 1} / ${fs.length}`;
    // put the note beside the frame (over the dimmed neighbour), never on top of the frame being shown
    const W = board.clientWidth, R = f.offsetLeft + f.offsetWidth, NW = gsay.offsetWidth + 40;
    let gx, gy = f.offsetTop + 18, flip = false, lift = 0;
    const above = () => {
      lift = gsay.offsetHeight + 40;
      // the first frame has nothing above it: open up room at the top of the desk for the note
      if (board._padTop == null) board._padTop = parseFloat(getComputedStyle(board).paddingTop) || 0;
      const extra = board.style.paddingTop ? parseFloat(board.style.paddingTop) - board._padTop : 0;
      const need = lift + 8 - (f.offsetTop - extra);
      board.style.paddingTop = need > 0 ? board._padTop + need + 'px' : '';
      gy = Math.max(4, f.offsetTop - lift);
    };
    if (W < 700) { gx = f.offsetLeft + 4; above(); }
    else if (W - R >= NW) gx = R - 44;
    else if (f.offsetLeft >= NW) { gx = f.offsetLeft - 10; flip = true; }
    else { gx = R - 60; flip = true; above(); }   // full-width frames: the note sits just above them
    guide.classList.toggle('flip', flip);
    guide.style.left = gx + 'px';
    guide.style.top = gy + 'px';
    gsay.style.animation = 'none'; void gsay.offsetWidth; gsay.style.animation = '';
    pnow.textContent = `${pi + 1} / ${fs.length} · ${f.dataset.name}`;
    // tall frames on narrow screens: line up the top so the speech bubble stays in view
    if (canRemix() && !lift && f.offsetHeight < innerHeight - 160) f.scrollIntoView({ behavior: STILL() ? 'auto' : 'smooth', block: 'center' });
    else scrollTo({ top: f.getBoundingClientRect().top + scrollY - 84 - lift, behavior: STILL() ? 'auto' : 'smooth' });
  }
  function startPresent() {
    setRemix(false); clearTrace();
    body.classList.add('presenting'); pbar.hidden = false;
    say('Little H is showing you around · arrow keys or the buttons below, Auto to sit back');
    present(0);
    pbar.querySelector('.pb-next').focus({ preventScroll: true });
  }
  function stopPresent() {
    setAuto(false);
    if (!presenting()) return;
    body.classList.remove('presenting'); pbar.hidden = true;
    document.dispatchEvent(new CustomEvent('hp:tourend'));
    board.style.paddingTop = '';
    frames.forEach((x) => { x.classList.remove('on'); if (x._layer) x._layer.classList.remove('on'); });
    say('');
  }
  document.querySelector('.present').addEventListener('click', () => (presenting() ? stopPresent() : startPresent()));
  pbar.querySelector('.pb-next').addEventListener('click', () => present(pi + 1));
  pbar.querySelector('.pb-prev').addEventListener('click', () => present(pi - 1));
  pbar.querySelector('.pb-exit').addEventListener('click', stopPresent);
  const autoBtn = pbar.querySelector('.pb-auto');
  let autoT = 0;
  function setAuto(on) {
    clearInterval(autoT); autoT = 0;
    if (!autoBtn) return;
    autoBtn.setAttribute('aria-pressed', !!on); autoBtn.textContent = on ? 'Auto ❚❚' : 'Auto ▶';
    if (on) autoT = setInterval(() => { if (pi >= live().length - 1) { setAuto(false); return; } present(pi + 1); }, 6500);
  }
  if (autoBtn) autoBtn.addEventListener('click', () => setAuto(!autoT));
  pbar.querySelectorAll('.pb-next, .pb-prev').forEach((b) => b.addEventListener('click', () => setAuto(false)));
  document.addEventListener('keydown', (e) => {
    if (presenting()) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' ') { e.preventDefault(); setAuto(false); present(pi + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); setAuto(false); present(pi - 1); }
      else if (e.key === 'Escape') stopPresent();
    } else if (e.key === 'Escape' && traced) { clearTrace(); say(''); }
  });
  addEventListener('resize', () => { if (presenting()) present(pi); });
  // leaving the creative view ends any tour or trace
  document.querySelectorAll('.mode-switch [data-mode], [data-print], [data-download]').forEach((b) => b.addEventListener('click', () => { stopPresent(); clearTrace(); }));


  // ---------- About: the ID badge tilts toward the pointer ----------
  const idc = board.querySelector('.idc');
  if (idc && !STILL() && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    idc.addEventListener('pointermove', (e) => {
      if (remix) return;
      const r = idc.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      idc.style.setProperty('--rx', ((x - .5) * 10).toFixed(2) + 'deg'); idc.style.setProperty('--ry', ((.5 - y) * 8).toFixed(2) + 'deg');
      idc.style.setProperty('--gx', x * 100 + '%'); idc.style.setProperty('--gy', y * 100 + '%');
    });
    idc.addEventListener('pointerleave', () => { ['--rx', '--ry'].forEach((k) => idc.style.removeProperty(k)); });
  }

  // ---------- Contact: the business card flips to its QR code ----------
  const bc = board.querySelector('.bc'), flipBtn = board.querySelector('.bc-flip');
  if (bc && flipBtn) flipBtn.addEventListener('click', () => {
    const on = !bc.classList.contains('flip');
    bc.classList.toggle('flip', on);
    bc.querySelector('.bc-front').inert = on; bc.querySelector('.bc-back').inert = !on;
    flipBtn.setAttribute('aria-pressed', on); flipBtn.textContent = on ? '↻ Flip back' : '↻ Flip for the QR code';
    setTimeout(layout, 50);
  });

  // ---------- Contact: a printed card you can share, save or flip ----------
  const pcard = board.querySelector('.pcard');
  if (pcard) {
    const msg = board.querySelector('.pc-msg');
    const tell = (t) => { msg.textContent = t; clearTimeout(tell.t); tell.t = setTimeout(() => { msg.textContent = ''; }, 3200); };
    const handOver = () => { if (STILL()) return; pcard.classList.remove('give'); void pcard.offsetWidth; pcard.classList.add('give'); };
    const URL_ = 'https://madheramb.com', TITLE = 'Heramb Pradip Pawar · UI/UX Designer';
    board.querySelector('.pc-share').addEventListener('click', async () => {
      handOver();
      const data = { title: TITLE, text: 'Heramb Pradip Pawar, UI/UX designer. Portfolio:', url: URL_ };
      if (navigator.share && (!navigator.canShare || navigator.canShare(data))) {
        try { await navigator.share(data); tell('Card shared ✓'); return; } catch (e) { if (e.name === 'AbortError') return; }
      }
      try { await navigator.clipboard.writeText(URL_); tell('Link copied ✓ Paste it anywhere to share'); }
      catch (e) { tell('Share this link: madheramb.com'); }
    });
    board.querySelector('.pc-save').addEventListener('click', () => {
      handOver();
      const v = ['BEGIN:VCARD', 'VERSION:3.0', 'N:Pawar;Heramb Pradip;;;', 'FN:Heramb Pradip Pawar', 'TITLE:UI/UX Designer',
        'EMAIL;TYPE=INTERNET:madheramb@gmail.com', 'URL:https://madheramb.com', 'URL:https://www.linkedin.com/in/herambpawar/', 'URL:https://www.behance.net/madheramb',
        'ADR;TYPE=WORK:;;;Markham;ON;;Canada', 'END:VCARD'].join('\r\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([v], { type: 'text/vcard' }));
      a.download = 'Heramb-Pradip-Pawar.vcf';
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      tell('Contact file saved ✓ Open it to add me to your contacts');
    });
    // each button is an object that acts out its job: the plane flies, the card drops in, the coin spins
    board.querySelectorAll('.pc-acts.obj button').forEach((b) => b.addEventListener('click', () => {
      if (STILL()) return; b.classList.remove('go'); void b.offsetWidth; b.classList.add('go');
      clearTimeout(b.goT); b.goT = setTimeout(() => b.classList.remove('go'), 1300);
    }));
    const flip = board.querySelector('.pc-flip');
    flip.addEventListener('click', () => {
      const on = !pcard.classList.contains('flip');
      pcard.classList.toggle('flip', on);
      pcard.querySelector('.pc-front').inert = on; pcard.querySelector('.pc-back').inert = !on;
      flip.setAttribute('aria-pressed', on);
      // Little H leans over the top edge whenever the front is showing (a few times at most)
      if (peek) {
        clearTimeout(peek.t); peek.classList.remove('on'); peek.classList.add('gone');
        if (!on && ++peek.back <= 3) { say1.textContent = ''; say1.insertAdjacentHTML('beforeend', 'you came back! 😄 again? <i>↻</i>'); peek.t = setTimeout(() => { peek.classList.remove('gone'); void peek.offsetWidth; peek.classList.add('on'); }, STILL() ? 0 : 1400); }
      }
      // on the back he climbs the ladder, then starts drawing the circle
      const stub = pcard.querySelector('.pcb-r');
      clearTimeout(flip.t); stub.classList.remove('climb');
      if (on && !STILL()) { void stub.offsetWidth; stub.classList.add('climb'); }
    });
    // Little H peeks out from the bitten corner a moment after the card comes into view
    const peek = board.querySelector('.lh-peek'), say1 = board.querySelector('.pk-say');
    if (peek) peek.back = 0;
    // there is only one Little H: while he guides the tour he leaves the card, then pops back up when it ends
    if (peek) {
      const home = say1.innerHTML;
      document.addEventListener('hp:tourend', () => {
        if (peek.classList.contains('gone')) return;            // card is flipped: he's busy round the back
        clearTimeout(peek.homeT);
        say1.innerHTML = 'back at my spot! 👋';
        peek.classList.remove('on'); void peek.offsetWidth;
        peek.homeT = setTimeout(() => { peek.classList.add('on'); peek.homeT = setTimeout(() => { say1.innerHTML = home; }, 4200); }, STILL() ? 0 : 450);
      });
    }
    if (peek && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting || peek.classList.contains('gone')) return;
        io.disconnect();
        setTimeout(() => { if (!peek.classList.contains('gone')) peek.classList.add('on'); }, STILL() ? 0 : 1800);
      }, { threshold: 0.6 });
      io.observe(pcard);
    } else if (peek) peek.classList.add('on');
  }

  // ---------- Experience: a notebook, one role per page ----------
  const tl = board.querySelector('.tl');
  let nbTurn = () => {};
  if (tl) {
    const pages = [...tl.children];
    const tabs = document.createElement('div');
    tabs.className = 'nb-tabs'; tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Roles');
    pages.forEach((li, k) => {
      const d = li.querySelector('details'); d.open = true;
      d.querySelector('summary').addEventListener('click', (e) => e.preventDefault());   // a page stays open
      li.id = 'pg-' + k;   // the chapter stickers are hidden, so pages are plain sections, turned with prev/next
      const t = document.createElement('button');
      t.type = 'button'; t.className = 'nb-tab'; t.id = 'pt-' + k; t.setAttribute('role', 'tab'); t.setAttribute('aria-controls', li.id);
      const yr = li.querySelector('summary span').textContent.match(/\d{4}/g) || [];
      const yrs = `${yr[0] || ''}${yr[1] && yr[1] !== yr[0] ? '–' + yr[1].slice(2) : ''}`;
      const cityName = (li.dataset.city || li.dataset.co).split(',')[0];
      t.dataset.city = cityName;
      // a luggage sticker for each stop
      t.innerHTML = `<i class="pin" aria-hidden="true"></i><b>${cityName}</b><small>${(li.dataset.city.split(',')[1] || '').trim()} · ${yrs}</small>`;
      t.setAttribute('aria-label', `${li.dataset.co}, ${li.dataset.city || ''}, ${yrs}`);
      // a rubber stamp for the page
      if (false && li.dataset.city) (li.querySelector('.sp-left') || li).insertAdjacentHTML('beforeend', `<span class="stamp" aria-hidden="true"><b>${li.dataset.city.split(',')[0]}</b><span>${(li.dataset.city.split(',')[1] || '').trim()}</span><span>${yrs}</span></span>`);
      t.addEventListener('click', () => nbTurn(k));
      tabs.append(t);
    });
    tl.before(tabs);
    // the route is a fold-out map: a little plane flies to the stop you're reading
    const plane = document.createElement('i');
    plane.className = 'nb-plane'; plane.setAttribute('aria-hidden', 'true'); plane.textContent = '✈';
    tabs.append(plane);
    const flyTo = (n) => { const t = tabs.children[n]; if (!t || !t.offsetWidth) return; plane.style.left = t.offsetLeft + t.offsetWidth / 2 + 'px'; };
    addEventListener('resize', () => flyTo(cur));
    if (document.fonts) document.fonts.ready.then(() => flyTo(cur));
    addEventListener('load', () => flyTo(cur));
    // each bullet gets a margin doodle that matches it, and its numbers get highlighted
    const DOODLE = [[/interview|research|usability|pain point|survey/i, 'search'], [/wirefram|prototyp|mockup/i, 'wire'], [/component|design system|template|documentation/i, 'puzzle'], [/A\/B|test/i, 'ab'],
      [/WCAG|accessib|inclusive/i, 'eye'], [/collaborat|stakeholder|engineering|teams|faculty|departments/i, 'team'], [/poster|brochure|logo|banner|graphics|visual identit|social media/i, 'brush'],
      [/homepage|portal|interface|UI\b|web/i, 'web'], [/print|file/i, 'print']];
    tl.querySelectorAll('ul li').forEach((b) => {
      const hit = DOODLE.find(([re]) => re.test(EN(b)));
      b.classList.add('d-' + (hit ? hit[1] : 'star'));
      b.innerHTML = b.innerHTML.replace(/(plus de \d+|\d+\+?(?:&nbsp;)?%|\d+\+)/g, '<mark>$1</mark>');
    });
    // journal furniture on each right-hand page: chapter label and page number in the margin,
    // a diary-style date, skill tags taken from that page's own bullets, and a dog-eared corner
    const TAG = { search: 'user research', wire: 'prototyping', puzzle: 'design systems', ab: 'A/B testing', eye: 'accessibility', team: 'collaboration', brush: 'visual design', web: 'UI design', print: 'print design' };
    const CAL = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="1.5"/><path d="M2 7h12M5 1.5v3M11 1.5v3"/></svg>';
    pages.forEach((li, k) => {
      const d = li.querySelector('details'), sum = d.querySelector('summary span');
      const ch = pages.length - k, city = (li.dataset.city || '').split(',')[0];
      const m = sum.textContent.match(/([A-Z][a-z]{2}) (\d{4}) – ([A-Z][a-z]{2}) (\d{4})/);
      if (m) {
        d.insertAdjacentHTML('afterbegin', `<span class="tj-date" aria-hidden="true">${CAL}${m[1]} ’${m[2].slice(2)} → ${m[3]} ’${m[4].slice(2)}</span>`);
        sum.innerHTML = sum.innerHTML.replace(m[0], `<span class="sr-only">${m[0]}</span>`).replace(/ · <span class="sr-only">/, ' <span class="sr-only">').replace(/<\/span> · /, '</span> · ');
      }
      d.insertAdjacentHTML('afterbegin', `<span class="tj-ch" aria-hidden="true">CH. ${ch}</span>`);
      // the company's logo as a sticker on the page
      const lgo = d.querySelector('summary .lg');
      if (lgo) d.insertAdjacentHTML('afterbegin', `<span class="tj-logo-stk" aria-hidden="true"><img src="${lgo.getAttribute('src')}" alt=""><small>${li.dataset.co}</small></span>`);
      const count = {};
      d.querySelectorAll('ul li').forEach((b) => { const c = [...b.classList].find((x) => x.startsWith('d-')); if (c && TAG[c.slice(2)]) count[c.slice(2)] = (count[c.slice(2)] || 0) + 1; });
      // each tag sits at the end of the first point that earned it
      Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 3).forEach(([kk]) => {
        const b = d.querySelector(`ul li.d-${kk}`);
        if (b) b.insertAdjacentHTML('beforeend', ` <span class="tj-tag"><span class="sr-only">(skill: </span>${TAG[kk]}<span class="sr-only">)</span></span>`);
      });
      const ear = document.createElement('button');
      ear.type = 'button'; ear.className = 'tj-ear'; ear.title = 'Turn the page'; ear.setAttribute('aria-label', 'Turn to the next page');
      ear.addEventListener('click', () => nbTurn(cur + 1));
      d.append(ear);
    });
    const pager = document.createElement('p');
    pager.className = 'nb-pager';
    pager.innerHTML = '<button type="button" class="nb-prev" aria-label="Previous page">‹ prev</button><span aria-live="polite"></span><button type="button" class="nb-next" aria-label="Next page">next ›</button>';
    tl.after(pager);
    let cur = 0;
    // a real page turn: the old page lifts at the spine and folds over onto the new spread
    const curl = (from, to, back) => {
      const half = back ? from.querySelector('.sp-left') : from.querySelector('details');
      if (!half || !from.offsetHeight) return;
      const fl = document.createElement('div');
      fl.className = 'nb-flip' + (back ? ' back' : ''); fl.setAttribute('aria-hidden', 'true'); fl.inert = true;
      fl.style.height = from.offsetHeight + 'px';
      fl.innerHTML = '<div class="nb-face f"></div><div class="nb-face b"></div>';
      fl.firstChild.append(half.cloneNode(true));
      // the back of the turning sheet is the new page it lands on, so the landing is seamless
      const land = to && (back ? to.querySelector('details') : to.querySelector('.sp-left'));
      if (land) { const c = land.cloneNode(true); c.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id')); const w = document.createElement('div'); w.className = 'nb-land'; w.dataset.city = to.dataset.city || ''; w.append(c); fl.lastChild.append(w); }
      tl.append(fl);
      tl.classList.remove('turning', 'rev'); void tl.offsetWidth; tl.classList.add('turning'); tl.classList.toggle('rev', back);
      setTimeout(() => { fl.remove(); tl.classList.remove('turning', 'rev'); }, 1050);
    };
    nbTurn = (i, quiet) => {
      const n = (i + pages.length) % pages.length, back = n < cur;
      const from = pages[cur];
      const animate = !quiet && !STILL() && n !== cur;
      const h0 = tl.offsetHeight;
      if (animate) curl(from, pages[n], back);
      cur = n;
      pages.forEach((li, k) => { li.hidden = k !== n; li.classList.remove('turn-in', 'turn-back'); });
      // the journal keeps its size while the page turns, then eases to the new page's height
      if (animate) {
        const h1 = tl.offsetHeight;
        clearTimeout(tl._t); tl.style.transition = 'none'; tl.style.height = Math.max(h0, h1) + 'px'; void tl.offsetHeight;
        tl._t = setTimeout(() => {
          tl.style.transition = 'height .45s cubic-bezier(.4, 0, .2, 1)'; tl.style.height = h1 + 'px';
          tl._t = setTimeout(() => { tl.style.height = ''; tl.style.transition = ''; layout(); redraw(); }, 480);
        }, 980);
      }
      flyTo(n);
      [...tabs.children].forEach((t, k) => { t.setAttribute('aria-selected', k === n); t.tabIndex = k === n ? 0 : -1; });
      pager.querySelector('span').textContent = `chapter ${pages.length - n} of ${pages.length}`;
      board.querySelectorAll('.rw-seg:not(.study)').forEach((x, k) => x.classList.toggle('on', k === n));
      if (!animate) { layout(); redraw(); }
    };
    // tabs mark pages that hold a traced or filtered match; the notebook opens on the first one
    nbShow = () => {
      const has = pages.map((li) => !!li.querySelector('.hit, .rf'));
      [...tabs.children].forEach((t, k) => t.classList.toggle('has', has[k]));
      const first = has.indexOf(true);
      if (first > -1 && !has[cur]) nbTurn(first);
    };
    pager.querySelector('.nb-prev').addEventListener('click', () => nbTurn(cur - 1));
    pager.querySelector('.nb-next').addEventListener('click', () => nbTurn(cur + 1));
    tabs.addEventListener('keydown', (e) => {
      const d = { ArrowRight: -1, ArrowLeft: 1 }[e.key];   // the route runs oldest (left) to newest (right)
      if (d) { e.preventDefault(); nbTurn(cur + d); tabs.children[cur].focus(); }
    });
    // a fixed size: every page takes the height of the tallest chapter, so the journal never changes size
    const fixHeight = () => {
      pages.forEach((li) => { li.style.minHeight = ''; });
      let m = 0;
      pages.forEach((li) => { const was = li.hidden; li.hidden = false; m = Math.max(m, li.offsetHeight); li.hidden = was; });
      pages.forEach((li) => { li.style.minHeight = m + 'px'; });
      layout(); redraw();
    };
    let fixT = 0;
    addEventListener('resize', () => { clearTimeout(fixT); fixT = setTimeout(fixHeight, 150); });
    if (document.fonts) document.fonts.ready.then(fixHeight);
    addEventListener('load', fixHeight);
    nbTurn(0, true);
    fixHeight();
  }

  // ---------- Experience: a runway of work and study years ----------
  const runway = board.querySelector('.runway');
  if (runway) {
    const Y0 = 2012, Y1 = 2024.6, pct = (y) => ((y - Y0) / (Y1 - Y0)) * 100;
    const lanes = runway.querySelectorAll('.rw-lane i');
    board.querySelectorAll('.tl > li[data-from]').forEach((li, k) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'rw-seg'; b.style.cssText = `left:${pct(+li.dataset.from)}%;width:${pct(+li.dataset.to) - pct(+li.dataset.from)}%;--i:${k}`;
      const role = li.querySelector('summary b').textContent, when = li.querySelector('summary span').textContent.split('·')[1].trim();
      b.innerHTML = `<em>${li.dataset.co} · ${when}</em>`;
      b.setAttribute('aria-label', `${role}, ${li.dataset.co}, ${when}. Open this role`);
      b.addEventListener('click', () => {
        nbTurn(k);
        say(`${role} · ${li.dataset.co} · ${when}`);
      });
      lanes[0].append(b);
    });
    // study, from the Education frame
    [[2012.45, 2016.4, 'BE, Information Technology · 2012 – 2016'], [2017, 2018.95, 'MSc, Computer Science · 2017 – 2018'], [2022, 2022.65, 'PG Cert, Project Management · 2022'], [2022.7, 2023.4, 'PG Cert, Int’l Business · 2022 – 2023']]
      .forEach(([a, z, t], k) => { const sg = document.createElement('span'); sg.className = 'rw-seg study'; sg.style.cssText = `left:${pct(a)}%;width:${pct(z) - pct(a)}%;--i:${k + 4}`; sg.innerHTML = `<em>${t}</em>`; lanes[1].append(sg); });
  }

  // ---------- Skills: a type specimen; hover a word to trace it, click to pin ----------
  const tsp = board.querySelector('.tsp');
  if (tsp) {
    const words = [...tsp.querySelectorAll('.tsp-w li')];
    const all = targets();
    words.forEach((li) => {
      const b = li.querySelector('button');
      let n = 0; try { const re = new RegExp(b.dataset.find, 'i'); n = all.filter((el) => re.test(EN(el))).length; } catch (e) {}
      const sup = b.querySelector('sup'); if (sup) { sup.textContent = '×' + n; sup.setAttribute('aria-label', `found in ${n} ${n === 1 ? 'place' : 'places'}`); }
    });
    tsp.querySelectorAll('.tsp-row').forEach((row) => {
      const ns = [...row.querySelectorAll('sup')].map((x) => parseInt(x.textContent.slice(1), 10) || 0);
      const lo = Math.min(...ns), hi = Math.max(...ns);
      row.querySelector('small b').textContent = `used ${lo === hi ? lo : lo + '–' + hi}×`;
    });
    // tapping a word opens a small typed note right under it: where that skill shows up (no lines across the page)
    const placeOf = (el) => {
      const role = el.closest('.tl > li');
      if (role) return role.dataset.co || 'Experience';
      const sh = el.closest('.pt-sh');
      if (sh) return (sh.querySelector('.pt-ttl')?.textContent || '').split('—')[0].trim() + ' case study';
      if (el.closest('.ltr')) return 'the postcard';
      return 'this CV';
    };
    const pop = document.createElement('div');
    pop.className = 'tsp-pop'; pop.hidden = true; pop.setAttribute('role', 'status');
    tsp.append(pop);
    let openB = null;
    const closePop = () => { if (openB) openB.setAttribute('aria-expanded', 'false'); openB = null; pop.hidden = true; };
    words.forEach((li) => {
      const b = li.querySelector('button');
      b.setAttribute('aria-expanded', 'false');
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        if (openB === b) return closePop();
        let re; try { re = new RegExp(b.dataset.find, 'i'); } catch (err) { return; }
        const hits = targets().filter((el) => re.test(EN(el))), places = [...new Set(hits.map(placeOf))];
        const name = (b.firstChild.textContent || '').trim(), n = places.length, k = hits.length;
        pop.innerHTML = `<b>${name}</b><span>${n ? `used ${k}× · in ${n} ${n === 1 ? 'place' : 'places'}` : 'not on this CV yet'}</span>${n ? '<ul>' + places.map((p) => `<li>${p}</li>`).join('') + '</ul>' : ''}`;
        pop.hidden = false;
        const T = tsp.getBoundingClientRect(), B = b.getBoundingClientRect();
        const left = Math.min(Math.max(8, B.left - T.left), T.width - pop.offsetWidth - 8);
        pop.style.left = left + 'px'; pop.style.top = (B.bottom - T.top + 8) + 'px';
        if (openB) openB.setAttribute('aria-expanded', 'false');
        openB = b; b.setAttribute('aria-expanded', 'true');
      });
    });
    document.addEventListener('click', (e) => { if (openB && !pop.contains(e.target)) closePop(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePop(); });
  }

  // ---------- Awards: a terminal that types itself out ----------
  const trm = board.querySelector('.trm');
  if (trm) {
    const lines = [...trm.querySelectorAll('.tr-l')];
    const cmds = lines.map((l) => l.querySelector('.tr-c'));
    const full = cmds.map((c) => (c ? c.innerHTML : ''));
    let runId = 0, ran = false;
    const showAll = () => { trm.classList.remove('run'); lines.forEach((l, i) => { l.classList.add('on'); if (cmds[i]) cmds[i].innerHTML = full[i]; }); };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    async function run() {
      const id = ++runId; ran = true;
      trm.classList.add('run', 'armed');
      lines.forEach((l, i) => { l.classList.remove('on'); if (cmds[i]) cmds[i].innerHTML = ''; });
      for (let i = 0; i < lines.length; i++) {
        if (id !== runId) return;
        const l = lines[i]; l.classList.add('on');
        if (cmds[i]) {
          const tmp = document.createElement('span'); tmp.innerHTML = full[i]; const plain = tmp.textContent;
          for (let k = 1; k <= plain.length; k++) { if (id !== runId) return; cmds[i].textContent = plain.slice(0, k); await wait(28 + Math.random() * 40); }
          cmds[i].innerHTML = full[i];
          await wait(260);
        } else await wait(l.classList.contains('tr-win') ? 700 : l.querySelector('.tr-bar2') ? 1100 : 220);
      }
      trm.classList.remove('run');
    }
    if (STILL() || !('IntersectionObserver' in window)) showAll();
    else {
      trm.classList.add('armed'); lines.forEach((l) => l.classList.remove('on'));
      const tio = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting) && !ran) { tio.disconnect(); setTimeout(run, 400); } }, { threshold: 0.35 });
      tio.observe(trm);
    }
    trm.querySelector('.tr-re').addEventListener('click', () => (STILL() ? showAll() : run()));
  }

  // ---------- Projects: patents of design; the logo stamp thumps down on each sheet ----------
  const pat = board.querySelector('.pat');
  if (pat) {
    const sheets = [...pat.querySelectorAll('.pt-sh')], tabs = [...pat.querySelectorAll('[role="tab"]')];
    let front = 0, seen = false;
    const stamp = (sh) => sh.classList.add('done');
    function setFront(i, focus) {
      front = i;
      sheets.forEach((sh, k) => { const pos = (k - i + sheets.length) % sheets.length; sh.dataset.pos = pos; sh.inert = pos !== 0; });
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
      if (focus) tabs[i].focus();
      if (seen) stamp(sheets[i]);
    }
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => setFront(i));
      t.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); setFront((front + d + tabs.length) % tabs.length, true); } });
    });
    setFront(0);
    if (STILL() || !('IntersectionObserver' in window)) { seen = true; sheets.forEach(stamp); }
    else {
      pat.classList.add('armed');
      const pio = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { pio.disconnect(); seen = true; setTimeout(() => stamp(sheets[front]), 350); } }, { threshold: 0.3 });
      pio.observe(pat);
    }
    // when a trace or role filter hits a sheet at the back, pull it forward
    const prevShow = nbShow;
    nbShow = () => { prevShow(); const hit = sheets.findIndex((sh) => sh.classList.contains('hit') || sh.classList.contains('rf')); if (hit > -1 && !sheets[front].classList.contains('hit') && !sheets[front].classList.contains('rf')) setFront(hit); };
  }

  // ---------- Hiring for: highlight what matters for a role ----------
  const ROLES = {
    uiux: { name: 'UI/UX Designer', re: /research|usability|persona|interview|survey|wirefram|prototyp|interaction|user flow|\bUI\b|\bUX\b|high-fidelity|journey/i },
    web: { name: 'Web Designer', re: /\bweb\b|website|homepage|responsive|HTML|CSS|mobile|portal|banner/i },
    product: { name: 'Product Designer', re: /product|design system|component|template system|A\/B|data-driven|engagement|stakeholder|engineering|handoff|onboarding|platform/i },
  };
  const hireBtns = [...document.querySelectorAll('.hire [data-role]')];
  function setRole(role) {
    hireBtns.forEach((b) => b.setAttribute('aria-pressed', b.dataset.role === role));
    board.querySelectorAll('.rf').forEach((e) => e.classList.remove('rf'));
    nbShow();
    frames.forEach((f) => f.classList.remove('rf-dim'));
    const R = ROLES[role];
    board.classList.toggle('filtering', !!R);
    if (!R) { say(''); return; }
    clearTrace();
    const items = [...board.querySelectorAll('.tl ul li, .pc, .pt-sh, .note, .tsp-w li')];
    let n = 0;
    items.forEach((el) => { const t = EN(el) + ' ' + (el.querySelector('[data-find]')?.dataset.find || el.dataset.find || ''); if (R.re.test(t)) { el.classList.add('rf'); n++; const d = el.closest('details'); if (d) d.open = true; } });
    nbShow();
    const hitFrames = frames.filter((f) => ['Experience', 'Impact', 'Skills', 'Projects'].includes(f.dataset.name));
    hitFrames.forEach((f) => f.classList.toggle('rf-dim', !f.querySelector('.rf')));
    const nf = hitFrames.filter((f) => f.querySelector('.rf')).length;
    say(`Hiring for ${R.name} · ${n} matching ${n === 1 ? 'point' : 'points'} across ${nf} ${nf === 1 ? 'frame' : 'frames'}`);
    layout(); redraw();
  }
  hireBtns.forEach((b) => b.addEventListener('click', () => setRole(b.dataset.role)));

  // ---------- Motion: frames build in like they're being drawn ----------
  function countUp(f) {
    f.querySelectorAll('.note b').forEach((b, i) => {
      const m = b.textContent.match(/^(\D*)(\d+)(.*)$/); if (!m) return;
      const end = +m[2], t0 = performance.now() + 250 + i * 90;
      b.dataset.count = b.textContent;   // the real number, for "Read this to me" while this one is still counting
      b.textContent = m[1] + 0 + m[3];
      const tick = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 1100)); b.textContent = m[1] + Math.round(end * (1 - Math.pow(1 - k, 3))) + m[3]; if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
  }
  const h2 = board.querySelector('.about h2');

  let reveal = (f) => f.classList.add('in');
  if (!STILL() && 'IntersectionObserver' in window) {
    board.classList.add('motion');
    board.querySelectorAll('.chips li, .tsp-w li, .rc-items li, .note, .tl > li, .pc, .badge, .edu li, .contact li').forEach((el) => el.style.setProperty('--i', [...el.parentElement.children].indexOf(el)));
    let batch = 0, batchT = 0;
    reveal = (f) => {
      if (f.classList.contains('in')) return;
      f.style.setProperty('--d', (batch++ * 0.12).toFixed(2) + 's');
      clearTimeout(batchT); batchT = setTimeout(() => { batch = 0; }, 250);
      f.classList.add('in');
      setTimeout(() => f.style.removeProperty('--d'), 2200);
      if (f.dataset.name === 'Impact') countUp(f);
    };
    const io = new IntersectionObserver((es) => {
      es.filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
        .forEach((e) => { io.unobserve(e.target); reveal(e.target); });
    }, { threshold: 0.12 });
    frames.forEach((f) => io.observe(f));
  } else frames.forEach(reveal);

  addEventListener('resize', () => { if (remix && !canRemix()) setRemix(false); layout(); });
  layout();
  if (document.fonts) document.fonts.ready.then(layout);
  addEventListener('load', layout);
})();
