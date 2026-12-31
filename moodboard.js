/* Moodboard canvas: pan and zoom like Figma, select frames from the canvas or the
   layers panel, read their details in the inspect panel, copy colours, play with type. */
(() => {
  const canvas = document.querySelector('.fg-canvas');
  const world = document.querySelector('.fg-world');
  const frames = [...world.querySelectorAll('.fr')];
  const tree = document.querySelector('.fg-tree');
  const zoomTag = document.querySelector('.fg-zoomtag');
  const toast = document.querySelector('.fg-toast');
  const stacked = () => matchMedia('(max-width: 900px)').matches;
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const num = (f, k) => +getComputedStyle(f).getPropertyValue('--' + k);
  const box = (f) => ({ x: num(f, 'x'), y: num(f, 'y'), w: num(f, 'w'), h: num(f, 'h') });
  let v = { x: 0, y: 0, s: 1 };
  let textScale = +getComputedStyle(document.documentElement).getPropertyValue('--ts') || 1;
  addEventListener('hp:size', (e) => {   // zoom where you are looking; never jump to another frame
    const f = e.detail / textScale; textScale = e.detail;
    if (stacked() || f === 1) return;
    const b = sel && box(sel), L = b && v.x + b.x * v.s, T = b && v.y + b.y * v.s;
    zoomAt(f, canvas.clientWidth / 2, canvas.clientHeight / 2);
    if (b) {   // if the frame's top left corner was in view, keep it there: that's where reading starts
      const l = v.x + b.x * v.s, t = v.y + b.y * v.s;
      if (L >= 0 && L < canvas.clientWidth && l < 24) v.x += 24 - l;
      if (T >= 0 && T < canvas.clientHeight && t < 40) v.y += 40 - t;
      apply(false);
    }
  });

  function apply(ease) {
    world.classList.toggle('ease', !!ease && !reduce());
    world.style.transform = `translate(${v.x}px, ${v.y}px) scale(${v.s})`;
    canvas.style.backgroundSize = `${24 * v.s}px ${24 * v.s}px, auto`;
    canvas.style.backgroundPosition = `${v.x}px ${v.y}px, 0 0`;
    if (zoomTag) zoomTag.textContent = Math.round(v.s * 100) + '%';
    if (ease) setTimeout(() => world.classList.remove('ease'), 600);
    hits();
  }
  /* Zoomed out, small controls would be hard to hit. Each one gets an invisible hit area of at least 24px on screen,
     never reaching past the halfway line to its neighbour. */
  const world24 = () => {
    if (innerWidth <= 900) return;
    const f = document.querySelector('.fr.on, .fr.sel') || null, host = f || world;
    const all = [...host.querySelectorAll('button, summary, a[href]')].filter((e) => e.checkVisibility());
    const rs = all.map((e) => e.getBoundingClientRect());
    all.forEach((e, i) => {
      const r = rs[i], old = e.querySelector(':scope > .hit24');
      let need = [Math.max(0, (24 - r.height) / 2), Math.max(0, (24 - r.width) / 2)];
      if (!r.width || (!need[0] && !need[1]) || getComputedStyle(e).display === 'inline') return old && old.remove();
      let up = need[0], dn = need[0], lt = need[1], rt = need[1];
      rs.forEach((q, j) => {
        if (i === j || !q.width || all[i].contains(all[j]) || all[j].contains(all[i])) return;
        if (q.left < r.right + rt && q.right > r.left - lt) { if (q.top >= r.bottom - 1) dn = Math.min(dn, (q.top - r.bottom) / 2); else if (q.bottom <= r.top + 1) up = Math.min(up, (r.top - q.bottom) / 2); }
        if (q.top < r.bottom && q.bottom > r.top) { if (q.left >= r.right - 1) rt = Math.min(rt, (q.left - r.right) / 2); else if (q.right <= r.left + 1) lt = Math.min(lt, (r.left - q.right) / 2); }
      });
      const h = old || document.createElement('i'), px = (n) => -Math.max(0, n) / v.s + 'px';
      h.className = 'hit24'; h.setAttribute('aria-hidden', 'true');
      h.style.inset = `${px(up)} ${px(rt)} ${px(dn)} ${px(lt)}`;
      if (!old) { if (getComputedStyle(e).position === 'static') e.style.position = 'relative'; e.append(h); }
    });
  };
  let hitT = 0;
  const hits = () => { clearTimeout(hitT); hitT = setTimeout(world24, 700); };
  addEventListener('resize', hits);
  function fitTo(b, pad = 70, ease = true) {
    const ra = document.querySelector('.ra-open .ra');   // Little H is reading: keep the frame above his script
    const W = canvas.clientWidth, H = canvas.clientHeight - (ra ? ra.offsetHeight : 0);
    const s0 = Math.min(1.6, Math.max(0.04, Math.min((W - (pad === 70 ? 28 : pad) * 2) / b.w, (H - pad * 2) / b.h)));
    // larger text (accessibility panel): zoom in further, keeping the frame's top left corner in view
    const big = b.name === 'all' ? 1 : textScale, s = s0 * big;
    v = { s, x: (big > 1 ? Math.max(24, (W - b.w * s) / 2) : (W - b.w * s) / 2) - b.x * s, y: (big > 1 ? Math.max(40, (H - b.h * s) / 2) : (H - b.h * s) / 2) - b.y * s };
    apply(ease);
  }
  function fitAll(ease = true) {
    const bs = frames.map(box);
    const x = Math.min(...bs.map((b) => b.x)), y = Math.min(...bs.map((b) => b.y) ) - 30;
    const r = Math.max(...bs.map((b) => b.x + b.w)), btm = Math.max(...bs.map((b) => b.y + b.h));
    fitTo({ x, y, w: r - x, h: btm - y, name: 'all' }, 50, ease);
  }
  function zoomAt(f, cx, cy) {
    const s = Math.min(4, Math.max(0.04, v.s * f));
    v.x = cx - (cx - v.x) * (s / v.s); v.y = cy - (cy - v.y) * (s / v.s); v.s = s;
    apply(false);
  }

  // selection, layers and inspect
  const $ = (s) => document.querySelector(s);
  let sel = null;
  function select(f, zoom) {
    const was = sel; if (sel !== f) play(f);
    sel = f;
    if (was !== f) dispatchEvent(new CustomEvent('mb:frame', { detail: f.id }));   // read.js follows along
    if (tourOn) tourSync(f);
    frames.forEach((o) => o.classList.toggle('sel', o === f));
    tree.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.id === f.id));
    const b = box(f);
    f.dataset.size = `${b.w} × ${b.h}`;
    $('.in-name').textContent = f.dataset.name;
    $('.in-x').textContent = b.x; $('.in-y').textContent = b.y; $('.in-w').textContent = b.w; $('.in-h').textContent = b.h;
    $('.in-fill code').textContent = f.dataset.fill;
    $('.in-sw').style.setProperty('--fill', f.dataset.fill);
    $('.in-note').textContent = f.dataset.note;
    if (zoom) {
      if (stacked()) fold.show(f);
      else fitTo(b);
    }
  }
  // ---------- phones: folded chapters. The page is a list of chapters and each frame opens on its own.
  // An open frame has its own address (#f-…), so the phone's back button returns to the list. ----------
  const fold = (() => {
    const html = document.documentElement, bar = document.querySelector('.mb-bar'), list = document.querySelector('.mb-ix');
    const rest = frames.slice(1), woken = new Set(), q = (s) => bar.querySelector(s);
    const top = (y) => scrollTo({ top: y, behavior: 'instant' });
    const plain = (f) => f.dataset.name.replace(/^(Brief|Brand|Illustration) \/ /, '');
    let cur = null;
    if (stacked()) history.scrollRestoration = 'manual';
    function open(f) {
      const i = rest.indexOf(f); cur = f;
      frames.forEach((o) => o.classList.toggle('open', o === f)); html.classList.add('reading');
      q('.all b').textContent = plain(f); q('.all small').textContent = `${i + 1} of ${rest.length} · See all`;
      q('.pv').disabled = !i; q('.nx').disabled = i === rest.length - 1;
      if (!woken.has(f)) { woken.add(f); dispatchEvent(new Event('resize')); }   // it had no size until now: let it measure itself
      top(0); f.tabIndex = -1; if (!html.classList.contains('ra-open')) f.focus({ preventScroll: true });
    }
    function shut() {
      if (!cur) return; const a = list.querySelector(`a[href="#${cur.id}"]`), reader = html.classList.contains('ra-open'); cur = null;
      html.classList.remove('reading'); frames.forEach((o) => o.classList.remove('open'));
      if (reader || !a) { top(0); return; }
      a.closest('details').open = true; a.focus({ preventScroll: true });
      top(Math.max(0, a.getBoundingClientRect().top + scrollY - innerHeight * .4));   // back in the list, at the frame they just read
    }
    function show(f) {
      if (f === frames[0]) { const mine = history.state && history.state.fold; if (cur) { shut(); if (mine) history.back(); else history.replaceState(null, '', location.pathname + location.search); } top(0); return; }
      if (cur) history.replaceState(history.state, '', '#' + f.id); else history.pushState({ fold: 1 }, '', '#' + f.id);
      open(f);
    }
    function close() {
      if (history.state && history.state.fold) { history.back(); return; }   // popstate shuts it
      history.replaceState(null, '', location.pathname + location.search); select(frames[0], false); shut();
    }
    addEventListener('popstate', () => {
      if (!stacked()) return; const f = rest.find((o) => '#' + o.id === location.hash);
      if (f) { if (f !== cur) { open(f); select(f, false); } } else if (cur) { select(frames[0], false); shut(); }
    });
    q('.pv').addEventListener('click', () => select(rest[rest.indexOf(cur) - 1], true));
    q('.nx').addEventListener('click', () => select(rest[rest.indexOf(cur) + 1], true));
    q('.all').addEventListener('click', close);
    document.querySelector('.skip')?.addEventListener('click', (e) => { if (cur && stacked()) { e.preventDefault(); cur.focus({ preventScroll: true }); top(0); } });
    let landed = false;
    return { show, land() { if (landed) return; landed = true; const f = rest.find((o) => '#' + o.id === location.hash); if (f) { open(f); select(f, false); addEventListener('load', () => setTimeout(() => { if (cur === f && scrollY < 200) top(0); })); } } };
  })();
  window.hpBoard = { go: (f) => f && select(f, true), now: () => sel };
  let lastSec = '';
  frames.forEach((f) => {
    if (f.dataset.sec && f.dataset.sec !== lastSec) {
      lastSec = f.dataset.sec;
      const h = document.createElement('li'); h.className = 'tr-sec'; h.textContent = lastSec; tree.append(h);
    }
    const li = document.createElement('li');
    li.innerHTML = `<button type="button" data-id="${f.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3v18M16 3v18M3 8h18M3 16h18"/></svg>${f.dataset.name}</button>`;
    li.firstChild.addEventListener('click', () => select(f, true));
    tree.append(li);
  });

  // pan by dragging the canvas; a click without a drag selects the frame under it
  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (stacked() || e.button !== 0 || e.target.closest('button, a, input, summary, details[open], [contenteditable], .sw')) return;
    drag = { x: e.clientX, y: e.clientY, vx: v.x, vy: v.y, moved: false, f: e.target.closest('.fr') };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 4) { drag.moved = true; canvas.classList.add('panning'); }
    if (drag.moved) { v.x = drag.vx + dx; v.y = drag.vy + dy; apply(false); }
  });
  const end = () => {
    if (!drag) return;
    if (!drag.moved && drag.f) select(drag.f, false);
    drag = null; canvas.classList.remove('panning');
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  // clicks on the stacked (phone) layout still select
  canvas.addEventListener('click', (e) => { if (stacked()) { const f = e.target.closest('.fr'); if (f) select(f, false); } });

  // scroll pans, ctrl/cmd + scroll (and trackpad pinch) zooms around the pointer
  canvas.addEventListener('wheel', (e) => {
    if (stacked()) return;
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
    else { v.x -= e.deltaX; v.y -= e.deltaY; apply(false); }
  }, { passive: false });

  document.querySelectorAll('.fg-zoom button').forEach((b) => b.addEventListener('click', () => {
    const z = b.dataset.z;
    if (z === 'fit') return fitAll();
    world.classList.add('ease');
    zoomAt(z === '1' ? 1.25 : 0.8, canvas.clientWidth / 2, canvas.clientHeight / 2);
    world.classList.toggle('ease', !reduce()); setTimeout(() => world.classList.remove('ease'), 600);
  }));
  addEventListener('keydown', (e) => {
    if ((e.target instanceof Element && e.target.closest('input, [contenteditable]')) || stacked()) return;
    if (e.shiftKey && e.code === 'Digit1') { e.preventDefault(); fitAll(); }
    if (e.shiftKey && e.code === 'Digit2' && sel) { e.preventDefault(); fitTo(box(sel)); }
    if ((e.key === '+' || e.key === '=') && !e.metaKey && !e.ctrlKey) zoomAt(1.2, canvas.clientWidth / 2, canvas.clientHeight / 2);
    if (e.key === '-' && !e.metaKey && !e.ctrlKey) zoomAt(1 / 1.2, canvas.clientWidth / 2, canvas.clientHeight / 2);
  });

  // colour swatches copy their hex
  let tt;
  document.querySelectorAll('.sw').forEach((s) => s.addEventListener('click', async () => {
    const hex = s.dataset.hex;
    try { await navigator.clipboard.writeText(hex); toast.innerHTML = `<i style="background:${hex}"></i>Copied ${hex}`; }
    catch { toast.innerHTML = `<i style="background:${hex}"></i>${hex}`; }
    toast.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove('on'), 1600);
  }));

  // type specimen: drag the weight from 100 to 900
  const w = document.getElementById('tyW'), out = document.getElementById('tyOut'), live = document.getElementById('tyLive');
  if (w) w.addEventListener('input', () => { live.style.fontWeight = w.value; out.textContent = w.value; });

  // accessibility: WCAG 2.2 contrast ratio for each colour pair, worked out from the real hex values
  const lum = (hex) => {
    const n = parseInt(hex.slice(1), 16), ch = [n >> 16, (n >> 8) & 255, n & 255].map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  document.querySelectorAll('.ax-row').forEach((row) => {
    const a = lum(row.dataset.fg), b = lum(row.dataset.bg);
    const r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    row.querySelector('.ax-r').textContent = r.toFixed(2) + ':1';
    const meter = row.querySelector('.ax-m'); if (meter) { meter.classList.toggle('low', r < 4.5); meter.style.setProperty('--r', Math.min(100, r / 16.45 * 100).toFixed(1) + '%'); }
    const badge = row.querySelector('.ax-b');
    badge.innerHTML = r >= 7 ? '<i>AAA</i><i>AA</i>' : r >= 4.5 ? '<i>AA</i>' : r >= 3 ? '<i class="lg">AA Large</i>' : '<i class="no">Graphics only</i>';
  });

  // the crew: character sheet and the face system, drawn from the same art as the footer
  if (window.HPCrew) {
    const { T, makeFace, arms } = window.HPCrew;
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
    const face = makeFace(rnd);
    const draw = (k, opts, extra = '') => { const [body, f] = T[k]; return `<svg viewBox="-6 -4 112 180" aria-hidden="true">${extra === 'arms' ? arms(f) : ''}${body}${face(f, opts)}</svg>`; };
    document.querySelectorAll('.cs-grid li').forEach((li) => { const p = li.querySelector('.cs-por'); if (T[li.dataset.tool]) p.innerHTML = draw(li.dataset.tool); });
    const faces = [['Smile', { mouth: 0, glasses: false, blush: false }], ['Calm', { mouth: 1, glasses: false, blush: false }], ['Cat smile', { mouth: 2, glasses: false, blush: true }],
      ['Smirk', { mouth: 3, glasses: false, blush: false }], ['Glasses', { mouth: 0, glasses: true, blush: false }], ['Blush', { mouth: 0, glasses: false, blush: true }],
      ['Surprised', { mouth: 0, glasses: false, blush: false }, 'open'], ['Blink', { mouth: 0, glasses: false, blush: false }, 'shut'], ['Hands up!', { mouth: 0, glasses: false, blush: false }, 'open', 'arms']];
    const ul = document.querySelector('.cs-faces');
    if (ul) ul.innerHTML = faces.map(([n, o, cls, ex]) => `<li class="${cls || ''}"><span>${draw('marker', o, ex)}</span>${n}</li>`).join('');
    // mission control: pick a station to put it on the big screen; one switch changes every face
    const mc = document.querySelector('.crew.mc');
    if (mc) {
      const sts = [...mc.querySelectorAll('.mc-st')], scr = mc.querySelector('.mc-scr'), por = mc.querySelector('.mc-por');
      const $m = (c) => mc.querySelector(c);
      let fi = 0, cur = sts[0];
      const pic = (k) => { const [, o, cls, ex] = faces[fi]; return `<span class="${cls || ''}" style="display:contents">${draw(k, o, ex)}</span>`; };
      const paintAll = () => { sts.forEach((b) => { b.querySelector('.mc-sc').innerHTML = pic(b.dataset.tool); }); por.innerHTML = pic(cur.dataset.tool); };
      const show = (b, flick) => {
        cur = b; sts.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        const no = String(sts.indexOf(b) + 1).padStart(2, '0');
        por.innerHTML = pic(b.dataset.tool); por.style.setProperty('--tn', b.style.getPropertyValue('--tn'));
        $m('.mc-n').textContent = b.dataset.n; $m('.mc-j').textContent = b.dataset.j; (b.dataset.brief || '').split('|').forEach((v, i) => { const d = mc.querySelectorAll('.mc-bf dd')[i]; if (d) d.textContent = v; });
        $m('.mc-no').textContent = no; $m('.mc-sn').textContent = no; $m('.mc-cam').textContent = no;
        if (flick) { scr.classList.remove('flick'); void scr.offsetWidth; scr.classList.add('flick'); }
      };
      sts.forEach((b, i) => {
        b.addEventListener('click', () => {
          show(b, true);
          // phones: the big screen sits above the stations, so bring it back into view when it is off screen
          if (matchMedia('(max-width: 900px)').matches) { const r = scr.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight) scrollTo({ top: r.top + scrollY - 70, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm') ? 'auto' : 'smooth' }); }
        });
        b.addEventListener('keydown', (e) => {
          const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
          e.preventDefault(); e.stopPropagation(); const n = sts[(i + d + sts.length) % sts.length]; n.focus(); show(n, true);
        });
      });
      mc.querySelectorAll('.mc-f').forEach((f) => f.addEventListener('click', () => {
        fi = +f.dataset.f; mc.querySelectorAll('.mc-f').forEach((x) => x.setAttribute('aria-pressed', String(x === f))); paintAll();
      }));
      paintAll(); show(sts[0], false);
    }
  }

  // only a real change of window size re-fits the canvas, and it keeps the frame you were on
  let rz, rw = innerWidth, rh = innerHeight;
  addEventListener('resize', () => {
    clearTimeout(rz); rz = setTimeout(() => {
      if (rw === innerWidth && rh === innerHeight) return; rw = innerWidth; rh = innerHeight;
      if (stacked()) return;
      if (sel && sel !== frames[0]) fitTo(box(sel), 70, false); else firstView();
    }, 150);
  });
  // open on the first row (Cover and Logo) at a readable size; Fit shows the whole board
  const firstView = () => { const a = box(frames[0]), b = box(frames[1] || frames[0]); fitTo({ x: a.x, y: a.y - 30, w: Math.max(a.x + a.w, b.x + b.w) - a.x, h: Math.max(a.h, b.h) + 30 }, 50, false); };
  // Cover: facts read from the page itself, so they stay true as the file grows
  (() => {
    const set = (sel, t) => { const el = document.querySelector(sel); if (el) el.textContent = t; };
    set('.cv-n-fr', frames.length);
    set('.cv-n-ch', new Set(frames.map((f) => f.dataset.sec).filter(Boolean)).size);
    const d = new Date(document.lastModified);
    if (!isNaN(d)) set('.cv-n-ed', d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }));
    const em = document.querySelector('.cover h1 em'), tag = document.querySelector('.cv-size');
    if (em && tag) { const cs = getComputedStyle(em); tag.textContent = `Chivo ${cs.fontWeight} · ${Math.round(parseFloat(cs.fontSize))} px · #FF8A65`; }
  })();
  // Never clip a frame: fonts and text size differ between browsers, so after fonts load,
  // any frame whose content is taller than its box grows, and everything below moves down.
  // grow frames whose content overflows (and shrink them back once web fonts settle);
  // always measured from each frame's original height and position, so it can run any number of times
  function fitHeights() {
    const els = [...world.querySelectorAll('.fr, .sec-tag')];
    els.forEach((el) => { if (el.dataset.y0 === undefined) el.dataset.y0 = num(el, 'y'); });
    frames.forEach((f) => { if (f.dataset.h0 === undefined) f.dataset.h0 = num(f, 'h'); });
    const before = frames.map((f) => num(f, 'h') + ',' + num(f, 'y')).join();
    const grow = new Map();
    frames.forEach((f) => {
      const body = f.querySelector('.fr-body'); if (!body) return;
      f.style.setProperty('--h', f.dataset.h0);
      const extra = Math.ceil(body.scrollHeight - body.clientHeight);
      grow.set(f, extra > 1 ? extra + 16 : 0);
    });
    const y0 = (el) => +el.dataset.y0;
    const rows = [...new Set(frames.map(y0))].sort((a, b) => a - b)
      .map((y) => [y, Math.max(0, ...frames.filter((f) => y0(f) === y).map((f) => grow.get(f)))]);
    els.forEach((el) => {
      const y = y0(el), shift = rows.reduce((t, [ry, g]) => t + (ry < y ? g : 0), 0);
      el.style.setProperty('--y', y + shift);
    });
    frames.forEach((f) => f.style.setProperty('--h', +f.dataset.h0 + grow.get(f)));
    return frames.map((f) => num(f, 'h') + ',' + num(f, 'y')).join() !== before;
  }
  const start = () => { fitHeights(); if (!stacked()) firstView(); if (!sel || !stacked()) select(frames[0], false); land(); };
  // a link straight to a frame (moodboard.html#f-a11y): undo the browser's own scroll and zoom to it, until the visitor takes over
  let moved = false; ['pointerdown', 'wheel', 'keydown'].forEach((n) => addEventListener(n, () => { moved = true; }, { capture: true, passive: true }));
  function land() {
    if (stacked()) return fold.land();
    const f = !moved && !stacked() && frames.find((o) => '#' + o.id === location.hash); if (!f) return;
    canvas.scrollTop = canvas.scrollLeft = 0; select(f, true);
  }
  addEventListener('hashchange', () => { moved = false; land(); });
  addEventListener('load', () => { if (fitHeights() && sel) select(sel, false); land(); });
  if (document.fonts) document.fonts.addEventListener('loadingdone', () => { if (fitHeights() && sel) select(sel, false); land(); });
  // phones and tablets: a jump-to-frame menu in the top bar
  const jump = document.createElement('select');
  jump.className = 'mb-jump'; jump.setAttribute('aria-label', 'Jump to a frame');
  const groups = [];
  frames.forEach((f) => { const g = f.dataset.sec || ''; if (!groups.length || groups[groups.length - 1][0] !== g) groups.push([g, []]); groups[groups.length - 1][1].push(f); });
  jump.innerHTML = '<option value="">Jump to…</option>' + groups.map(([g, fs]) => `<optgroup label="${g}">${fs.map((f) => `<option value="${f.id}">${f.dataset.name}</option>`).join('')}</optgroup>`).join('');
  jump.addEventListener('change', () => { const f = document.getElementById(jump.value); if (f) select(f, true); jump.value = ''; });
  const right = document.querySelector('.fg-top .fg-right') || document.querySelector('.fg-top');
  if (right) right.prepend(jump);
  // ---------- micro-animations: selecting a frame "plays" it ----------
  function play(f) {
    if (!f || reduce() || document.documentElement.classList.contains('calm')) return;
    f.classList.remove('is-playing'); void f.offsetWidth; f.classList.add('is-playing');
    clearTimeout(f._pt); f._pt = setTimeout(() => f.classList.remove('is-playing'), 4500);
    f.querySelectorAll('.ax-r').forEach((el) => {
      const end = parseFloat(el.dataset.r || el.textContent); if (!end) return;
      el.dataset.r = end; const t0 = performance.now(), dur = 900;
      const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = (k < 1 ? (1 + (end - 1) * e) : end).toFixed(2) + ':1'; if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  }
  // stagger index for animated children
  ['.dx-grid', '.toc-list', '.hd-list', '.vp-list', '.principles ol', '.dr-list', '.nb-tab tbody', '.dl-grid', '.tl-row', '.sm-flow', '.sw-ratio', '.ly-cols', '.ly-mini']
    .forEach((sel) => world.querySelectorAll(sel).forEach((p) => [...p.children].forEach((c, i) => c.style.setProperty('--i', i))));
  world.querySelectorAll('.ax2-checks').forEach((p) => p.querySelectorAll('li').forEach((c, i) => c.style.setProperty('--i', i)));
  // phones: frames play once as they scroll into view
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && stacked()) { play(e.target); io.unobserve(e.target); } }), { threshold: 0.3 });
    frames.forEach((f) => io.observe(f));
  }

  // Voice & tone: corporate mode rewrites the lines into the voice the site avoids
  const vs = world.querySelector('.vo-switch');
  if (vs) {
    const vo = vs.closest('.voice'), cap = vo.querySelector('.vo-cap');
    const lines = [...vo.querySelectorAll('.yes')], words = [...vo.querySelectorAll('.vo-words li')];
    const human = lines.map((p) => p.lastChild.textContent), humanW = words.map((w) => w.textContent);
    const corp = ['Please contact our team at your earliest convenience.', 'Thank you for visiting our website. We value your interest.', 'Status: available for new opportunities.'];
    const corpW = ['Professional', 'Dynamic', 'Results-driven', 'Synergistic', 'Best-in-class'];
    const type = (node, text) => {
      if (reduce()) { node.textContent = text; return; }
      let n = 0; clearInterval(node._ti);
      node._ti = setInterval(() => { n += 2; node.textContent = text.slice(0, n); if (n >= text.length) clearInterval(node._ti); }, 16);
    };
    vs.addEventListener('click', () => {
      const on = vs.getAttribute('aria-pressed') !== 'true';
      vs.setAttribute('aria-pressed', on); vo.classList.toggle('corp', on);
      lines.forEach((p, i) => { p.firstChild.textContent = on ? 'Corp' : 'Say'; type(p.lastChild, on ? corp[i] : human[i]); });
      words.forEach((w, i) => { w.textContent = on ? corpW[i] : humanW[i]; });
      cap.textContent = on ? 'Every site says this. Nobody remembers it.' : '';
    });
  }
  // Layout: grid overlay toggle
  world.querySelectorAll('.ly-tog').forEach((b) => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', on); b.textContent = on ? 'Grid on' : 'Grid off';
    b.closest('.ly-block').querySelector('.ly-grid').classList.toggle('on', on);
  }));
  // Colour: hovering a swatch lights its share of the proportions bar
  const ratio = [...world.querySelectorAll('.sw-ratio i')];
  world.querySelectorAll('.sw[data-hex]').forEach((sw) => {
    const seg = ratio.find((i) => i.style.getPropertyValue('--c').trim().toLowerCase() === sw.dataset.hex.toLowerCase());
    if (!seg) return;
    const on = () => seg.classList.add('hl'), off = () => seg.classList.remove('hl');
    sw.addEventListener('mouseenter', on); sw.addEventListener('focus', on);
    sw.addEventListener('mouseleave', off); sw.addEventListener('blur', off);
  });
  // Accessibility: try the settings on a sample card
  world.querySelectorAll('.try-btns button').forEach((b) => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', on);
    b.closest('.try').querySelector('.try-card').classList.toggle(b.dataset.t, on);
  }));
  // Contents: hovering a chapter lights its label on the canvas
  world.querySelectorAll('.toc-list a, .hd-list a').forEach((a) => {
    const f = document.getElementById(a.getAttribute('href').slice(1));
    const tag = f && f.previousElementSibling && f.previousElementSibling.classList.contains('sec-tag') ? f.previousElementSibling : null;
    if (!tag) return;
    const on = () => tag.classList.add('hl'), off = () => tag.classList.remove('hl');
    a.addEventListener('mouseenter', on); a.addEventListener('focus', on); a.addEventListener('mouseleave', off); a.addEventListener('blur', off);
  });

  // ---------- guided tour: a Previous / Next bar that appears only after "Take the tour" ----------
  var tourOn = false;
  const tourEl = document.querySelector('.tour');
  let tourI = 0;
  // the strip: one cell per frame, grouped by chapter; click a cell to jump there
  const seen = new Set(), cells = [], chLabels = [];
  if (tourEl) {
    const strip = tourEl.querySelector('.tour-strip'), chs = tourEl.querySelector('.tour-chs'), groups = [];
    frames.forEach((f, i) => { const g = f.dataset.sec || ''; if (!groups.length || groups[groups.length - 1].sec !== g) groups.push({ sec: g, items: [] }); groups[groups.length - 1].items.push(i); });
    groups.forEach((g) => {
      const box = document.createElement('span'); box.className = 'tour-g'; box.style.flex = g.items.length;
      g.items.forEach((i) => { const c = document.createElement('i'); c.title = frames[i].dataset.name; c.addEventListener('click', () => tourGo(i)); box.appendChild(c); cells[i] = c; });
      strip.appendChild(box);
      const l = document.createElement('span'); l.style.flex = g.items.length; l.textContent = g.sec.slice(0, 2); chs.appendChild(l);
      g.items.forEach((i) => { chLabels[i] = l; });
    });
  }
  function tourSync(f) {
    if (!tourEl) return;
    tourI = frames.indexOf(f); const last = tourI === frames.length - 1;
    const sec = (f.dataset.sec || '').replace(/&amp;/g, '&');
    tourEl.querySelector('.tour-ch').textContent = sec;
    tourEl.querySelector('.tour-name').textContent = f.dataset.name;
    tourEl.querySelector('.tour-n').textContent = `${String(tourI + 1).padStart(2, '0')}/${frames.length}`;
    seen.add(tourI);
    cells.forEach((c, i) => { c.classList.toggle('on', i === tourI); c.classList.toggle('seen', i !== tourI && seen.has(i)); });
    chLabels.forEach((l) => l.classList.remove('on')); if (chLabels[tourI]) chLabels[tourI].classList.add('on');
    tourEl.querySelector('.tour-prev').disabled = tourI === 0;
    const next = tourEl.querySelector('.tour-next');
    next.innerHTML = last ? 'Back to portfolio <span aria-hidden="true">→</span>' : 'Next <span aria-hidden="true">→</span>';
    tourEl.querySelector('.tour-again').hidden = !last;
    tourEl.querySelector('.tour-live').textContent = `${f.dataset.name}, ${tourI + 1} of ${frames.length}`;
  }
  function tourGo(i) { select(frames[Math.max(0, Math.min(frames.length - 1, i))], true); }
  function tourStart(i) { if (!tourEl) return; tourOn = true; tourEl.hidden = false; tourGo(i); }
  function tourEnd() { tourOn = false; if (tourEl) tourEl.hidden = true; }
  if (tourEl) {
    tourEl.querySelector('.tour-prev').addEventListener('click', () => tourGo(tourI - 1));
    tourEl.querySelector('.tour-next').addEventListener('click', () => {
      if (tourI === frames.length - 1) { location.href = 'index.html'; return; }
      tourGo(tourI + 1);
    });
    tourEl.querySelector('.tour-again').addEventListener('click', () => tourGo(0));
    tourEl.querySelector('.tour-x').addEventListener('click', () => { tourEnd(); const go = document.querySelector('.cv-go'); if (go && !stacked()) go.focus({ preventScroll: true }); });
    document.querySelectorAll('.cv-go').forEach((a) => a.addEventListener('click', (e) => {
      e.preventDefault(); e.stopPropagation();
      const to = document.getElementById(a.getAttribute('href').slice(1));
      if (stacked()) { select(to, true); return; }   // phones: the bar under each frame is the tour
      tourStart(Math.max(0, frames.indexOf(to)));
    }));
    addEventListener('keydown', (e) => {
      if (!tourOn || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target instanceof Element && e.target.closest('input, select, textarea, [contenteditable]')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); if (tourI < frames.length - 1) tourGo(tourI + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); tourGo(tourI - 1); }
      else if (e.key === 'Escape') { tourEnd(); }
    });
  }

  // contents links and in-frame links jump to a frame instead of changing the URL
  world.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#f-"]'); if (!a) return;
    const f = document.getElementById(a.getAttribute('href').slice(1)); if (!f) return;
    e.preventDefault(); select(f, true);
  });
  // Heramb's "why" pins: one open at a time; on phones they all show open
  const pins = [...world.querySelectorAll('details.why')];
  pins.forEach((d) => d.addEventListener('toggle', () => { if (d.open && !stacked()) pins.forEach((o) => { if (o !== d) o.open = false; }); }));
  const pinMode = () => pins.forEach((d) => { d.open = stacked(); });
  pinMode(); addEventListener('resize', pinMode);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(start); else start();
  start();
})();

/* Going back to the portfolio without rebuilding it. If the visitor came here from the portfolio,
   step back in history so the browser restores the page exactly as it was; otherwise leave a note
   so the portfolio shows itself finished instead of playing the build again. */
(() => {
  let fromSite = false;
  try {
    const r = document.referrer && new URL(document.referrer);
    fromSite = !!r && r.origin === location.origin && /\/(index\.html)?$/.test(r.pathname);
  } catch (e) {}
  const seen = () => { try { return sessionStorage.getItem('hp-studio-seen') === '1'; } catch (e) { return false; } };
  document.querySelectorAll('a[href^="index.html"]').forEach((a) => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const plain = a.getAttribute('href') === 'index.html';
    if (plain && fromSite && history.length > 1) { e.preventDefault(); history.back(); return; }
    if (!seen()) return;
    try {
      const prev = JSON.parse(sessionStorage.getItem('hp-return') || 'null');
      sessionStorage.setItem('hp-return', JSON.stringify({ y: plain && prev ? prev.y : 0, t: Date.now() }));
    } catch (err) {}
  }));
})();

/* Brief: flip a visitor pass to its departures board */
(() => {
  document.querySelectorAll('.vp-turn').forEach((b) => b.addEventListener('click', () => {
    const p = b.closest('.vp'), on = p.classList.toggle('is-flipped');
    const front = p.querySelector('.vp-front'), back = p.querySelector('.vp-back');
    b.setAttribute('aria-pressed', String(on));
    b.querySelector('.vp-tl').textContent = on ? 'Flip back' : 'Flip';
    front.inert = on; back.inert = !on;
    front.setAttribute('aria-hidden', String(on)); back.setAttribute('aria-hidden', String(!on));
  }));
})();

/* Why redesign: open the old site's polaroid full size */
(() => {
  document.querySelectorAll('.bl-zoom').forEach((btn) => btn.addEventListener('click', () => {
    const img = btn.querySelector('img');
    const d = document.createElement('dialog');
    d.className = 'lb-dlg'; d.setAttribute('aria-label', 'The old site, full size');
    d.innerHTML = `<img src="${img.getAttribute('src')}" width="1440" height="900" alt="${img.alt}"><p>The old site’s home page, 1440 × 900.</p><button type="button" class="lb-x" aria-label="Close">✕</button>`;
    document.body.appendChild(d);
    const close = () => d.close();
    d.querySelector('.lb-x').addEventListener('click', close);
    d.addEventListener('click', (e) => { if (e.target === d) close(); });
    d.addEventListener('keydown', (e) => e.stopPropagation());
    d.addEventListener('close', () => { d.remove(); btn.focus(); });
    d.showModal(); d.querySelector('.lb-x').focus();
  }));
})();

/* Then vs now: Little H sits on the window holding a rope. Pull the sheet off: he drops down the rope and the old site
   (the dust sheet) comes down with him. Put it back: he climbs up and the sheet rises behind him.
   The sheet is the old screenshot on a bending triangle mesh; reduced motion or calm mode just fades. */
(() => {
  const box = document.querySelector('.then.rn'); if (!box) return;
  const wrap = box.querySelector('.rn-wrap'), win = box.querySelector('.rn-win'), bar = box.querySelector('.rn-bar'), stage = box.querySelector('.rn-stage');
  const old = box.querySelector('.rn-old'), nu = box.querySelector('.rn-new'), cv = box.querySelector('.rn-cv'), cx = cv.getContext('2d'), go = box.querySelector('.rn-go');
  const clip = box.querySelector('.rn-clip'), lhBox = box.querySelector('.rn-lh'), lh = box.querySelector('.rn-fm');
  const armL = lh.querySelector('.arm-l'), armR = lh.querySelector('.arm-r'), legL = lh.querySelector('.leg-l'), legR = lh.querySelector('.leg-r');
  const [r1, r2, t1, t2] = box.querySelectorAll('.rn-rope path');
  const bub = box.querySelector('.rn-bub'), p1 = box.querySelector('.rn-p1'), p2 = box.querySelector('.rn-p2'), cap = box.querySelector('.rn-cap'), ver = box.querySelector('.rn-ver');
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
  const SAY = { old: 'Renovation in progress. <b>Mind the paint!</b> 🚧', fall: 'Wheeee—', done: 'Ta-da! <b>Renovation complete</b> ✓', back: 'Hup… hup… hup…' };
  const TXT = {
    old: ['This is the old site, the one in the letter. It had a good run.', 'The new one is under the dust sheet, and Little H is up top with a rope.', 'Pull the sheet off', 'Old site, 1440 × 900. Click it, or the button, for the big unveiling.', 'Old'],
    new: ['This is the new site. Same address, same screen size, unveiled by the foreman himself.', 'Miss the old one? Little H can climb back up and bring it back.', 'Put the sheet back <span aria-hidden="true">↺</span>', 'New site, 1440 × 900, in day mode.', 'Now'],
  };
  const setState = (k) => {
    const t = TXT[k]; p1.textContent = t[0]; p2.textContent = t[1]; go.innerHTML = t[2]; cap.textContent = t[3]; ver.textContent = t[4];
    box.classList.toggle('is-new', k === 'new');
    old.toggleAttribute('aria-hidden', k === 'new'); nu.toggleAttribute('aria-hidden', k !== 'new');
  };
  const say = (html) => { if (bub.innerHTML === html) return; bub.innerHTML = html; bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop'); };
  const cl = (v) => Math.max(0, Math.min(1, v)), ease = (v) => (v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);
  // layout, in the wrap's own (unscaled) pixels
  let W, H, BAR, FW, S, FMH, CX, SIT, PEEK, HOOK;
  const measure = () => {
    W = win.offsetWidth; BAR = bar.offsetHeight; H = stage.offsetHeight; FW = lhBox.offsetWidth; S = FW / 60; FMH = 98 * S;
    CX = W - FW * .78; SIT = -81 * S + 1; PEEK = BAR + H - FMH * .42; HOOK = [W - 5, 4];
  };
  const rotP = (p, o, deg) => { const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [o[0] + (p[0] - o[0]) * c - (p[1] - o[1]) * s, o[1] + (p[0] - o[0]) * s + (p[1] - o[1]) * c]; };
  // put him at (CX, top), turned by rot; return where his right hand is
  const place = (top, rot, armR_deg) => {
    lhBox.style.left = `${CX - FW / 2 - clip.offsetLeft}px`; lhBox.style.top = `${top - clip.offsetTop}px`; lh.style.rotate = `${rot}deg`;
    const h = rotP([48.4, 68.5], [43, 52], armR_deg), local = [h[0] * S, (h[1] + 8) * S];
    const r = rotP(local, [FW / 2, FMH * .6], rot);
    return [CX - FW / 2 + r[0], top + r[1]];
  };
  const pose = (al, ar, ll, lr) => {
    armL.setAttribute('transform', `rotate(${al} 17 52)`); armR.setAttribute('transform', `rotate(${ar} 43 52)`);
    legL.setAttribute('transform', `rotate(${ll} 25 73)`); legR.setAttribute('transform', `rotate(${lr} 35 73)`);
  };
  const rope = (h, tail) => {
    const d = `M${HOOK[0]} ${HOOK[1]} Q ${(HOOK[0] + h[0]) / 2 + 4} ${(HOOK[1] + h[1]) / 2 + 8} ${h[0]} ${h[1]}`;
    r1.setAttribute('d', d); r2.setAttribute('d', d);
    const td = tail ? `M${h[0]} ${h[1]} C ${h[0] + 14 * S} ${h[1] + 30 * S} ${h[0] - 22 * S} ${h[1] + 44 * S} ${h[0] - 6 * S} ${h[1] + 86 * S}` : '';
    t1.setAttribute('d', td); t2.setAttribute('d', td);
  };
  const bubAt = (top) => {
    const right = CX - FW / 2 - 6, b = Math.max(-FMH * .7, Math.min(BAR + H - 12, top + FMH * .32));
    bub.style.left = `${right - bub.offsetWidth}px`; bub.style.top = `${b - bub.offsetHeight}px`;
  };
  const sitPose = () => { lhBox.classList.add('is-sit'); const h = place(SIT, 0, -62); rope(h, true); bubAt(SIT); };
  const peekPose = () => { lhBox.classList.remove('is-sit'); pose(130, -130, 0, 0); const h = place(PEEK, 0, -130); rope(h, false); bubAt(PEEK); };
  const rest = () => { measure(); box.classList.contains('is-new') ? peekPose() : sitPose(); };
  // the sheet: its top edge follows his hand down (g = how far it has come down), the far corner sags behind
  const GX = 40, GY = 25;
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * d); cv.height = Math.round(H * d); cx.setTransform(d, 0, 0, d, 0, 0); };
  const tri = (a, b, c, ua, ub, uc, shade) => {
    const mx = (a[0] + b[0] + c[0]) / 3, my = (a[1] + b[1] + c[1]) / 3;
    const ex = (p) => { const dx = p[0] - mx, dy = p[1] - my, l = Math.hypot(dx, dy) || 1; return [p[0] + dx / l * .7, p[1] + dy / l * .7]; };
    const A = ex(a), B = ex(b), C = ex(c);
    cx.save(); cx.beginPath(); cx.moveTo(A[0], A[1]); cx.lineTo(B[0], B[1]); cx.lineTo(C[0], C[1]); cx.closePath(); cx.clip();
    const [u0, v0] = ua, [u1, v1] = ub, [u2, v2] = uc, d = (u1 - u0) * (v2 - v0) - (u2 - u0) * (v1 - v0);
    const m11 = ((b[0] - a[0]) * (v2 - v0) - (c[0] - a[0]) * (v1 - v0)) / d, m12 = ((b[1] - a[1]) * (v2 - v0) - (c[1] - a[1]) * (v1 - v0)) / d;
    const m21 = ((c[0] - a[0]) * (u1 - u0) - (b[0] - a[0]) * (u2 - u0)) / d, m22 = ((c[1] - a[1]) * (u1 - u0) - (b[1] - a[1]) * (u2 - u0)) / d;
    cx.transform(m11, m12, m21, m22, a[0] - m11 * u0 - m21 * v0, a[1] - m12 * u0 - m22 * v0);
    cx.drawImage(old, 0, 0, W, H);
    if (shade) { cx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); cx.fillStyle = shade; cx.fill(); }
    cx.restore();
  };
  const sheet = (g) => {
    cx.clearRect(0, 0, W, H); if (g >= H + 4) return;
    const k = W / 940, sw = Math.sin(Math.PI * cl(g / (H + 40))), pts = [], sh = [];
    for (let j = 0; j <= GY; j++) for (let i = 0; i <= GX; i++) {
      const u = i / GX * W, v = j / GY * H, dxn = Math.abs(CX - u) / W, ph = v / H * 7 + g / k * .035 + dxn * 4, rip = sw * (5 + 16 * dxn) * k * Math.sin(ph);
      pts.push([u + (CX - u) * .1 * sw + rip, v + g * (1 - .32 * dxn * sw) + rip * .25]); sh.push(sw * Math.cos(ph) * (.4 + dxn) * .7);
    }
    const P = (i, j) => pts[j * (GX + 1) + i], U = (i, j) => [i / GX * W, j / GY * H], Sh = (i, j) => sh[j * (GX + 1) + i];
    for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) {
      const a = P(i, j), b = P(i + 1, j), c = P(i, j + 1), d = P(i + 1, j + 1);
      if (Math.min(a[1], b[1], c[1], d[1]) > H + 10) continue;
      const s = (Sh(i, j) + Sh(i + 1, j + 1)) / 2, shade = Math.abs(s) > .03 ? (s > 0 ? `rgba(255,255,255,${(s * .14).toFixed(3)})` : `rgba(0,0,0,${(-s * .2).toFixed(3)})`) : null;
      tri(a, b, c, U(i, j), U(i + 1, j), U(i, j + 1), shade); tri(b, d, c, U(i + 1, j), U(i + 1, j + 1), U(i, j + 1), shade);
    }
  };
  // pull: hop off (0–.12), drop with the sheet (.12–.72), out of sight, then peek up from the bottom (.8–1)
  const down = (t) => {
    const hop = cl(t / .12), fall = cl((t - .12) / .6), peek = ease(cl((t - .8) / .2));
    let top = SIT - Math.sin(Math.PI * hop) * 10 * S + fall * fall * (BAR + H + FMH + 40 - SIT), rot = Math.sin(fall * 9) * 6;
    if (t >= .8) { top = BAR + H + 30 + (PEEK - BAR - H - 30) * peek; rot = 0; }
    pose(130, -130, t < .12 ? 14 * Math.sin(t * 60) : fall * 22, t < .12 ? -14 * Math.sin(t * 60) : -fall * 16);
    const h = place(top, rot, -130); rope(h, false);
    sheet(t < .8 ? Math.max(0, h[1] - BAR) : H + 10);
    say(t < .8 ? SAY.fall : SAY.done); bubAt(top);
  };
  // put back: climb hand over hand from the peek to the seat; the sheet's top edge rises with his hand
  const up = (p) => {
    const e = ease(p), top = PEEK + (SIT - PEEK) * e, c = Math.sin(p * 40);
    pose(130 + 25 * c, -(130 - 25 * c), 8 * Math.sin(p * 30), -8 * Math.sin(p * 30));
    const h = place(top, 0, -(130 - 25 * c)); rope(h, false);
    sheet(Math.max(0, h[1] - BAR)); say(SAY.back); bubAt(top);
  };
  let raf = 0;
  const run = (forward) => {
    cancelAnimationFrame(raf); measure();
    if (still() || !old.complete || !old.naturalWidth) { setState(forward ? 'new' : 'old'); rest(); say(forward ? SAY.done : SAY.old); bubAt(forward ? PEEK : SIT); return; }
    go.disabled = true; size(); box.classList.add('is-busy'); lhBox.classList.remove('is-sit');
    if (!forward) { box.classList.remove('is-new'); ver.textContent = 'Old'; }
    const DUR = forward ? 2300 : 2600, t0 = performance.now();
    const tick = (now) => {
      const e = Math.min(1, (now - t0) / DUR); forward ? down(e) : up(e);
      if (e < 1) { raf = requestAnimationFrame(tick); return; }
      cx.clearRect(0, 0, W, H); box.classList.remove('is-busy'); go.disabled = false;
      setState(forward ? 'new' : 'old'); rest(); say(forward ? SAY.done : SAY.old); bubAt(forward ? PEEK : SIT);
    };
    raf = requestAnimationFrame(tick);
  };
  setState('old'); rest();
  addEventListener('load', rest); addEventListener('resize', () => { if (!box.classList.contains('is-busy')) rest(); });
  if (document.fonts) document.fonts.ready.then(rest);
  go.addEventListener('click', (e) => { e.stopPropagation(); run(!box.classList.contains('is-new')); });
  stage.addEventListener('click', () => { if (!box.classList.contains('is-new') && !go.disabled) run(true); });
})();

/* Process timeline: a record. Tracks, the grooves and Play all move the same needle.
   A picked track stays put; only Play moves on by itself, and Stop is always there. */
(() => {
  const box = document.querySelector('.vn'); if (!box) return;
  const $ = (s) => box.querySelector(s), tracks = [...box.querySelectorAll('.vn-t')], arm = $('.vn-arm'), ring = $('.vn-ring'), note = $('.vn-note'), play = $('.vn-play'), svg = $('.vn-svg');
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
  const PV = [372, 128], C = [180, 253], L = 199, D = Math.hypot(PV[0] - C[0], PV[1] - C[1]), A0 = Math.atan2(C[1] - PV[1], C[0] - PV[0]);
  const angle = (r) => (A0 - Math.acos((D * D + L * L - r * r) / (2 * D * L))) * 180 / Math.PI;
  const side = (t) => t.querySelector('i').textContent[0], on = (s) => tracks.filter((t) => side(t) === s);
  const radius = (t) => { const g = on(side(t)); return 144 - (g.indexOf(t) + .5) * 82 / g.length; };
  let cur = null, face = 'A', timer = 0, flipT = 0, auto = false;
  const label = (s) => { $('.vn-side').textContent = 'Side ' + s; $('.vn-mon').textContent = s === 'A' ? 'November' : 'December'; };
  const needle = (r) => arm.style.setProperty('--a', angle(r).toFixed(2) + 'deg');
  const drop = (t) => { const r = radius(t); needle(r); ring.style.r = r + 'px'; box.classList.add('has-track'); };
  const button = () => { play.innerHTML = box.classList.contains('is-on') ? '<span aria-hidden="true">■</span> <b>Stop</b>' : '<span aria-hidden="true">▶</span> <b>Play</b>'; };
  const pick = (t) => {
    cur = t; tracks.forEach((x) => x === t ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current'));
    note.textContent = t.dataset.n; box.classList.add('is-on'); button(); clearTimeout(flipT);
    const s = side(t);
    if (s === face || still()) { face = s; label(s); box.classList.remove('is-flip'); drop(t); return; }
    face = s; needle(175); box.classList.remove('has-track', 'is-flip'); void box.offsetWidth; box.classList.add('is-flip');
    flipT = setTimeout(() => { label(s); flipT = setTimeout(() => { box.classList.remove('is-flip'); drop(t); }, 280); }, 280);
  };
  const stop = () => { auto = false; clearTimeout(timer); box.classList.remove('is-on'); button(); };
  const next = () => { timer = setTimeout(() => { const i = tracks.indexOf(cur) + 1; if (i >= tracks.length) { stop(); return; } pick(tracks[i]); next(); }, 6000); };
  play.addEventListener('click', (e) => {
    e.stopPropagation();
    if (box.classList.contains('is-on')) { stop(); return; }
    auto = true; here.remove(); pick(cur && cur !== tracks[tracks.length - 1] ? cur : tracks[0]); next();
  });
  // on a phone the record can be scrolled away, so the note also opens under the track you tapped
  const here = document.createElement('p'); here.className = 'vn-here'; here.setAttribute('aria-hidden', 'true');
  const choose = (t, tap) => {
    auto = false; clearTimeout(timer); here.remove(); pick(t);
    if (tap && note.getBoundingClientRect().bottom < 90) { here.textContent = t.dataset.n; t.after(here); }
  };
  tracks.forEach((t) => t.addEventListener('click', () => choose(t, true)));
  svg.addEventListener('click', (e) => {
    const b = svg.getBoundingClientRect(), k = 404 / b.width, r = Math.hypot((e.clientX - b.left) * k + 8 - C[0], (e.clientY - b.top) * k - C[1]);
    if (r > 151 || r < 52) return;
    const g = on(face); choose(g[Math.max(0, Math.min(g.length - 1, Math.floor((144 - r) / 82 * g.length)))]);
  });
  // leaving the frame lifts the needle, so nothing keeps moving off screen
  new IntersectionObserver((en) => { if (!en[0].isIntersecting && box.classList.contains('is-on')) stop(); }).observe(box);
  needle(175); note.textContent = 'The whole build, 16 November to 13 December. Press Play, or pick a day.';
})();

/* Moodboard: the usual suspects. Pick one and its case file opens; all eight turn out to be guilty. */
(() => {
  const box = document.querySelector('.lu'); if (!box) return;
  const $ = (s) => box.querySelector(s), btns = [...box.querySelectorAll('.lu-b')], line = $('.lu-line'), row = $('.lu-row'), file = $('.lu-case'), sub = $('.lu-sub'), free = $('.lu-free'), name = $('#lu-n'), next = $('.lu-next'), go = $('.lu-go');
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
  const START = sub.textContent, TALES = ['NOTME!', 'WASHIM', 'WHOME?'];
  let cur = 0, tale = 0, sx = 0;
  const guilty = () => btns.filter((b) => b.parentNode.classList.contains('is-guilty')).length;
  const left = () => { for (let i = 1; i < btns.length; i++) { const n = (cur + i) % btns.length; if (!btns[n].parentNode.classList.contains('is-guilty')) return n; } return -1; };
  const status = () => {
    const n = guilty();
    sub.textContent = !n ? START : n < btns.length ? `${n} of ${btns.length} found guilty. Who’s next?` : 'Case closed. They all did it.';
    free.hidden = n < btns.length;
  };
  // typed answers: each letter lands in turn; screen readers get the plain sentence
  const type = (el, text, t) => {
    const full = document.createElement('span'), typed = document.createElement('span');
    full.className = 'vo-sr'; full.textContent = text; typed.className = 'lu-type'; typed.setAttribute('aria-hidden', 'true');
    typed.append(...[...text].map((c) => { const k = document.createElement('i'); k.textContent = c; k.style.setProperty('--t', (t += 13) + 'ms'); return k; }));
    el.replaceChildren(full, typed); return t;
  };
  const open = (i) => {
    const b = btns[i], first = file.hidden; cur = i; if (first) sx = row.scrollLeft;
    if (i === 2) { tale = (tale + 1) % TALES.length; b.querySelectorAll('.lu-f').forEach((t, k) => { t.textContent = TALES[tale][k]; }); }
    const art = b.querySelector('.lu-art').cloneNode(true), h = +art.dataset.h;
    art.setAttribute('viewBox', `-84 ${-h - 6} 168 ${h + 14}`); art.setAttribute('preserveAspectRatio', 'xMidYMax meet');
    $('.lu-who').replaceChildren(art);
    // the mugshot is the same drawing, cropped to the face
    const mug = b.querySelector('.lu-art').cloneNode(true); mug.setAttribute('viewBox', `-62 ${-h - 8} 124 150`); mug.setAttribute('preserveAspectRatio', 'xMidYMin slice'); $('.lu-ph').replaceChildren(mug);
    $('.lu-say').textContent = '“' + b.dataset.say + '”'; name.textContent = b.dataset.n;
    $('.lu-no').textContent = '00' + (i + 1); $('.lu-hi').textContent = (+b.dataset.px).toLocaleString('en') + ' px';
    let t = 450; t = type($('.lu-ch'), b.querySelector('.lu-c').textContent, t); t = type($('.lu-re'), b.dataset.real, t + 120); t = type($('.lu-be'), b.dataset.bec, t + 120);
    file.style.setProperty('--done', t + 200 + 'ms');
    go.textContent = b.dataset.go; go.setAttribute('href', b.dataset.href);
    b.parentNode.classList.add('is-guilty'); next.textContent = left() < 0 ? 'Close the case' : 'Next suspect';
    file.hidden = false; line.inert = true; box.classList.add('is-open');
    file.classList.remove('in'); void file.offsetWidth; file.classList.add('in');
    name.focus({ preventScroll: true });
    const y = box.getBoundingClientRect().top; if (matchMedia('(max-width: 900px)').matches && y < 60) window.scrollBy({ top: y - 70, behavior: 'auto' });
  };
  const close = () => {
    file.hidden = true; line.inert = false; box.classList.remove('is-open'); row.scrollLeft = sx; status();
    (free.hidden ? btns[cur] : free).focus({ preventScroll: true });
  };
  btns.forEach((b, i) => b.addEventListener('click', () => open(i)));
  next.addEventListener('click', () => { const n = left(); n < 0 ? close() : open(n); });
  $('.lu-x').addEventListener('click', close);
  file.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  free.addEventListener('click', () => { btns.forEach((b) => b.parentNode.classList.remove('is-guilty')); status(); btns[0].focus({ preventScroll: true }); row.scrollLeft = 0; });
  // nervous eyes: they watch the pointer
  const eyes = [...row.querySelectorAll('.lu-p')]; let raf = 0, at = null;
  const look = () => { raf = 0; eyes.forEach((p) => { const r = p.parentNode.getBoundingClientRect(), dx = at[0] - (r.left + r.width / 2), dy = at[1] - (r.top + r.height * .4), l = Math.hypot(dx, dy) || 1, m = Math.min(1, l / 60) * 4; p.style.transform = `translate(${(dx / l * m).toFixed(1)}px, ${(dy / l * m).toFixed(1)}px)`; }); };
  box.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || still() || box.classList.contains('is-open')) return; at = [e.clientX, e.clientY]; if (!raf) raf = requestAnimationFrame(look); });
  box.addEventListener('pointerleave', () => eyes.forEach((p) => { p.style.transform = ''; }));
})();

/* Directions explored: the origin of this website. One number (p, 0 to 4) draws everything; the slider and Evolve both just move it. */
(() => {
  const box = document.querySelector('.og'); if (!box) return;
  const $ = (s) => box.querySelector(s), $$ = (s) => [...box.querySelectorAll(s)];
  const D = JSON.parse($('.og-scene').dataset.st), go = $('.og-go'), inp = $('.og-in'), rail = $('.og-rail'), say = $('.og-say'), live = $('.og-live'), next = $('.og-next'), view = $('.og-view');
  const name = $('.og-name'), what = $('.og-what'), why = $('.og-why'), clip = $('#og-wipe path'), edge = $('.og-edge'), layers = $$('.og-w'), prints = $$('.og-pr');
  const cs = layers.map((l) => l.querySelector('.og-c')), legs = layers.map((l) => [...l.querySelectorAll('.og-l')]);
  const AT = [[1070, 318], [1040, 198], [1060, 236], [960, 200], [1170, 352]], SKY = ['#e7e5de', '#e3e6c3', '#dfeaf7', '#cfe8ff', '#ff8a65'];
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
  let p = 0, shown = 0, raf = 0, mode = 'rest', told = 0;
  const label = () => { go.textContent = mode === 'run' ? 'Pause' : mode === 'pause' ? 'Keep going' : p >= 4 ? 'Again' : still() ? 'Next stage' : 'Evolve'; };
  const draw = () => {
    const i = Math.min(3, Math.floor(p)), f = p - i, near = Math.round(p), rest = Math.abs(p - near) < .02;
    layers.forEach((l, j) => {
      l.style.display = (j === i && f < 1) || (j === i + 1 && f > 0) ? '' : 'none';
      const g = l.firstElementChild; if (j === i + 1 && f > 0 && f < 1) g.setAttribute('clip-path', 'url(#og-wipe)'); else g.removeAttribute('clip-path');
    });
    const x = -60 + 1600 * f, cut = f > 0 && f < 1; edge.style.display = cut ? '' : 'none';
    if (cut) { clip.setAttribute('d', `M-80 0H${x + 28}L${x - 28} 640H-80z`); edge.setAttribute('d', `M${x + 28} 0L${x - 28} 640`); }
    const amp = Math.sin(Math.PI * f), ph = p * 26, sw = still() ? 0 : amp * Math.sin(ph) * 18, up = still() ? 0 : -amp * Math.abs(Math.sin(ph)) * 12;
    [i, i + 1].forEach((j) => { cs[j].setAttribute('transform', `translate(0 ${up.toFixed(1)})`); legs[j].forEach((l) => { l.style.transform = sw ? `rotate(${(sw * +l.dataset.s).toFixed(1)}deg)` : ''; }); });
    rail.style.setProperty('--p', p / 4); prints.forEach((s, n) => s.classList.toggle('is-on', n / 20 <= p / 4 + .001));
    if (near !== shown) { shown = near; const d = D[near]; name.innerHTML = d.n.replace(' ', '<br>'); what.textContent = d.w; why.textContent = d.y; view.style.setProperty('--sky', SKY[near]); }
    say.hidden = !rest; if (rest && say.dataset.i !== String(near)) { say.dataset.i = near; say.textContent = D[near].s; say.style.setProperty('--x', AT[near][0]); say.style.setProperty('--y', AT[near][1]); say.style.setProperty('--mw', near === 4 ? '250px' : '340px'); } if (!rest) say.dataset.i = '';
    next.hidden = p < 3.98;
    if (document.activeElement !== inp || mode === 'run') inp.value = p;
    inp.setAttribute('aria-valuetext', `Stage ${near + 1} of 5: ${D[near].n}, ${D[near].w}`);
    if (rest && told !== near) { told = near; live.textContent = `${D[near].n}, ${D[near].w}. ${D[near].y} Says: ${D[near].s}`; }
  };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; if (mode === 'run') mode = 'pause'; label(); };
  const glide = (to, ms, then) => {   // move p to a stage
    cancelAnimationFrame(raf); const from = p, t0 = performance.now(); if (still() || from === to) { p = to; draw(); label(); then && then(); return; }
    const step = (now) => { const k = Math.min(1, Math.max(0, (now - t0) / ms)), z = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; p = k < 1 ? from + (to - from) * z : to; draw(); if (k < 1) raf = requestAnimationFrame(step); else { raf = 0; label(); then && then(); } };
    raf = requestAnimationFrame(step);
  };
  const wait = (ms, then) => { const t0 = performance.now(), f = (now) => { if (now - t0 >= ms) then(); else raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); };
  const walk = () => { const to = Math.min(4, Math.floor(p + .001) + 1); glide(to, 2200 * (to - p), () => { if (to === 4) { mode = 'rest'; label(); } else wait(2600, walk); }); };
  go.addEventListener('click', () => {
    close(); if (mode === 'run') { stop(); return; }
    if (p >= 4) { p = 0; draw(); if (still()) { mode = 'rest'; label(); return; } }
    if (still()) { mode = 'rest'; glide(Math.min(4, Math.floor(p + .001) + 1), 0); return; }
    const fresh = mode !== 'pause' && p === 0; mode = 'run'; label(); fresh ? wait(900, walk) : walk();
  });
  inp.addEventListener('input', () => { cancelAnimationFrame(raf); mode = 'rest'; p = +inp.value; draw(); label(); });
  inp.addEventListener('change', () => { const to = Math.round(p); glide(to, 420 * Math.abs(to - p) + 120, () => { inp.value = p; }); });   // let go and it settles on a stage
  inp.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowUp: 1, PageUp: 1, ArrowLeft: -1, ArrowDown: -1, PageDown: -1 }[e.key], to = e.key === 'Home' ? 0 : e.key === 'End' ? 4 : d ? Math.max(0, Math.min(4, Math.round(p) + d)) : null;
    if (to === null) return; e.preventDefault(); e.stopPropagation(); mode = 'rest'; glide(to, 900, () => { inp.value = p; });
  });
  new IntersectionObserver((en) => { if (!en[0].isIntersecting && mode === 'run') stop(); }).observe(box);
  draw(); label();

  // the dig: one museum label at a time, always right after its fossil
  const list = $('.og-fs'), fs = $$('.og-f'), tag = document.createElement('li'); tag.className = 'og-tag';
  tag.innerHTML = '<h3></h3><p></p><p></p>'; let cur = null;
  function close() { if (!cur) return; cur.classList.remove('is-open'); cur.firstElementChild.setAttribute('aria-expanded', 'false'); tag.remove(); cur = null; }
  fs.forEach((f) => f.firstElementChild.addEventListener('click', () => {
    const was = cur === f; close(); if (was) return;
    stop();
    const b = f.firstElementChild; cur = f; f.classList.add('is-open', 'is-dug'); b.setAttribute('aria-expanded', 'true');
    tag.querySelector('h3').textContent = b.querySelector('.og-lb b').textContent; const p = tag.querySelectorAll('p'); p[0].textContent = b.dataset.t; p[1].textContent = 'Cause of death: ' + b.dataset.d;
    ['--fx', '--fs'].forEach((v) => tag.style.setProperty(v, f.style.getPropertyValue(v))); tag.classList.toggle('is-left', f.classList.contains('is-left')); f.after(tag);
    const n = list.querySelectorAll('.is-dug').length; live.textContent = [...tag.children].map((x) => x.textContent).join('. ');
    if (n === 6) { say.textContent = 'You dug up all six. I feel seen.'; say.hidden = false; }
  }));
  box.addEventListener('keydown', (e) => { if (e.key === 'Escape' && cur) { e.stopPropagation(); const b = cur.firstElementChild; close(); b.focus({ preventScroll: true }); } });
})();

/* Inspiration: how the site developed. Pick a photo, it lands on the table and changes step by step while the note explains why. */
(() => {
  const box = document.querySelector('.dv'); if (!box) return;
  const $ = (s) => box.querySelector(s), $$ = (s) => [...box.querySelectorAll(s)];
  const D = JSON.parse($('.dv-room').dataset.st), items = $$('.dv-line li'), btns = items.map((l) => l.querySelector('button')), done = new Set();
  const stage = $('.dv-stage'), photo = $('.dv-photo'), steps = $('.dv-steps'), go = $('.dv-go'), list = $('.dv-ls'), title = $('.dv-note h3'), sub = $('.dv-sub'), count = $('.dv-ct b'), live = $('.dv-live'), table = $('.dv-table'), line = $('.dv-line');
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
  const small = () => matchMedia('(max-width: 900px)').matches;
  const make = (h) => { const t = document.createElement('template'); t.innerHTML = h; return t.content.firstElementChild; };
  let cur = -1, at = -1, timer = 0, lines = [];
  const last = () => D[cur].s.length + 1;   // step 0 is the sketch, the last step is the real thing
  const art = (d, i, big) => {
    if (i <= d.s.length) return box.querySelector(`template[data-a="${i ? d.s[i - 1][1] : 'sk-' + d.k}"]`).content.firstElementChild.cloneNode(true);
    const m = new Image(960, 600); m.src = `assets/mood/dev-${d.k}.jpg`; m.alt = big ? `The finished ${d.n} section` : ''; return m;
  };
  const layer = (i, move) => {
    const d = D[cur], l = document.createElement('div'); l.className = 'dv-ly'; l.append(art(d, i, true));
    if (i && i <= d.s.length && d.s[i - 1][0] === 'x') l.append(make('<svg class="dv-x" viewBox="0 0 320 200" aria-hidden="true"><path pathLength="1" d="M24 22Q150 90 298 180"/><path pathLength="1" d="M298 20Q140 110 22 182"/></svg>'));
    if (!move) { stage.replaceChildren(l); return; }
    l.classList.add('in'); const rim = make('<svg class="dv-rim go" viewBox="0 0 780 375" preserveAspectRatio="none" aria-hidden="true"><path d="M700 0c36 30 4 44 4 70s22 40 14 78-34 50-18 76 30 50 22 74-24 46-14 77" fill="none" stroke="#fff" stroke-width="16" opacity=".55"/><path d="M700 0c36 30 4 44 4 70s22 40 14 78-34 50-18 76 30 50 22 74-24 46-14 77" fill="none" stroke="#c9eff9" stroke-width="6"/></svg>');
    stage.append(l, rim); l.addEventListener('animationend', (e) => { if (e.target !== l) return; rim.remove(); while (stage.firstElementChild !== l) stage.firstElementChild.remove(); });
  };
  const mark = (i, seen) => { at = i; [...steps.children].forEach((s, j) => { const b = s.firstElementChild; b.classList.toggle('is-seen', j <= seen); j === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); }); };
  const write = (i, move) => {   // show the note up to line i
    lines.forEach((l, j) => { l.hidden = j > i; l.classList.toggle('in', move && j === i); });
    if (move) { const [a, b] = lines[i].querySelectorAll('p'); lines[i].style.setProperty('--a', a.offsetWidth + 'px'); lines[i].style.setProperty('--b', b.offsetWidth + 'px'); }
  };
  const left = () => { for (let k = 1; k <= D.length; k++) { const n = (Math.max(cur, 0) + k) % D.length; if (!done.has(n)) return n; } return -1; };
  const finish = () => {   // the real photo goes back on the line, in colour
    const d = D[cur], it = items[cur], fresh = !done.has(cur); done.add(cur); it.classList.remove('is-out'); it.classList.add('is-lit'); it.querySelector('.dv-st').textContent = ', developed';
    if (!still()) { it.classList.add('is-new'); setTimeout(() => it.classList.remove('is-new'), 1200); }
    count.textContent = `${done.size} of 8`; const n = 8 - done.size;
    sub.textContent = n ? `${d.n} is all grown up. ${['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'][n]} to go.` : 'All eight developed. You’ve now seen every bad idea I had.';
    go.textContent = n ? 'Next photo' : 'Start over'; if (fresh) live.textContent = sub.textContent;
  };
  const end = () => { clearTimeout(timer); timer = 0; box.classList.remove('is-dev'); };
  const step = (i) => {
    layer(i, true); mark(i, i); write(i, true);
    if (i === last()) { timer = setTimeout(() => { end(); finish(); }, 1300); return; }
    timer = setTimeout(() => step(i + 1), i && D[cur].s[i - 1][0] === 'x' ? 2150 : 1800);
  };
  const skip = () => { end(); layer(last(), false); mark(last(), last()); write(last(), false); finish(); };
  const open = (n) => {
    if (timer) { end(); if (!done.has(cur)) items[cur].classList.remove('is-out'); }
    const from = btns[n].getBoundingClientRect(); cur = n; const d = D[n]; items.forEach((l, i) => l.classList.toggle('is-out', i === n)); box.classList.add('is-dev');
    title.textContent = d.n; sub.textContent = `${d.n} is developing…`; go.hidden = false; go.textContent = 'Skip to final';
    const rows = [['w', 0, 'What I wanted', d.w], ...d.s, ['f', 0, ...d.f]];
    lines = rows.map(([m, , a, b]) => { const l = make(`<li class="is-${m}"><p></p><p></p><svg class="dv-pen" viewBox="0 0 128 96" aria-hidden="true"><g transform="translate(6 10) rotate(34)" stroke="#121418" stroke-width="3" stroke-linejoin="round"><path d="M0 0l14-7h110v14H14z" fill="#ffc857"/><path d="M0 0l14-7v14z" fill="#f2d9b8"/><path d="M124-7h12v14h-12z" fill="#ff8a65"/></g></svg></li>`), p = l.querySelectorAll('p'); p[0].textContent = a; p[1].textContent = b; if (m === 'x') p[0].prepend(make('<span class="vo-sr">Crossed out: </span>')); return l; });
    list.replaceChildren(...lines);
    steps.replaceChildren(...rows.map((r, i) => { const l = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Step ${i + 1}: ${i === 0 ? 'the first sketch' : i === rows.length - 1 ? 'the finished section' : r[2]}`); const pic = art(d, i, false); if (pic.tagName === 'svg') pic.setAttribute('preserveAspectRatio', 'xMidYMid slice'); b.append(pic); b.addEventListener('click', () => { const was = !!timer; end(); layer(i, false); mark(i, last()); write(last(), false); if (was || !done.has(cur)) finish(); lines.forEach((x, j) => x.classList.toggle('is-at', j === i)); }); l.append(b); return l; }));
    live.textContent = `${d.n}. ` + rows.map(([m, , a, b]) => `${m === 'x' ? 'Tried and crossed out: ' : ''}${a}. ${b}`).join(' ');
    if (small()) { const y = table.getBoundingClientRect().top; scrollBy({ top: y - 70, behavior: still() ? 'auto' : 'smooth' }); }
    if (still()) { skip(); return; }
    const to = photo.getBoundingClientRect(), z = to.width / photo.offsetWidth || 1;
    if (!small()) photo.animate([{ transform: `translate(${(from.left + from.width / 2 - to.left - to.width / 2) / z}px, ${(from.top + from.height / 2 - to.top - to.height / 2) / z}px) scale(.26)` }, { transform: 'none' }], { duration: 560, easing: 'cubic-bezier(.3, 1.2, .5, 1)' });
    layer(0, false); mark(0, 0); write(0, true); timer = setTimeout(() => step(1), 1900);
  };
  const reset = () => { done.clear(); cur = -1; items.forEach((l) => { l.classList.remove('is-lit', 'is-out'); l.querySelector('.dv-st').textContent = ', not developed yet'; }); count.textContent = '0 of 8'; open(0); };
  btns.forEach((b, i) => b.addEventListener('click', () => { if (timer && i === cur) return; open(i); if (small()) return; go.focus({ preventScroll: true }); }));
  go.addEventListener('click', () => { if (timer) { skip(); return; } const n = left(); if (n < 0) { reset(); return; } if (small()) line.scrollTo({ left: items[n].offsetLeft - 18 }); open(n); });
  new IntersectionObserver((en) => { if (!en[0].isIntersecting && timer) skip(); }).observe(box);
})();

/* Principles: each punctuation poster does one small trick, and its button puts it back. */
document.querySelectorAll('.pq').forEach((li) => {
  const b = li.querySelector('.pq-b'), j = li.querySelector('.pq-j'), on = b.dataset.b, off = b.textContent;
  b.addEventListener('click', () => { const v = li.classList.toggle('is-on'); li.classList.add('was'); b.textContent = v ? on : off; j.textContent = v ? j.dataset.j : ''; });
});

/* Voice & tone: a page that writes the safe line, thinks, deletes it and writes the human one.
   Every keystroke is worked out up front, so the bar can replay any moment. */
(() => {
  const box = document.querySelector('.wmw'); if (!box) return;
  const $ = (s) => box.querySelector(s), tx = $('.wmw-t span'), nt = $('.wmw-n'), go = $('.wmw-go'), bar = $('.wmw-r'), ks = [...box.querySelectorAll('.wmw-ks button')];
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
  // a: first draft, stop: how much gets typed, z: size, hmm: second thought, del: how it goes, b: the real line, slip: a typo on the way
  const T = [
    { a: 'Contact us\ntoday.', stop: 14, z: 128, hmm: 'Hmm. Who’s “us”? It’s just me.', del: 'char', b: 'Let’s\ntalk.', slip: ['Let’s\ntla', 2], bz: 300, lh: .84, end: 'Better.', bg: '#c9b2ff' },
    { a: 'Status:\navailable.', z: 138, hmm: 'Am I a person or a parking space?', del: 'all', b: 'Designing\nright now.', bz: 160, lh: .94, end: 'Says what I’m actually doing.', bg: '#7fe0b3' },
    { a: 'Please enter\nyour full name.', stop: 22, z: 112, hmm: 'It’s a chat, not a passport form.', del: 'word', b: 'What\nshould I\ncall you?', bz: 178, lh: .86, end: 'Now it’s a conversation.', bg: '#d9f06a' },
    { a: 'Thank you for\nvisiting our website.', z: 84, hmm: 'Nobody says this out loud.', del: 'all', b: 'The crew\nwould love a\nhigh five.', slip: ['The crew\nwould lvoe', 3], bz: 136, lh: .94, end: 'They really would.', bg: '#ffa6cf' },
    { a: 'We leverage\nsynergies.', stop: 15, z: 122, hmm: 'Absolutely not.', del: 'char', b: 'Never\ncorporate.', bz: 158, lh: .92, end: 'That’s the whole rule.', bg: '#3d1454', fg: '#ffffff' }
  ];
  // build the keystrokes of each take: [time, text, full?, thought, selected?]
  const beat = (ch, i, big) => (big ? 92 : 62) + (i * 37 % 48) + (ch === ' ' || ch === '\n' ? 70 : 0) + (/[.?:]/.test(ch) ? 120 : 0);
  T.forEach((d) => {
    const k = [[0, '', 0, '', 0]]; let t = 450; const put = (s, f, n, x) => k.push([t, s, f, n, x || 0]);
    const first = d.a.slice(0, d.stop || d.a.length); for (let i = 1; i <= first.length; i++) { put(first.slice(0, i), 0, ''); t += beat(first[i - 1], i); }
    t += 450; put(first, 0, d.hmm); t += 1900;
    if (d.del === 'all') { put(first, 0, d.hmm, 1); t += 520; put('', 0, d.hmm); }
    else if (d.del === 'word') { let s = first; while (s) { s = s.replace(/\s*\S+$/, ''); put(s, 0, d.hmm); t += 190; } }
    else for (let i = first.length - 1; i >= 0; i--) { put(first.slice(0, i), 0, d.hmm); t += 44; }
    t += 420; const type = (from, s) => { for (let i = from + 1; i <= s.length; i++) { put(s.slice(0, i), 1, ''); t += beat(s[i - 1], i, 1); } };
    if (d.slip) { const [s, n] = d.slip; type(0, s); t += 380; for (let i = 1; i <= n; i++) { put(s.slice(0, -i), 1, ''); t += 120; } type(s.length - n, d.b); } else type(0, d.b);
    t += 260; put(d.b, 1, d.end); d.k = k; d.done = t; d.len = t + 2100;
  });
  let n = 0, ms = T[0].done, run = false, raf = 0, last = 0, shown = '', begun = false;
  const draw = () => {
    const d = T[n]; let i = 0; while (i + 1 < d.k.length && d.k[i + 1][0] <= ms) i++;
    const [at, s, full, think, sel] = d.k[i], key = n + '-' + i;
    const v = (n + Math.min(1, ms / d.done)) * 100; bar.value = Math.round(v); bar.style.setProperty('--p', `calc(${v / 5}% + ${15 - v * .06}px)`);
    box.classList.toggle('is-idle', ms - at > 300);
    if (key === shown) return; shown = key;
    tx.textContent = ''; const h = sel ? document.createElement('mark') : tx; if (sel) { h.className = 'wmw-s'; h.style.color = 'inherit'; tx.append(h); } h.append(s); const c = document.createElement('b'); c.className = 'wmw-c'; tx.append(c);
    tx.style.cssText = `--n:${(full ? d.b : d.a).split('\n').length};` + (full ? `--z:${d.bz}px;--lh:${d.lh};--w:900;--ls:-.05em` : `--z:${d.z}px;--lh:1.04;--w:300;--ls:-.045em`);
    box.classList.toggle('is-full', !!full); box.classList.toggle('is-done', i === d.k.length - 1); box.style.setProperty('--bg', full ? d.bg : '#fff'); box.style.setProperty('--fg', full && d.fg || '#121418'); nt.textContent = think;
    ks.forEach((b, j) => j === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); bar.setAttribute('aria-valuetext', `${ks[n].textContent}: ${s.replace(/\n/g, ' ') || 'blank page'}`);
  };
  const ended = () => n === T.length - 1 && ms >= T[n].done;
  const label = () => { go.textContent = run ? 'Pause' : still() ? (ended() ? 'Start over' : 'Next line') : ended() ? 'Again' : begun ? 'Keep going' : 'Watch me write'; box.classList.toggle('is-run', run); };
  const pause = () => { run = false; cancelAnimationFrame(raf); label(); };
  const tick = (t) => {
    if (!run) return; ms += Math.min(60, t - last); last = t;
    if (ms >= T[n].len) { if (n === T.length - 1) { ms = T[n].done; draw(); pause(); return; } n++; ms = 0; }
    draw(); raf = requestAnimationFrame(tick);
  };
  const start = (i, at) => { n = i; ms = at; begun = true; shown = ''; if (still()) { ms = T[n].done; draw(); label(); return; } cancelAnimationFrame(raf); run = true; last = performance.now(); label(); draw(); raf = requestAnimationFrame(tick); };
  go.addEventListener('click', () => { if (run) { pause(); return; } if (still()) { start(ended() ? 0 : n + 1, 0); return; } begun && !ended() ? start(n, ms) : start(0, 0); });
  ks.forEach((b, i) => b.addEventListener('click', () => start(i, 0)));
  bar.addEventListener('input', () => { begun = true; pause(); const v = Math.min(499.999, +bar.value); n = Math.floor(v / 100); ms = +bar.value >= 500 ? T[n].done : (v - n * 100) / 100 * T[n].done; draw(); label(); });
  bar.addEventListener('keydown', (e) => e.stopPropagation());
  // starts by itself the first time the frame is opened, and waits when it's out of sight
  const fr = box.closest('.fr'); new MutationObserver(() => { if (!begun && fr.classList.contains('is-playing')) start(0, 0); }).observe(fr, { attributes: true, attributeFilter: ['class'] });
  new IntersectionObserver((en) => { if (!en[0].isIntersecting && run) pause(); }).observe(box);
  draw(); label();
})();
/* Logo: four steps of the same logo. Plays once by itself; any step can be opened, and on the blueprint
   each numbered part can be coloured in. Colouring in all four finishes the logo. */
(() => {
  const box = document.querySelector('.lgo'); if (!box) return;
  const $ = (s) => box.querySelector(s), $$ = (s) => [...box.querySelectorAll(s)];
  const layers = $$('.lgo-l'), ks = $$('.lgo-k button'), bs = $$('.lgo-b'), go = $('.lgo-go'), note = $('.lgo-n'), hd = $('.lgo-h'), tx = $('.lgo-p');
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
  const STEP = [['Start loose.', 'Three tools that happen to lean like an H.', 3600], ['Find the lines.', 'The grid straightens the legs. The wobble can stay.', 3300], ['Build it simple.', 'Boxes, circles, a bar and a triangle.', 5600],
    ['Oh. It’s an H.', '25 shapes, 6 colours, 1 letter. Keep half its width clear around it, and never stretch it.', 0]];
  const NOTE = [['Notes', 'One line weight, 2.1. Press a number to colour that part in. Redrawn from the finished logo.'], ['1. Palette', 'The left leg, 85 tall. Colour comes first, so it stands first.'],
    ['2. Paint wells', 'Three the same, always 5.2 apart. Wobbly lines, strict spacing.'], ['3. Pencil', 'The crossbar. It climbs at 26° behind both legs, and its tip won’t stay inside.'], ['4. Brush', 'The right leg, 28.4 taller than the palette. Making gets the last word.']];
  let s = 3, run = false, begun = false, timer = 0, inT = 0;
  const say = (n) => { note.children[0].textContent = NOTE[n][0]; note.children[1].textContent = NOTE[n][1]; };
  const part = (n, on) => { $$(`.lgo-pt [data-p="${n}"]`).forEach((g) => g.classList.toggle('on', on)); bs[n - 1].setAttribute('aria-pressed', String(on)); };
  const clear = () => { [1, 2, 3, 4].forEach((n) => part(n, false)); say(0); };
  const label = () => { go.textContent = run ? 'Pause' : s === 4 && begun ? 'Again' : still() ? 'Next step' : begun ? 'Keep going' : 'Watch it grow'; note.setAttribute('aria-live', run ? 'off' : 'polite'); };
  const show = (n, anim) => {
    s = n; clear(); box.dataset.s = n; hd.textContent = STEP[n - 1][0]; tx.textContent = STEP[n - 1][1];
    layers.forEach((l, i) => l.classList.toggle('on', i < n));
    ks.forEach((b, i) => { b.classList.toggle('dn', i < n - 1); i === n - 1 ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
    box.classList.remove('in1', 'in2', 'in3', 'in4'); clearTimeout(inT);
    if (anim && !still()) { void box.offsetWidth; box.classList.add('in' + n); inT = setTimeout(() => box.classList.remove('in' + n), 3700); }
    label();
  };
  const stop = () => { run = false; clearTimeout(timer); label(); };
  const next = () => {
    clearTimeout(timer); if (!run) return; if (s === 4) { stop(); return; }
    if (s !== 3) { timer = setTimeout(() => { show(s + 1, true); next(); }, STEP[s - 1][2]); return; }
    // on the blueprint, colour the parts in one at a time before finishing
    const todo = [1, 2, 3, 4].filter((n) => bs[n - 1].getAttribute('aria-pressed') !== 'true');
    const fill = () => { const n = todo.shift(); if (n) { part(n, true); say(n); timer = setTimeout(fill, 1500); } else { show(4, true); stop(); } };
    timer = setTimeout(fill, box.classList.contains('in3') ? STEP[2][2] : 600);
  };
  const play = (from) => { begun = true; run = true; show(from, true); next(); };
  go.addEventListener('click', () => {
    if (run) { stop(); return; }
    if (still()) { const n = s === 4 ? 1 : begun ? s + 1 : 1; begun = true; show(n, false); return; }
    if (!begun || s === 4) play(1); else { run = true; label(); if (s === 3) next(); else { show(s + 1, true); next(); } }
  });
  ks.forEach((b, i) => b.addEventListener('click', () => { stop(); begun = true; show(i + 1, true); }));
  const press = (n) => {
    stop(); begun = true; const on = bs[n - 1].getAttribute('aria-pressed') !== 'true'; part(n, on); say(on ? n : 0); label();
    if (bs.every((b) => b.getAttribute('aria-pressed') === 'true')) timer = setTimeout(() => { const f = bs.includes(document.activeElement); show(4, true); if (f) ks[3].focus({ preventScroll: true }); }, 2200);
  };
  bs.forEach((b, i) => b.addEventListener('click', () => press(i + 1)));
  // keep the canvas from starting a drag when a part is pressed
  $('.lgo-pt').addEventListener('pointerdown', (e) => { if (e.target.closest('[data-p]') && e.pointerType === 'mouse' && e.button === 0) e.stopPropagation(); });
  $('.lgo-pt').addEventListener('click', (e) => { const g = e.target.closest('[data-p]'); if (g) press(+g.dataset.p); });
  const fr = box.closest('.fr'); new MutationObserver(() => { if (!begun && fr.classList.contains('is-playing')) play(1); }).observe(fr, { attributes: true, attributeFilter: ['class'] });
  new IntersectionObserver((en) => { if (!en[0].isIntersecting && run) stop(); }).observe(box);
  show(3, false);
})();
/* Colour: click a line of the colour file to see that colour on the real site; one picture open at a time */
(() => {
  const box = document.querySelector('.cxm'); if (!box) return;
  const bs = [...box.querySelectorAll('.cxm-b')], pic = (b) => b.nextElementSibling;
  const ends = box.querySelectorAll('.cxm-t');
  // one comment open at a time; folded, the file is just the colour lines, numbered in order
  const set = (b) => {
    const at = bs.indexOf(b); box.classList.toggle('open', at >= 0);
    bs.forEach((x, i) => {
      const on = i === at, more = at >= 0 && i >= at ? 9 : 0; x.setAttribute('aria-expanded', String(on)); x.parentElement.classList.toggle('on', on); pic(x).hidden = !on;
      x.querySelector('.cxm-k').dataset.n = 2 + i + more; if (on) pic(x).querySelector('.cxm-n').textContent = Array.from({ length: 9 }, (_, n) => 2 + i + n).join('\n');
    });
    ends[1].dataset.n = 2 + bs.length + (at >= 0 ? 9 : 0);
  };
  set(bs[0]);
  bs.forEach((b) => b.addEventListener('click', () => b.getAttribute('aria-expanded') === 'true' ? fold() : set(b)));
  box.querySelectorAll('.cxm-x').forEach((x, i, all) => x.addEventListener('click', () => { const n = (i + 1) % all.length; set(bs[n]); all[n].focus({ preventScroll: true }); if (innerWidth <= 900) bs[n].parentElement.scrollIntoView({ block: 'start' }); }));
  const fold = () => set(null); // folded: only the colour lines show, no comments
  // a click anywhere outside the picture closes it; dragging the canvas to look around does not
  let dx = 0, dy = 0, from = null; let seen = false;
  new IntersectionObserver((en) => { seen = en[0].intersectionRatio > .25; }, { threshold: [0, .25, .5] }).observe(box);
  // moving around the board (layers list, tour, zoom, jump links) is not a click outside
  const inside = (t) => t instanceof Element && t.closest('.cxm-b, .cxm-p, .fg-tree, .fg-zoom, .tour, select, a[href^="#"]');
  document.addEventListener('pointerdown', (e) => { dx = e.clientX; dy = e.clientY; from = e.target; }, true); // the canvas captures the pointer, so remember where the press began
  document.addEventListener('click', (e) => { if (!inside(e.detail ? from : e.target) && (!e.detail || Math.hypot(e.clientX - dx, e.clientY - dy) < 6) && seen && box.classList.contains('open')) fold(); }, true);
  box.addEventListener('keydown', (e) => { const b = bs.find((x) => x.getAttribute('aria-expanded') === 'true'); if (e.key !== 'Escape' || !b) return; e.stopPropagation(); fold(); b.focus({ preventScroll: true }); });
  box.querySelectorAll('.cxm-y').forEach((y) => y.addEventListener('click', async () => {
    const was = 'Copy ' + y.dataset.hex; let ok = true; try { await navigator.clipboard.writeText(y.dataset.hex); } catch { ok = false; }
    y.textContent = ok ? 'Copied' : y.dataset.hex; y.setAttribute('aria-live', 'polite'); clearTimeout(y.t); y.t = setTimeout(() => { y.textContent = was; }, 1600);
  }));
  // fetch the pictures once the frame is near, so the first click is instant
  const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { io.disconnect(); box.querySelectorAll('.cxm-p img').forEach((i) => { new Image().src = i.src; }); } }, { rootMargin: '300px' }); io.observe(box);
})();

// Type: click a word to meet the font it is set in; Chivo's card has a live weight slider
(() => {
  const box = document.querySelector('.dx.tf'); if (!box) return;
  const ws = [...box.querySelectorAll('.tfw')], cs = [...box.querySelectorAll('.tfc')];
  ws.forEach((w, i) => w.addEventListener('click', () => {
    ws.forEach((x, j) => x.setAttribute('aria-pressed', String(i === j))); cs.forEach((c, j) => { c.hidden = i !== j; });
  }));
  // the weight slider changes the big red "Chivo." in the sentence, the focus of the frame
  const r = box.querySelector('.tfc-wt input'), o = box.querySelector('.tfc-wt output'), word = ws.find((w) => /Chivo, sans/.test(w.getAttribute('style') || ''));
  if (r && word) r.addEventListener('input', () => { word.style.setProperty('--fw', r.value); o.textContent = r.value; });
})();

/* Components: sticker sheet. Click a sticker to peel it; drag it, tap a spot or use the arrow keys to move it. */
(function () {
  var sh = document.querySelector('#f-comp .sk-sheet'); if (!sh) return;
  var bar = document.querySelector('#f-comp .sk-try'), out = bar.querySelector('.sk-out'), all = [].slice.call(sh.querySelectorAll('.sk-s')), back = bar.querySelector('.sk-back');
  var HINT = 'Drag a sticker anywhere, or click one to peel it.';
  function scale() { return sh.getBoundingClientRect().width / sh.offsetWidth || 1; }
  function cur() { return sh.querySelector('.sk-s[aria-pressed="true"]'); }
  function set(b) {
    all.forEach(function (s) { s.setAttribute('aria-pressed', s === b ? 'true' : 'false'); });
    out.textContent = b ? 'Peeled: ' + b.dataset.n + '. Drag it, click a spot on the sheet, or use the arrow keys. Click it again to stick it down.' : HINT;
  }
  function lift(s) { // first move: leave a dashed outline where it was, then free the sticker
    if (s.classList.contains('moved')) return;
    var g = document.createElement('span'); g.className = 'sk-ghost'; g.setAttribute('aria-hidden', 'true');
    g.style.cssText = s.getAttribute('style') + ';width:' + s.offsetWidth + 'px;height:' + s.offsetHeight + 'px';
    var x = s.offsetLeft, y = s.offsetTop;
    s.parentNode.insertBefore(g, s); s._g = g;
    s.classList.add('moved'); s.style.left = x + 'px'; s.style.top = y + 'px';
    back.hidden = false;
  }
  function move(s, x, y) {
    x = Math.max(6, Math.min(sh.clientWidth - s.offsetWidth - 6, x));
    y = Math.max(6, Math.min(sh.clientHeight - s.offsetHeight - 6, y));
    s.style.left = Math.round(x) + 'px'; s.style.top = Math.round(y) + 'px';
  }
  function land(s) { s.style.setProperty('--r', (Math.random() * 8 - 4).toFixed(1) + 'deg'); }
  var drag = null, moved = false, tap = null;
  all.forEach(function (s) {
    s.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || (e.pointerType === 'touch' && matchMedia('(max-width: 900px)').matches)) return;
      e.stopPropagation();
      drag = { s: s, id: e.pointerId, x: e.clientX, y: e.clientY, k: scale() }; moved = false;
    });
    s.addEventListener('pointermove', function (e) {
      if (!drag || drag.s !== s || e.pointerId !== drag.id) return;
      var dx = (e.clientX - drag.x) / drag.k, dy = (e.clientY - drag.y) / drag.k;
      if (!moved) { if (Math.abs(dx) + Math.abs(dy) < 5) return; moved = true; s.setPointerCapture(e.pointerId); lift(s); drag.l = parseFloat(s.style.left); drag.t = parseFloat(s.style.top); set(s); s.classList.add('dragging'); }
      move(s, drag.l + dx, drag.t + dy);
    });
    function end() { if (!drag || drag.s !== s) return; if (moved) { s.classList.remove('dragging'); land(s); set(null); out.textContent = 'Stuck: ' + s.dataset.n + '.'; } drag = null; }
    s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end);
    s.addEventListener('click', function (e) { if (moved) { moved = false; e.preventDefault(); return; } set(s.getAttribute('aria-pressed') === 'true' ? null : s); });
    s.addEventListener('keydown', function (e) {
      var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!d || s.getAttribute('aria-pressed') !== 'true') return;
      e.preventDefault(); e.stopPropagation(); lift(s);
      var n = e.shiftKey ? 40 : 10; move(s, parseFloat(s.style.left) + d[0] * n, parseFloat(s.style.top) + d[1] * n); // read the target, not the moving value
    });
  });
  // tap or click an empty spot on the sheet to put the peeled sticker there
  sh.addEventListener('pointerdown', function (e) { tap = cur() && !e.target.closest('.sk-s') ? { x: e.clientX, y: e.clientY } : null; });
  document.addEventListener('pointerup', function (e) {
    var s = cur(); if (!tap || !s) return; var t = tap; tap = null;
    if (Math.abs(e.clientX - t.x) + Math.abs(e.clientY - t.y) > 6) return;
    var r = sh.getBoundingClientRect(), k = scale(); lift(s);
    move(s, (t.x - r.left) / k - s.offsetWidth / 2, (t.y - r.top) / k - s.offsetHeight / 2);
    land(s); set(null); out.textContent = 'Stuck: ' + s.dataset.n + '.';
  }, true);
  back.addEventListener('click', function () {
    all.forEach(function (s) {
      if (!s.classList.contains('moved')) return;
      var g = s._g; s.style.left = g.offsetLeft + 'px'; s.style.top = g.offsetTop + 'px';
      setTimeout(function () { s.classList.remove('moved'); s.style.left = s.style.top = ''; s.style.removeProperty('--r'); s.setAttribute('style', g.getAttribute('style').replace(/;width:.*$/, '')); g.remove(); s._g = null; }, matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm') ? 0 : 420);
    });
    set(null); out.textContent = 'All stickers are back on the sheet.'; back.hidden = true;
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && cur()) set(null); });
})();

/* Layout notebook: switch the pencil grid off and on */
(function () {
  var b = document.querySelector('#f-layout .lg-tog'); if (!b) return;
  var box = b.closest('.lg');
  b.addEventListener('click', function () {
    var on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on)); b.innerHTML = on ? 'Grid on <span aria-hidden="true">✓</span>' : 'Grid off';
    box.classList.toggle('grid-off', !on);
  });
})();

/* Motion cards: six personalities that fill with colour */
(function () {
  var box = document.querySelector('#f-motion .pcm'); if (!box) return;
  var all = box.querySelector('.pm-all'), slow = box.querySelector('.pm-slow input');
  var thaw = function () { box.classList.remove('frozen'); };
  box.classList.add('frozen');
  box.querySelectorAll('.pm-c').forEach(function (c) {
    c.addEventListener('pointerenter', thaw); c.addEventListener('focus', thaw);
    c.addEventListener('click', function () { thaw(); var on = !c.classList.contains('on'); c.classList.toggle('on', on); c.setAttribute('aria-pressed', String(on)); });
  });
  all.addEventListener('click', function () {
    thaw();
    var on = all.getAttribute('aria-pressed') !== 'true';
    all.setAttribute('aria-pressed', String(on)); all.textContent = on ? 'Empty them' : 'Fill all six';
    box.classList.toggle('all', on);
    if (!on) box.querySelectorAll('.pm-c.on').forEach(function (c) { c.classList.remove('on'); c.setAttribute('aria-pressed', 'false'); });
  });
  slow.addEventListener('change', function () { box.classList.toggle('slow', slow.checked); });
})();

/* Notes tickets: close on a click outside or on Esc (desktop only; phones show them all) */
(() => {
  const tks = [...document.querySelectorAll('details.why.tk')]; if (!tks.length) return;
  const wide = () => !matchMedia('(max-width: 900px)').matches;
  document.addEventListener('pointerdown', (e) => { if (!wide()) return; tks.forEach((d) => { if (d.open && !d.contains(e.target)) d.open = false; }); });
  document.addEventListener('keydown', (e) => { if (e.key !== 'Escape' || !wide()) return; tks.forEach((d) => { if (d.open) { d.open = false; d.querySelector('summary').focus(); } }); });
})();

// Little H as neon signs: every look stays lit; the fuse box switches whole signs on and off.
// (Which look he is wearing right now lives in the Live from Markham almanac.)
(() => {
  const nz = document.querySelector('.lhx.nz'); if (!nz) return;
  const sign = (k) => nz.querySelector(`[data-sign="${k}"]`);
  // the fuse box
  nz.querySelectorAll('.nz-sw').forEach((b) => b.addEventListener('click', () => {
    const on = b.getAttribute('aria-checked') !== 'true', s = sign(b.dataset.for);
    b.setAttribute('aria-checked', String(on)); s.classList.toggle('off', !on);
    if (on) { s.classList.remove('buzz'); void s.offsetWidth; s.classList.add('buzz'); }
  }));
})();

// Live from Markham, the almanac: stamp the real time, mark the row that is true now,
// show today's sky and the rule behind it, and keep the visitor's ticks in their own browser
(() => {
  const al = document.querySelector('.wxf.al'); if (!al) return;
  const tick = () => {
    let p;
    try { p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Toronto', hour: 'numeric', minute: '2-digit', hourCycle: 'h23', weekday: 'short', day: 'numeric', month: 'short' }).formatToParts(new Date()).map((x) => [x.type, x.value])); } catch (e) { return; }
    const h = +p.hour % 24, m = h * 60 + +p.minute, wk = p.weekday === 'Sat' || p.weekday === 'Sun';
    const st = m >= 23 * 60 || m < 8 * 60 ? 'sleep' : m < 9 * 60 ? 'coffee' : m < 17 * 60 ? (wk ? 'weekend' : 'work') : 'eve';
    al.querySelectorAll('.al-cl li').forEach((li) => li.classList.toggle('now', li.dataset.st === st));
    al.querySelector('.al-day').textContent = `${p.weekday} ${p.day} ${p.month}`;
    al.querySelector('.al-time').textContent = `${h % 12 || 12}:${p.minute} ${h < 12 ? 'am' : 'pm'}`;
  };
  tick(); setInterval(tick, 30000);
  // today's reading, and the rule that decided it (same order as the code below)
  const WORDS = { 0: 'clear sky', 1: 'mainly clear', 2: 'partly cloudy', 3: 'overcast', 45: 'fog', 48: 'icy fog', 51: 'light drizzle', 53: 'drizzle', 55: 'heavy drizzle', 56: 'freezing drizzle', 57: 'freezing drizzle', 61: 'light rain', 63: 'rain', 65: 'heavy rain', 66: 'freezing rain', 67: 'freezing rain', 71: 'light snow', 73: 'snow', 75: 'heavy snow', 77: 'snow grains', 80: 'rain showers', 81: 'rain showers', 82: 'heavy showers', 85: 'snow showers', 86: 'heavy snow showers', 95: 'thunderstorm', 96: 'thunderstorm and hail', 99: 'thunderstorm and hail' };
  const PLAIN = { snow: 'snow', rain: 'rain', cold: 'below freezing', sun: 'sunny', cloud: 'cloudy', night: 'clear night' };
  const LOOK = { snow: 'Snow', rain: 'Rain', cold: 'Freezing', sun: 'Sunny', cloud: 'Cloudy', night: 'no weather look' };
  const rd = al.querySelector('.al-rd');
  const sky = (w) => {
    const k = w ? (w.k || 'night') : null;
    al.querySelectorAll('.al-ru li').forEach((li) => li.classList.toggle('now', li.dataset.wx === k));
    if (!rd) return;
    const img = rd.querySelector('.al-rd-i'), T = rd.querySelector('.al-rd-t'), C = rd.querySelector('.al-rd-c'), S = rd.querySelector('.al-rd-s');
    if (!w) { T.textContent = '–'; C.textContent = 'the sky didn’t answer this time'; img.hidden = true; return; }
    const deg = typeof w.t === 'number' ? Math.round(w.t) : null;
    T.textContent = deg === null ? 'today' : `${deg === 0 ? 0 : deg} °C`;
    C.textContent = `${(typeof w.c === 'number' && WORDS[w.c]) || PLAIN[k]}, so: ${LOOK[k]}`;
    if (k === 'night') img.hidden = true; else { img.src = `assets/mood/lh/${k}.webp`; img.hidden = false; }
    let at = '';
    try { at = new Date(w.at || Date.now()).toLocaleTimeString('en-CA', { timeZone: 'America/Toronto', hour: 'numeric', minute: '2-digit' }); } catch (e) {}
    S.textContent = at ? `Markham · checked ${at}` : 'Markham';
  };
  const kind = (code, day, t) => ([71, 73, 75, 77, 85, 86].includes(code) ? 'snow' : (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95 ? 'rain' : t <= 0 ? 'cold' : code <= 1 ? (day ? 'sun' : '') : 'cloud');
  (async () => {
    const test = new URLSearchParams(location.search).get('wx'); if (test) return sky({ k: test });
    try { const c = JSON.parse(localStorage.getItem('hp-wx') || 'null'); if (c && Date.now() - c.at < 30 * 60e3) return sky(c); } catch (e) {}
    try {
      const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=43.86&longitude=-79.34&current=temperature_2m,weather_code,is_day&timezone=America%2FToronto');
      if (!r.ok) return sky(null);
      const cur = (await r.json()).current, w = { k: kind(cur.weather_code, cur.is_day, cur.temperature_2m), t: cur.temperature_2m, c: cur.weather_code, at: Date.now() };
      try { localStorage.setItem('hp-wx', JSON.stringify(w)); } catch (e) {}
      sky(w);
    } catch (e) { sky(null); }
  })();
  let got = [];
  try { got = JSON.parse(localStorage.getItem('hp-almanac') || '[]'); } catch (e) {}
  al.querySelectorAll('.al-lk input').forEach((c) => {
    c.checked = got.includes(+c.dataset.i);
    c.addEventListener('change', () => {
      const on = [...al.querySelectorAll('.al-lk input')].filter((x) => x.checked).map((x) => +x.dataset.i);
      try { localStorage.setItem('hp-almanac', JSON.stringify(on)); } catch (e) {}
    });
  });
})();

// The CV round as "swap instance": pick a component, swap its variant to see what it used to be
(() => {
  const sw = document.querySelector('.dlog.swp'); if (!sw) return;
  const items = [...sw.querySelectorAll('.sw-i')], data = [...sw.querySelectorAll('template[data-k]')].map((t) => t.dataset);
  const nm = sw.querySelector('.sw-nm'), on = sw.querySelector('.sw-on'), oo = sw.querySelector('.sw-oo'), why = sw.querySelector('.sw-why');
  const radios = [...sw.querySelectorAll('input[name="sw-var"]')];
  let cur = 0;
  const show = (k) => {
    cur = k; const d = data[k], it = items[k];
    items.forEach((b, i) => { b.classList.toggle('on', i === k); b.setAttribute('aria-pressed', String(i === k)); });
    nm.textContent = d.name; on.textContent = d.new; oo.textContent = d.old;
    const was = it.classList.contains('was');
    radios.forEach((r) => { r.checked = r.value === (was ? 'old' : 'new'); });
    why.textContent = was ? `This was the first idea. It changed because: ${d.why}` : d.why;
  };
  items.forEach((b, i) => b.addEventListener('click', () => show(i)));
  radios.forEach((r) => r.addEventListener('change', () => {
    if (!r.checked) return;
    const it = items[cur], d = data[cur], was = r.value === 'old';
    it.classList.toggle('was', was);
    const pv = it.querySelector('.sw-pv'), sr = it.querySelector('.sr'); pv.textContent = was ? d.old : d.new;
    sr.textContent = `${d.name}, ${was ? 'old' : 'current'} variant: `;
    show(cur);
  }));
  show(0);
})();

// Sitemap as terminal output: print the lines one after another the first time the frame is seen
(() => {
  const t = document.querySelector('.fr-body.term'); if (!t) return;
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
  [...t.querySelectorAll('.tt-l')].forEach((l, i) => l.style.setProperty('--i', i));
  if (calm() || !('IntersectionObserver' in window)) return;
  t.classList.add('tt-play'); t.classList.add('tt-wait');
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { t.classList.remove('tt-wait'); io.disconnect(); } }, { threshold: 0.25 });
  io.observe(t);
})();

// 404 frame: night-shift cameras. Camera 1 watches the pointer; camera 2 naps until poked.
(() => {
  const nc = document.querySelector('.nc'); if (!nc) return;
  const watch = nc.querySelector('.nc-watch .nc-lh'), nap = nc.querySelector('.nc-nap');
  const status = nap.querySelector('.nc-st'), say = nap.querySelector('.nc-say');
  let live = !('IntersectionObserver' in window), timer, pokes = 0;
  if (live) nc.classList.add('live');
  else new IntersectionObserver((es) => { live = es[es.length - 1].isIntersecting; nc.classList.toggle('live', live); }).observe(nc);

  const aim = (svg, e) => {
    const r = svg.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height * .55), d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / (r.width * .6));
    svg.querySelectorAll('.nc-pu').forEach((p) => { p.style.transform = `translate(${(dx / d * 1.3 * k).toFixed(2)}px, ${(dy / d * .75 * k).toFixed(2)}px)`; });
  };
  const look = (e) => { if (live) aim(watch, e); };
  addEventListener('pointermove', look, { passive: true });
  addEventListener('pointerdown', look, { passive: true });

  const LINES = ['I’m up! I’m up.', 'Resting my eyes.', 'Union break.', 'You again?'];
  const sleep = () => { nap.classList.add('zz'); status.textContent = 'napping'; say.textContent = ''; };
  nap.addEventListener('click', () => {
    nap.classList.remove('zz'); status.textContent = 'awake'; say.textContent = LINES[pokes++ % LINES.length];
    clearTimeout(timer); timer = setTimeout(sleep, 6000);
  });
  sleep();

  // a camera and its lines in the log light up together
  const link = (n) => nc.querySelectorAll('[data-cam]').forEach((x) => x.classList.toggle('on', !!n && x.dataset.cam === n));
  nc.addEventListener('pointerover', (e) => { const c = e.target.closest('[data-cam]'); link(c && c.dataset.cam); });
  nc.addEventListener('pointerleave', () => link(''));
  nc.addEventListener('focusin', (e) => { const c = e.target.closest('[data-cam]'); link(c && c.dataset.cam); });
  nc.addEventListener('focusout', () => link(''));
})();

// Accessibility report: cross-stitch, one row per check
(() => {
  const box = document.querySelector('.pgbs'); if (!box) return;
  const bars = [...box.querySelectorAll('.pgb')], say = box.querySelector('[role=status]'), pc = box.querySelector('.pgb-pc b'), go = box.querySelector('.pgb-go');
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
  const mood = (b, t) => { b.querySelector('.pgb-m').textContent = t; };
  const passed = bars.filter((b) => !b.classList.contains('part')).length;
  const full = (b) => +b.style.getPropertyValue('--w');
  let raf = 0, begun = false;
  // rows grow one whole stitch at a time, however wide the row is
  const at = (b, p) => { const n = Math.max(1, Math.round(b.querySelector('.pgb-r').offsetWidth / 17)); b.style.setProperty('--p', (Math.round(p * n) / n).toFixed(4)); };
  const rest = (b) => { if (b.classList.contains('part')) at(b, full(b)); else b.style.removeProperty('--p'); };
  const settle = () => { cancelAnimationFrame(raf); raf = 0; bars.forEach((b) => { b.classList.remove('sewing'); rest(b); mood(b, b.dataset.m); }); pc.textContent = passed; };
  bars.forEach(rest); addEventListener('resize', () => { if (!raf) bars.forEach(rest); });
  // every bar loads at its own pace: some sprint, some stop halfway for a think
  function load() {
    begun = true; settle(); if (still()) return;
    const t0 = performance.now(), plan = bars.map((b, i) => ({ b, at: (i * 137) % 700, dur: 900 + (i * 613) % 1900, think: i % 3 === 0, done: false }));
    bars.forEach((b) => { b.classList.add('sewing'); b.style.setProperty('--p', 0); mood(b, b.dataset.w); }); pc.textContent = '0';
    const step = (t) => {
      let n = 0, all = 0;
      plan.forEach((q) => {
        const k = Math.max(0, Math.min(1, (t - t0 - q.at) / q.dur)); if (k >= 1) { all++; if (!q.b.classList.contains('part')) n++; } if (q.done) return;
        const e = q.think ? (k < .4 ? k * 1.5 : k < .7 ? .6 : .6 + (k - .7) / .3 * .4) : 1 - Math.pow(1 - k, 2);
        at(q.b, e * full(q.b));
        if (k >= 1) { q.done = true; q.b.classList.remove('sewing'); rest(q.b); mood(q.b, q.b.dataset.m); hop(q.b); }
      });
      pc.textContent = n;
      if (all < plan.length) raf = requestAnimationFrame(step); else raf = 0;
    };
    raf = requestAnimationFrame(step);
  }
  function hop(b) { b.classList.remove('hop'); void b.offsetWidth; b.classList.add('hop'); }
  box.addEventListener('animationend', (e) => { if (e.animationName === 'pgbKnot') e.target.closest('.pgb').classList.remove('hop'); });
  go.addEventListener('click', () => { load(); say.textContent = `Sewn again. Still ${passed} of ${bars.length}.`; });
  // the stuck one can be tugged. It does not help, and it says why
  const lines = { close: ['Ow. Thimble, please.', 'The demo’s meant to be a tight fit.', 'Don’t. You’ll rip it.'] };
  box.querySelectorAll('.pgb-push').forEach((btn) => {
    let n = 0, tm = 0, r2 = 0; const b = btn.closest('.pgb');
    btn.addEventListener('click', () => {
      if (raf) settle();
      const t = lines[btn.dataset.k][n++ % 3], w = full(b), top = Math.min(.985, w + .22); mood(b, t); say.textContent = t; clearTimeout(tm); cancelAnimationFrame(r2);
      tm = setTimeout(() => { mood(b, b.dataset.m); rest(b); }, 3200); if (still()) return;
      const t0 = performance.now(), mv = (now) => { const k = Math.min(1, (now - t0) / 1500); at(b, w + (top - w) * (k < .3 ? Math.sin(k / .3 * Math.PI / 2) : Math.pow(1 - (k - .3) / .7, 2))); if (k < 1) r2 = requestAnimationFrame(mv); else rest(b); };
      r2 = requestAnimationFrame(mv);
    });
  });
  const fr = box.closest('.fr'); new MutationObserver(() => { if (!begun && fr.classList.contains('is-playing')) load(); }).observe(fr, { attributes: true, attributeFilter: ['class'] });
  new IntersectionObserver((en) => { if (!en[0].isIntersecting && raf) settle(); }).observe(box);
})();
/* Retrospective: ring the bell for all four rounds, or click a round to throw one punch */
(()=>{const box=document.querySelector('.bxf');if(!box)return;
const $=(q,c=box)=>c.querySelector(q),R=[...box.querySelectorAll('.rd')],six=$('.r6'),sev=$('.r7'),bell=$('.bell'),lab=$('.bell span'),say=$('.say');let T=[],busy=false;
const still=()=>document.documentElement.classList.contains('calm')||matchMedia('(prefers-reduced-motion:reduce)').matches,re=(e,c)=>{e.classList.remove(c);void e.offsetWidth;e.classList.add(c)};
const W=['Down go the hundreds of colours!','Right in the contrast!','That one was 16 px. You saw it coming.','People first, next time. Ouch.'];
function punch(i){const r=R[i];if(!still()){re(r,'go');re(sev,'jab')}T.push(setTimeout(()=>{r.classList.add('hit');if(!still())re(six,'ow');const n=R.filter(x=>x.classList.contains('hit')).length;six.classList.add('d1');say.textContent=W[i];if(n==4){six.classList.add('out');lab.textContent='Rematch';T.push(setTimeout(()=>{say.textContent='Winner, by hindsight: v7. Both are me.';busy=false},still()?0:1300))}},still()?0:290))}
function reset(){T.forEach(clearTimeout);T=[];busy=false;R.forEach(r=>r.classList.remove('hit','go'));six.className='ft r6';lab.textContent='Ring the bell';say.textContent='Or click a round to throw one punch.'}
R.forEach((r,i)=>$('.th',r).onclick=()=>punch(i));
R.forEach(r=>$('.pn',r).addEventListener('animationend',()=>r.classList.remove('go')));
bell.onclick=()=>{if(busy)return;re(bell,'rg');if(six.classList.contains('out'))return reset();busy=true;R.map((r,i)=>i).filter(i=>!R[i].classList.contains('hit')).forEach((i,k)=>T.push(setTimeout(()=>punch(i),still()?0:500+k*1150)))};
})();
/* Colophon: unscrew the plate to see inside, then put it back */
(()=>{const box=document.querySelector('.rpl');if(!box)return;
const $=q=>box.querySelector(q),S=[...box.querySelectorAll('.rpl-s')],st=$('.rpl-st'),go=$('.rpl-go'),pl=$('.rpl-pl'),inn=$('.rpl-in');let t=0;
const still=()=>document.documentElement.classList.contains('calm')||matchMedia('(prefers-reduced-motion:reduce)').matches;
const START='There are no cookies inside. Please don’t open it to check.',SAY=['','That’s one. You can still stop.','Two. The plate is getting nervous.','Three. One screw is doing all the work.'];
const out=()=>S.filter(s=>s.classList.contains('out')).length;
const top=()=>{if(matchMedia('(max-width:900px)').matches)scrollTo({top:box.getBoundingClientRect().top+scrollY-64,behavior:still()?'auto':'smooth'})};
function open(focus){box.classList.add('open');top();pl.inert=true;inn.inert=false;go.textContent='Put the plate back';st.textContent='You opened it. Everyone does.';if(focus)$('.rpl-in h3').focus({preventScroll:true})}
function close(){clearTimeout(t);box.classList.remove('open');pl.inert=false;inn.inert=true;S.forEach(s=>{s.classList.remove('out');s.removeAttribute('aria-disabled')});go.textContent='Open it anyway';st.textContent='Good as new. Nobody needs to know.'}
function take(s,focus){if(s.classList.contains('out'))return;s.classList.add('out');s.setAttribute('aria-disabled','true');const n=out();if(n<4)st.textContent=SAY[n];else{clearTimeout(t);t=setTimeout(()=>open(focus),still()?0:650)}}
S.forEach(s=>s.addEventListener('click',e=>take(s,e.detail===0)));
go.addEventListener('click',()=>{if(box.classList.contains('open'))return close();const rest=S.filter(s=>!s.classList.contains('out'));if(!rest.length)return;rest.forEach((s,i)=>setTimeout(()=>take(s,false),still()?0:i*160))});
})();

/* Customs: the report. Press an answer to shade it in every row; press it again to clear it */
(() => {
  const box = document.querySelector('.crp'); if (!box) return;
  box.classList.add('live');
  const bs = [...box.querySelectorAll('.crp-seg button')];
  bs.forEach((b, k) => b.addEventListener('click', () => {
    const off = box.dataset.pen === String(k); box.dataset.pen = off ? '' : k;
    bs.forEach((x, i) => x.setAttribute('aria-pressed', !off && i === k));
  }));
})();
