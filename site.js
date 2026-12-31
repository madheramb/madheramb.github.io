/* intro.js */
try {
/* Shared helpers + the blank-canvas intro.
   The site opens as an empty design canvas; a cursor draws the hero frame, types the name,
   drags in the portrait, picks colours, zooms out to every frame, then presents the real page. */
document.documentElement.classList.remove('fp');   // the letter has had its head start: open every section before anything is measured
window.HP = (() => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const rect = (el) => (el ? el.getBoundingClientRect() : { left: 0, top: 0, width: 0, height: 0 });

  /* Draw an image into a canvas at low resolution and step it up: a "pixelated upload" reveal. */
  async function pixelReveal(box, img, steps = [6, 12, 24, 48, 96]) {
    try { if (!img.complete) await img.decode(); } catch (e) { return; }
    if (!img.naturalWidth) return;
    const r = box.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const c = document.createElement('canvas');
    c.className = 'px-canvas';
    c.setAttribute('aria-hidden', 'true');
    box.appendChild(c);
    const ctx = c.getContext('2d');
    const fit = getComputedStyle(img).objectFit;
    const ir = img.naturalWidth / img.naturalHeight, br = r.width / r.height;
    let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0, dx = 0, dy = 0, dw = 1, dh = 1;
    if (fit === 'contain') {
      if (ir > br) { dh = br / ir; dy = (1 - dh) / 2; } else { dw = ir / br; dx = (1 - dw) / 2; }
    } else if (ir > br) { sw = sh * br; sx = (img.naturalWidth - sw) / 2; } else { sh = sw / br; sy = (img.naturalHeight - sh) / 2; }
    for (const s of steps) {
      const w = s, h = Math.max(1, Math.round(s / br));
      c.width = w; c.height = h;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, sx, sy, sw, sh, dx * w, dy * h, dw * w, dh * h);
      await sleep(110);
    }
    return c;
  }

  /* An upload bar laid over a picture box. */
  async function upload(box, ms = 520) {
    const u = document.createElement('div');
    u.className = 'upload';
    u.setAttribute('aria-hidden', 'true');
    u.innerHTML = '<span class="upload-bar"><i></i></span><b>0%</b>';
    box.appendChild(u);
    const bar = u.querySelector('i'), pct = u.querySelector('b');
    const t0 = performance.now();
    await new Promise((res) => {
      setTimeout(res, ms + 300);   // never stall if frames are paused (hidden tab)
      const f = (t) => {
        const k = Math.min(1, (t - t0) / ms);
        const e = 1 - Math.pow(1 - k, 2);
        bar.style.transform = `scaleX(${e})`;
        pct.textContent = Math.round(e * 100) + '%';
        k < 1 ? requestAnimationFrame(f) : res();
      };
      requestAnimationFrame(f);
    });
    return u;
  }

  /* A thumbnail flies from a point (the assets panel) into a box. */
  async function flyTo(src, from, box, ms = 650) {
    const to = rect(box);
    if (!to.width) return;
    const g = document.createElement('img');
    g.src = src; g.alt = ''; g.className = 'fly-ghost';
    const w0 = 72, h0 = 72 * (to.height / to.width);
    Object.assign(g.style, { left: from.x + 'px', top: from.y + 'px', width: w0 + 'px', height: h0 + 'px' });
    document.body.appendChild(g);
    const anim = g.animate([
      { transform: 'translate(0,0) scale(1) rotate(-6deg)', opacity: 0.4 },
      { opacity: 1, offset: 0.2 },
      { transform: `translate(${to.left - from.x}px, ${to.top - from.y}px) scale(${to.width / w0}, ${to.height / h0}) rotate(0deg)`, opacity: 0.9 },
    ], { duration: ms, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' });
    await Promise.race([anim.finished.catch(() => {}), sleep(ms + 250)]);
    g.remove();
  }

  /* Count an element's number up, keeping any suffix like "+" or "%". */
  function countUp(el, ms = 900) {
    const m = (el.textContent || '').match(/^(\D*)(\d+)(.*)$/s);
    if (!m) return;
    const [, pre, num, post] = m, to = +num, t0 = performance.now();
    const f = (t) => {
      const k = Math.min(1, (t - t0) / ms);
      el.textContent = pre + Math.round(to * (1 - Math.pow(1 - k, 3))) + post;
      if (k < 1) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }

  return { sleep, rect, pixelReveal, upload, flyTo, countUp };
})();

window.Studio = (() => {
  const KEY = 'hp-studio-seen';
  const seen = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
  const mark = () => { try { sessionStorage.setItem(KEY, '1'); } catch (e) { /* private mode */ } };

  const ICON = {
    move: '<path d="M5 3l12 6-5 1.6L9.6 16z"/>',
    frame: '<path d="M7 3v14M13 3v14M3 7h14M3 13h14"/>',
    rect: '<rect x="4" y="5" width="12" height="10" rx="1"/>',
    pen: '<path d="M10 3l5 9-5 5-5-5zM10 3v7"/><circle cx="10" cy="11" r="1.2"/>',
    text: '<path d="M4 5V3h12v2M10 3v14M7 17h6"/>',
    hand: '<path d="M7 10V5a1.3 1.3 0 012.6 0v4m0-1V4a1.3 1.3 0 012.6 0v5m0-1V5.5a1.3 1.3 0 012.6 0V12a5 5 0 01-5 5h-1a5 5 0 01-4.3-2.5L3.6 11a1.3 1.3 0 012.2-1.3L7 11"/>',
    comment: '<path d="M4 4h12v9H9l-4 3v-3H4z"/>',
  };
  const tool = (k) => `<span class="st-tool" data-tool="${k}" title="${k}"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">${ICON[k]}</svg></span>`;
  const PEOPLE = [
    { who: 'Heramb', c: '#d23f16' }, { who: 'Researcher', c: '#0a75c8' }, { who: 'Dev', c: '#0d7f43' }, { who: 'PM', c: '#9747ff' },
  ];
  const GHOSTS = ['About', 'Capabilities', 'Process', 'Selected work', 'Experience', 'Education', 'Recognition', 'Contact'];

  let root, aborted = false, finishing = false, doneCb;

  function markup() {
    const ghosts = GHOSTS.map((g) => `<div class="st-frame st-ghost"><span class="st-label">${g}</span><div class="st-board"><i></i><i></i><i></i><i class="w"></i><i class="w"></i></div></div>`).join('');
    return `
    <header class="st-top">
      <div class="st-tools"><span class="st-logo">H</span>${Object.keys(ICON).map(tool).join('')}</div>
      <div class="st-file"><span>Drafts /</span> <b>madheramb.com</b></div>
      <div class="st-topright">
        <span class="st-avatars">${PEOPLE.map((p) => `<i style="--c:${p.c}" title="${p.who}">${p.who[0]}</i>`).join('')}</span>
        <span class="st-share">Share</span>
        <span class="st-present">▶ Present</span>
      </div>
    </header>
    <aside class="st-left">
      <div class="st-tabs"><b class="st-tab-layers on">Layers</b><b class="st-tab-assets">Assets</b></div>
      <ul class="st-layers"></ul>
      <div class="st-assets"><img src="assets/heramb.webp" alt=""><img src="assets/paws-cover.webp" alt=""><img src="assets/elderly-cover.webp" alt=""><img src="assets/hive.webp" alt=""><img src="assets/cyber.webp" alt=""><img src="assets/trucker.webp" alt=""></div>
    </aside>
    <aside class="st-props">
      <p class="st-h">Design</p>
      <div class="st-row"><span>W</span><b class="st-w">0</b><span>H</span><b class="st-hh">0</b></div>
      <p class="st-h">Fill</p>
      <div class="st-swatches"><i style="--s:#f3f2ed" data-hex="F3F2ED"></i><i style="--s:#ffe27a" data-hex="FFE27A" class="st-olive"></i><i style="--s:#8fd0ff" data-hex="8FD0FF" class="st-tint"></i><i style="--s:#1a1e24" data-hex="1A1E24"></i></div>
      <p class="st-hex">#FFFFFF</p>
      <p class="st-h">Text</p>
      <div class="st-row"><span>Font</span><b>Chivo</b></div>
      <div class="st-row"><span>Weight</span><b class="st-wt">400</b></div>
      <div class="st-slider"><span class="st-knob"></span></div>
    </aside>
    <div class="st-canvas">
      <p class="st-hint">Blank canvas</p>
      <div class="st-cam">
        <div class="st-frame st-hero">
          <span class="st-label">Desktop · Home</span>
          <div class="st-board">
            <div class="m-paper">
              <span class="m-tape"></span>
              <span class="m-logo"></span>
              <p class="m-name"><span class="m-typed"></span><span class="m-caret"></span></p>
              <p class="m-sub"><span class="m-typed2"></span></p>
              <p class="m-roles"><span class="m-typed3"></span></p>
              <span class="m-rule"></span>
              <span class="m-date"></span>
              <span class="m-dear">Dear <i></i>,</span>
              <span class="m-bar m-p"><i class="m-strike"></i></span><span class="m-bar m-p"><i class="m-hl"></i></span><span class="m-bar m-p s"><i class="m-hl"></i></span>
              <span class="m-lh"><svg class="m-lh-head" aria-hidden="true" viewBox="6 1 48 50"><g>       <ellipse cx="11" cy="29" rx="3.8" ry="5" fill="#ebbd9b" stroke="#1a1a1a" stroke-width="1.4"/><ellipse cx="49" cy="29" rx="3.8" ry="5" fill="#ebbd9b" stroke="#1a1a1a" stroke-width="1.4"/>       <ellipse cx="30" cy="28" rx="18.5" ry="20.5" fill="#ebbd9b" stroke="#1a1a1a" stroke-width="1.6"/>       <path d="M11.7 30.5C9.6 14 13 5 22 4C27 3 34 3 40 4.5C47.5 6.5 51 14 48.3 30.5C47.6 22 46 17.6 43.6 15.6C38 14 22 14 16.4 15.6C14 17.6 12.4 22 11.7 30.5Z" fill="#2b1d17" stroke="#1a1a1a" stroke-width="1.2"/>       <g class="k-pencil"><path d="M43.6 11.4L50.6 24.4" stroke="#1a1a1a" stroke-width="3.6" stroke-linecap="round"/><path d="M44.4 12.9L50.4 24" stroke="#ffc94d" stroke-width="2"/><path d="M43.8 11.8L44.6 13.3" stroke="#ff8a8a" stroke-width="2.2"/><path d="M44.5 13.2L45.4 14.8" stroke="#c3c8cf" stroke-width="2.2"/></g>       <path d="M19.6 11l3.6-4.4M24.8 10.2l4.2-5M30.4 10l3.8-4.6M35.8 10.4l3.4-3.8" stroke="#6d5a52" stroke-width="1.1" stroke-linejoin="round" fill="none" stroke-linecap="round"/>       <path d="M12 30C12 43 20 50.5 30 51.8C40 50.5 48 43 48 30C45.8 36.4 42.4 41.6 38.2 44.2C35.4 45.9 32.6 46.4 30 46.4C27.4 46.4 24.6 45.9 21.8 44.2C17.6 41.6 14.2 36.4 12 30Z" fill="#2b1d17"/>       <path d="M22.6 44.6C22.4 40.6 23.4 37.6 26.6 37C27.8 36.8 29 37 30 37.5C31 37 32.2 36.8 33.4 37C36.6 37.6 37.6 40.6 37.4 44.6L35.4 44.8C35.6 42.6 35.2 40.8 34 40.1C32.8 39.5 31.4 39.4 30 39.8C28.6 39.4 27.2 39.5 26 40.1C24.8 40.8 24.4 42.6 24.6 44.8Z" fill="#2b1d17"/>       <path d="M27.2 44.8C28.4 43.9 31.6 43.9 32.8 44.8L32 48.4H28Z" fill="#2b1d17"/>       <path class="smile" d="M26.8 41.5q3.2 2 6.4 0" fill="none" stroke="#c98a7a" stroke-width="1.7" stroke-linecap="round"/>                     <ellipse cx="30" cy="34.4" rx="2.4" ry="1.4" fill="#d9a07e"/><path d="M30.8 29.8c.4 2 1.4 3.6.8 4.8-.6.9-2 1-2.9.4" fill="none" stroke="#a9745a" stroke-width="1.2" stroke-linecap="round"/>       <g fill="#f2a48f" opacity=".6"><ellipse cx="20.6" cy="33.8" rx="2.4" ry="1.1"/><ellipse cx="39.4" cy="33.8" rx="2.4" ry="1.1"/></g>       <g fill="#2b1d17"><path d="M16.8 22C19.4 19.2 23.4 18.6 26.8 20.1L26.3 21.8C23.2 20.8 20 21.2 17.6 22.8Z"/><path d="M43.2 22C40.6 19.2 36.6 18.6 33.2 20.1L33.7 21.8C36.8 20.8 40 21.2 42.4 22.8Z"/></g>       <g class="pk-eyes"><g><ellipse cx="22.5" cy="28.2" rx="2.8" ry="2" fill="#fff"/><circle cx="22.5" cy="28.2" r="1.6" fill="#6b4a2e"/><circle cx="22.5" cy="28.2" r=".75" fill="#2b1d17"/><circle cx="23.1" cy="27.6" r=".45" fill="#fff"/><path d="M19.5 27.9q3-2.6 6 0" fill="none" stroke="#2b1d17" stroke-width="0.9" stroke-linecap="round"/></g><g><ellipse cx="37.5" cy="28.2" rx="2.8" ry="2" fill="#fff"/><circle cx="37.5" cy="28.2" r="1.6" fill="#6b4a2e"/><circle cx="37.5" cy="28.2" r=".75" fill="#2b1d17"/><circle cx="38.1" cy="27.6" r=".45" fill="#fff"/><path d="M34.5 27.9q3-2.6 6 0" fill="none" stroke="#2b1d17" stroke-width="0.9" stroke-linecap="round"/></g></g>       <g fill="rgba(255,255,255,.16)" stroke="#9aa0b5" stroke-width="1.3"><rect x="16.2" y="23.4" width="12.2" height="9.6" rx="3.8"/><rect x="31.6" y="23.4" width="12.2" height="9.6" rx="3.8"/></g>       <path d="M28.4 26.6q1.6-1.1 3.2 0M16.2 26.4l-4.2-.8M43.8 26.4l4.2-.8" stroke="#9aa0b5" stroke-width="1.3" fill="none" stroke-linecap="round"/>              <path d="M18.6 25.4l2-1.4M34 25.4l2-1.4" stroke="#fff" stroke-width="0.8" opacity=".8" stroke-linecap="round"/>       </svg><b>Hi, I’m Little H 👋</b></span>
            </div>
            <div class="m-av"><div class="m-pol"><div class="m-img"><img src="assets/heramb.webp" alt=""></div><span class="m-hi">Hi 👋</span></div><div class="m-notes"><span class="m-work">MY WORK</span><i style="--nr:-4deg;--n:#ffe27a">PAWS</i><i style="--nr:3deg;--n:#ffc7d4">Elderly Watch</i><i style="--nr:-2deg;--n:#c9f0cf">HiveBuilds</i><i style="--nr:4deg;--n:#cfe3ff">Cyberstruct</i></div></div>
          </div>
        </div>
        ${ghosts}
      </div>
    </div>
    <div class="st-curs">${PEOPLE.map((p) => `<div class="st-cur" style="--c:${p.c}"><svg width="18" height="20" viewBox="0 0 20 22"><path d="M1 1l17 9-7.5 2L7 20z" fill="currentColor" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg><span>${p.who}</span></div>`).join('')}</div>
    <button class="st-skip" type="button">Skip intro →</button>`;
  }

  const $ = (s) => root.querySelector(s);
  const wait = async (ms) => { await HP.sleep(ms); if (aborted) throw new Error('skip'); };

  // Cursor helpers (screen coordinates).
  const curs = () => [...root.querySelectorAll('.st-cur')];
  function place(c, x, y, ms = 700) {
    c.style.transitionDuration = ms + 'ms';
    c.style.transform = `translate(${x}px, ${y}px)`;
    c.classList.add('on');
    return HP.sleep(ms);
  }
  async function to(c, el, fx = 0.5, fy = 0.5, ms = 700, fallback) {
    const r = HP.rect(el);
    if (!r.width && fallback) return place(c, fallback.x, fallback.y, ms);
    return place(c, r.left + r.width * fx, r.top + r.height * fy, ms);
  }
  async function click(c) { c.classList.add('click'); await wait(140); c.classList.remove('click'); }
  function say(c, text) { c.querySelector('span').textContent = text; }
  function setTool(k) { root.querySelectorAll('.st-tool').forEach((t) => t.classList.toggle('on', t.dataset.tool === k)); }
  function layer(name, depth = 0) {
    const li = document.createElement('li');
    li.style.setProperty('--depth', depth);
    li.textContent = name;
    $('.st-layers').appendChild(li);
    root.querySelectorAll('.st-layers li').forEach((l) => l.classList.remove('sel'));
    li.classList.add('sel');
  }
  function count(el, to, ms) {
    const t0 = performance.now();
    const f = (t) => { const k = Math.min(1, (t - t0) / ms); el.textContent = Math.round(to * k); if (k < 1 && !aborted) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }

  // Lay out frames in camera space: the hero big in the middle, the rest on a 3 × 3 board.
  let geo;
  function layout() {
    const cv = $('.st-canvas').getBoundingClientRect();
    const narrow = cv.width < 700;
    const W = narrow ? cv.width * 0.86 : Math.min(cv.width * 0.66, cv.height * 0.66 * 1.6);
    const H = narrow ? W * 1.35 : W / 1.7;
    const left = (cv.width - W) / 2, top = (cv.height - H) / 2;
    const gap = W * 0.14;
    const frames = [...root.querySelectorAll('.st-frame')];
    frames.forEach((f, i) => {
      const c = i % 3, r = Math.floor(i / 3);
      Object.assign(f.style, { left: left + c * (W + gap) + 'px', top: top + r * (H + gap * 1.4) + 'px', width: W + 'px', height: H + 'px' });
    });
    $('.st-hero .st-label').textContent = narrow ? 'Mobile · Home' : 'Desktop · Home';
    const GW = 3 * W + 2 * gap, GH = 3 * H + 2 * gap * 1.4;
    const s = Math.min((cv.width * 0.9) / GW, (cv.height * 0.84) / GH);
    geo = { cv, W, H, left, top, s, tx: cv.width / 2 - s * (left + GW / 2), ty: cv.height / 2 - s * (top + GH / 2) };
  }
  const cam = (t, ms = 1200) => { const c = $('.st-cam'); c.style.transitionDuration = ms + 'ms'; c.style.transform = t; return HP.sleep(ms); };

  async function sequence() {
    const [me, res, dev, pm] = curs();
    const cv = geo.cv;
    const hero = $('.st-hero');
    await place(me, cv.left + cv.width * 0.5, cv.top + cv.height * 0.55, 0);
    await wait(500);

    // 1 · Frame tool, drag out the hero frame.
    $('.st-hint').classList.add('off');
    await to(me, $('[data-tool="frame"]'), 0.5, 0.5, 650, { x: 60, y: 24 });
    await click(me); setTool('frame'); say(me, 'Heramb · Frame');
    const r0 = hero.getBoundingClientRect();
    await place(me, r0.left, r0.top, 650);
    hero.classList.add('drawing');
    const nar = geo.cv.width < 700; count($('.st-w'), nar ? 390 : 1440, 900); count($('.st-hh'), nar ? 844 : 900, 900);
    hero.animate([{ transform: 'scale(0.02)' }, { transform: 'scale(1)' }], { duration: 900, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both' });
    place(me, r0.right, r0.bottom, 900);
    await wait(900);
    hero.classList.add('drawn'); layer('Home');

    // 2 · Text tool, type the name, then drag the weight slider to 900.
    await to(me, $('[data-tool="text"]'), 0.5, 0.5, 600, { x: 160, y: 24 });
    await click(me); setTool('text'); say(me, 'Heramb · Text');
    await to(me, $('.m-name'), 0.05, 0.3, 600);
    const typed = $('.m-typed');
    hero.classList.add('typing');
    for (const ch of 'HERAMB') { typed.append(ch); await wait(85); }
    const typed2 = $('.m-typed2');
    hero.classList.add('sub');
    for (const ch of 'PRADIP PAWAR') { typed2.append(ch); await wait(45); }
    hero.classList.remove('typing'); layer('Name', 1);
    const knob = $('.st-knob');
    await to(me, knob, 0.5, 0.5, 500, { x: cv.right - 40, y: cv.top + 200 });
    hero.classList.add('bold'); $('.st-props').classList.add('slide');
    count($('.st-wt'), 900, 900);
    const kr = HP.rect($('.st-slider'));
    if (kr.width) place(me, kr.right - 6, kr.top + kr.height / 2, 900);
    await wait(950);

    // 3 · Collaborators join: the roles line, the letter, then the work notes.
    say(res, 'Researcher');
    await to(res, $('.m-roles'), 0.2, 0.5, 700, { x: cv.left + 40, y: cv.bottom - 80 });
    const typed3 = $('.m-typed3');
    for (const ch of 'PRODUCT DESIGNER · UI/UX DESIGNER · WEB DESIGNER') { typed3.append(ch); await wait(16); }
    hero.classList.add('copy'); layer('Roles', 1); layer('Letter', 1);
    await wait(450);
    setTool('rect'); say(dev, 'Dev · Sticky notes');
    await to(dev, $('.m-notes'), 0.1, 0.5, 700, { x: cv.right - 60, y: cv.bottom - 60 });
    hero.classList.add('notes'); place(dev, HP.rect($('.m-notes')).right, HP.rect($('.m-notes')).bottom, 600);
    await wait(650); layer('My work', 1);

    // 4 · Drag the portrait in from Assets, upload, pixel to sharp.
    const left = $('.st-left');
    left.classList.add('show-assets');
    const thumb = root.querySelector('.st-assets img');
    await to(me, thumb, 0.5, 0.5, 600, { x: cv.left + 30, y: cv.bottom - 40 });
    await click(me); say(me, 'Heramb · Place image');
    const tr = HP.rect(thumb);
    const box = $('.m-img');
    const start = tr.width ? { x: tr.left, y: tr.top } : { x: cv.left + 10, y: cv.bottom - 90 };
    to(me, box, 0.5, 0.5, 650);
    await HP.flyTo('assets/heramb.webp', start, box, 650);
    if (aborted) throw new Error('skip');
    const u = await HP.upload(box, 480);
    const canvas = await HP.pixelReveal(box, box.querySelector('img'), [5, 10, 20, 40]);
    box.classList.add('placed'); u.remove(); if (canvas) setTimeout(() => canvas.remove(), 300);
    layer('Portrait', 1); left.classList.remove('show-assets');

    // 5 · Eyedropper: pick olive, flood the main button; tint behind the portrait.
    say(pm, 'PM · Fill');
    await to(pm, $('.st-olive'), 0.5, 0.5, 700, { x: cv.right - 50, y: cv.top + 120 });
    await click(pm); $('.st-hex').textContent = '#FFE27A';
    await to(pm, $('.m-notes'), 0.5, 0.6, 600);
    hero.classList.add('filled'); layer('Note colours', 1);
    await wait(500);
    await to(pm, $('.st-tint'), 0.5, 0.5, 500, { x: cv.right - 50, y: cv.top + 120 });
    await click(pm); $('.st-hex').textContent = '#8FD0FF';
    await to(pm, box, 0.8, 0.2, 500);
    box.classList.add('tinted');
    await wait(400);

    // 5b · Draft marks: strike out the first try, highlight what matters.
    say(me, 'Heramb · Pencil');
    await to(me, $('.m-p'), 0.2, 0.5, 600);
    hero.classList.add('marked'); layer('Draft marks', 1);
    await wait(800);

    // 5c · Little H, placed like a component instance, says hello.
    say(me, 'Heramb · Little H');
    await to(me, $('.m-lh'), 0.2, 0.5, 600);
    hero.classList.add('lh'); layer('Little H', 1);
    await wait(900);

    // 6 · A comment, then zoom out to every frame.
    setTool('comment'); say(dev, 'Dev');
    await to(dev, $('.m-name'), 0.9, 0.1, 600);
    const pin = document.createElement('div');
    pin.className = 'st-comment';
    pin.innerHTML = '<i style="--c:#14ae5c">D</i><p><b>Dev</b>Home looks ready. Present?</p>';
    const nr = HP.rect($('.m-name'));
    Object.assign(pin.style, { left: nr.right - 10 + 'px', top: nr.top - 20 + 'px' });
    root.appendChild(pin);
    await wait(1300);
    pin.classList.add('off');
    setTool('hand'); curs().forEach((c) => c.classList.remove('on'));
    root.classList.add('zoomed');
    await cam(`translate(${geo.tx}px, ${geo.ty}px) scale(${geo.s})`, 1300);
    GHOSTS.forEach((g) => layer(g));
    $('.st-hint').textContent = `${GHOSTS.length + 1} frames · scroll to build them`;
    $('.st-hint').classList.remove('off');
    await wait(1400);
    $('.st-hint').classList.add('off');
    await cam('translate(0px, 0px) scale(1)', 1000);
    root.classList.remove('zoomed');

    // 7 · Present.
    say(me, 'Heramb');
    await to(me, $('.st-present'), 0.5, 0.5, 700, { x: cv.right - 60, y: 24 });
    await click(me);
  }

  // The first-visit version: the same story in about five seconds, with things overlapping the way
  // real multiplayer does. "Replay intro" still plays the full sequence above.
  async function quick() {
    const [me, res, dev] = curs();
    const cv = geo.cv, hero = $('.st-hero'), box = $('.m-img');
    await place(me, cv.left + cv.width * 0.5, cv.top + cv.height * 0.55, 0);
    $('.st-hint').classList.add('off');
    // 1 · Drag out the frame.
    const r0 = hero.getBoundingClientRect();
    setTool('frame'); say(me, 'Heramb · Frame');
    await place(me, r0.left, r0.top, 260);
    if (aborted) throw new Error('skip');
    hero.classList.add('drawing');
    const nar = cv.width < 700; count($('.st-w'), nar ? 390 : 1440, 500); count($('.st-hh'), nar ? 844 : 900, 500);
    hero.animate([{ transform: 'scale(0.02)' }, { transform: 'scale(1)' }], { duration: 500, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'both' });
    place(me, r0.right, r0.bottom, 500);
    await wait(520);
    hero.classList.add('drawn'); layer('Home');
    // 2 · Name, while the portrait uploads.
    setTool('text'); say(me, 'Heramb · Text');
    to(me, $('.m-name'), 0.05, 0.3, 260);
    hero.classList.add('typing');
    const portrait = (async () => {
      say(dev, 'Dev · Place image');
      to(dev, box, 0.6, 0.6, 520);
      await HP.flyTo('assets/heramb.webp', { x: cv.left + 10, y: cv.bottom - 90 }, box, 520);
      if (aborted) return;
      const c = await HP.pixelReveal(box, box.querySelector('img'), [6, 14, 36]);
      box.classList.add('placed', 'tinted'); if (c) c.remove();
    })().catch(() => {});
    for (const ch of 'HERAMB') { $('.m-typed').append(ch); await wait(60); }
    hero.classList.add('sub');
    for (const ch of 'PRADIP PAWAR') { $('.m-typed2').append(ch); await wait(22); }
    hero.classList.remove('typing'); layer('Name', 1);
    hero.classList.add('bold'); $('.st-props').classList.add('slide'); count($('.st-wt'), 900, 400);
    // 3 · The letter and the work notes arrive together.
    say(res, 'Researcher'); to(res, $('.m-roles'), 0.4, 0.6, 400, { x: cv.left + 40, y: cv.bottom - 80 });
    $('.m-typed3').textContent = 'PRODUCT DESIGNER · UI/UX DESIGNER · WEB DESIGNER';
    hero.classList.add('copy'); layer('Letter', 1);
    await wait(320);
    hero.classList.add('notes', 'filled'); layer('My work', 1);
    await wait(420);
    hero.classList.add('marked', 'lh'); layer('Little H', 1);
    await portrait;
    if (aborted) throw new Error('skip');
    // 4 · Present.
    say(me, 'Heramb');
    await to(me, $('.st-present'), 0.5, 0.5, 520, { x: cv.right - 60, y: 24 });
    await click(me);
  }

  async function present(fast) {
    if (finishing) return;
    finishing = true;
    // Finish the real page underneath first, so the overlay fades onto the built hero.
    if (doneCb) { const cb = doneCb; doneCb = null; cb(); }
    root.classList.add('presenting');
    curs().forEach((c) => c.classList.remove('on'));
    if (!fast && geo) {
      // Grow the hero frame to fill the screen, the way Present mode does.
      const hr = $('.st-hero').getBoundingClientRect();
      const cv = $('.st-canvas').getBoundingClientRect();
      const s = innerWidth / hr.width;
      const dx = -cv.left - s * (hr.left - cv.left);
      const dy = 52 - cv.top - s * (hr.top - cv.top);
      $('.st-cam').style.transformOrigin = '0 0';
      await HP.sleep(10);
      await cam(`translate(${dx}px, ${dy}px) scale(${s})`, 700);
    }
    // Cross-dissolve: the studio drifts out of focus while the real site comes into focus underneath.
    const html = document.documentElement;
    html.classList.add('intro-reveal');
    root.classList.add('gone');
    await HP.sleep(fast ? 450 : 900);
    root.remove();
    html.classList.remove('studio-on');
    mark();
    setTimeout(() => html.classList.remove('intro-reveal'), 400);
  }

  function skip() {
    if (finishing) return;
    aborted = true;
    present(true);
  }

  async function play(onDone, full) {
    doneCb = onDone; aborted = false; finishing = false;
    root = document.createElement('div');
    root.className = full ? 'studio' : 'studio quick';
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', 'Intro animation: the portfolio being designed on a blank canvas');
    root.innerHTML = markup();
    document.body.appendChild(root);
    document.documentElement.classList.add('studio-on');
    scrollTo(0, 0);
    // the studio now covers the page itself, so the first-frame cover can go
    setTimeout(() => document.documentElement.classList.remove('intro-pending'), 450);
    layout();
    $('.st-skip').addEventListener('click', skip);
    const stop = (e) => {
      if (e.type === 'keydown' && ['Tab', 'Shift', 'Alt', 'Meta', 'Control'].includes(e.key)) return;
      if (e.type === 'wheel' && Math.abs(e.deltaY) < 4 && Math.abs(e.deltaX) < 4) return;
      skip();
      ['wheel', 'touchmove', 'keydown'].forEach((t) => removeEventListener(t, stop));
    };
    ['wheel', 'touchmove', 'keydown'].forEach((t) => addEventListener(t, stop, { passive: true }));
    await HP.sleep(60);
    root.classList.add('in');
    try { await (full ? sequence() : quick()); await present(false); } catch (e) { /* skipped */ }
    ['wheel', 'touchmove', 'keydown'].forEach((t) => removeEventListener(t, stop));
  }

  return { play, seen, skip };
})();

} catch (e) { console.error('[site.js] intro.js', e); }
;
/* main.js */
try {
(() => {
  const html = document.documentElement;
  const building = html.classList.contains('js');      // scripts on and motion welcome
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { sleep, rect, pixelReveal, upload, flyTo, countUp } = window.HP;
  const sections = $$('.build');
  const STAGES = ['Wireframe', 'Typography', 'Colour', 'Imagery', 'Polish'];

  /* ======================= always on ======================= */

  // Contact form (Web3Forms, same account as the live site)
  const form = $('#contact-form');
  if (form) {
    const status = $('.form-status', form);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!form.checkValidity()) { status.textContent = 'Please fill in your name, a valid email and a message.'; form.reportValidity(); return; }
      const btn = $('button[type=submit]', form);
      btn.disabled = true; status.textContent = 'Sending…';
      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(Object.fromEntries(new FormData(form))),
        });
        const data = await res.json();
        if (!data.success) throw new Error(data.message);
        status.textContent = 'Thanks! Your message is sent.';
        form.reset();
      } catch (err) {
        status.textContent = 'That didn’t send. Please email madheramb@gmail.com instead.';
      } finally { btn.disabled = false; }
    });
  }

  // Keyboard shortcuts panel (#22)
  const keys = $('.keys');
  const openKeys = () => { if (keys && !keys.open) keys.showModal(); };
  $$('[data-open-keys]').forEach((b) => b.addEventListener('click', openKeys));
  $('.keys-close')?.addEventListener('click', () => keys.close());
  keys?.addEventListener('click', (e) => { if (e.target === keys) keys.close(); });

  const typing = (e) => e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]');
  const toastEl = $('.toast');
  let toastT;
  const toast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2200);
  };

  /* ---------- nav: a highlight that follows the section in view ---------- */
  const navLinks = $$('.bar nav a');
  const navInd = $('.nav-ind');
  const navEl = $('.bar nav');
  const barPage = $('.bar-page');
  const SPY = { about: 'about', skills: 'skills', process: 'process', portfolio: 'portfolio', experience: 'experience', learning: 'learning', awards: 'learning', contact: 'contact' };
  let spyOn;
  function spy() {
    const y = innerHeight * 0.4;
    const sec = $$('main section').find((s) => { const r = rect(s); return r.top <= y && r.bottom > y; });
    const id = sec && SPY[sec.id];
    if (sec && barPage) barPage.textContent = sec.dataset.frame || 'Home';
    const a = id ? navLinks.find((l) => l.getAttribute('href') === '#' + id) : null;
    if (a === spyOn) return;
    spyOn = a;
    navLinks.forEach((l) => { l.classList.toggle('on', l === a); if (l === a) l.setAttribute('aria-current', 'location'); else l.removeAttribute('aria-current'); });
    if (!a || !navInd) { navInd?.classList.remove('on'); return; }
    navInd.style.width = a.offsetWidth + 'px';
    navInd.style.transform = `translateX(${a.offsetLeft}px)`;
    navInd.classList.add('on');
    if (navEl.scrollWidth > navEl.clientWidth) navEl.scrollTo({ left: a.offsetLeft - navEl.clientWidth / 2 + a.offsetWidth / 2, behavior: 'smooth' });
  }
  addEventListener('scroll', () => requestAnimationFrame(spy), { passive: true });
  addEventListener('resize', () => { spyOn = undefined; spy(); });
  spy();

  /* ---------- live size readout on the name's selection box ---------- */
  const nameWrap = $('.name-wrap'), selSize = $('.sel-size');
  if (nameWrap && selSize && 'ResizeObserver' in window) {
    new ResizeObserver(([en]) => { const b = en.target.getBoundingClientRect(); selSize.textContent = `${Math.round(b.width)} × ${Math.round(b.height)}`; }).observe(nameWrap);
  }

  /* ---------- who the work is for ---------- */
  const who = $('.who');
  const WHO = ['pet parents', 'caregivers', 'pharmacy teams', 'building managers', 'site crews', 'truckers'];
  const WHO_ICON = { 'pet parents': '🐾', caregivers: '🩺', 'pharmacy teams': '💊', 'building managers': '🏢', 'site crews': '🦺', truckers: '🚚' };
  // swap the audience like a Figma instance swap: new icon and word roll in while the chip resizes
  window.HPwho = (text) => {
    if (!who) return;
    const t = $('.who-t', who), ic = $('.who-ico', who);
    if (!t) { who.textContent = text; return; }
    if (t.textContent === text) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches || html.classList.contains('calm');
    who.style.width = '';
    const w0 = who.getBoundingClientRect().width;
    t.textContent = text; if (ic) ic.textContent = WHO_ICON[text] || '✦';
    if (!still) {
      const w1 = who.getBoundingClientRect().width;
      who.style.width = w0 + 'px'; void who.offsetWidth; who.style.width = w1 + 'px';
      clearTimeout(who._w); who._w = setTimeout(() => { who.style.width = ''; }, 500);
      who.classList.remove('flip'); void who.offsetWidth; who.classList.add('flip');
    }
  };
  if (who && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    let wi = 0, paused = false;
    who.closest('p').addEventListener('pointerenter', () => { paused = true; });
    who.closest('p').addEventListener('pointerleave', () => { paused = false; });
    setInterval(() => {
      if (paused || who.dataset.lock || document.hidden || rect(who).bottom < 0) return;
      wi = (wi + 1) % WHO.length;
      window.HPwho(WHO[wi]);
    }, 2400);
  }

  /* ---------- drag the stickers and notes (mouse) ---------- */
  if (matchMedia('(pointer: fine)').matches) {
    html.classList.add('can-drag');
    $$('[data-drag]').forEach((el) => {
      let sx, sy, ox, oy;
      el.addEventListener('pointerdown', (ev) => {
        if (ev.button !== 0 || ev.target.closest('a, button')) return;
        ev.preventDefault();
        el.setPointerCapture(ev.pointerId);
        sx = ev.clientX; sy = ev.clientY;
        ox = parseFloat(el.style.getPropertyValue('--dx')) || 0; oy = parseFloat(el.style.getPropertyValue('--dy')) || 0;
        el.classList.add('dragging');
      });
      el.addEventListener('pointermove', (ev) => {
        if (!el.classList.contains('dragging')) return;
        const zf = (window.HP && window.HP.zoom) ? window.HP.zoom() : 1;   // the hero canvas may be zoomed
        el.style.setProperty('--dx', ox + (ev.clientX - sx) / zf + 'px');
        el.style.setProperty('--dy', oy + (ev.clientY - sy) / zf + 'px');
      });
      const end = () => el.classList.remove('dragging');
      el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
      el.addEventListener('dblclick', () => { el.style.setProperty('--dx', '0px'); el.style.setProperty('--dy', '0px'); });
    });
  }

  if (!building) {
    addEventListener('keydown', (e) => { if (e.key === '?' && !typing(e)) openKeys(); });
    return;
  }

  /* ======================= prepare the page ======================= */

  // Wrap every leaf of text so it can show as a skeleton bar.
  const TEXT = 'h1, h2, h3, h4, p, li, dt, dd, label, .btn, .link, .marquee-track span';
  sections.forEach((sec) => {
    let i = 0;
    $$(TEXT, sec).forEach((el) => {
      if (el.querySelector(TEXT) || el.closest('.brand')) return;
      const tx = document.createElement('span');
      tx.className = 'tx';
      while (el.firstChild) tx.appendChild(el.firstChild);
      el.appendChild(tx);
      tx.style.setProperty('--d', Math.min(i++ * 22, 520) + 'ms');
    });
  });
  // Measure headings at their finished weight so typing and tuning never shift the layout.
  // All sections together, reading first and writing after, so the browser works the page out once and not once per heading.
  const heads = sections.flatMap((sec) => $$('h1, h2', sec));
  sections.forEach((sec) => sec.classList.add('tuned'));
  const tall = heads.map((h) => h.offsetHeight);
  sections.forEach((sec) => sec.classList.remove('tuned'));
  const specs = heads.map((h) => specOf(h));
  // Spec tags (red-line annotations)
  heads.forEach((h, k) => {
    h.dataset.h = tall[k];
    const spec = document.createElement('span');
    spec.className = 'spec'; spec.setAttribute('aria-hidden', 'true'); spec.textContent = specs[k];
    h.classList.add('has-spec'); h.appendChild(spec);
  });
  sections.forEach((sec) => {
    // Auto-layout snap (#13): cards start scattered.
    $$('.card', sec).forEach((c, k) => {
      const r = (n) => (Math.random() * 2 - 1) * n;
      c.style.setProperty('--sx', r(36).toFixed(0) + 'px');
      c.style.setProperty('--sy', (r(28) + 18).toFixed(0) + 'px');
      c.style.setProperty('--sr', r(5).toFixed(1) + 'deg');
      c.style.setProperty('--cd', Math.min(k * 45, 400) + 'ms');
    });
  });
  $$('.brand-name').forEach((el) => { el.innerHTML = `<span class="tx">${el.textContent}</span>`; });
  function writeSpec(h, weight) { $('.spec', h).textContent = specOf(h, weight); }
  function specOf(h, weight) {
    const cs = getComputedStyle(h);
    const fs = parseFloat(cs.fontSize);
    return `${h.tagName} · Chivo ${weight || cs.fontWeight} · ${Math.round(fs)}px / ${(parseFloat(cs.lineHeight) / fs || 1).toFixed(2)}`;
  }

  /* ======================= multiplayer cursors (#2) ======================= */
  const PEOPLE = [
    { who: 'Heramb', c: '#d23f16' }, { who: 'Researcher', c: '#0a75c8' }, { who: 'Dev', c: '#0d7f43' }, { who: 'PM', c: '#9747ff' },
  ];
  const curLayer = document.createElement('div');
  curLayer.className = 'curs'; curLayer.setAttribute('aria-hidden', 'true');
  curLayer.innerHTML = PEOPLE.map((p) => `<div class="cur" style="--c:${p.c}"><svg width="18" height="20" viewBox="0 0 20 22"><path d="M1 1l17 9-7.5 2L7 20z" fill="currentColor" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg><span>${p.who}</span></div>`).join('');
  document.body.appendChild(curLayer);
  const CUR = Object.fromEntries(PEOPLE.map((p, i) => [p.who, { el: curLayer.children[i], who: p.who, hide: 0 }]));
  const onScreen = (el) => { const r = rect(el); return r.width && r.bottom > 0 && r.top < innerHeight; };
  function point(who, el, action, fx = 0.6, fy = 0.5) {
    const c = CUR[who];
    if (!c || !el || innerWidth < 640 || !onScreen(el)) return sleep(0);
    const r = rect(el);
    const x = Math.min(innerWidth - 120, Math.max(8, r.left + Math.min(r.width * fx, 320)));
    const y = Math.min(innerHeight - 40, Math.max(70, r.top + Math.min(r.height * fy, 80)));
    c.el.style.transform = `translate(${x}px, ${y}px)`;
    c.el.querySelector('span').textContent = action ? `${who} · ${action}` : who;
    c.el.classList.add('on');
    clearTimeout(c.hide);
    c.hide = setTimeout(() => c.el.classList.remove('on'), 2600);
    setTimeout(() => { c.el.classList.add('click'); setTimeout(() => c.el.classList.remove('click'), 140); }, 620);
    return sleep(620);
  }

  /* ======================= stage effects ======================= */

  // Typing with a typo (#12), then live weight tuning (#5)
  async function typeHeading(h) {
    if (h.closest('.lt-paper')) return;   // the letterhead is printed, not typed: it gets pressed instead
    const tx = $('.tx', h);
    if (!tx || h.dataset.typed) return;
    h.dataset.typed = '1';
    // Type into the existing text nodes so line spans and screen-reader text survive.
    const nodes = [];
    const w = document.createTreeWalker(tx, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) { if (!w.currentNode.parentElement.closest('.sr-only')) nodes.push([w.currentNode, w.currentNode.data]); }
    const total = nodes.reduce((a, [, d]) => a + d.length, 0);
    if (!total) return;
    const hold = Math.max(h.offsetHeight, +h.dataset.h || 0) + 'px';
    h.style.minHeight = h.style.height = hold; h.style.minWidth = h.offsetWidth + 'px';   // the heading keeps its finished height while it is typed, so nothing below it moves
    nodes.forEach(([n, d]) => { n.full = d; n.data = ''; });   // .full: what “Read this to me” says while the words are still being typed
    const caret = document.createElement('span');
    caret.className = 'caret'; caret.setAttribute('aria-hidden', 'true');
    const typoAt = Math.floor(total * 0.55);
    const per = Math.max(12, Math.min(34, 900 / total));
    let i = 0;
    for (const [n, data] of nodes) {
      for (const ch of data) {
        n.parentNode.insertBefore(caret, n.nextSibling);
        if (i === typoAt && /[a-z]/i.test(ch)) {
          n.data += 'qwertyuiopasdfghjkl'[i % 19];
          await sleep(per * 4);
          n.data = n.data.slice(0, -1);
          await sleep(per * 2);
        }
        n.data += ch; i++;
        await sleep(per);
      }
    }
    caret.remove();
    nodes.forEach(([n]) => { delete n.full; });
    setTimeout(() => { h.style.minHeight = h.style.height = h.style.minWidth = ''; }, 1700);   // after the weight has settled too
  }
  function tune(sec) {
    sec.classList.add('tuned');
    $$('h1, h2', sec).forEach((h) => {
      const t0 = performance.now();
      const f = (t) => { writeSpec(h, Math.round(parseFloat(getComputedStyle(h).fontWeight))); if (t - t0 < 1300) requestAnimationFrame(f); };
      requestAnimationFrame(f);
    });
  }

  // Text scramble on small headings (#17)
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#%&*+=/<>?';
  function scramble(el, ms = 560) {
    const tx = $('.tx', el) || el;
    if (tx.children.length) return;
    const full = tx.textContent, t0 = performance.now();
    el.style.height = el.offsetHeight + 'px'; el.style.overflow = 'clip';   // random letters can wrap differently: hold the size
    const f = (t) => {
      const k = Math.min(1, (t - t0) / ms), n = Math.floor(full.length * k);
      tx.textContent = full.slice(0, n) + full.slice(n).replace(/\S/g, () => GLYPHS[(Math.random() * GLYPHS.length) | 0]);
      if (k < 1) requestAnimationFrame(f); else { tx.textContent = full; el.style.height = el.style.overflow = ''; }
    };
    requestAnimationFrame(f);
  }

  // Colour flood from the eyedropper point (#4)
  async function flood(sec, at) {
    const bg = sec.classList.contains('field-dark') ? getComputedStyle(html).getPropertyValue('--dark') : sec.classList.contains('field-tint') ? getComputedStyle(html).getPropertyValue('--tint') : '';
    if (!bg || !onScreen(sec)) return;
    const r = rect(sec), p = at ? rect(at) : r;
    const x = p.left + p.width / 2 - r.left, y = p.top + p.height / 2 - r.top;
    const f = document.createElement('div');
    f.className = 'flood'; f.style.background = bg;
    sec.appendChild(f);
    await Promise.race([f.animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${Math.hypot(r.width, r.height)}px at ${x}px ${y}px)` }], { duration: 850, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' }).finished.catch(() => {}), sleep(1100)]);
    setTimeout(() => f.remove(), 700);
  }

  // Images fly in from the assets edge, upload, pixel to sharp (#3, #11)
  async function placeImages(sec) {
    const boxes = $$('[data-b="img"]', sec).filter((b) => !b.dataset.placed && !b.closest('.slot:not(.is-on)'));
    let k = 0;
    await Promise.all(boxes.map(async (box) => {
      box.dataset.placed = '1';
      const img = $('img', box);
      if (!img || !onScreen(box) || k > 5) return;
      const delay = k++ * 160;
      box.classList.add('loading');
      await sleep(delay);
      try { img.loading = 'eager'; if (!img.complete) await img.decode(); } catch (e) { /* show anyway */ }
      if (fine && innerWidth >= 640) await flyTo(img.currentSrc || img.src, { x: 12, y: innerHeight * 0.42 }, box, 600);
      const u = await upload(box, 420);
      const c = await pixelReveal(box, img, [6, 12, 24, 48]);
      box.classList.remove('loading');
      u.remove();
      if (c) setTimeout(() => c.remove(), 350);
    }));
  }

  // Prototype arrows between project cards (#6)
  let protoSvg;
  function drawProto(show) {
    const wrap = $('.projects');
    if (!wrap) return;
    protoSvg?.remove();
    const cards = $$('.project', wrap);
    const w = rect(wrap);
    const ns = 'http://www.w3.org/2000/svg';
    protoSvg = document.createElementNS(ns, 'svg');
    protoSvg.setAttribute('class', 'proto'); protoSvg.setAttribute('aria-hidden', 'true');
    protoSvg.setAttribute('width', w.width); protoSvg.setAttribute('height', w.height);
    protoSvg.innerHTML = '<defs><marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#0d99ff"/></marker></defs>';
    for (let i = 0; i < cards.length - 1; i++) {
      const a = rect(cards[i]), b = rect(cards[i + 1]);
      const x1 = a.left - w.left + a.width * 0.82, y1 = a.top - w.top + a.height * 0.88;
      const x2 = b.left - w.left + b.width * 0.18, y2 = b.top - w.top + 18;
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', `M${x1} ${y1} C ${x1 + 60} ${y1 + 80}, ${x2 - 60} ${y2 - 80}, ${x2} ${y2}`);
      p.setAttribute('marker-end', 'url(#arr)');
      p.dataset.from = i;
      const dot = document.createElementNS(ns, 'circle');
      dot.setAttribute('cx', x1); dot.setAttribute('cy', y1); dot.setAttribute('r', 5); dot.dataset.from = i;
      protoSvg.append(p, dot);
    }
    wrap.appendChild(protoSvg);
    $$('path', protoSvg).forEach((p, i) => {
      const L = p.getTotalLength();
      p.style.strokeDasharray = L; p.style.strokeDashoffset = show ? L : 0;
      if (show) p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 900, delay: i * 180, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' });
    });
  }

  // Pen-tool path through the process phases (#8), drawn with scroll
  let pen;
  function buildPen() {
    const phases = $('.phases');
    if (!phases || innerWidth < 640) { pen?.svg.remove(); pen = null; return; }
    pen?.svg.remove();
    const ns = 'http://www.w3.org/2000/svg';
    const pr = rect(phases);
    const pts = $$('.phase summary', phases).map((s, i) => { const r = rect(s); return { x: i % 2 ? 40 : 16, y: r.top - pr.top + r.height / 2 }; });
    if (!pts.length) return;
    let d = `M${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], my = (b.y - a.y) / 2;
      d += ` C ${a.x} ${a.y + my}, ${b.x} ${b.y - my}, ${b.x} ${b.y}`;
    }
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'pen'); svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('width', 56); svg.setAttribute('height', pr.height);
    svg.innerHTML = `<path class="pen-path" d="${d}"/>` + pts.map((p, i) => `<g class="pen-pt" data-i="${i}"><line x1="${p.x}" y1="${p.y - 22}" x2="${p.x}" y2="${p.y + 22}"/><circle cx="${p.x}" cy="${p.y - 22}" r="3"/><circle cx="${p.x}" cy="${p.y + 22}" r="3"/><rect x="${p.x - 5}" y="${p.y - 5}" width="10" height="10"/></g>`).join('');
    phases.appendChild(svg);
    const path = $('.pen-path', svg), L = path.getTotalLength();
    path.style.strokeDasharray = L;
    pen = { svg, path, L, pts, phases };
    drawPen();
  }
  function drawPen() {
    if (!pen) return;
    const r = rect(pen.phases);
    const p = Math.max(0, Math.min(1, (innerHeight * 0.6 - r.top) / r.height));
    pen.path.style.strokeDashoffset = pen.L * (1 - p);
    const reach = innerHeight * 0.6 - r.top;
    $$('.pen-pt', pen.svg).forEach((g, i) => g.classList.toggle('on', pen.pts[i].y < reach));
  }

  // Figma comments (#9)
  const comLayer = document.createElement('div');
  comLayer.className = 'comments'; comLayer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(comLayer);
  const COLOR = Object.fromEntries(PEOPLE.map((p) => [p.who, p.c]));
  const comments = [];
  function showComments(sec) {
    $$('[data-comment]', sec).forEach((el) => {
      if (el._com) return;
      const by = el.dataset.by || 'Heramb';
      const c = document.createElement('div');
      c.className = 'com';
      c.innerHTML = `<i style="--c:${COLOR[by] || '#d23f16'}">${by[0]}</i><p><b>${by}</b>${el.dataset.comment}</p>`;
      comLayer.appendChild(c);
      el._com = c; comments.push(el);
      placeComment(el);
      requestAnimationFrame(() => c.classList.add('on'));
      setTimeout(() => c.classList.add('pin'), 3600);
      c.addEventListener('pointerenter', () => c.classList.remove('pin'));
      c.addEventListener('pointerleave', () => c.classList.add('pin'));
      c.addEventListener('click', () => c.classList.toggle('pin'));
    });
  }
  function placeComment(el) {
    const r = rect(el);
    const vw = document.documentElement.clientWidth;
    const bw = el._com.classList.contains('pin') ? 40 : Math.min(el._com.offsetWidth || 250, 250);
    const x = Math.max(8, Math.min(vw - bw - 8, r.right - 26));
    Object.assign(el._com.style, { left: x + 'px', top: r.top + scrollY - 14 + 'px' });
  }
  const placeAll = () => comments.forEach(placeComment);

  /* ======================= the stage machine ======================= */
  const STEP = 260;
  sections.forEach((s) => { s.dataset.stage = 0; s.dataset.target = 0; });

  async function enter(sec, n, live) {
    if (n === 1) {
      if (live) point('Heramb', $('h1, h2, h3', sec), 'Text');
      sec.classList.add('s1');
      $$('.sticky-n', sec).forEach((d) => live && countUp(d));
      if (live) {
        $$('h3', sec).slice(0, 14).forEach((h, i) => setTimeout(() => scramble(h), 200 + i * 40));
        await Promise.all($$('h1, h2', sec).map(typeHeading));
      }
      tune(sec);
      if (live) await sleep(500);
    } else if (n === 2) {
      const fieldish = sec.matches('.field-dark, .field-tint');
      const target = $('.btn', sec) || $('.card', sec) || sec;
      if (live) {
        const hex = fieldish ? (sec.classList.contains('field-dark') ? '#121418' : '#FFD9CC') : '#121418';
        await point('PM', target, `Fill ${hex}`);
        if (fieldish) await flood(sec, CUR.PM.el);
      }
      sec.classList.add('s2');
    } else if (n === 3) {
      if (live) point('Dev', $('[data-b="img"]', sec) || $('.card', sec), 'Place image');
      sec.classList.add('s3');
      if (sec.id === 'portfolio') drawProto(live);
      if (sec.id === 'process') buildPen();
      if (live) await placeImages(sec); else $$('[data-b="img"]', sec).forEach((b) => { b.dataset.placed = '1'; });
    } else if (n === 4) {
      const com = $('[data-comment]', sec);
      if (live && com) point('Researcher', com, 'Comment');
      sec.classList.add('s4');
      if (live) showComments(sec);
      if (sec.id === 'portfolio' && protoSvg) setTimeout(() => protoSvg.classList.add('rest'), 2400);
    }
  }

  function climb(sec) {
    if (sec._climbing) return;
    sec._climbing = true;
    (async () => {
      while (+sec.dataset.stage < +sec.dataset.target && !sec._lock) {
        const next = +sec.dataset.stage + 1;
        sec.dataset.stage = next;
        await enter(sec, next, onScreen(sec) && !sec._fast);
        updateHud(sec);
        await sleep(sec._fast ? 0 : STEP);
      }
      sec._climbing = false;
    })();
  }
  const setTarget = (sec, t, fast) => {
    if (sec._lock) return;
    if (fast) sec._fast = true;
    if (t > +sec.dataset.target) { sec.dataset.target = t; climb(sec); }
  };

  // Scroll position → target stage. One-way: sections never un-build on their own.
  const check = () => {
    const vh = innerHeight;
    const atEnd = scrollY + vh >= document.documentElement.scrollHeight - 4;
    sections.forEach((sec) => {
      if (sec.classList.contains('bar') || sec.id === 'home' || sec._lock) return;
      const r = sec.getBoundingClientRect();
      if (r.bottom < 0) return setTarget(sec, 4, true);                      // passed while off screen
      let t;
      if (r.bottom < vh * 0.45 || (atEnd && r.top < vh)) t = 4;
      else {
        const p = (vh - r.top) / vh;
        t = p > 0.7 ? 4 : p > 0.55 ? 3 : p > 0.4 ? 2 : p > 0.2 ? 1 : 0;
      }
      setTarget(sec, t);
    });
  };

  /* ======================= HUD + version history (#7) ======================= */
  const hud = $('.hud');
  const hudStage = $('.hud-stage'), hudFill = $('.hud-fill'), hudPct = $('.hud-pct');
  const scrub = $('#vh'), scrubOut = $('.hud-history output');
  function updateHud(sec) {
    const total = sections.length * 4;
    const done = sections.reduce((a, s) => a + (+s.dataset.stage || 0), 0);
    const pct = Math.round((done / total) * 100);
    hudFill.style.width = pct + '%';
    hudPct.textContent = pct + '%';
    if (sec) hudStage.textContent = `${sec.dataset.frame}: ${STAGES[+sec.dataset.stage]}`;
    if (pct >= 100 && !hud.classList.contains('shipped')) {
      hudStage.textContent = 'Shipped';
      setTimeout(() => hud.classList.add('shipped'), 1200);
    }
  }
  function forceStage(sec, n) {
    for (let i = 1; i <= 4; i++) sec.classList.toggle('s' + i, i <= n);
    sec.classList.toggle('tuned', n >= 1);
    sec.dataset.stage = n; sec.dataset.target = n;
  }
  scrub?.addEventListener('input', () => {
    const n = +scrub.value;
    scrubOut.textContent = STAGES[n];
    sections.forEach((s) => { s._lock = n < 4; forceStage(s, n); });
    if (n === 4) sections.forEach((s) => { s._lock = false; });
  });

  /* ======================= undo / redo (#21), grid, replay ======================= */
  const inView = () => sections.find((s) => { const r = rect(s); return r.top < innerHeight / 2 && r.bottom > innerHeight / 2 && !s.classList.contains('bar'); });
  addEventListener('keydown', (e) => {
    if (typing(e) || $('.studio')) return;
    const mod = e.metaKey || e.ctrlKey;
    if (mod && e.key.toLowerCase() === 'z') {
      const sec = inView();
      if (!sec) return;
      e.preventDefault();
      if (e.shiftKey) {
        sec._lock = false; sec._fast = false; sec.dataset.target = 0; sec.dataset.stage = 0;
        $$('[data-b="img"]', sec).forEach((b) => { delete b.dataset.placed; });
        $$('h1, h2', sec).forEach((h) => { delete h.dataset.typed; });
        setTarget(sec, 4);
        toast(`Redo · ${sec.dataset.frame} rebuilt`);
      } else {
        sec._lock = true;
        forceStage(sec, 0);
        toast(`Undo · ${sec.dataset.frame} back to wireframe  (⇧ for redo)`);
      }
    } else if (!mod && e.key === '?') openKeys();
    else if (!mod && e.key.toLowerCase() === 'g') { html.classList.toggle('show-grid'); toast(html.classList.contains('show-grid') ? 'Layout grid on' : 'Layout grid off'); }
    else if (!mod && e.key.toLowerCase() === 'r') replay();
  });

  /* ======================= inspect with Alt (#10) ======================= */
  const ins = document.createElement('div');
  ins.className = 'inspect'; ins.setAttribute('aria-hidden', 'true');
  ins.innerHTML = '<div class="ins-box"><b></b></div><div class="ins-l t"><b></b></div><div class="ins-l r"><b></b></div><div class="ins-l bt"><b></b></div><div class="ins-l l"><b></b></div>';
  document.body.appendChild(ins);
  let alt = false, hoverEl = null;
  const INS = '.card, .btn, [data-b="img"], h1, h2, h3, p, .link, .field';
  function inspect() {
    if (!alt || !hoverEl) { ins.classList.remove('on'); return; }
    const r = rect(hoverEl);
    const par = hoverEl.parentElement.closest('.card, section, .row, footer') || hoverEl.parentElement;
    const p = rect(par);
    const box = $('.ins-box', ins);
    Object.assign(box.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    $('b', box).textContent = `${Math.round(r.width)} × ${Math.round(r.height)}`;
    const set = (cls, s, label) => { const el = $('.' + cls, ins); Object.assign(el.style, s); $('b', el).textContent = label; el.style.display = parseFloat(label) > 0 ? '' : 'none'; };
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    set('t', { left: cx + 'px', top: p.top + 'px', height: r.top - p.top + 'px' }, Math.round(r.top - p.top));
    set('bt', { left: cx + 'px', top: r.bottom + 'px', height: p.bottom - r.bottom + 'px' }, Math.round(p.bottom - r.bottom));
    set('l', { top: cy + 'px', left: p.left + 'px', width: r.left - p.left + 'px' }, Math.round(r.left - p.left));
    set('r', { top: cy + 'px', left: r.right + 'px', width: p.right - r.right + 'px' }, Math.round(p.right - r.right));
    ins.classList.add('on');
  }
  addEventListener('keydown', (e) => { if (e.key === 'Alt') { alt = true; e.preventDefault(); inspect(); } });
  addEventListener('keyup', (e) => { if (e.key === 'Alt') { alt = false; inspect(); } });
  addEventListener('blur', () => { alt = false; inspect(); });
  document.addEventListener('pointerover', (e) => { hoverEl = e.target.closest(INS); inspect(); });

  /* ======================= pointer effects: magnetic (#16), tilt (#19), tap (#6) ======================= */
  if (fine) {
    const mags = $$('.btn');
    addEventListener('pointermove', (e) => {
      mags.forEach((b) => {
        const r = rect(b);
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        // only while the cursor is on the button, and only the label moves, so neighbours never collide
        const inside = Math.abs(dx) < r.width / 2 && Math.abs(dy) < r.height / 2;
        const cl = (v, m) => Math.max(-m, Math.min(m, v));
        b.style.setProperty('--mx', inside ? cl(dx * 0.08, 6) + 'px' : '0px');
        b.style.setProperty('--my', inside ? cl(dy * 0.16, 3) + 'px' : '0px');
      });
    }, { passive: true });
    $$('.project, .award-big').forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const r = rect(card), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.classList.add('tilting');
        card.style.setProperty('--rx', ((0.5 - py) * 7).toFixed(2) + 'deg');
        card.style.setProperty('--ry', ((px - 0.5) * 9).toFixed(2) + 'deg');
        card.style.setProperty('--px', px * 100 + '%');
        card.style.setProperty('--py', py * 100 + '%');
        if (protoSvg) $$('[data-from]', protoSvg).forEach((p) => p.classList.toggle('hot', +p.dataset.from === $$('.project').indexOf(card)));
      });
      card.addEventListener('pointerleave', () => {
        card.classList.remove('tilting');
        card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg');
        if (protoSvg) $$('.hot', protoSvg).forEach((p) => p.classList.remove('hot'));
      });
    });
  }
  $$('.project a, .award a').forEach((a) => a.addEventListener('click', (e) => {
    const t = document.createElement('span');
    t.className = 'tap'; t.setAttribute('aria-hidden', 'true');
    Object.assign(t.style, { left: e.clientX + 'px', top: e.clientY + 'px' });
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 700);
  }));

  /* ======================= scroll-speed marquee (#18) ======================= */
  const track = $('.marquee-track');
  if (track) {
    track.innerHTML += track.innerHTML;
    let x = 0, last = scrollY, v = 0, paused = false;
    track.closest('.certs').addEventListener('pointerenter', () => { paused = true; });
    track.closest('.certs').addEventListener('pointerleave', () => { paused = false; });
    const loop = () => {
      const d = scrollY - last; last = scrollY;
      v += (d - v) * 0.12;
      if (!paused) x -= 0.5 + Math.min(Math.abs(v) * 0.35, 18);
      const half = track.scrollWidth / 2;
      if (-x > half) x += half;
      track.style.transform = `translateX(${x}px) skewX(${Math.max(-10, Math.min(10, -v * 0.25))}deg)`;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /* ======================= "Stop animations" from the accessibility panel ======================= */
  addEventListener('hp:calm', (e) => {
    if (!e.detail) { sections.forEach((s) => { s._lock = false; }); return; }
    if ($('.studio')) window.Studio.skip();
    sections.forEach((s) => {
      s._lock = true;
      forceStage(s, 4);
      $$('[data-b="img"]', s).forEach((b) => { b.classList.remove('loading'); b.dataset.placed = '1'; });
    });
    $$('.px-canvas, .upload, .fly-ghost, .caret').forEach((n) => n.remove());
    $$('h1, h2').forEach((h) => { h.style.minHeight = h.style.height = h.style.minWidth = ''; });
    hud.classList.add('shipped');
  });

  /* ======================= start ======================= */
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { check(); drawPen(); ticking = false; });
  }, { passive: true });
  let rz;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { check(); placeAll(); if (pen) buildPen(); if ($('#portfolio.s3')) drawProto(false); }, 150); });
  $$('.phase').forEach((d) => d.addEventListener('toggle', () => { setTimeout(() => { placeAll(); if (pen) buildPen(); if ($('#portfolio.s3')) drawProto(false); }, 50); }));
  new ResizeObserver(() => placeAll()).observe(document.body);

  const bar = $('.bar'), hero = $('#home');
  function buildHeroLive() {
    html.classList.remove('intro-pending');
    hud.classList.add('in');
    setTimeout(() => { setTarget(bar, 4); setTarget(hero, 4); }, 300);
    check();
  }
  function heroDone() {
    [bar, hero].forEach((s) => { forceStage(s, 4); $$('[data-b="img"]', s).forEach((b) => { b.dataset.placed = '1'; }); $$('h1, h2', s).forEach((h) => { h.dataset.typed = '1'; }); });
    $$('.sticky-n', hero).forEach((d) => countUp(d));
    updateHud(hero);
    const wait = () => { if ($('.studio')) return setTimeout(wait, 100); hud.classList.add('in'); check(); };
    wait();
  }
  function replay() {
    if ($('.studio')) return;
    scrollTo(0, 0);
    window.Studio.play(heroDone, true);   // the full version
  }
  $$('[data-replay]').forEach((b) => b.addEventListener('click', replay));

  const fontsReady = document.fonts?.ready ? Promise.race([document.fonts.ready, sleep(700)]) : Promise.resolve();

  // Back from the moodboard (or another page of the site) in the same visit: the site was already
  // built once, so show it finished straight away and put the visitor back where they were.
  let back = null;
  try {
    back = JSON.parse(sessionStorage.getItem('hp-return') || 'null');
    sessionStorage.removeItem('hp-return');
    if (back && Date.now() - (back.t || 0) > 3600e3) back = null;
  } catch (e) { back = null; }
  if (back && window.Studio.seen()) {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    sections.forEach((s) => {
      forceStage(s, 4); tune(s);
      $$('[data-b="img"]', s).forEach((b) => { b.classList.remove('loading'); b.dataset.placed = '1'; });
      $$('h1, h2', s).forEach((h) => { h.dataset.typed = '1'; h.style.minHeight = h.style.height = h.style.minWidth = ''; });
      showComments(s);
    });
    if ($('#portfolio')) drawProto(false);
    if (protoSvg) protoSvg.classList.add('rest');
    if ($('#process')) buildPen();
    $$('.sticky-n', hero).forEach((d) => countUp(d));
    hud.classList.add('in', 'shipped'); updateHud(hero);
    const land = () => {
      const t = document.getElementById(location.hash.slice(1));
      if (t) t.scrollIntoView(); else scrollTo(0, back.y || 0);
      check(); placeAll();
    };
    land(); fontsReady.then(land); setTimeout(land, 400);
  } else fontsReady.then(() => {
    // a link to one exact spot (index.html#local-time): no intro, go straight there and hold it while the page settles
    const spot = /^#[\w-]+$/.test(location.hash) && location.hash !== '#home' && document.getElementById(location.hash.slice(1));
    if (spot) {
      buildHeroLive();
      let mine = true; ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach((t) => addEventListener(t, () => { mine = false; }, { once: true, passive: true }));
      [0, 400, 1200, 2200].forEach((ms) => setTimeout(() => { if (mine) { spot.scrollIntoView({ behavior: 'instant', block: 'start' }); check(); } }, ms));
      return;
    }
    // if the page already had to be shown (a very slow first load), never play the intro over it
    if (!window.Studio.seen() && document.visibilityState === 'visible' && !html.classList.contains('intro-late')) window.Studio.play(heroDone);
    else if (window.Studio.seen()) { html.classList.remove('intro-pending'); heroDone(); }   // already watched it: straight to the letter
    else buildHeroLive();
  });

  // Leaving for the moodboard: remember where we were, so coming back costs nothing.
  const remember = () => { try { sessionStorage.setItem('hp-return', JSON.stringify({ y: scrollY, t: Date.now() })); } catch (e) {} };
  $$('a[href^="moodboard.html"], a[href$="paws.html"], a[href$="elderly.html"], a[href$="resume.html"]').forEach((a) => a.addEventListener('click', remember));
  // restored instantly from the browser's back/forward cache: nothing to rebuild, so drop the note
  addEventListener('pageshow', (e) => { if (e.persisted) { try { sessionStorage.removeItem('hp-return'); } catch (err) {} } });
  addEventListener('hashchange', () => {
    const sec = document.getElementById(location.hash.slice(1));
    if (sec && sec.classList.contains('build')) setTarget(sec, 4, true);
  });
})();

} catch (e) { console.error('[site.js] main.js', e); }
;
/* ui.js */
try {
/* Theme toggle, back-to-top, and the accessibility panel. Works with or without the build effects. */
(() => {
  const html = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* private mode */ } },
  };
  const motionOK = () => !html.classList.contains('calm') && !matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- theme ---------- */
  const themeBtn = $('.theme-btn');
  const metaTheme = $('meta[name="theme-color"]');
  const darkOpt = $('.a11y-opt[data-opt="dark"]');
  let barTheme;
  function applyTheme(t) {
    html.dataset.theme = t;
    const dark = t === 'dark';
    themeBtn?.setAttribute('aria-pressed', dark);
    themeBtn?.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    darkOpt?.setAttribute('aria-pressed', dark);
    if (metaTheme) metaTheme.content = dark ? '#0e1013' : '#f3f2ed';
    if (barTheme && barTheme !== t) { html.style.overflowY = 'hidden'; void html.offsetHeight; html.style.overflowY = ''; }   // Chrome only repaints the page's scrollbar when it comes back
    barTheme = t;
  }
  function setTheme(t, from) {
    store.set('hp-theme', t);
    if (!document.startViewTransition || !motionOK()) return applyTheme(t);
    // The new theme spreads out from the button as a circle.
    const r = (from || themeBtn).getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(() => applyTheme(t));
    vt.ready.then(() => html.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(.6,0,.2,1)', pseudoElement: '::view-transition-new(root)' },
    )).catch(() => {});
  }
  applyTheme(html.dataset.theme || 'light');
  themeBtn?.addEventListener('click', () => setTheme(html.dataset.theme === 'dark' ? 'light' : 'dark'));
  // Follow the system setting until the visitor picks one.
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', (e) => { if (!store.get('hp-theme')) applyTheme(e.matches ? 'dark' : 'light'); });

  /* ---------- back to top, a pixel arrow that lights up the further down the page you are ---------- */
  const top = $('.to-top');
  const px = $$('.to-top .px rect');
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? scrollY / max : 0;
    top?.classList.toggle('on', scrollY > innerHeight * 0.8 || top.classList.contains('go'));   // stays until the arrow has flown
    if (!top?.classList.contains('go')) px.forEach((e, i) => e.classList.toggle('lit', i < Math.max(1, Math.round(p * px.length))));
  };
  addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true });
  onScroll();
  top?.addEventListener('click', () => {
    if (motionOK()) { top.classList.add('go'); setTimeout(() => { top.classList.remove('go'); onScroll(); }, 1000); }
    scrollTo({ top: 0, behavior: motionOK() ? 'smooth' : 'auto' });
    $('.skip')?.focus({ preventScroll: true });
  });

  /* ---------- accessibility panel ---------- */
  const btn = $('.a11y-btn'), panel = $('#a11y');
  let prefs = {};
  try { prefs = JSON.parse(store.get('hp-a11y') || '{}'); } catch (e) { prefs = {}; }
  const less = matchMedia('(prefers-reduced-motion: reduce)');   // the device asks for less motion: same as "stop animations"
  const on = (k) => !!prefs[k] || (k === 'calm' && less.matches);
  const CLASS = { contrast: 'a11y-contrast', font: 'a11y-font', links: 'a11y-links', calm: 'calm' };

  function render() {
    $$('.seg button', panel).forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.size === (prefs.size || 100))));
    $$('.a11y-opt[data-opt]', panel).forEach((b) => {
      const k = b.dataset.opt;
      if (k !== 'dark') b.setAttribute('aria-pressed', String(on(k)));
    });
  }
  function apply(k) {
    html.style.fontSize = prefs.size && prefs.size !== 100 ? prefs.size + '%' : '';
    Object.entries(CLASS).forEach(([key, cls]) => html.classList.toggle(cls, on(key)));
    if (k === 'font' && prefs.font) loadReadableFont();
    if (k === 'calm') dispatchEvent(new CustomEvent('hp:calm', { detail: on('calm') }));
    store.set('hp-a11y', JSON.stringify(prefs));
    render();
    // Text size and font change the layout: let the nav highlight and comment pins re-measure.
    requestAnimationFrame(() => dispatchEvent(new Event('resize')));
  }
  function loadReadableFont() {
    if ($('#font-readable')) return;
    const l = document.createElement('link');
    l.id = 'font-readable'; l.rel = 'stylesheet';
    l.href = 'assets/fonts/fonts-atkinson.css';
    document.head.appendChild(l);
  }
  if (prefs.font) loadReadableFont();
  less.addEventListener('change', () => apply('calm'));

  // Little H answers every tap; the bubble is a live region, so screen readers hear it too
  const HI = 'Tap anything that sounds like you.';
  const DEVICE = 'Your device already asked me to sit still. So I am.';
  const REPLY = {
    dark: ['Lights down. Sunglasses on.', 'Lights back on.'],
    contrast: ['Bolder text, thicker lines. Better?', 'Okay, contrast back to normal.'],
    font: ['Clearer letters, with room to breathe.', 'Okay, back to my usual font.'],
    links: ['Found them. Every single one.', 'Okay, links are blending in again.'],
    calm: ['Nobody move. Me included.', 'Okay, everyone can move again.'],
    size: { 100: 'Back to normal size.', 112.5: 'A bit bigger. Better?', 125: 'As big as I go.' },
  };
  function reply(t) {
    const p = $('.wb-say p', panel), h = $('.wb-lh', panel); if (!p) return;
    p.textContent = t;
    h.classList.remove('nod'); void h.offsetWidth; h.classList.add('nod');
    queueMicrotask(mark); // after the choice is saved
  }
  // The eraser has yellow to rub out only when the visitor switched something on
  function mark() {
    const t = store.get('hp-theme'), sys = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    panel.toggleAttribute('data-own', !!(prefs.contrast || prefs.font || prefs.links || prefs.calm || (prefs.size && prefs.size !== 100) || (t === 'dark' && sys !== 'dark')));
  }
  function open() {
    $('.wb-say p', panel).textContent = HI; $('.wb-lh', panel).classList.remove('nod');
    mark();
    panel.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    render();
    $('button', panel).focus();
  }
  function close(focusBack = true) {
    panel.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    // on phones the button lives in the menu, so focus goes back to the menu button
    if (focusBack) (btn.offsetParent || getComputedStyle(btn).display !== 'none' ? btn : $('.lp-open'))?.focus();
  }
  btn?.addEventListener('click', () => (panel.hidden ? open() : close()));
  $('.a11y-x', panel)?.addEventListener('click', () => close());
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel && !panel.hidden) close(); });
  document.addEventListener('pointerdown', (e) => {
    if (panel && !panel.hidden && !panel.contains(e.target) && !btn.contains(e.target)) close(false);
  });
  $$('.seg button', panel).forEach((b) => b.addEventListener('click', () => { prefs.size = +b.dataset.size; apply('size'); reply(REPLY.size[b.dataset.size]); }));
  $$('.a11y-opt[data-opt]', panel).forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.opt;
    if (k === 'dark') { const on = html.dataset.theme !== 'dark'; reply(REPLY.dark[on ? 0 : 1]); return setTheme(on ? 'dark' : 'light', b); }
    if (k === 'calm' && less.matches) return reply(DEVICE);
    prefs[k] = !prefs[k];
    apply(k);
    reply(REPLY[k][prefs[k] ? 0 : 1]);
  }));
  $('.a11y-reset', panel)?.addEventListener('click', () => {
    const rub = $('.a11y-reset', panel); rub.classList.remove('rub'); void rub.offsetWidth; rub.classList.add('rub');
    const wasCalm = prefs.calm;
    prefs = {};
    apply(wasCalm ? 'calm' : '');
    store.del('hp-theme');
    applyTheme(matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    reply('All back to how it was.');
  });
  render();
})();

/* Titles that take turns under the name, and skills you can press like keyboard shortcuts. */
(() => {
  const html = document.documentElement;
  const still = () => html.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Product Designer → Web Designer → UI/UX Designer, revealed by a sweeping bar
  const roles = document.querySelector('.roles');
  if (roles) {
    const items = [...roles.querySelectorAll('.r')], bar = roles.querySelector('.r-bar');
    let i = 0, busy = false;
    // the line hugs the current title, so the location after it never leaves a gap
    const fit = (k) => { roles.style.width = Math.ceil(items[k].getBoundingClientRect().width) + 'px'; };
    fit(0);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => fit(i));
    addEventListener('resize', () => fit(i));
    const next = () => {
      if (busy || still() || document.hidden) return;
      const r = roles.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      busy = true;
      const n = (i + 1) % items.length;
      const wa = items[i].getBoundingClientRect().width, wb = items[n].getBoundingClientRect().width;
      roles.style.setProperty('--bw', Math.max(wa, wb) + 6 + 'px');
      roles.classList.remove('wipe'); void roles.offsetWidth; roles.classList.add('wipe');
      setTimeout(() => { items[i].classList.remove('on'); items[n].classList.add('on'); i = n; fit(n); }, 370);
      setTimeout(() => { roles.classList.remove('wipe'); busy = false; }, 800);
    };
    setInterval(next, 2600);
  }

  // skills as before → after: hover, the card's letter on the keyboard, or a tap shows the fix
  const cards = [...document.querySelectorAll('.skill-grid .fx')];
  if (!cards.length) return;
  const hoverable = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const fix = (c, on) => { c.classList.toggle('fixed', on); c.querySelector('.fx-go').setAttribute('aria-pressed', on); };
  const onScreen = (c) => { const r = c.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
  cards.forEach((c) => {
    if (hoverable) {
      c.addEventListener('pointerenter', () => fix(c, true));
      c.addEventListener('pointerleave', () => { if (!c._pin) fix(c, false); });
    }
    c.querySelector('.fx-go').addEventListener('click', () => {
      // a click pins the state it lands on; on touch it simply flips before ↔ after
      if (hoverable) { c._pin = !c._pin; fix(c, c._pin); }   // first click keeps the fix; a second shows the before again
      else fix(c, !c.classList.contains('fixed'));
    });
  });
  // press a card's letter: its key goes down and the fix plays for a few seconds
  const play = (c) => {
    c.classList.add('kdown'); setTimeout(() => c.classList.remove('kdown'), 160);
    fix(c, true); clearTimeout(c._t);
    c._t = setTimeout(() => { if (!c._pin && !(hoverable && c.matches(':hover'))) fix(c, false); }, 3200);
  };
  const typing = (e) => e.target.closest('input, textarea, select, [contenteditable="true"]');
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || typing(e) || document.querySelector('.studio')) return;
    const c = cards.find((x) => x.dataset.key === e.key.toLowerCase());
    if (c && onScreen(c)) play(c);
  });
  // Little H can ask for a demo ("Psst… press A")
  addEventListener('hp:fx', (e) => { const c = cards.find((x) => x.dataset.key === ((e.detail && e.detail.key) || 'a')); if (c) { if (!onScreen(c)) c.scrollIntoView({ block: 'center', behavior: 'smooth' }); setTimeout(() => play(c), onScreen(c) ? 0 : 600); } });
  // phones and tablets: each card shows its fix once when it scrolls into view (tap to flip back)
  if (!hoverable && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((es) => es.forEach((en) => {
      if (!en.isIntersecting) return;
      io.unobserve(en.target);
      setTimeout(() => fix(en.target, true), 700);
    }), { threshold: 0.7 });
    cards.forEach((c) => io.observe(c));
  }
})();

/* The name is made of layers you can grab: drag any letter like a Figma layer (selection box,
   red distance guide, live X/Y) and let go, and it springs back into place. Now and then a
   teammate's cursor drops in and does it, so visitors who never touch it still see the idea. */
(() => {
  const html = document.documentElement;
  const h1 = document.querySelector('.hero-name'), hero = document.getElementById('home');
  const wrap = h1 && h1.closest('.name-wrap');
  if (!h1 || !hero || !wrap) return;
  if (h1.closest('.lt-paper')) return;   // printed on the hero letterhead: the letters stay put
  const tag = document.querySelector('.sel-tag');
  const still = () => html.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAG = 'Text · Heramb Pradip Pawar · drag a letter';
  let L = [], ready = false, raf = 0, active = null, lastTouch = 0, visible = true, tagT = 0;

  // overlays: the letter's selection box, the red guide back to where it belongs, a teammate's cursor
  const sel = document.createElement('div'); sel.className = 'nl-sel'; sel.setAttribute('aria-hidden', 'true');
  sel.innerHTML = '<i></i><i></i><i></i><i></i><b></b>';
  const guide = document.createElement('div'); guide.className = 'nl-guide'; guide.setAttribute('aria-hidden', 'true'); guide.innerHTML = '<b></b>';
  const ghost = document.createElement('div'); ghost.className = 'nl-ghost'; ghost.setAttribute('aria-hidden', 'true');
  ghost.innerHTML = '<svg width="18" height="20" viewBox="0 0 20 22"><path d="M1 1l17 9-7.5 2L7 20z" fill="currentColor" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg><span></span>';

  function split() {
    if (ready) return;
    const lines = [...h1.querySelectorAll('.ln')];
    if (!lines.length) return;
    lines.forEach((ln) => {
      const t = ln.textContent; ln.textContent = '';
      [...t].forEach((ch) => { const s = document.createElement('span'); s.className = 'nl'; s.textContent = ch; ln.append(s); });
    });
    L = [...h1.querySelectorAll('.nl')].map((el) => ({ el, x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, held: false }));
    wrap.append(sel, guide, ghost);
    L.forEach((l) => l.el.addEventListener('pointerdown', (e) => grab(l, e)));
    if (tag) tag.textContent = TAG;
    ready = true;
  }

  const box = (l) => { const w = wrap.getBoundingClientRect(), r = l.el.getBoundingClientRect(); return { x: r.left - w.left, y: r.top - w.top, w: r.width, h: r.height }; };
  const say = (t, ms) => { if (!tag) return; tag.textContent = t; clearTimeout(tagT); if (ms) tagT = setTimeout(() => (tag.textContent = TAG), ms); };

  function paint() {
    L.forEach((l) => { l.el.style.transform = (l.x || l.y || l.r) ? `translate(${l.x.toFixed(1)}px, ${l.y.toFixed(1)}px) rotate(${l.r.toFixed(2)}deg)` : ''; });
    if (active) {
      const l = active, b = box(l);
      sel.style.cssText = `left:${b.x}px;top:${b.y}px;width:${b.w}px;height:${b.h}px`;
      sel.lastChild.textContent = `${l.el.textContent.toUpperCase()} · X ${Math.round(l.x)}  Y ${Math.round(l.y)}`;
      // guide from the letter's home centre to where it is now
      const cx = b.x + b.w / 2 - l.x, cy = b.y + b.h / 2 - l.y, d = Math.hypot(l.x, l.y);
      guide.style.cssText = `left:${cx}px;top:${cy}px;width:${d}px;transform:rotate(${Math.atan2(l.y, l.x)}rad)`;
      guide.firstChild.textContent = Math.round(d);
      guide.firstChild.style.transform = `translate(-50%, 0) rotate(${-Math.atan2(l.y, l.x)}rad)`;
      guide.classList.toggle('on', d > 6);
    }
  }
  // a springy return: overshoots a little and wobbles into place
  function loop() {
    if (raf) return;
    const step = () => {
      raf = 0;
      let moving = false;
      L.forEach((l) => {
        if (l.held) { moving = true; return; }
        if (still()) { l.x = l.y = l.r = l.vx = l.vy = l.vr = 0; return; }
        l.vx = (l.vx - l.x * 0.14) * 0.8; l.vy = (l.vy - l.y * 0.14) * 0.8; l.vr = (l.vr - l.r * 0.14) * 0.8;
        l.x += l.vx; l.y += l.vy; l.r += l.vr;
        if (Math.abs(l.x) + Math.abs(l.y) + Math.abs(l.vx) + Math.abs(l.vy) + Math.abs(l.r) > 0.15) moving = true;
        else l.x = l.y = l.r = l.vx = l.vy = l.vr = 0;
      });
      paint();
      if (moving) raf = requestAnimationFrame(step);
      else if (!active) { sel.classList.remove('on'); guide.classList.remove('on'); }
    };
    raf = requestAnimationFrame(step);
  }

  function pick(l) { active = l; l.held = true; l.el.classList.add('held'); sel.classList.add('on'); paint(); loop(); }
  function drop(l, words) {
    l.held = false; l.el.classList.remove('held');
    if (active === l) active = null;
    sel.classList.remove('on'); guide.classList.remove('on');
    if (words) say(words, 1600);
    loop();
  }

  // the reader drags a letter
  function grab(l, e) {
    if (e.button > 0 || ghostBusy) return;
    e.preventDefault();
    lastTouch = performance.now();
    const sx = e.clientX - l.x, sy = e.clientY - l.y;
    let px = e.clientX;
    l.el.setPointerCapture(e.pointerId);
    pick(l); say(`Text · “${l.el.textContent.toUpperCase()}” · moving`);
    const move = (ev) => {
      l.x = ev.clientX - sx; l.y = ev.clientY - sy;
      l.r += (Math.max(-14, Math.min(14, (ev.clientX - px) * 0.8)) - l.r) * 0.3; px = ev.clientX;
      lastTouch = performance.now();
    };
    const up = () => {
      l.el.removeEventListener('pointermove', move); l.el.removeEventListener('pointerup', up); l.el.removeEventListener('pointercancel', up);
      drop(l, '⌘Z · snapped back into place');
    };
    l.el.addEventListener('pointermove', move); l.el.addEventListener('pointerup', up); l.el.addEventListener('pointercancel', up);
  }

  // a teammate drops in and drags one, then leaves
  const MATES = [['Dev', '#0d7f43'], ['Researcher', '#0a75c8'], ['PM', '#9747ff']];
  let mate = 0, ghostBusy = false;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const tween = (ms, fn) => new Promise((res) => { const t0 = performance.now(); const f = (t) => { const k = Math.min(1, (t - t0) / ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; fn(e); k < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
  const at = (x, y) => { ghost.style.transform = `translate(${x}px, ${y}px)`; };
  async function visit() {
    if (!ready || ghostBusy || active || still() || document.hidden || !visible || performance.now() - lastTouch < 6000) return;
    ghostBusy = true;
    const [who, c] = MATES[mate++ % MATES.length];
    ghost.style.setProperty('--c', c); ghost.lastChild.textContent = who;
    const l = L[1 + Math.floor(Math.random() * (L.length - 2))], b = box(l), W = wrap.getBoundingClientRect();
    const hx = b.x + b.w * .45, hy = b.y + b.h * .4, ox = W.width + 30, oy = b.y - 40;
    at(ox, oy); ghost.classList.add('on');
    await tween(900, (k) => at(ox + (hx - ox) * k, oy + (hy - oy) * k));
    ghost.classList.add('click'); pick(l); say(`${who} is moving “${l.el.textContent.toUpperCase()}”`);
    const dx = (Math.random() < .5 ? -1 : 1) * (30 + Math.random() * 40), dy = -(40 + Math.random() * 40), rot = dx > 0 ? 8 : -8;
    await tween(750, (k) => { l.x = dx * k; l.y = dy * k; l.r = rot * Math.sin(k * Math.PI) * .9 + rot * .2 * k; at(hx + l.x, hy + l.y); });
    await sleep(350);
    ghost.classList.remove('click'); drop(l, `${who} · ⌘Z, back where it belongs`);
    await sleep(500);
    const fx = hx + dx, fy = hy + dy;
    await tween(800, (k) => at(fx + (W.width + 40 - fx) * k, fy - 60 * k));
    ghost.classList.remove('on');
    ghostBusy = false;
  }
  // teammates no longer drop in to drag letters; the letters stay draggable for anyone who tries

  new IntersectionObserver(([en]) => { visible = en.isIntersecting; }).observe(h1);
  addEventListener('resize', () => { if (active) paint(); });
  hero.addEventListener('pointermove', () => { if (!ghostBusy) lastTouch = Math.max(lastTouch, performance.now() - 3000); }, { passive: true });

  // split only once the hero has finished building (the intro types into the name first)
  const go = () => { if (hero.classList.contains('s4') || !html.classList.contains('js')) setTimeout(split, 600); };
  new MutationObserver(go).observe(hero, { attributes: true, attributeFilter: ['class'] });
  go();
})();

/* People in the file: avatars that feel live, and a profile card for each one. */
(() => {
  const html = document.documentElement;
  const group = document.querySelector('.bar-people');
  if (!group) return;
  const avs = [...group.querySelectorAll('.av')];
  const still = () => html.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const bar = group.closest('.bar');

  // entrance runs once when the bar finishes building, then the avatars are free to "talk"
  const ready = () => setTimeout(() => group.classList.add('ready'), 900);
  if (!bar || bar.classList.contains('s2') || !html.classList.contains('js')) group.classList.add('ready');
  else new MutationObserver((m, o) => { if (bar.classList.contains('s2')) { o.disconnect(); ready(); } }).observe(bar, { attributes: true, attributeFilter: ['class'] });

  // now and then a teammate "talks": a ring in their colour and a small hop
  setInterval(() => {
    if (still() || document.hidden || !group.classList.contains('ready') || !group.offsetParent) return;
    const a = avs[Math.floor(Math.random() * avs.length)];
    a.classList.remove('talk'); void a.offsetWidth; a.classList.add('talk');
    setTimeout(() => a.classList.remove('talk'), 1150);
  }, 3400);

  const I = {
    in: '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 11.02 5 2.5 2.5 0 01-.02-5zM3 9h4v12H3zM9 9h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V21h-4v-5.5c0-1.3-.02-3-1.83-3-1.84 0-2.12 1.43-2.12 2.9V21H9z"/></svg>',
    be: '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8.2 11.3c.9-.4 1.5-1.2 1.5-2.4C9.7 6.6 8 6 6 6H1v12h5.2c2.2 0 4.2-1 4.2-3.5 0-1.5-.8-2.7-2.2-3.2zM3.3 8h2.3c.9 0 1.7.3 1.7 1.3S6.6 10.6 5.8 10.6H3.3zm2.5 8H3.3v-3.4h2.6c1.1 0 1.9.4 1.9 1.7S6.9 16 5.8 16zM15.5 7.2h5V8.5h-5zM23 13.3c0-2.8-1.6-5-4.5-5-2.8 0-4.7 2.1-4.7 4.9 0 2.9 1.8 4.9 4.7 4.9 2.2 0 3.7-1 4.4-3.1h-2.3c-.3.8-1.2 1.2-2 1.2-1.5 0-2.3-.9-2.3-2.4H23zm-6.7-1.1c.1-1.2.9-2 2.1-2 1.3 0 1.9.8 2 2z"/></svg>',
  };
  const P = {
    heramb: { c: '#d23f16', eyebrow: 'Owner · that’s me', name: 'Heramb Pradip Pawar', role: 'Product Designer · Markham, Ontario', face: '<img src="assets/heramb.webp" width="64" height="64" alt="">',
      bio: 'I turn research into flows, prototypes and accessible design systems that work for everyone.',
      tags: ['User research', 'Prototyping', 'Design systems', 'WCAG 2.2'], me: true },
    researcher: { c: '#0a75c8', eyebrow: 'Who I design with', name: 'Researcher', role: 'The voice that asks “why?”', face: 'R',
      bio: 'Asks “why?” five times before anything gets drawn, and brings the real users into the room.',
      tags: ['Interviews', 'Usability tests', 'Sticky notes'], at: 'process', where: 'Process' },
    dev: { c: '#0d7f43', eyebrow: 'Who I design with', name: 'Dev', role: 'Turns frames into real code', face: 'D',
      bio: 'Builds what I draw, and keeps asking whether that shadow really needs to animate.',
      tags: ['Specs', 'Tokens', 'Handoff'], at: 'portfolio', where: 'Selected work' },
    pm: { c: '#9747ff', eyebrow: 'Who I design with', name: 'PM', role: 'Keeps scope honest', face: 'P',
      bio: 'Keeps the scope honest, the priorities clear and the launch date real.',
      tags: ['Roadmaps', 'Priorities', 'Launch dates'], at: 'experience', where: 'Experience' },
  };

  const card = document.createElement('div');
  card.className = 'pp'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-modal', 'false'); card.id = 'people-card';
  document.body.appendChild(card);
  let open = null, clock = 0;

  const now = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', hour: 'numeric', minute: '2-digit' }).format(new Date());
  const page = () => (document.querySelector('.bar-page') || {}).textContent || 'Home';

  function render(k) {
    const p = P[k];
    card.style.setProperty('--c', p.c);
    card.setAttribute('aria-label', p.name);
    const status = p.me
      ? `<span><i class="dot"></i> Editing <b class="pp-page">${page()}</b></span><span>🕒 <b class="pp-time">${now()}</b> in Toronto</span>`
      : `<span><i class="dot" style="background:${p.c}"></i> Hangs out in ${p.where}</span>`;
    const acts = p.me
      ? `<a class="main" href="#contact">Let’s talk</a><a href="https://www.linkedin.com/in/herambpawar/" target="_blank" rel="noopener" aria-label="LinkedIn">${I.in} LinkedIn</a><a href="https://www.behance.net/madheramb" target="_blank" rel="noopener" aria-label="Behance">${I.be} Behance</a>`
      : `<button class="main" type="button" data-follow="${k}">Follow ${p.name}</button>`;
    card.innerHTML = `<div class="pp-band"><button class="pp-x" type="button" aria-label="Close">×</button></div>
      <div class="pp-face">${p.face}</div>
      <div class="pp-body"><p class="pp-eyebrow">${p.eyebrow}</p><h3>${p.name}</h3><p class="pp-role">${p.role}</p>
      <div class="pp-status">${status}</div><p class="pp-bio">${p.bio}</p>
      <ul class="pp-tags">${p.tags.map((t) => `<li>${t}</li>`).join('')}</ul><div class="pp-acts">${acts}</div></div>`;
  }
  function place(a) {
    const r = a.getBoundingClientRect(), w = 300, cx = r.left + r.width / 2;
    const left = Math.max(12, Math.min(innerWidth - w - 12, cx - w / 2));
    card.style.left = left + 'px'; card.style.top = r.bottom + 10 + 'px';
    card.style.setProperty('--ox', cx - left + 'px');
  }
  function show(a) {
    const k = a.dataset.p;
    if (open === a) return hide(true);
    if (open) open.setAttribute('aria-expanded', 'false');
    render(k); place(a);
    card.classList.remove('on'); void card.offsetWidth; card.classList.add('on');
    a.setAttribute('aria-expanded', 'true'); a.setAttribute('aria-controls', card.id);
    open = a;
    clearInterval(clock);
    if (P[k].me) clock = setInterval(() => { const t = card.querySelector('.pp-time'), g = card.querySelector('.pp-page'); if (t) t.textContent = now(); if (g) g.textContent = page(); }, 1000);
    setTimeout(() => (card.querySelector('.pp-acts .main') || card).focus({ preventScroll: true }), 60);
  }
  function hide(refocus) {
    if (!open) return;
    card.classList.remove('on'); open.setAttribute('aria-expanded', 'false');
    if (refocus) open.focus({ preventScroll: true });
    open = null; clearInterval(clock);
  }

  // Follow: ride along to where they work, with your screen framed in their colour
  let frame = null, fT = 0;
  function follow(k) {
    const p = P[k], target = document.getElementById(p.at);
    hide(false);
    if (!target) return;
    if (!frame) { frame = document.createElement('div'); frame.className = 'follow-frame'; frame.setAttribute('aria-hidden', 'true'); frame.innerHTML = '<span></span>'; document.body.appendChild(frame); }
    frame.style.setProperty('--c', p.c);
    frame.firstChild.textContent = `Following ${p.name}`;
    frame.classList.add('on');
    target.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' });
    clearTimeout(fT); fT = setTimeout(() => frame.classList.remove('on'), 2600);
  }

  avs.forEach((a) => a.addEventListener('click', (e) => { e.stopPropagation(); show(a); }));
  card.addEventListener('click', (e) => {
    if (e.target.closest('.pp-x')) return hide(true);
    const f = e.target.closest('[data-follow]');
    if (f) return follow(f.dataset.follow);
    if (e.target.closest('a[href^="#"]')) hide(false);
  });
  document.addEventListener('click', (e) => { if (open && !card.contains(e.target)) hide(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); hide(true); } }, true);
  addEventListener('resize', () => { if (open) place(open); });
  addEventListener('scroll', () => { if (open && !card.matches(':focus-within')) hide(false); }, { passive: true });
  // a new scroll from the reader ends the ride-along
  addEventListener('wheel', () => { if (frame && frame.classList.contains('on')) { clearTimeout(fT); fT = setTimeout(() => frame.classList.remove('on'), 400); } }, { passive: true });
  // arrow keys move between avatars, like a toolbar
  group.addEventListener('keydown', (e) => {
    const i = avs.indexOf(document.activeElement);
    if (i < 0 || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault(); avs[(i + (e.key === 'ArrowRight' ? 1 : avs.length - 1)) % avs.length].focus();
  });
})();

/* Reading time on each section: counted from its words at ~230 a minute. */
(() => {
  const secs = [...document.querySelectorAll('main > section[id]')].filter((x) => x.id !== 'home');
  function tag() {
    secs.forEach((sec) => {
      if (sec.querySelector(':scope > .read-tag')) return;
      const words = (sec.innerText || '').split(/\s+/).filter(Boolean).length;
      const min = Math.max(1, Math.round(words / 230));
      sec.dataset.read = `${min} min read`;
      const t = document.createElement('span');
      t.className = 'read-tag'; t.textContent = `⏱ ${min} min read`;
      sec.append(t);
    });
  }
  const go = () => setTimeout(tag, 1200);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); else go();
})();

/* ---------- About: variant switcher, Dev Mode inspect, comment thread ---------- */
(() => {
  const sec = document.getElementById('about');
  if (!sec) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* variant switcher */
  const vs = sec.querySelector('.vs');
  const tabs = vs ? [...vs.querySelectorAll('[role="tab"]')] : [];
  const panes = tabs.map((t) => document.getElementById(t.getAttribute('aria-controls')));
  let cur = 0, timer = 0, stopped = reduce, seen = false;
  const T = 6000;
  function show(i, focus) {
    cur = (i + tabs.length) % tabs.length;
    tabs.forEach((t, k) => { const on = k === cur; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; panes[k].hidden = !on; panes[k].classList.toggle('on', on); });
    if (focus) tabs[cur].focus();
    vs.classList.remove('auto'); void vs.offsetWidth;
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (stopped || !seen) { vs.classList.remove('auto'); return; }
    vs.style.setProperty('--vs-t', T + 'ms'); vs.classList.add('auto');
    timer = setTimeout(() => show(cur + 1), T);
  }
  const stop = () => { stopped = true; schedule(); };
  if (vs) {
    panes.forEach((p, k) => { p.hidden = k !== 0; });
    tabs.forEach((t, k) => t.addEventListener('click', () => { stop(); show(k); }));
    vs.querySelector('.vs-tabs').addEventListener('keydown', (e) => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); stop(); show(cur + d, true); }
      else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); stop(); show(e.key === 'Home' ? 0 : tabs.length - 1, true); }
    });
    // pause while someone is reading the instance, resume when they leave
    let hold = false;
    vs.addEventListener('pointerenter', () => { hold = true; clearTimeout(timer); vs.classList.remove('auto'); });
    vs.addEventListener('pointerleave', () => { hold = false; schedule(); });
    vs.addEventListener('focusin', stop);
    new IntersectionObserver(([en]) => {
      seen = en.isIntersecting;
      if (seen && !hold) schedule(); else { clearTimeout(timer); vs.classList.remove('auto'); }
    }, { threshold: 0.45 }).observe(vs);
  }

  /* Dev Mode inspect */
  const head = sec.querySelector('.about-head');
  const tog = sec.querySelector('.dm-tog');
  const live = sec.querySelector('.dm-live');
  const targets = [sec.querySelector('.about .h2'), ...sec.querySelectorAll('.about-copy > p'), sec.querySelector('.about-copy .btn'), sec.querySelector('.ntc .quote')].filter(Boolean);
  const NAME = (el) => el.matches('h2') ? ['Heading', 'H2'] : el.matches('.btn') ? ['Button', 'Primary'] : el.matches('.ntc .quote') ? ['Quote', 'Chalk'] : ['Paragraph', 'Body'];
  let ov = null, sel = targets[0];
  const hex = (c) => { const m = c.match(/\d+(\.\d+)?/g); if (!m) return c; const [r, g, b] = m.map(Number); return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase(); };
  const px = (v) => { const n = parseFloat(v); return isNaN(n) ? v : (Math.round(n * 10) / 10) + ''; };
  const fam = (f) => f.split(',')[0].replace(/["']/g, '').trim();
  function spec(el) {
    const cs = getComputedStyle(el), [kind, sub] = NAME(el);
    const r = el.getBoundingClientRect();
    let rows;
    if (el.matches('.btn')) {
      rows = [['Size', `${Math.round(r.width)} × ${Math.round(r.height)}`], ['Padding', `${px(cs.paddingTop)} ${px(cs.paddingRight)} ${px(cs.paddingBottom)} ${px(cs.paddingLeft)}`], ['Radius', cs.borderRadius.split(' ').map(px).join(' ')], ['Fill', `<i style="background:${cs.backgroundColor}"></i>${hex(cs.backgroundColor)}`], ['Font', `${fam(cs.fontFamily)} ${cs.fontWeight}`]];
    } else {
      const lh = cs.lineHeight === 'normal' ? 'auto' : px(cs.lineHeight);
      rows = [['Font', fam(cs.fontFamily)], ['Weight', cs.fontWeight], ['Size', px(cs.fontSize)], ['Line height', lh], ['Letter sp.', cs.letterSpacing === 'normal' ? '0' : px(cs.letterSpacing)], ['Colour', `<i style="background:${cs.color}"></i>${hex(cs.color)}`]];
    }
    return `<h4>${kind}<small>${sub}</small></h4><dl>${rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
  }
  function vis(el) { return el && el.offsetParent !== null && el.getBoundingClientRect().height > 0; }
  function draw() {
    if (!ov) return;
    const H = head.getBoundingClientRect();
    const R = (el) => { const r = el.getBoundingClientRect(); return { l: r.left - H.left, t: r.top - H.top, w: r.width, h: r.height, r: r.right - H.left, b: r.bottom - H.top }; };
    const el = sel, a = R(el);
    let h = `<div class="bx" style="left:${a.l}px;top:${a.t}px;width:${a.w}px;height:${a.h}px"></div>`;
    h += `<span class="sz" style="left:${a.l + a.w / 2}px;top:${a.b + 8}px">${Math.round(a.w)} × ${Math.round(a.h)}</span>`;
    // vertical gaps to the siblings above and below
    const col = el.closest('.about-title, .about-copy') || el.parentElement;
    const kids = [...col.children].filter((k) => vis(k) && !k.classList.contains('sr-only'));
    const me = el;
    const idx = kids.indexOf(me);
    [kids[idx - 1], kids[idx + 1]].forEach((n, k) => {
      if (!n) return;
      const b = R(n), top = k ? a.b : b.b, bot = k ? b.t : a.t, g = bot - top;
      if (g < 2) return;
      const x = Math.min(a.l, b.l) + 18;
      h += `<i class="gap v" style="left:${x}px;top:${top}px;height:${g}px"></i><span class="gl" style="left:${x + 22}px;top:${top + g / 2}px">${Math.round(g)}</span>`;
    });
    // horizontal gap between the two columns, measured from the heading
    if (el.matches('h2')) {
      const c = R(sec.querySelector('.about-copy'));
      const g = c.l - a.r;
      if (g > 8 && c.t < a.b) { const y = Math.max(a.t + Math.min(40, a.h / 3), Math.min(c.t + 14, a.b - 10)); h += `<i class="gap h" style="left:${a.r}px;top:${y}px;width:${g}px"></i><span class="gl" style="left:${a.r + g / 2}px;top:${y}px">${Math.round(g)}</span>`; }
    }
    // the spec card: beside the element when there's room, otherwise under it
    const W = Math.min(214, H.width - 8);
    let sx = a.r + 26, sy = a.t;
    if (sx + W > H.width) { sx = Math.max(0, Math.min(a.l, H.width - W)); sy = a.b + 34; }
    if (el.matches('h2') && a.r + 26 + W > H.width) {
      // in the gutter beside the heading when there's room (like Figma's inspect panel), else under the toggle
      const c = R(sec.querySelector('.about-copy')), g = c.l - a.r;
      if (c.t < a.b + 200 && g >= W + 8) { sx = a.r + (g - W) / 2; sy = Math.max(a.t + 72, c.t + 42); }
      else { const d = R(sec.querySelector('.dm-row')); sx = Math.max(0, Math.min(a.l, H.width - W)); sy = d.b + 18; }
    }
    // the quote is wide: its card goes in the free corner beside the heading, not over the text
    if (el.matches('.ntc .quote') && R(sec.querySelector('.about .h2')).r + W + 12 <= H.width) { sx = H.width - W; sy = 0; }
    h += `<div class="dm-spec" style="left:${sx}px;top:${sy}px;width:${W}px">${spec(el)}</div>`;
    ov.innerHTML = h;
    targets.forEach((t) => t.classList.toggle('dm-sel', t === el));
  }
  function setSel(el) { if (el === sel && ov && ov.innerHTML) return; sel = el; draw(); if (live) live.textContent = `${NAME(el)[0]} selected`; }
  function setDm(on) {
    tog.setAttribute('aria-pressed', on);
    sec.classList.toggle('dm-on', on);
    targets.forEach((t) => t.classList.toggle('dm-t', on));
    if (on) { ov = document.createElement('div'); ov.className = 'dm-ov'; ov.setAttribute('aria-hidden', 'true'); head.appendChild(ov); sel = targets[0]; draw(); }
    else { ov?.remove(); ov = null; targets.forEach((t) => t.classList.remove('dm-sel')); }
    if (live) live.textContent = on ? 'Dev Mode on. Showing the heading’s real font, size and spacing.' : 'Dev Mode off.';
  }
  if (tog && head) {
    tog.addEventListener('click', () => setDm(!ov));
    targets.forEach((t) => {
      t.addEventListener('pointerover', () => { if (ov) setSel(t); });
      t.addEventListener('click', (e) => {
        if (!ov) return;
        if (t.matches('.btn') && sel !== t) { e.preventDefault(); setSel(t); }
        else if (!t.matches('.btn')) setSel(t);
      });
    });
    addEventListener('resize', () => draw());
    if (window.ResizeObserver) new ResizeObserver(() => draw()).observe(head);
    addEventListener('hp:dm', () => { if (!ov) setDm(true); });
  }
})();

} catch (e) { console.error('[site.js] ui.js', e); }
;
/* workspace.js */
try {
/* The hero avatar, alive. Its eyes follow the visitor's pointer (or finger, or the tilt of
   their phone), it blinks now and then, and its face changes with what they point at: a grin
   for "Let's talk", raised eyebrows for the work, a curious look for the skills. It keeps my
   Markham hours from clock.js: asleep with "z Z" at night (a click wakes it for a moment).
   Nothing is recorded. */
(() => {
  const root = document.querySelector('.ws-slot.av');
  if (!root) return;
  const html = document.documentElement;
  const me = root.querySelector('.av-me'), face = root.querySelector('.av-face');
  const say = root.querySelector('.av-say');
  const looks = [...root.querySelectorAll('.av-look')];
  const calm = () => html.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hoverable = matchMedia('(hover: hover)').matches;
  const store = { get: (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } } };
  let guest = (store.get('hp-guest') || '').replace(/[<>&"'`]/g, '').slice(0, 16);
  addEventListener('hp:guest', (e) => {
    guest = e.detail || '';
    if (!guest) return;
    // someone wrote their name into the letter: I say hello (sleepily, at night)
    if (root.classList.contains('sleep')) { talk(`Zzz… hi, ${guest} 😴`, 2600); return; }
    face0(); me.classList.add('m-grin', 'b-up');
    talk(`Nice to meet you, ${guest}! 👋`, 2800);
    setTimeout(face0, 1400);
  });

  /* ---------- eyes ---------- */
  const EYES = [[235, 259, 1], [402, 259, -1]];   // centres in the drawing; the right eye is mirrored
  let tx = null, ty = null, frame = 0, idleAt = performance.now();
  function aim() {
    frame = 0;
    const r = face.getBoundingClientRect();
    if (!r.width) return;
    const k = r.width / 640;
    EYES.forEach(([ex, ey, flip], i) => {
      let dx = 0, dy = 0;
      if (tx !== null) {
        const cx = r.left + ex * k, cy = r.top + ey * k;
        const vx = tx - cx, vy = ty - cy, d = Math.hypot(vx, vy) || 1, f = Math.min(1, d / 260);
        dx = (vx / d) * 10 * f; dy = (vy / d) * 6 * f;
      }
      looks[i].style.transform = `translate(${(dx * flip).toFixed(2)}px, ${dy.toFixed(2)}px)`;
    });
  }
  const lookAt = (x, y) => { tx = x; ty = y; if (!frame) frame = requestAnimationFrame(aim); };
  addEventListener('pointermove', (e) => { lookAt(e.clientX, e.clientY); idleAt = performance.now(); }, { passive: true });
  addEventListener('pointerdown', (e) => { lookAt(e.clientX, e.clientY); idleAt = performance.now(); }, { passive: true });
  addEventListener('scroll', () => { if (tx !== null) aim(); }, { passive: true });
  // phones: the tilt of the phone moves the eyes (where the browser offers it without asking)
  addEventListener('deviceorientation', (e) => {
    if (e.gamma == null || hoverable) return;
    const r = face.getBoundingClientRect();
    lookAt(r.left + r.width / 2 + Math.max(-1, Math.min(1, e.gamma / 30)) * 400, r.top + r.height / 2 + Math.max(-1, Math.min(1, (e.beta - 45) / 30)) * 300);
  }, { passive: true });

  // left alone, the eyes wander a little, then come back to the visitor
  setInterval(() => {
    if (calm() || document.hidden || performance.now() - idleAt < 5000 || root.classList.contains('sleep')) return;
    const r = face.getBoundingClientRect();
    const pick = [[0, 0], [-1, -0.4], [1, -0.3], [0.6, 0.5], [-0.7, 0.4]][Math.floor(Math.random() * 5)];
    lookAt(r.left + r.width / 2 + pick[0] * 400, r.top + r.height / 2 + pick[1] * 300);
  }, 1800);

  /* ---------- blinking ---------- */
  const set = (cls, on) => me.classList.toggle(cls, on);
  function blink() {
    if (root.classList.contains('sleep') || document.hidden) return;
    set('blink', true);
    setTimeout(() => set('blink', false), 130);
    if (Math.random() < 0.2) setTimeout(() => { set('blink', true); setTimeout(() => set('blink', false), 120); }, 260);
  }
  (function loop() { setTimeout(() => { if (!calm()) blink(); loop(); }, 2600 + Math.random() * 3200); })();

  /* ---------- my Markham hours ---------- */
  const clock = () => (window.HPtime && window.HPtime()) || null;
  const asleep = () => { const t = clock(); return !!t && t.st === 'sleep'; };
  const sleepyReply = () => { const t = clock(); return t ? `Zzz… ${t.line}` : 'Zzz…'; };
  let wakeUntil = 0;
  function tick() {
    if (performance.now() < wakeUntil) return;
    root.classList.toggle('sleep', asleep());
    // the sky behind me follows the same clock
    const t = clock();
    if (t) { const m = t.mMin; root.dataset.sky = m < 330 ? 'night' : m < 480 ? 'dawn' : m < 1020 ? 'day' : m < 1230 ? 'dusk' : 'night'; }
    nightHero();
  }

  /* ---------- moods: what the visitor points at ---------- */
  let sayT = 0;
  let capSay = null, capBack = null;   // set up by the Polaroid caption below
  function talk(text, ms = 2400) {
    // awake, the photo has one voice: its handwritten caption. The bubble is only for the night note (it becomes the paper plane)
    if (capSay && !root.classList.contains('sleep') && text.length <= 30) { capSay(text, ms); return; }
    say.textContent = text;
    say.classList.add('on');
    clearTimeout(sayT);
    if (ms) sayT = setTimeout(() => say.classList.remove('on'), ms);
  }
  const quiet = () => { clearTimeout(sayT); say.classList.remove('on', 'left', 'paper'); if (capBack) capBack(); };
  const face0 = () => { me.classList.remove('m-grin', 'm-o', 'm-hmm', 'b-up', 'b-cur', 'wink', 'happy', 'blush', 'p-max', 'p-heart', 'p-hat', 'p-crane'); };
  function mood(m, b, text) {
    face0();
    if (m) me.classList.add(m);
    if (b) me.classList.add(b);
    if (text) talk(text, 0);
  }
  const TALK = '.ws-core .btn-ghost, .bar-share, a[href="#contact"]';
  const MOODS = [
    [TALK, () => (root.classList.contains('sleep') ? ['', '', sleepyReply()] : ['m-grin', 'b-up', 'Yes! Let’s talk 👋'])],
    ['.bar-cv, a[href^="resume"]', () => ['m-grin', 'b-up', 'Here’s my CV 📄']],
    ['.ws-core .btn:not(.btn-ghost), a[href="#portfolio"]', () => ['m-o', 'b-up', 'Ooh, the good stuff!']],
    ['.hero-name', () => ['m-grin', '', guest ? `That’s me, ${guest}!` : 'Hey, that’s me!']],
  ];
  const SEL = MOODS.map(([s]) => s).join(', ');
  if (hoverable) {
    document.addEventListener('pointerover', (e) => {
      const el = e.target.closest(SEL);
      if (!el) return;
      if (root.classList.contains('sleep') && !el.matches(TALK)) return;
      const [, fn] = MOODS.find(([s]) => el.matches(s));
      const [m, b, text] = fn(el);
      mood(m, b, text);
    });
    document.addEventListener('pointerout', (e) => {
      const el = e.target.closest(SEL);
      if (!el || (e.relatedTarget && el.contains(e.relatedTarget))) return;
      face0(); quiet();
    });
    me.addEventListener('pointerenter', () => { if (root.classList.contains('sleep')) handOff(); });
    me.addEventListener('pointerleave', () => { if (root.classList.contains('sleep') && !say.classList.contains('paper')) quiet(); });
  }

  /* ---------- asleep: I hand visitors over to Little H ---------- */
  const miniEl = () => document.querySelector('.mini');
  const miniHere = () => html.classList.contains('mini-on') && !!miniEl() && miniEl().getBoundingClientRect().height > 0;
  const miniAwake = () => !!document.querySelector('.mini.nightshift');
  // a paper plane folds out of my portrait and glides over to Little H, landing on his ledge
  const plane = document.createElement('div');
  plane.className = 'av-plane'; plane.setAttribute('aria-hidden', 'true');
  plane.innerHTML = '<svg viewBox="0 0 44 32"><path class="w1" d="M2 15L42 2L19 30L15 19Z"/><path class="w2" d="M42 2L15 19L11 27L19 30"/><path class="fold" d="M42 2L15 19"/></svg>';
  document.body.append(plane);
  let flying = false, flownAt = 0;
  // my sleepy note folds itself into a paper plane and flies to whoever can help:
  // Little H on his ledge, or the night-shift button on a phone
  function fly(target, onLand) {
    if (!target || flying || performance.now() - flownAt < 5000) return false;
    flying = true; flownAt = performance.now();
    const land = () => { flying = false; onLand && onLand(); };
    if (calm()) { quiet(); land(); return true; }
    const a = say.getBoundingClientRect(), b = target.getBoundingClientRect();
    const right = b.left > a.left + a.width / 2;
    // where the folded plane ends up before it launches: just right of the note's centre
    const sx = a.left + a.width * 0.62, sy = a.top + a.height * 0.5;
    // it flies at his cap and gives it a gentle bump (on a phone: the top of the night-shift button)
    const ex = right ? b.left + b.width * 0.42 : b.left + b.width / 2, ey = right ? b.top + 10 : b.top - 6;
    // flying down (to the night-shift button on a phone) it swoops out sideways instead of climbing
    const down = ey > sy + 40, swing = Math.min(140, innerWidth * 0.3);
    const c1x = down ? sx + swing : sx + (ex - sx) * 0.2, c1y = down ? sy - 30 : Math.min(sy, ey) - 160;
    const c2x = down ? ex + swing : sx + (ex - sx) * 0.8, c2y = down ? ey - 90 : Math.min(sy, ey) - 120;
    const loopR = down ? 26 : 46;
    const bez = (t, p0, p1, p2, p3) => { const u = 1 - t; return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3; };
    const at = (t) => {
      let x = bez(t, sx, c1x, c2x, ex), y = bez(t, sy, c1y, c2y, ey);
      // one lazy loop-the-loop in the middle of the flight
      if (t > 0.32 && t < 0.62) { const k = (t - 0.32) / 0.3, ang = k * Math.PI * 2; x += Math.sin(ang) * loopR; y += (1 - Math.cos(ang)) * -loopR * 0.8; }
      return [x, y];
    };

    /* ---- 1 · the note folds into a plane, in three visible steps ---- */
    // the same six points move through: sheet → folded in half → corners to a point → wings out
    const SHAPES = [
      [[0, 0], [.5, 0], [1, 0], [1, 1], [.5, 1], [0, 1]],                 // the note
      [[0, 0], [.55, 0], [1, .02], [1, .98], [.55, 1], [0, 1]],           // folded in half (crease down the middle)
      [[0, .08], [.45, 0], [1, .5], [1, .5], [.45, 1], [0, .92]],         // top corners folded to a point
      [[0, .02], [.28, .42], [1, .5], [1, .5], [.28, .58], [0, .98]],     // wings out: a plane
    ];
    const W0 = a.width, H0 = a.height, W3 = 46, H3 = 32;
    const fold = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    fold.setAttribute('class', 'av-fold'); fold.setAttribute('aria-hidden', 'true');
    fold.innerHTML = '<polygon class="sheet"/><path class="crease"/><g class="lines"><path/><path/><path/></g>';
    document.body.append(fold);
    const poly = fold.querySelector('.sheet'), crease = fold.querySelector('.crease'), lines = fold.querySelector('.lines');
    lines.querySelectorAll('path').forEach((l, k) => l.setAttribute('d', `M${W0 * .12} ${H0 * (.32 + k * .2)}h${W0 * (.7 - k * .12)}`));
    say.classList.remove('on');                         // the note's words fade; the paper itself stays and folds
    const lerp = (p, q, k) => p + (q - p) * k;
    const ease = (k) => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
    const FOLD = 1050, f0 = performance.now();
    const cx0 = a.left + W0 / 2, cy0 = a.top + H0 / 2;
    const draw = (now) => {
      const T = Math.max(0, Math.min(1, (now - f0) / FOLD)),   // the first frame can be stamped a hair before f0
        seg = Math.min(2, Math.floor(T * 3)), k = ease(Math.min(1, T * 3 - seg));
      const A = SHAPES[seg], B = SHAPES[seg + 1];
      // the paper shrinks towards plane size and drifts to its launch spot as it folds
      const g = ease(T), w = lerp(W0, W3, g), h = lerp(H0, H3, g), cx = lerp(cx0, sx, g), cy = lerp(cy0, sy, g);
      fold.style.transform = `translate(${cx - w / 2}px, ${cy - h / 2}px) rotate(${lerp(-3, -14, g)}deg)`;
      fold.setAttribute('width', w); fold.setAttribute('height', h); fold.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const pts = A.map(([x, y], n) => [lerp(x, B[n][0], k) * w, lerp(y, B[n][1], k) * h]);
      poly.setAttribute('points', pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' '));
      crease.setAttribute('d', seg === 0 ? `M${w * .5} 0V${h}` : `M${w * .02} ${h * .5}L${w} ${h * .5}`);
      crease.style.opacity = seg === 0 ? k : 1;
      lines.style.opacity = Math.max(0, 1 - T * 4);
      if (T < 1) requestAnimationFrame(draw); else launch();
    };
    requestAnimationFrame(draw);

    /* ---- 2 · the plane launches from where the fold finished ---- */
    function launch() {
      fold.remove(); quiet();
      const D = 1800, t0 = performance.now();
      plane.classList.remove('landed', 'bump'); plane.classList.add('on');
      let px = sx, py = sy;
      const step = (now) => {
        const t = Math.max(0, Math.min(1, (now - t0) / D)), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        const [x, y] = at(e);
        const rot = Math.atan2(y - py, x - px) * 180 / Math.PI;
        if (Math.hypot(x - px, y - py) > 0.4) plane.style.transform = `translate(${x - 18}px, ${y - 13}px) rotate(${rot}deg)`;
        px = x; py = y;
        if (t < 1) requestAnimationFrame(step);
        else bump(x, y, rot);
      };
      plane.style.transform = `translate(${sx - 18}px, ${sy - 13}px) rotate(-14deg)`;
      requestAnimationFrame(step);
    }

    /* ---- 3 · a gentle bump on his cap: the plane bounces off and drifts down, he stirs ---- */
    function bump(x, y, rot) {
      land();
      const an = plane.animate([
        { transform: `translate(${x - 18}px, ${y - 13}px) rotate(${rot}deg)`, opacity: 1 },
        { transform: `translate(${x - 34}px, ${y - 30}px) rotate(${rot - 70}deg)`, opacity: 1, offset: .3 },
        { transform: `translate(${x - 46}px, ${y + 30}px) rotate(${rot - 150}deg)`, opacity: 0 },
      ], { duration: 900, easing: 'cubic-bezier(.3, .6, .5, 1)' });
      an.onfinish = () => { plane.classList.remove('on'); };
    }
    return true;
  }
  const toLittleH = () => fly(miniEl(), () => dispatchEvent(new CustomEvent('hp:stir', { detail: { hold: true } })));
  const nightBtn = () => { const b = root.querySelector('.av-night-btn'); return b && !b.closest('[hidden]') ? b : null; };
  const toChip = () => fly(nightBtn(), () => { const b = nightBtn(); if (b) { b.classList.remove('ping'); void b.offsetWidth; b.classList.add('ping'); } });
  // the arrow points wherever Little H is: on the B of my name (left) or on his ledge (right)
  const buddyLine = () => { const m = miniEl(); return `Zzz… ask my night-shift buddy ${m && m.getBoundingClientRect().left < me.getBoundingClientRect().left ? '←' : '→'}`; };
  let foldT = 0;
  // the note stays long enough to read (longer while the visitor keeps hovering), then folds and flies
  function sendNote(text, go) {
    say.classList.add('left', 'paper');
    talk(text, 0);
    clearTimeout(foldT);
    foldT = setTimeout(go, 1600);
  }
  function handOff() {
    if (miniHere()) {
      if (miniAwake()) { say.classList.add('left', 'paper'); talk('Zzz… Little H’s got you 🔦', 0); return; }
      sendNote(buddyLine(), toLittleH);
      return;
    }
    if (nightBtn()) sendNote('Zzz… tap “Night shift” ↓', toChip);
  }
  // the first night visit: the note folds and flies once on its own, so visitors meet Little H
  (function firstFlight() {
    const inView = (el) => { const r = el.getBoundingClientRect(); return r.top > 40 && r.bottom < innerHeight; };
    const helper = () => (miniHere() ? !miniAwake() : !!nightBtn() && inView(me) && inView(nightBtn()));
    const ok = () => root.classList.contains('sleep') && helper() && heroSec.classList.contains('s4') && !document.querySelector('.studio');
    let seen = false; try { seen = !!sessionStorage.getItem('hp-plane'); } catch (e) {}
    if (seen) return;
    let tries = 0;   // on a phone it waits (up to a minute) until my portrait and the button are both on screen
    const tryFly = () => {
      if (tries++ > 90) return;
      if (!ok() || (miniHere() && window.scrollY > 200)) return setTimeout(tryFly, 700);
      try { sessionStorage.setItem('hp-plane', '1'); } catch (e) {}
      setTimeout(() => (miniHere() ? sendNote(buddyLine(), toLittleH) : sendNote('Zzz… tap “Night shift” ↓', toChip)), 1400);
    };
    setTimeout(tryFly, 1500);
  })();

  /* ---------- clicking me ---------- */
  me.addEventListener('click', () => {
    // phones have no hover: a tap on me asleep sends the note, folding into a plane, to the night-shift button
    if (root.classList.contains('sleep') && !hoverable && !miniHere() && nightBtn()) { handOff(); return; }
    if (root.classList.contains('sleep')) {
      // woken up for a moment
      root.classList.remove('sleep');
      wakeUntil = performance.now() + 4200;
      mood('m-o', 'b-up', `Oh! Hi${guest ? ', ' + guest : ''} 👋 It’s ${clock().time} here, I’m usually asleep.${miniHere() ? ' Little H can help →' : ' Tap “Night shift” for help ↓'}`);
      setTimeout(() => { face0(); quiet(); tick(); }, 4300);
      return;
    }
    face0(); me.classList.add('wink', 'm-grin');
    setTimeout(face0, 900);
  });

  /* ---------- the sky behind the photo also wears Markham's weather (from Little H's forecast, no second request) ---------- */
  const skyWx = (x) => { if (x && x.k !== undefined) root.dataset.wx = x.k || 'clear'; };
  skyWx(window.HPwx);
  addEventListener('hp:wx', (e) => skyWx(e.detail));

  /* ---------- the Polaroid's caption: written in by hand, and it reacts like the face does ---------- */
  const cap = root.querySelector('.av-cap');
  if (cap) {
    // each case study gets its own face, and a prop drops into the photo
    const FACES = { 'paws.html': ['m-grin', 'b-up', 'blush', 'p-max'], 'elderly.html': ['m-grin', '', 'happy', 'p-heart'], 'hive.html': ['m-grin', '', 'wink', 'p-hat'], 'cyber.html': ['m-o', 'b-up', 'p-crane'] };
    const NOTES = { 'paws.html': 'ooh, Max &amp; Luna’s one 🐾', 'elderly.html': 'ooh, that one’s good 💗', 'hive.html': 'hard hats on for this one', 'cyber.html': 'the one with the crane 🏗️' };
    const base = () => (root.classList.contains('sleep') ? 'zzz… back at 8 am 🌙' : guest ? `Hi, <b>${guest}</b> 👋` : 'Hi, <b>you</b> 👋');
    let now = '', backT = 0, tmp = false, listened = false, shownAt = 0;
    const write = (html) => {
      if (html === now) return;
      now = html; shownAt = performance.now();
      cap.innerHTML = `<span>${html}</span>`;
      if (!calm()) { cap.classList.remove('ink'); void cap.offsetWidth; cap.classList.add('ink'); }
    };
    const TAPS = ['okay, but <b>why?</b>', 'people first, always', 'my work’s pinned below ↓', 'say hi any time ☕'];
    let taps = 0;
    const esc = (t) => t.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
    const line = (html, ms) => { clearTimeout(backT); tmp = html !== base(); write(html); if (ms) backT = setTimeout(() => { tmp = false; write(base()); }, ms); };
    write(base());
    capSay = (text, ms) => line(esc(text), ms);
    capBack = () => { if (tmp) line(base(), 0); };
    // the first time they move around after the hello: he's paying attention
    if (hoverable) addEventListener('pointermove', () => {
      if (listened || performance.now() - shownAt < 2600 || root.classList.contains('sleep') || now !== base()) return;
      listened = true; line('…go on, I’m listening', 3200);
    }, { passive: true });
    // pointing at a sticky note: wide eyes, and a word about that project
    root.querySelectorAll('.av-notes .an').forEach((a) => {
      const say1 = NOTES[a.getAttribute('href')] || 'ooh, that one’s good';
      const [fm, fb, ...fx] = FACES[a.getAttribute('href')] || ['m-o', 'b-up'];
      a.addEventListener('pointerenter', () => { if (root.classList.contains('sleep')) return; mood(fm, fb); me.classList.add(...fx.filter(Boolean)); line(say1); });
      a.addEventListener('pointerleave', () => { face0(); line(base(), 0); });
      a.addEventListener('focus', () => { if (!root.classList.contains('sleep')) line(say1); });
      a.addEventListener('blur', () => line(base(), 0));
    });
    me.addEventListener('click', () => {
      if (root.classList.contains('sleep')) return;   // asleep: the speech bubble and the paper plane handle it
      line(performance.now() < wakeUntil ? 'oh! hi 👋 (still sleepy)' : TAPS[taps++ % TAPS.length], 2600);
    });
    // the clock may send him to bed (or wake him) while the page is open
    new MutationObserver(() => { if (!tmp) write(base()); }).observe(root, { attributes: true, attributeFilter: ['class'] });
  }

  /* ---------- night in Markham: a dimmer hero canvas until a lamp comes on ---------- */
  const heroSec = document.getElementById('home');
  const nightOk = () => innerWidth >= 1100 && !calm() && !html.classList.contains('a11y-contrast');
  function nightHero() {
    heroSec.classList.toggle('night', asleep() && nightOk());
    nightChip();
  }
  const lightUp = (sweep) => {
    heroSec.classList.add('lit');
    if (sweep && !calm()) { heroSec.classList.remove('sweep'); void heroSec.offsetWidth; heroSec.classList.add('sweep'); setTimeout(() => heroSec.classList.remove('sweep'), 1600); }
  };
  addEventListener('hp:lamp', () => lightUp(true));
  addEventListener('scroll', () => { if (heroSec.classList.contains('night') && heroSec.getBoundingClientRect().bottom < 0) lightUp(false); }, { passive: true });
  const letterEl = document.getElementById('letter');
  if (letterEl) ['pointerdown', 'focusin'].forEach((ev) => letterEl.addEventListener(ev, () => lightUp(false)));
  addEventListener('resize', nightHero);
  addEventListener('hp:calm', nightHero);

  // the night-shift chip: phones, and calm mode, where Little H stays away
  const chip = root.querySelector('.av-night'), chipBtn = chip && chip.querySelector('.av-night-btn'), chipCard = chip && chip.querySelector('.av-night-card');
  function nightChip() {
    if (!chip) return;
    const show = asleep() && (innerWidth < 1100 || calm());
    chip.hidden = !show;
    const t = clock();
    if (t) { chip.querySelector('.av-nc-time').textContent = `${t.time} in Markham`; chip.querySelector('.av-nc-reply').textContent = `Heramb usually replies after ${t.replyAt}${t.diff ? ' your time' : ''}.`; }
  }
  if (chipBtn) chipBtn.addEventListener('click', () => {
    const open = chipCard.hidden;
    chipCard.hidden = !open;
    chipBtn.setAttribute('aria-expanded', String(open));
    if (open) lightUp(true);
  });

  setTimeout(tick, 0);           // clock.js loads after this file
  setInterval(tick, 60000);

  // the chat on the left makes me talk: the mouth moves while each message arrives
  let flapT = 0;
  addEventListener('hp:talk', (e) => {
    if (root.classList.contains('sleep') || calm()) return;
    const end = performance.now() + ((e.detail && e.detail.ms) || 700);
    clearInterval(flapT);
    let open = false;
    flapT = setInterval(() => {
      open = !open;
      me.classList.toggle('m-o', open);
      if (performance.now() > end) { clearInterval(flapT); me.classList.remove('m-o'); }
    }, 130);
  });
  addEventListener('hp:grin', () => { if (root.classList.contains('sleep')) return; face0(); me.classList.add('m-grin', 'b-up'); setTimeout(face0, 1400); });
})();

/* The intro as a letter from me. The visitor can write their name after "Dear" (optional, kept
   only in their browser, shared with Little H), I sign it, and at night a P.P.S. says when I'll
   reply. Once the hero has built, the letter writes itself in: lines appear, the signature draws. */
(() => {
  const letter = document.getElementById('letter');
  if (!letter) return;
  const html = document.documentElement;
  const calm = () => html.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const input = letter.querySelector('#lt-n');
  const keep = { get: (k, w = localStorage) => { try { return w.getItem(k) || ''; } catch (e) { return ''; } },
    set: (k, v, w = localStorage) => { try { v ? w.setItem(k, v) : w.removeItem(k); } catch (e) {} } };
  // the same rule Little H uses: first word only, no markup, 16 letters at most
  const clean = (t) => { const f = (t || '').trim().split(/\s+/)[0].replace(/[<>&"'`]/g, '').slice(0, 16); return f ? f[0].toUpperCase() + f.slice(1) : ''; };

  /* ---------- "Dear ____," ---------- */
  // size the field to the name as actually drawn in the handwriting font, so no name gets cut off
  let measure = null;
  const fit = () => {
    measure = measure || document.createElement('canvas').getContext('2d');
    const cs = getComputedStyle(input);
    measure.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const text = input.value || input.placeholder;
    input.style.width = Math.ceil(measure.measureText(text).width + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + 4) + 'px';
  };
  // measure again once Caveat itself has loaded (until then the browser measures a wider fallback font)
  if (document.fonts && document.fonts.load) document.fonts.load(`700 ${getComputedStyle(input).fontSize} Caveat`).then(fit).catch(() => {});
  let last = clean(keep.get('hp-guest'));
  if (last) input.value = last;
  fit();
  let saveT = 0;
  const save = () => {
    const n = clean(input.value);
    if (n === last) return;
    last = n;
    keep.set('hp-guest', n);
    if (!n) keep.set('hp-guest-skip', '1', sessionStorage);   // cleared on purpose: nobody asks again this visit
    dispatchEvent(new CustomEvent('hp:guest', { detail: n }));
  };
  input.addEventListener('input', () => { fit(); clearTimeout(saveT); saveT = setTimeout(save, 1100); });
  input.addEventListener('blur', () => { clearTimeout(saveT); save(); input.value = clean(input.value); fit(); });
  letter.querySelector('.lt-dear').addEventListener('submit', (e) => { e.preventDefault(); input.blur(); });
  addEventListener('hp:guest', (e) => { if (document.activeElement !== input) { input.value = e.detail || ''; last = e.detail || ''; fit(); } });

  /* ---------- today's date in Markham, like a real letter ---------- */
  try { letter.querySelector('.lt-date').textContent = 'Markham, ON · ' + new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()); } catch (e) {}

  /* ---------- P.P.S. at night in Markham ---------- */
  setTimeout(() => {                       // clock.js loads after this file
    const t = window.HPtime && window.HPtime();
    if (!t || t.st !== 'sleep') return;
    const n = letter.querySelector('.lt-night');
    n.querySelector('.lt-night-t').textContent = `If you’re reading this at ${t.time} my time, I’m probably asleep. I usually write back after ${t.replyAt}${t.diff ? ' your time' : ''}.`;
    n.hidden = false;
  }, 0);

  /* ---------- "tick one": a pencil tick, then off we go ---------- */
  document.querySelectorAll('.lt-tick').forEach((a) => a.addEventListener('click', (e) => {   // the letter's ticks and the night-shift card's
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0) return;
    e.preventDefault();
    const href = a.getAttribute('href');
    document.querySelectorAll('.lt-tick.ticked').forEach((x) => x !== a && x.classList.remove('ticked'));
    a.classList.add('ticked');
    if (href === '#contact') dispatchEvent(new CustomEvent('hp:grin'));
    setTimeout(() => {
      if (href.startsWith('#')) {
        const t = document.querySelector(href);
        if (t) t.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: 'start' });
        history.replaceState(null, '', href);
      } else location.href = href;
    }, calm() ? 0 : 450);
  }));

  /* ---------- the letterhead is pressed once the hero has built ---------- */
  const nameWrap = letter.querySelector('.name-wrap'), paper = letter.querySelector('.lt-paper');
  const press = () => {
    if (!nameWrap || nameWrap.classList.contains('pressed')) return;
    nameWrap.classList.add('pressed');
    if (!calm()) setTimeout(() => { paper.classList.add('thunk'); setTimeout(() => paper.classList.remove('thunk'), 500); }, 280);
  };
  if (calm()) press();

  /* ---------- it writes itself in ---------- */
  if (calm()) return;
  // seen the intro already: the letter is on the desk from the first moment, only the pencil marks draw in
  if (window.Studio && window.Studio.seen()) { press(); letter.classList.add('written'); return; }
  letter.classList.add('writing');
  const show = () => { press(); setTimeout(() => { letter.classList.add('written'); letter.classList.remove('writing'); }, 450); };
  letter.addEventListener('focusin', show);
  const hero = document.getElementById('home');
  const ready = () => !html.classList.contains('js') || hero.classList.contains('s4');
  (function wait() { if (!ready() || document.querySelector('.studio')) return setTimeout(wait, 300); setTimeout(show, 300); })();
})();

} catch (e) { console.error('[site.js] workspace.js', e); }
;
/* process.js */
try {
/* Process as a prototype flow: phase frames are tabs; the flow plays itself once it's on screen,
   a dot travels along the connector to the next frame, and finished phases get a tick. */
(() => {
  const row = document.querySelector('.flow-row');
  if (!row) return;
  const html = document.documentElement;
  const tabs = [...row.querySelectorAll('[role="tab"]')];
  const links = [...row.querySelectorAll('.ph-link')];
  const details = [...document.querySelectorAll('.ph-detail')];
  const panel = document.getElementById('ph-panel');
  const calm = () => html.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = 0;

  function select(i, { focus = false } = {}) {
    const prev = cur;
    cur = i;
    tabs.forEach((t, k) => {
      const on = k === i;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      t.classList.toggle('done', k < i);
      if (on) {
        panel.setAttribute('aria-labelledby', t.id);
        if (focus) t.focus();
        if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: t.offsetLeft - 16, behavior: calm() ? 'auto' : 'smooth' });
      }
    });
    details.forEach((d, k) => { d.hidden = k !== i; });
    // the dot runs along each connector between the old and new frame
    if (!calm() && i > prev) {
      for (let k = prev; k < i; k++) {
        const l = links[k];
        setTimeout(() => { l.classList.remove('run'); void l.offsetWidth; l.classList.add('run'); }, (k - prev) * 250);
      }
    }
  }

  /* playback: advance while the flow is on screen, until the visitor takes over */
  let timer = null, stopped = false, hover = false;
  const stop = () => { stopped = true; clearInterval(timer); };
  const visible = () => { const r = row.getBoundingClientRect(); return r.top < innerHeight * 0.8 && r.bottom > innerHeight * 0.2; };
  function play() {
    if (calm() || stopped || timer) return;
    timer = setInterval(() => {
      if (stopped || hover || document.hidden || !visible()) return;
      select((cur + 1) % tabs.length);
    }, 3200);
  }
  new IntersectionObserver(([en]) => { if (en.isIntersecting) play(); }, { threshold: 0.4 }).observe(row);
  const flow = row.closest('.flow');
  flow.addEventListener('pointerenter', () => { hover = true; });
  flow.addEventListener('pointerleave', () => { hover = false; });
  addEventListener('hp:calm', (e) => { if (e.detail) stop(); });

  tabs.forEach((t, i) => t.addEventListener('click', () => { stop(); select(i); }));
  row.addEventListener('keydown', (e) => {
    const i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    const map = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    let n = null;
    if (e.key in map) n = (i + map[e.key] + tabs.length) % tabs.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = tabs.length - 1;
    if (n === null) return;
    e.preventDefault(); stop(); select(n, { focus: true });
  });
})();

} catch (e) { console.error('[site.js] process.js', e); }
;
/* journey.js */
try {
/* Experience journey: while the section is pinned, vertical scrolling slides the roles sideways.
   The rail marker follows, the card in focus lights up. On phones, tablets and with motion off
   it falls back to a normal swipeable row. Scrolling is never hijacked: the page just gets taller. */
(() => {
  const sec = document.getElementById('experience');
  const pin = sec && sec.querySelector('.jr-pin');
  if (!pin) return;
  const html = document.documentElement;
  const stage = pin.querySelector('.jr-stage');
  const track = pin.querySelector('.jr-track');
  const cards = [...track.querySelectorAll('.jr-card')];
  const stops = [...pin.querySelectorAll('.jr-stop')];
  const fill = pin.querySelector('.jr-fill'), marker = pin.querySelector('.jr-marker');
  const flat = () => matchMedia('(max-width: 900px)').matches || html.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let dist = 0, active = -1;

  function measure() {
    if (flat()) {
      sec.classList.add('jr-static');
      pin.style.height = '';
      track.style.transform = '';
      return;
    }
    sec.classList.remove('jr-static');
    const left = track.getBoundingClientRect().left - stage.getBoundingClientRect().left;
    // distance needed to bring the last card fully into view
    dist = Math.max(0, track.scrollWidth - (stage.clientWidth - left * 2));
    pin.style.height = stage.offsetHeight + dist + 'px';
    update();
  }
  function setActive(i) {
    if (i === active) return;
    active = i;
    cards.forEach((c, k) => { c.classList.toggle('on', k === i); if (k === i) c.classList.add('jr-seen'); });
    stops.forEach((s, k) => { s.classList.toggle('on', k === i); s.classList.toggle('passed', k < i); });
  }
  function progress(p) {
    const n = stops.length;
    // rail positions sit under each stop's dot (left edge of each column)
    const col = 100 / n, pos = p * (n - 1) * col;
    fill.style.width = pos + '%';
    marker.style.left = pos + '%';
    setActive(Math.round(p * (cards.length - 1)));
  }
  function update() {
    if (flat()) {
      // static row: the card nearest the left edge is "on"
      const r = track.getBoundingClientRect();
      let best = 0, bd = Infinity;
      cards.forEach((c, k) => { const d = Math.abs(c.getBoundingClientRect().left - r.left); if (d < bd) { bd = d; best = k; } });
      progress(cards.length > 1 ? best / (cards.length - 1) : 0);
      return;
    }
    const top = pin.getBoundingClientRect().top - 52;
    const p = dist ? Math.min(1, Math.max(0, -top / dist)) : 0;
    track.style.transform = `translate3d(${-p * dist}px, 0, 0)`;
    progress(p);
  }
  function goTo(i) {
    if (flat()) { cards[i].scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' }); return; }
    const p = cards.length > 1 ? i / (cards.length - 1) : 0;
    const y = pin.getBoundingClientRect().top + scrollY - 52 + p * dist;
    scrollTo({ top: y, behavior: 'smooth' });
  }

  // the board and the coordinates only move while someone can see them: off screen they'd keep the phone busy for nothing
  let seen = false;
  new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; }, { rootMargin: '100px' }).observe(pin);

  // the next stop's coordinates keep scrambling: still locating
  const tbd = pin.querySelector('.jr-tbd');
  if (tbd) {
    const r = (n, d) => (Math.random() * n).toFixed(d).padStart(d + 3, '0');
    const scr = pin.querySelector('.jr-scr');
    setInterval(() => {
      if (!seen) return;
      if (scr) scr.textContent = tbd.dataset.geo;
      if (html.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches) { tbd.dataset.geo = '??.????°N ??.????°W'; return; }
      tbd.dataset.geo = `${r(90, 4)}°${Math.random() < .8 ? 'N' : 'S'} ${r(180, 4)}°${Math.random() < .6 ? 'W' : 'E'}`;
    }, 90);
  }
  // the departures board: Toronto clock, and the next destination flapping until it lands on "your team?"
  const flap = pin.querySelector('.jb-flap'), clock = pin.querySelector('.jb-clock');
  if (flap) {
    const W = +flap.dataset.w || 10, ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ?';
    flap.textContent = '';
    const cells = Array.from({ length: W }, () => { const c = document.createElement('span'); c.className = 'fc'; flap.append(c); return c; });
    const calmNow = () => html.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const set = (t) => cells.forEach((c, k) => { c.textContent = (t[k] || ' ').replace(' ', ' '); });
    function flapTo(text) {
      const t = text.padEnd(W).slice(0, W);
      if (calmNow()) return set(t);
      cells.forEach((c, k) => {
        let n = 2 + k + ((Math.random() * 4) | 0);
        const tick = () => {
          c.classList.remove('flip'); void c.offsetWidth; c.classList.add('flip');
          c.textContent = n-- > 0 ? ABC[(Math.random() * ABC.length) | 0] : (t[k] === ' ' ? ' ' : t[k]);
          if (n >= 0) setTimeout(tick, 60);
        };
        tick();
      });
    }
    const CITIES = ['TOKYO', 'BERLIN', 'NEW YORK', 'LONDON', 'REMOTE', 'AMSTERDAM', 'SAN FRAN', 'ANYWHERE', 'SYDNEY', 'VANCOUVER'];
    let step = 0;
    set('YOUR TEAM?');
    (function loop() {
      if (!seen) { setTimeout(loop, 400); return; }
      if (!calmNow()) {
        const home = step % 3 === 2;
        flapTo(home ? 'YOUR TEAM?' : CITIES[(Math.random() * CITIES.length) | 0]);
        step++;
        setTimeout(loop, home ? 4200 : 1900);
      } else { set('YOUR TEAM?'); setTimeout(loop, 2000); }
    })();
    const fmt = new Intl.DateTimeFormat('en-CA', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Toronto' });
    const tickClock = () => { if (clock) clock.textContent = fmt.format(new Date()) + ' TOR'; };
    tickClock(); setInterval(tickClock, 15000);
  }
  stops.forEach((s, i) => s.addEventListener('click', () => goTo(i)));
  // keyboard users: focusing something inside a card brings that card into view
  track.addEventListener('focusin', (e) => { const c = e.target.closest('.jr-card'); if (c) goTo(cards.indexOf(c)); });
  addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  track.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  let rz;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(measure, 120); });
  addEventListener('hp:calm', () => setTimeout(measure, 50));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  measure();
  setTimeout(measure, 1500);   // after the build effects settle
})();

} catch (e) { console.error('[site.js] journey.js', e); }
;
/* learning.js */
try {
/* Learning bookshelf: books drop onto the shelf when it comes into view; degree spines
   show their details below; search and topic filters lift the matching certifications. */
(() => {
  const sec = document.getElementById('learning');
  const shelf = sec && sec.querySelector('.shelf');
  if (!shelf) return;
  const html = document.documentElement;
  const calm = () => html.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- drop the books in ---------- */
  const land = () => {
    shelf.classList.add('landed');
    setTimeout(() => shelf.classList.add('settled'), 2200);
  };
  if (calm() || !html.classList.contains('js')) land();
  else new IntersectionObserver(([en], io) => { if (en.isIntersecting) { land(); io.disconnect(); } }, { threshold: 0.35 }).observe(shelf);

  /* ---------- degree details ---------- */
  const spines = [...sec.querySelectorAll('.deg .spine')];
  const ticket = sec.querySelector('.ticket');
  const T = (c) => ticket.querySelector(c);
  // the ticket's arrow points up at the chosen book
  function aim(sp) {
    const tr = ticket.getBoundingClientRect(), br = sp.getBoundingClientRect();
    const x = Math.max(24, Math.min(tr.width - 24, br.left + br.width / 2 - tr.left));
    ticket.style.setProperty('--ax', x + 'px');
  }
  let current = spines[0];
  function pick(sp) {
    if (sp === current && ticket.dataset.ready) return aim(sp);
    current = sp; ticket.dataset.ready = '1';
    spines.forEach((s) => s.setAttribute('aria-pressed', String(s === sp)));
    const d = sp.dataset;
    T('.tk-year').textContent = d.year;
    T('.tk-kind').textContent = d.kind;
    T('.tk-name').textContent = d.name;
    T('.tk-meta').textContent = `${d.school.replace('&amp;', '&')} · ${d.dates}`;
    T('.tk-stamp b').textContent = d.year;
    T('.tk-idx').textContent = `Volume ${spines.indexOf(sp) + 1} of ${spines.length}`;
    aim(sp);
    ticket.classList.remove('swap'); void ticket.offsetWidth; ticket.classList.add('swap');
  }
  spines.forEach((sp) => {
    sp.addEventListener('click', () => pick(sp));
    sp.addEventListener('focus', () => pick(sp));
    if (matchMedia('(pointer: fine)').matches) sp.addEventListener('pointerenter', () => pick(sp));
  });
  addEventListener('resize', () => aim(current));
  shelf.addEventListener('scroll', () => aim(current), { passive: true });
  setTimeout(() => aim(current), 2600);   // after the books have landed

  // phones and tablets stack the shelf, so the ticket moves up to sit right under the degrees
  // it describes; wider screens keep it in the foot beside the certificate tally
  const foot = sec.querySelector('.shelf-foot'), degRow = sec.querySelector('.deg-row');
  const stacked = matchMedia('(max-width: 900px)');
  const place = () => {
    if (stacked.matches) { if (ticket.previousElementSibling !== degRow) degRow.after(ticket); }
    else if (ticket.parentElement !== foot) foot.prepend(ticket);
    aim(current);
  };
  stacked.addEventListener('change', place);
  place();

  /* ---------- search + filters ---------- */
  const row = sec.querySelector('.cert-row');
  const bar = sec.querySelector('.cm-bar');
  const segs = [...bar.querySelectorAll('.cm-seg')];
  // clicking a segment filters to that topic
  segs.forEach((s) => s.addEventListener('click', () => sec.querySelector(`.as-filter[data-cat="${s.dataset.cat}"]`)?.click()));
  const books = [...row.querySelectorAll('.cert')];
  const titles = books.map((b) => b.querySelector('.sp-title'));
  const names = titles.map((t) => t.textContent.trim());
  const input = sec.querySelector('.as-search input');
  const filters = [...sec.querySelectorAll('.as-filter')];
  const count = sec.querySelector('.as-count');
  const empty = sec.querySelector('.as-empty');
  let cat = 'all';
  const esc = (s) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

  function apply() {
    const q = input.value.trim().toLowerCase();
    const active = cat !== 'all' || q;
    let n = 0;
    books.forEach((b, i) => {
      const ok = (cat === 'all' || b.dataset.cat === cat) && (!q || names[i].toLowerCase().includes(q));
      b.classList.toggle('match', !!(active && ok));
      if (ok) n++;
      const k = q && ok ? names[i].toLowerCase().indexOf(q) : -1;
      titles[i].innerHTML = k < 0 ? esc(names[i]) : esc(names[i].slice(0, k)) + '<mark>' + esc(names[i].slice(k, k + q.length)) + '</mark>' + esc(names[i].slice(k + q.length));
    });
    row.classList.toggle('filtering', !!active);
    // the topic bar lights the segments that have matches
    const hit = new Set(books.filter((b) => b.classList.contains('match')).map((b) => b.dataset.cat));
    bar.classList.toggle('filtering', !!active);
    segs.forEach((s) => s.classList.toggle('on', hit.has(s.dataset.cat)));
    const num = sec.querySelector('.cm-num');
    if (num) { num.textContent = active ? n : books.length; num.classList.remove('bump'); void num.offsetWidth; num.classList.add('bump'); }
    count.textContent = active ? `${n} of ${books.length} certifications match` : `${books.length} certifications on the shelf`;
    empty.hidden = n > 0;
    if (!n) empty.textContent = `No certification matches “${input.value.trim()}”.`;
    // bring the first match into view when the shelf scrolls sideways
    const first = books.find((b) => b.classList.contains('match'));
    if (first && shelf.scrollWidth > shelf.clientWidth) shelf.scrollTo({ left: first.offsetLeft - 40, behavior: calm() ? 'auto' : 'smooth' });
  }
  filters.forEach((f) => f.addEventListener('click', () => {
    cat = f.dataset.cat;
    filters.forEach((x) => x.setAttribute('aria-pressed', String(x === f)));
    apply();
  }));
  input.addEventListener('input', apply);
  input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { input.value = ''; apply(); } });
})();

} catch (e) { console.error('[site.js] learning.js', e); }
;
/* awards.js */
try {
/* Awards cards: 3D tilt with a foil shine under the pointer, click to flip, confetti for first place. */
(() => {
  const cards = [...document.querySelectorAll('.aw')];
  if (!cards.length) return;
  const html = document.documentElement;
  const calm = () => html.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;

  cards.forEach((card) => {
    const front = card.querySelector('.aw-front'), back = card.querySelector('.aw-back');
    const flip = (on) => {
      const v = on === undefined ? !card.classList.contains('flipped') : on;
      card.classList.toggle('flipped', v);
      front.inert = v; back.inert = !v;
    };
    // the whole card flips, except when a link inside it is clicked
    card.addEventListener('click', (e) => { if (!e.target.closest('a')) flip(); });
    card.querySelectorAll('.aw-flip').forEach((b) => b.addEventListener('click', (e) => {
      e.stopPropagation(); flip();
      (card.classList.contains('flipped') ? back : front).querySelector('a, .aw-flip').focus();
    }));
    card.addEventListener('keydown', (e) => { if (e.key === 'Escape' && card.classList.contains('flipped')) { flip(false); front.querySelector('.aw-flip').focus(); } });

    if (!fine) return;
    card.addEventListener('pointermove', (e) => {
      if (calm()) return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.classList.add('tilting');
      card.style.setProperty('--ry', ((px - 0.5) * 18).toFixed(2) + 'deg');
      card.style.setProperty('--rx', ((0.5 - py) * 14).toFixed(2) + 'deg');
      card.style.setProperty('--px', (px * 100).toFixed(1) + '%');
      card.style.setProperty('--py', (py * 100).toFixed(1) + '%');
    });
    card.addEventListener('pointerleave', () => {
      card.classList.remove('tilting');
      card.style.setProperty('--ry', '0deg'); card.style.setProperty('--rx', '0deg');
    });
  });

  /* confetti over first place, once, when the cards come into view */
  const hero = document.querySelector('.aw-hero');
  const COLORS = ['#ff8a65', '#ffc857', '#0d99ff', '#d7f0c4', '#9747ff', '#ffd9cc'];
  function burst() {
    if (calm() || !hero) return;
    for (let i = 0; i < 42; i++) {
      const c = document.createElement('span');
      c.className = 'confetti'; c.setAttribute('aria-hidden', 'true');
      const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 220;
      c.style.setProperty('--cx', Math.cos(a) * d + 'px');
      c.style.setProperty('--cy', Math.sin(a) * d * 0.7 + 140 + 'px');
      c.style.setProperty('--cr', (Math.random() * 720 - 360) + 'deg');
      c.style.background = COLORS[i % COLORS.length];
      c.style.animationDelay = Math.random() * 0.15 + 's';
      if (i % 3 === 0) c.style.borderRadius = '50%';
      hero.appendChild(c);
      setTimeout(() => c.remove(), 2000);
    }
  }
  if (hero) {
    new IntersectionObserver(([en], io) => { if (en.isIntersecting) { setTimeout(burst, 500); io.disconnect(); } }, { threshold: 0.6 }).observe(hero);
    hero.querySelector('.aw-rank')?.addEventListener('pointerenter', burst);
  }
})();

} catch (e) { console.error('[site.js] awards.js', e); }
;
/* contact.js */
try {
/* Contact: the form as a conversation, plus a live local clock and copy-email.
   Answers fill the real form fields; sending uses the same Web3Forms account. */
(() => {
  const sec = document.getElementById('contact');
  if (!sec) return;
  const html = document.documentElement;
  const calm = () => html.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- live local time in Markham ---------- */
  const time = sec.querySelector('.ct-time'), tz = sec.querySelector('.ct-tz');
  function tick() {
    const now = new Date();
    try {
      time.textContent = new Intl.DateTimeFormat('en-CA', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Toronto' }).format(now);
      const zone = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Toronto', timeZoneName: 'short' }).formatToParts(now).find((p) => p.type === 'timeZoneName');
      tz.textContent = `Markham, Ontario${zone ? ' · ' + zone.value : ''}`;
      // the clock hands and a line about what Heramb is probably doing
      const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23', timeZone: 'America/Toronto' }).formatToParts(now).map((p) => [p.type, +p.value]));
      const clock = sec.querySelector('.cc-clock');
      if (clock) {
        clock.style.setProperty('--h', `${(parts.hour % 12) * 30 + parts.minute / 2}deg`);
        clock.style.setProperty('--m', `${parts.minute * 6}deg`);
        clock.style.setProperty('--s', parts.second);
        if (!clock.dataset.on) { clock.dataset.on = 1; clock.style.setProperty('--sd', `-${parts.second}s`); }
      }
      const mood = sec.querySelector('.cc-mood'), hr = parts.hour;
      if (mood) mood.textContent = hr < 7 ? '🌙 Asleep, replies by morning' : hr < 10 ? '☕ Morning coffee, inbox open' : hr < 18 ? '🎨 Designing right now' : hr < 23 ? '🌆 Evening, still replying' : '🌙 Winding down for the night';
      const ct = sec.querySelector('.chat-time'); if (ct) ct.textContent = `${time.textContent} in Markham`;
    } catch (e) { /* older browsers keep the fallback text */ }
  }
  tick(); setInterval(tick, 30000);

  /* ---------- the unveiling: once the section is filled in and on screen, the drape lifts ---------- */
  const info = sec.querySelector('.ct-info');
  const unveil = () => sec.classList.add('unveiled');
  if (calm() || !html.classList.contains('js')) unveil();
  else {
    let seen = false;
    const go = () => { if (seen && (sec.classList.contains('s2') || !sec.classList.contains('build'))) setTimeout(unveil, 150); };
    new IntersectionObserver(([en], io) => { if (en.isIntersecting) { seen = true; io.disconnect(); go(); setTimeout(unveil, 4000); } }, { threshold: 0.3 }).observe(info);
    new MutationObserver(go).observe(sec, { attributes: true, attributeFilter: ['class'] });
  }
  addEventListener('hp:calm', () => { if (calm()) unveil(); });

  /* ---------- copy email ---------- */
  const copyBtn = sec.querySelector('.ct-copy');
  copyBtn?.addEventListener('click', async () => {
    const email = 'madheramb@gmail.com';
    try { await navigator.clipboard.writeText(email); }
    catch (e) {
      const t = document.createElement('textarea'); t.value = email; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); } catch (err) { /* nothing else to try */ }
      t.remove();
    }
    copyBtn.classList.add('done'); copyBtn.firstElementChild.textContent = 'Copied ✓';
    setTimeout(() => { copyBtn.classList.remove('done'); copyBtn.firstElementChild.textContent = 'Copy email'; }, 2000);
  });

  /* ---------- the conversation ---------- */
  const chat = sec.querySelector('.chat');
  const log = chat.querySelector('.chat-log'), chips = chat.querySelector('.chat-chips'), err = chat.querySelector('.chat-err');
  const composer = chat.querySelector('.chat-composer'), input = composer.querySelector('#chat-in'), ta = composer.querySelector('#chat-ta');
  const form = chat.querySelector('#contact-form');
  const F = { name: form.querySelector('[name="name"]'), email: form.querySelector('[name="email"]'), type: form.querySelector('[name="project_type"]'), message: form.querySelector('[name="message"]') };
  const OPTIONS = [...F.type.options].map((o) => o.textContent);
  const A = {};
  let waiting = null;   // resolves with the visitor's next answer

  chat.classList.add('on');
  const AV = '<img src="assets/heramb.webp" width="640" height="640" alt="">';
  const step = (n) => { chat.dataset.step = n; };
  const sendBtn = composer.querySelector('.chat-send');
  function flyPlane() {
    if (calm()) return;
    sendBtn.classList.remove('fly'); void sendBtn.offsetWidth; sendBtn.classList.add('fly');
  }
  const scroll = () => { log.scrollTop = log.scrollHeight; };
  function bubble(text, who = 'h', extra = '') {
    const m = document.createElement('div');
    m.className = `msg ${who} ${extra}`;
    m.innerHTML = `<span class="chat-av" aria-hidden="true">${who === 'you' ? (A.name ? A.name[0].toUpperCase() : 'Y') : AV}</span><p></p>`;
    m.querySelector('p').textContent = text;
    log.appendChild(m); scroll();
    return m;
  }
  async function say(text, extra) {
    if (!calm()) {
      const t = document.createElement('div');
      t.className = 'msg h typing'; t.setAttribute('aria-hidden', 'true');
      t.innerHTML = `<span class="chat-av">${AV}</span><p><i></i><i></i><i></i></p>`;
      log.appendChild(t); scroll();
      await sleep(Math.min(1300, 500 + text.length * 9));
      t.remove();
    }
    return bubble(text, 'h', extra);
  }
  function grow() {   // as tall as the message, until the CSS limit; after that it scrolls
    ta.style.height = 'auto';
    ta.style.height = ta.scrollHeight + 'px';
    ta.style.overflowY = ta.scrollHeight > ta.clientHeight + 1 ? 'auto' : '';
  }
  function askText(kind, label) {
    chips.innerHTML = ''; err.textContent = '';
    composer.hidden = false;
    const multi = kind === 'textarea';
    input.hidden = multi; ta.hidden = !multi;
    const el = multi ? ta : input;
    if (!multi) { input.type = kind; input.autocomplete = kind === 'email' ? 'email' : 'name'; input.maxLength = kind === 'email' ? 254 : 80; }
    el.value = ''; el.placeholder = label; el.setAttribute('aria-label', label); el.removeAttribute('aria-invalid');
    if (multi) grow();
    requestAnimationFrame(scroll);   // keep the newest message in view above the box
    if (chat.dataset.started === 'user') el.focus({ preventScroll: true });
    return new Promise((res) => { waiting = res; });
  }
  function askChips(list, primary) {
    composer.hidden = true; err.textContent = '';
    chips.innerHTML = '';
    list.forEach((txt, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chat-chip' + (primary && i === 0 ? ' primary' : ''); b.textContent = txt;
      if (ICON[plain(txt)]) b.dataset.ic = ICON[plain(txt)];
      b.style.animationDelay = i * 50 + 'ms';
      b.addEventListener('click', () => { chips.innerHTML = ''; waiting && waiting(txt); });
      chips.appendChild(b);
    });
    if (chat.dataset.started === 'user') chips.firstElementChild.focus({ preventScroll: true });
    requestAnimationFrame(scroll);   // the chips take room from the log; keep the newest message in view
    return new Promise((res) => { waiting = res; });
  }
  composer.addEventListener('submit', (e) => {
    e.preventDefault();
    const el = ta.hidden ? input : ta;
    const v = el.value.trim().slice(0, el.maxLength);   // the same limit, even if the box was filled by a script
    const kind = ta.hidden ? input.type : 'textarea';
    if (!v) { err.textContent = 'Please type a reply first.'; el.setAttribute('aria-invalid', 'true'); return; }
    if (kind === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { err.textContent = 'That email doesn’t look right. Could you check it?'; el.setAttribute('aria-invalid', 'true'); return; }
    chat.dataset.started = 'user';
    flyPlane();
    waiting && waiting(v);
  });
  ta.addEventListener('input', () => { grow(); scroll(); err.textContent = ta.value.length >= ta.maxLength ? 'That’s as long as a message can be here.' : ''; });
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) composer.requestSubmit(); });

  // Heramb reacts to each answer with an emoji that pops onto the bubble
  const ICON = { 'Product design': '🎨', 'UX audit or review': '🔍', 'Design system': '🧩', 'Freelance project': '🤝', 'Full-time opportunity': '💼', 'Just saying hi': '😊', 'Send it': '🚀', 'Start over': '↺', 'Try again': '↻', 'Send another message': '✉️' };
  // on the French page the choices are already translated, so find them by position
  const TYPES = ['Product design', 'UX audit or review', 'Design system', 'Freelance project', 'Full-time opportunity', 'Just saying hi'];
  const plain = (t) => TYPES[OPTIONS.indexOf(t)] || t;
  // the follow-up question that fits each choice
  const ASK = {
    'Product design': 'Nice! What are you building, and who is it for? A rough timeline helps too.',
    'UX audit or review': 'Happy to take a look. Which product or page is it, and what feels off?',
    'Design system': 'Good call. Are you starting fresh or improving one you have, and who will use it?',
    'Freelance project': 'Sounds good. What do you need, when do you need it, and do you have a budget in mind?',
    'Full-time opportunity': 'Thanks for thinking of me! What’s the role, which company is it, and where is it based?',
    'Just saying hi': 'Love that. Anything you’d like to tell me?',
  };
  function react(el, emoji) {
    if (!emoji) return;
    const r = document.createElement('span');
    r.className = 'react'; r.setAttribute('aria-hidden', 'true'); r.textContent = emoji;
    setTimeout(() => el.appendChild(r), calm() ? 0 : 650);
  }
  async function answer(promise, emoji) {
    const v = await promise;
    composer.hidden = true;
    const el = bubble(v, 'you');
    react(el, typeof emoji === 'function' ? emoji(v) : emoji);
    await sleep(calm() ? 0 : 250);
    return v;
  }

  // a postcard that confirms what was delivered
  function postcard() {
    const m = document.createElement('div');
    m.className = 'msg h pc-msg';
    m.innerHTML = `<span class="chat-av" aria-hidden="true">${AV}</span>
      <div class="postcard"><div class="pc-body"><p class="pc-k">Message sent</p>
      <p><b>From</b><span class="pc-from"></span></p><p><b>Topic</b><span class="pc-topic"></span></p><p><b>To</b><span>Heramb Pradip Pawar</span></p></div>
      <div class="pc-stamp" aria-hidden="true"><i>✈</i><span>Sent</span><b class="pc-date"></b></div></div>`;
    m.querySelector('.pc-from').textContent = A.name;
    m.querySelector('.pc-topic').textContent = `${ICON[plain(A.type)] || ''} ${A.type}`.trim();
    m.querySelector('.pc-date').textContent = new Intl.DateTimeFormat(document.documentElement.lang.startsWith('fr') ? 'fr-CA' : 'en-CA', { month: 'short', day: 'numeric' }).format(new Date());
    log.appendChild(m); scroll();
    const plane = sec.querySelector('.cw-plane');
    if (plane && !calm()) { plane.classList.remove('launch'); void plane.offsetWidth; plane.classList.add('launch'); }
  }

  function confetti() {
    if (calm()) return;
    const COLORS = ['#ff8a65', '#ffc857', '#0d99ff', '#d7f0c4', '#9747ff'];
    for (let i = 0; i < 36; i++) {
      const c = document.createElement('span');
      c.className = 'confetti'; c.setAttribute('aria-hidden', 'true');
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, d = 120 + Math.random() * 200;
      c.style.top = '75%';
      c.style.setProperty('--cx', Math.cos(a) * d + 'px');
      c.style.setProperty('--cy', Math.sin(a) * d + 'px');
      c.style.setProperty('--cr', Math.random() * 720 - 360 + 'deg');
      c.style.background = COLORS[i % COLORS.length];
      chat.appendChild(c);
      setTimeout(() => c.remove(), 2000);
    }
  }

  async function run() {
    log.innerHTML = '<p class="chat-day" aria-hidden="true">Today</p>';
    step(0);
    await say('Hi, I’m Heramb. Thanks for stopping by!');
    let known = '';
    try { known = (localStorage.getItem('hp-guest') || '').slice(0, 80); } catch (e) {}
    if (known) {
      // Little H already asked, so skip straight to the email
      A.name = known; step(1);
      await say(`Good to see you again, ${A.name}! What’s the best email to reach you?`);
    } else {
      await say('What should I call you?');
      step(1);
      A.name = await answer(askText('text', 'Your name'), '👋');
      await say(`Nice to meet you, ${A.name}! What’s the best email to reach you?`);
    }
    step(2);
    A.email = await answer(askText('email', 'you@company.com'), '👍');
    await say('Great. What brings you here?');
    step(3);
    A.type = await answer(askChips(OPTIONS), (v) => ICON[plain(v)]);
    await say(ASK[plain(A.type)] || ASK['Just saying hi']);
    step(4);
    A.message = await answer(askText('textarea', matchMedia('(pointer: coarse), (max-width: 700px)').matches ? 'Write your message…' : 'Write your message… (⌘/Ctrl + Enter to send)'), '❤️');
    for (;;) {
      step(5);
      await say(`Here’s what I’ll get: ${A.type} from ${A.name} (${A.email}). Ready to send?`);
      const go = await answer(askChips(['Send it', 'Start over'], true), (v) => (v === 'Send it' ? '🚀' : null));
      if (go === 'Start over') return run();
      const sending = await say('Sending…');
      F.name.value = A.name; F.email.value = A.email; F.message.value = A.message;
      const opt = [...F.type.options].find((o) => o.textContent === A.type); if (opt) F.type.value = opt.value;
      try {
        const res = await fetch('https://api.web3forms.com/submit', {
          method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(Object.fromEntries(new FormData(form))),
        });
        const data = await res.json();
        if (!data.success) throw new Error(data.message);
        sending.remove(); step(6);
        postcard(); await sleep(calm() ? 0 : 700);
        await say(`Thanks, ${A.name}! I’ll read it and write back. Talk soon.`, 'ok');
        confetti();
        const again = await answer(askChips(['Send another message']));
        if (again) return run();
      } catch (e) {
        sending.remove();
        await say('Hmm, that didn’t send. You can try again, or email me at madheramb@gmail.com.', 'bad');
        const retry = await answer(askChips(['Try again', 'Start over'], true));
        if (retry === 'Start over') return run();
      }
    }
  }

  // the selection frame's size badge shows the window's real size
  const size = document.querySelector('.cw-size');
  if (size && 'ResizeObserver' in window) new ResizeObserver(() => { size.textContent = `${Math.round(chat.offsetWidth)} × ${Math.round(chat.offsetHeight)}`; }).observe(chat);

  // Start the conversation once the chat scrolls into view.
  new IntersectionObserver(([en], io) => { if (en.isIntersecting) { io.disconnect(); run(); } }, { threshold: 0.35 }).observe(chat);
})();

} catch (e) { console.error('[site.js] contact.js', e); }
;
/* work.js */
try {
/* Work stack: as the next project slides over a stuck card, that card sinks back.
   Writes --p (0 to 1) on each card; the CSS scales and shades it. */
(() => {
  const cards = [...document.querySelectorAll('.work .project')];
  if (cards.length < 2) return;
  const html = document.documentElement;
  const wide = matchMedia('(min-width: 901px)');
  const calm = () => html.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0;

  function update() {
    raf = 0;
    const on = wide.matches && !calm();
    cards.forEach((c, i) => {
      const next = cards[i + 1];
      let p = 0;
      if (on && next) {
        const r = c.getBoundingClientRect(), n = next.getBoundingClientRect();
        p = Math.max(0, Math.min(1, (r.bottom - n.top) / (r.height * 0.9)));
      }
      c.style.setProperty('--p', p.toFixed(3));
    });
  }
  const queue = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', queue);
  wide.addEventListener('change', queue);
  addEventListener('hp:calm', queue);
  update();

  // hover parallax on the picture side: writes the pointer position (-0.5 to 0.5) as --wx / --wy
  cards.forEach((c) => {
    c.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || calm()) return;
      const r = c.getBoundingClientRect();
      c.style.setProperty('--wx', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
      c.style.setProperty('--wy', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      c.classList.add('pj-moving');
    });
    c.addEventListener('pointerleave', () => { c.classList.remove('pj-moving'); c.style.removeProperty('--wx'); c.style.removeProperty('--wy'); });
  });
})();

} catch (e) { console.error('[site.js] work.js', e); }
;
/* crew.js */
try {
/* The crew: design tools with faces, drawn as line art. Shared by the footer crowd,
   the end credits and the moodboard's character sheet. */
window.HPCrew = (() => {
  // each tool: body markup in a 100 × 170 box (floor at 170), and where its face sits [x, y, size, ink-face?]
  const T = {
    pencil: ['<path class="w" d="M30 44h40v130H30z"/><path class="g" d="M30 44 50 6l20 38z"/><path class="k" d="M44 18 50 6l6 12z"/><path d="M43 44v130M57 44v130"/>', [50, 90, 1]],
    marker: ['<rect class="w" x="27" y="26" width="46" height="150" rx="10"/><path class="c" d="M27 70V36q0-10 10-10h26q10 0 10 10v34z"/><path d="M27 70h46"/>', [50, 108, 1]],
    nib: ['<path class="w" d="M50 6 82 62q2 30-16 40v74H34v-74Q16 92 18 62z"/><path d="M50 6v46"/><circle class="w" cx="50" cy="58" r="6"/>', [50, 128, .9]],
    cursor: ['<path class="w" d="M16 8v150l28-28 20 46 22-10-20-44h38z"/>', [36, 78, .95]],
    bucket: ['<path d="M22 64Q50 8 78 64" fill="none"/><path class="w" d="M20 64h60l-8 110H28z"/><ellipse class="w" cx="50" cy="64" rx="30" ry="9"/><ellipse class="c" cx="50" cy="64" rx="23" ry="5.5"/><path class="c" d="M72 66q8 20 3 30-5 9-8-1-2-14 5-29z"/>', [50, 112, 1]],
    dropper: ['<rect class="k" x="37" y="4" width="26" height="38" rx="13"/><rect class="w" x="29" y="40" width="42" height="13" rx="3"/><path class="w" d="M35 53h30l-5 121H40z"/><path class="c" d="M37 140h26l-2 34H39z"/>', [50, 92, .85]],
    palette: ['<path class="w" d="M50 22c36-2 50 30 42 60-6 20-22 12-26 24-4 14 14 26-2 46-14 16-56 6-58-40C2 66 20 24 50 22z"/><circle class="c" cx="30" cy="50" r="7"/><circle class="k" cx="52" cy="40" r="7"/><circle class="y" cx="74" cy="52" r="7"/><circle class="bg" cx="70" cy="122" r="8"/>', [40, 98, .95]],
    ruler: ['<rect class="y" x="28" y="10" width="44" height="166" rx="3"/><path d="M28 24h10M28 36h16M28 48h10M28 60h16M28 72h10M28 84h16M28 96h10M28 108h16M28 120h10M28 132h16M28 144h10M28 156h16"/>', [58, 64, .8]],
    sticky: ['<g transform="rotate(-5 50 120)"><path class="y" d="M10 74h80v70l-22 22H10z"/><path class="w" d="M68 166v-22h22z"/></g>', [48, 108, 1]],
    frame: ['<path d="M16 28v-14M10 34h14M84 28v-14M90 34H76"/><rect class="w" x="16" y="34" width="68" height="142"/><text x="16" y="26" class="lbl">#</text>', [50, 84, 1]],
    type: ['<rect class="k" x="10" y="30" width="80" height="146" rx="12"/><text x="50" y="76" class="aa">Aa</text>', [50, 112, 1, 1]],
    wand: ['<rect class="k" x="44" y="66" width="12" height="110"/><path class="w" d="M44 92h12M44 118h12" stroke-width="5"/><path class="y" d="m50 6 10 22 24 3-18 16 5 24-21-12-21 12 5-24-18-16 24-3z"/>', [50, 42, .72]],
    eraser: ['<rect class="c" x="18" y="56" width="64" height="120" rx="10"/><path class="w" d="M18 104h64v72H18z"/>', [50, 82, .95]],
    spray: ['<rect class="k" x="42" y="12" width="16" height="13" rx="2"/><rect class="c" x="33" y="24" width="34" height="28" rx="5"/><rect class="w" x="24" y="50" width="52" height="126" rx="8"/><path class="k" d="M24 112h52v24H24z"/><path class="dots" d="M64 14h.1M72 8h.1M74 20h.1M82 12h.1"/>', [50, 82, .95]],
    mouse: ['<path d="M50 32q0-20 22-26" fill="none"/><path class="w" d="M50 32c30 0 36 30 36 70v74H14v-74c0-40 6-70 36-70z"/><path d="M50 32v38M14 70h72"/>', [50, 106, 1]],
    brush: ['<path class="k" d="M32 62q-2-36 18-56 20 20 18 56z"/><rect class="g" x="32" y="58" width="36" height="24" rx="3"/><path class="c" d="M36 82h28l-4 94H40z"/>', [50, 120, .8]],
    mug: ['<path d="M36 58q-8-12 0-24t0-24M56 58q-8-12 0-24t0-24" fill="none"/><path d="M78 92q22 0 20 22-2 20-20 18" fill="none" stroke-width="7"/><rect class="w" x="14" y="70" width="66" height="106" rx="8"/>', [47, 112, 1]],
    wheel: ['<rect class="w" x="44" y="96" width="12" height="80"/><circle class="c" cx="50" cy="56" r="42"/><path class="y" d="M50 56V14a42 42 0 0 1 36 21z"/><path class="k" d="M50 56 86 35a42 42 0 0 1 0 42z"/><path class="p" d="M50 56 14 77a42 42 0 0 1 0-42z"/><circle class="w" cx="50" cy="56" r="22"/>', [50, 56, .8]],
    bulb: ['<path d="M50 4v10M14 22l8 7M86 22l-8 7M4 60h10M86 60h10" fill="none"/><circle class="y" cx="50" cy="62" r="36"/><rect class="w" x="34" y="94" width="32" height="30" rx="4"/><path d="M34 104h32M34 114h32"/><rect class="k" x="38" y="122" width="24" height="54"/>', [50, 62, .95]],
    phone: ['<rect class="k" x="16" y="12" width="68" height="164" rx="13"/><rect class="w" x="23" y="26" width="54" height="146" rx="5"/><path d="M33 112h34M33 124h24M33 136h30" stroke-width="5"/>', [50, 72, .95]],
    bezier: ['<path d="M18 38h64" fill="none"/><circle class="c" cx="18" cy="38" r="5"/><circle class="c" cx="82" cy="38" r="5"/><path class="w" d="M10 176C8 96 28 44 50 44s42 52 40 132z"/><rect class="w" x="45" y="39" width="10" height="10"/>', [50, 98, 1]],
    sketch: ['<rect class="w" x="12" y="40" width="76" height="136" rx="4"/><path class="c" d="M24 146q10-14 20-2t20-4" fill="none"/><circle class="w" cx="24" cy="40" r="4"/><circle class="w" cx="38" cy="40" r="4"/><circle class="w" cx="52" cy="40" r="4"/><circle class="w" cx="66" cy="40" r="4"/><circle class="w" cx="80" cy="40" r="4"/>', [50, 92, 1]],
    component: ['<path class="p" d="m50 6 14 14-14 14-14-14zM28 28l14 14-14 14-14-14zM72 28l14 14-14 14-14-14zM50 50l14 14-14 14-14-14z"/><path class="w" d="M16 176c0-60 14-82 34-82s34 22 34 82z"/>', [50, 126, .95]],
  };
  const makeFace = (rnd) => ([x, y, s, inv], o = {}) => {
    const e = 9 * s, r = 6.6 * s, pr = 3.1 * s, my = y + 13 * s;
    const g0 = rnd() < .18, b0 = rnd() < .35, m0 = (rnd() * 4) | 0;
    const glasses = o.glasses ?? g0, blush = o.blush ?? b0, m = o.mouth ?? m0;
    const mouth = [
      `<path class="m" d="M${x - 6 * s} ${my}q${6 * s} ${6 * s} ${12 * s} 0"/>`,
      `<path class="m" d="M${x - 5 * s} ${my + 1}h${10 * s}"/>`,
      `<path class="m" d="M${x - 7 * s} ${my - 1}q${3.5 * s} ${5 * s} ${7 * s} 0q${3.5 * s} ${5 * s} ${7 * s} 0"/>`,
      `<path class="m" d="M${x - 6 * s} ${my}q${6 * s} ${7 * s} ${12 * s} -${2 * s}"/>`,
    ][m];
    return `<g class="face${inv ? ' inv' : ''}">`
      + (blush ? `<ellipse class="bl" cx="${x - e - 5 * s}" cy="${y + 9 * s}" rx="${4 * s}" ry="${2.4 * s}"/><ellipse class="bl" cx="${x + e + 5 * s}" cy="${y + 9 * s}" rx="${4 * s}" ry="${2.4 * s}"/>` : '')
      + `<g class="eyes"><circle class="ew" cx="${x - e}" cy="${y}" r="${r}"/><circle class="ew" cx="${x + e}" cy="${y}" r="${r}"/>`
      + `<circle class="pu" cx="${x - e}" cy="${y}" r="${pr}"/><circle class="pu" cx="${x + e}" cy="${y}" r="${pr}"/></g>`
      + (glasses ? `<path class="gl" d="M${x - e - r - 2} ${y}h-3M${x + e + r + 2} ${y}h3M${x - e + r + 1} ${y}h${2 * e - 2 * r - 2}"/><circle class="gl" cx="${x - e}" cy="${y}" r="${r + 2.4}"/><circle class="gl" cx="${x + e}" cy="${y}" r="${r + 2.4}"/>` : '')
      + mouth + `<ellipse class="mo" cx="${x}" cy="${my + 1.5 * s}" rx="${3.6 * s}" ry="${4.6 * s}"/></g>`;
  };

  // little arms behind each body, hidden until the crowd raises its hands
  const arms = ([x, y, s]) => {
    const sy = y + 24 * s, dx = 16 * s;
    const side = (d) => {
      const sx = x + d * dx, ex = x + d * (dx + 34 * s), ey = y - 66 * s, mx = x + d * (dx + 40 * s), my = sy - 22 * s;
      const p = `M${sx.toFixed(1)} ${sy.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
      return `<g class="arm ${d < 0 ? 'al' : 'ar'}" style="transform-origin:${sx.toFixed(1)}px ${sy.toFixed(1)}px"><path class="ao" d="${p}"/><path class="ai" d="${p}"/>`
        + `<circle class="hd" cx="${ex.toFixed(1)}" cy="${(ey - 3 * s).toFixed(1)}" r="${(10 * s).toFixed(1)}"/></g>`;
    };
    return side(-1) + side(1);
  };

  return { T, makeFace, arms };
})();

} catch (e) { console.error('[site.js] crew.js', e); }
;
/* foot.js */
try {
/* End credits: the frame size tag, and the high five the crew answers.
   Each press makes the crowd cheer, throws hands up from the crowd and says something sillier. */
(() => {
  const foot = document.querySelector('.foot');
  const btn = foot && foot.querySelector('[data-five]');
  if (!btn) return;
  const html = document.documentElement;
  const calm = () => html.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const size = foot.querySelector('.fc-size');
  if (size) new ResizeObserver(() => { size.textContent = `${Math.round(foot.clientWidth)} × ${Math.round(foot.clientHeight)}`; }).observe(foot);

  const count = btn.querySelector('.fw-count'), label = btn.querySelector('.fw-label'), msg = foot.querySelector('.fw-msg');
  const crowd = foot.querySelector('.fc-crowd');
  const LINES = {
    1: 'The crew high-fived you back! ✋',
    2: 'Two! The Pencil is blushing.',
    3: 'Three high fives. You’re officially crew now.',
    5: 'The Ruler says that was perfectly aligned. 📏',
    7: 'Coffee Mug: “I need a refill after that.” ☕',
    10: 'Ten! Okay, now you’re just showing off. 😄',
    15: 'The Eraser is trying to undo your enthusiasm. It can’t.',
    20: '🏆 Achievement unlocked: professional high-fiver.',
    30: 'Seriously, let’s just work together. → Let’s talk',
  };
  let n = 0;
  btn.addEventListener('click', () => {
    n++;
    count.hidden = false; count.textContent = '×' + n;
    if (n === 1) label.textContent = 'Again!';
    const line = LINES[n] || (n > 30 ? `×${n}. The crew has lost count, and so have you.` : null);
    if (line) { msg.textContent = line; msg.classList.remove('pop'); void msg.offsetWidth; msg.classList.add('pop'); }
    btn.classList.remove('slap'); void btn.offsetWidth; btn.classList.add('slap');
    dispatchEvent(new Event('fc:cheer'));
    if (!crowd) return;
    crowd.classList.add('raise');
    clearTimeout(crowd._r); crowd._r = setTimeout(() => crowd.classList.remove('raise'), Math.min(4000, 1700 + n * 120));
  });
})();

/* The crew: a packed crowd of design tools with faces along the very bottom of the footer.
   Their eyes follow the pointer, they blink, hop when hovered, gasp when the name is shuffled
   and cheer in a wave when Heramb tidies it back. All drawn here as line art. */
(() => {
  const box = document.querySelector('.fc-crowd');
  if (!box) return;
  const html = document.documentElement;
  const calm = () => html.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const { T, makeFace, arms } = window.HPCrew;
  const KEYS = Object.keys(T);
  // a seeded random so the crowd stands in the same order on every visit
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const face = makeFace(rnd);

  // portraits for the end credits, drawn from the same crew
  const EXTRA = {
    heramb: ['<g transform="translate(14 4) scale(.68)"><path class="c" d="M18 14v130l26-26 18 42 20-9-18-41h36z"/></g><rect class="c" x="32" y="100" width="62" height="20" rx="6"/><text x="63" y="115" class="nm">Heramb</text>', [38, 57, .7]],
    you: ['<g transform="translate(14 4) scale(.68)"><path class="bl2" d="M18 14v130l26-26 18 42 20-9-18-41h36z"/></g><rect class="bl2" x="40" y="100" width="44" height="20" rx="6"/><text x="62" y="115" class="nm">You</text>', [38, 57, .7]],
    pin: ['<path class="c" d="M50 170C24 120 14 98 14 70a36 36 0 0 1 72 0c0 28-10 50-36 100z"/><circle class="w" cx="50" cy="70" r="24"/>', [50, 68, .85]],
  };
  const roll = document.querySelector('.fw-roll');
  if (roll) {
    roll.querySelectorAll('li[data-tool]').forEach((li) => {
      const d = T[li.dataset.tool] || EXTRA[li.dataset.tool];
      if (!d) return;
      const por = document.createElement('span'); por.className = 'por';
      const vb = T[li.dataset.tool] ? '-6 -4 112 180' : '0 0 100 125';
      por.innerHTML = `<svg viewBox="${vb}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${d[0]}${face(d[1])}</svg>`;
      li.prepend(por);
    });
  }

  // the cinema: a countdown leader, then the credits roll up the screen
  const cin = document.querySelector('.fw-cinema');
  if (cin && roll) {
    const screen = cin.querySelector('.fw-screen'), crawl = cin.querySelector('.fw-crawl');
    const leader = cin.querySelector('.fw-leader'), num = leader.querySelector('span'), ring = leader.querySelector('i');
    const card = (li, n) => {
      const por = li.querySelector('.por'), no = li.querySelector('.fw-no');
      const txt = [...li.querySelectorAll('small, b')].map((e) => e.outerHTML).join('');
      const fin = li.classList.contains('fw-fin');
      return `<div class="fw-card${fin ? ' fin' : ''}" data-tool="${li.dataset.tool || ''}" data-n="${n % 4}">${no ? no.outerHTML : ''}${por ? por.outerHTML : ''}<div class="fw-txt">${txt}</div></div>`;
    };
    const once = [...roll.children].map(card).join('');
    crawl.innerHTML = `<div class="fw-set">${once}</div><div class="fw-set">${once}</div>`;
    let started = false;
    async function countdown() {
      leader.classList.add('on');
      for (const n of [3, 2, 1]) {
        num.textContent = n;
        await new Promise((res) => {
          const t0 = performance.now();
          const f = (t) => { const k = Math.min(1, (t - t0) / 800); ring.style.setProperty('--sw', k * 360 + 'deg'); k < 1 ? requestAnimationFrame(f) : res(); };
          requestAnimationFrame(f);
        });
      }
      leader.classList.remove('on');
    }
    async function start() {
      if (started) return;
      started = true;
      if (!calm()) { screen.classList.add('lit'); await countdown(); }
      // a steady ~90px a second, so the whole roll takes about 20 seconds whatever its length
      const set = crawl.querySelector('.fw-set');
      if (set) crawl.style.setProperty('--dur', Math.max(12, set.offsetHeight / 90).toFixed(1) + 's');
      crawl.classList.add('run');
    }
    new IntersectionObserver(([en]) => { if (en.isIntersecting) start(); }, { threshold: 0.4 }).observe(screen);
    addEventListener('hp:calm', () => { if (calm()) { screen.classList.remove('lit'); leader.classList.remove('on'); crawl.classList.add('run'); } });
  }

  let crew = [];
  function build() {
    seed = 7;
    box.querySelectorAll('.cr').forEach((n) => n.remove());
    const W = box.clientWidth, phone = W < 700, unit = phone ? .78 : 1.12;
    const rows = [{ s: .78, b: phone ? 46 : 74, cls: 'r0' }, { s: .92, b: phone ? 18 : 30, cls: 'r1' }, { s: 1.06, b: phone ? -26 : -40, cls: 'r2' }];
    let last = '';
    const frag = document.createDocumentFragment();
    rows.forEach((row, ri) => {
      const w = 100 * row.s * unit, step = w * .66;
      for (let x = -w * .3 + (ri % 2) * step * .5; x < W + w * .1; x += step * (.85 + rnd() * .3)) {
        let k; do { k = KEYS[(rnd() * KEYS.length) | 0]; } while (k === last);
        last = k;
        const [body, f] = T[k];
        const el = document.createElement('div');
        el.className = 'cr ' + row.cls;
        el.style.cssText = `left:${x.toFixed(1)}px;bottom:${(row.b + (rnd() - .5) * 14 * unit).toFixed(1)}px;width:${w.toFixed(1)}px;--tilt:${((rnd() - .5) * 8).toFixed(1)}deg`;
        el.style.setProperty('--ad', (x / W * 0.35).toFixed(3) + 's');
        el.innerHTML = `<svg viewBox="0 0 100 180">${arms(f)}${body}${face(f)}</svg>`;
        frag.append(el);
      }
    });
    box.prepend(frag);
    crew = [...box.querySelectorAll('.cr')].map((el) => ({ el, pu: [...el.querySelectorAll('.pu')], eyes: el.querySelector('.eyes') }));
  }

  // eyes follow the pointer
  let px = innerWidth / 2, py = innerHeight * .4, raf = 0, seen = false;
  function look() {
    raf = 0;
    if (!seen) return;
    crew.forEach((c) => {
      const r = c.eyes.getBoundingClientRect();
      const dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 120) * 3.2;
      const t = `translate(${(dx / d * k).toFixed(2)}px, ${(dy / d * k).toFixed(2)}px)`;
      c.pu.forEach((p) => { p.style.transform = t; });
    });
  }
  const queue = () => { if (!raf) raf = requestAnimationFrame(look); };
  addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; queue(); }, { passive: true });
  addEventListener('scroll', queue, { passive: true });
  new IntersectionObserver(([en]) => { seen = en.isIntersecting; if (seen) { queue(); wave(); } }).observe(box);

  // blinking, now and then
  setInterval(() => {
    if (!seen || calm() || !crew.length) return;
    const c = crew[(Math.random() * crew.length) | 0].el;
    c.classList.add('blink'); setTimeout(() => c.classList.remove('blink'), 160);
  }, 260);

  // hop on hover or tap
  const hop = (el, delay = 0) => {
    if (calm()) return;
    setTimeout(() => { el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); }, delay);
  };
  box.addEventListener('pointerover', (e) => { const c = e.target.closest('.cr'); if (c) hop(c); });
  box.addEventListener('animationend', (e) => { if (e.animationName === 'crHop') e.target.classList.remove('hop'); });

  // a cheering wave from left to right
  let waved = 0;
  function wave(force) {
    if (calm() || (!force && performance.now() - waved < 15000)) return;
    waved = performance.now();
    crew.forEach((c) => hop(c.el, parseFloat(c.el.style.left) * 0.9 + Math.random() * 60));
  }
  addEventListener('fc:cheer', () => { box.classList.remove('gasp'); wave(true); });
  addEventListener('fc:gasp', () => { box.classList.add('gasp'); clearTimeout(box._g); box._g = setTimeout(() => box.classList.remove('gasp'), 2200); });

  let rz, lw = 0;
  new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(() => { if (box.clientWidth !== lw) { lw = box.clientWidth; build(); queue(); } }, 120); }).observe(box);
})();

} catch (e) { console.error('[site.js] foot.js', e); }
;
/* buttons.js */
try {
/* Buttons: wraps each label so it can roll, and tracks where the cursor enters
   so the colour floods in from that point. */
(() => {
  const btns = [...document.querySelectorAll('.btn')];
  btns.forEach((b, i) => {
    const host = b.querySelector(':scope > .tx') || b;
    if (host.querySelector('.bt-in')) return;
    const mask = document.createElement('span'); mask.className = 'bt-mask';
    const inner = document.createElement('span'); inner.className = 'bt-in';
    while (host.firstChild) inner.appendChild(host.firstChild);
    const copy = inner.cloneNode(true); copy.className = 'bt-copy'; copy.setAttribute('aria-hidden', 'true');
    copy.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    inner.append(copy);
    mask.append(inner); host.append(mask);
    const at = (e) => {
      const r = b.getBoundingClientRect();
      b.style.setProperty('--bx', e.clientX - r.left + 'px');
      b.style.setProperty('--by', e.clientY - r.top + 'px');
    };
    b.addEventListener('pointerenter', at);
    b.addEventListener('pointerleave', at);
    b.addEventListener('click', () => { b.classList.remove('bt-hit'); void b.offsetWidth; b.classList.add('bt-hit'); });
    b.addEventListener('animationend', (e) => { if (e.animationName === 'btHit') b.classList.remove('bt-hit'); });

  });

  // Prototype noodles: hover a button and, like Figma's prototype mode, a blue connection
  // grows out of it to the frame it opens. Clicking sends a dot down the noodle first.
  const NS = 'http://www.w3.org/2000/svg';
  const layer = document.createElement('div');
  layer.className = 'proto'; layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = `<svg><path class="pr-line"/><circle class="pr-dot" r="5"/></svg><i class="pr-node"></i><span class="pr-chip"><b></b><small></small></span><span class="pr-gap"><b></b></span>`;
  document.body.append(layer);
  const svg = layer.querySelector('svg'), line = layer.querySelector('.pr-line'), dot = layer.querySelector('.pr-dot');
  const node = layer.querySelector('.pr-node'), chip = layer.querySelector('.pr-chip'), gap = layer.querySelector('.pr-gap');
  const calm = () => document.documentElement.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;

  // where a button goes, in Figma's words
  function dest(b) {
    const href = b.getAttribute('href') || '';
    if (href.startsWith('#')) {
      const t = document.querySelector(href);
      const name = t ? (t.dataset.frame || t.closest('[data-frame]')?.dataset.frame || href.slice(1)) : href.slice(1);
      return [`# ${name === 'Selected work' ? 'Selected work' : name}`, 'On click · Navigate to · Smart animate'];
    }
    const page = href.match(/^([\w-]+)\.html/);
    if (page && page[1] !== 'index') return [page[1] === 'paws' ? '# PAWS case study' : page[1] === 'elderly' ? '# Elderly Watch case study' : page[1] === 'moodboard' ? '# Moodboard' : page[1] === 'resume' ? '# Resume · PDF' : `# ${page[1]}`, 'On click · Navigate to · Smart animate'];
    if (/drive\.google/.test(href)) return ['CV · Google Drive ↗', 'On click · Open link'];
    if (/behance/.test(href)) return ['Behance ↗', 'On click · Open link'];
    if (/linkedin/.test(href)) return ['LinkedIn ↗', 'On click · Open link'];
    if (/^mailto:/.test(href)) return ['Email ✉', 'On click · Open link'];
    if (href) return [href.replace(/^https?:\/\/(www\.)?/, '').split('/')[0] + ' ↗', 'On click · Open link'];
    return [b.textContent.trim().split('\n')[0].slice(0, 22), 'On click · Run interaction'];
  }
  let cur = null, hideT = 0, len = 0;
  function show(b, demo) {
    if (calm() || b.closest('.bar') || b.closest('.build:not(.s2)')) return;
    clearTimeout(hideT);
    cur = b;
    const r = b.getBoundingClientRect();
    const [t1, t2] = dest(b);
    chip.firstChild.textContent = t1; chip.lastChild.textContent = t2;
    chip.style.left = '-999px'; layer.classList.add('measure');
    const cw = chip.offsetWidth, ch = chip.offsetHeight;
    layer.classList.remove('measure');
    // the noodle leaves from the bottom middle and curves down to the frame chip
    const below = r.bottom + 34 + ch < innerHeight - 8;
    const x0 = r.left + r.width / 2;
    let y0, cx, cy, side = 1, d;
    const left = b.dataset.noodle === 'left';   // e.g. About's button: Dev Mode's spec card sits to its right
    const row = [...b.parentElement.children].map((n) => n.getBoundingClientRect()).filter((q) => q.width && Math.abs(q.top - r.top) < r.height);
    const rowRight = Math.max(r.right, ...row.map((q) => q.right));
    if (below) {
      y0 = r.bottom + 6; cx = x0 + 46; cy = r.bottom + 34 + ch / 2;
      if (cx + cw > innerWidth - 12 || (left && x0 - 46 - cw >= 12)) { cx = x0 - 46 - cw; side = -1; }
      if (cx < 12) { cx = Math.max(12, Math.min(x0 + 20, innerWidth - 12 - cw)); side = 1; }   // narrow screens: keep it on screen
      const ex = side > 0 ? cx : cx + cw;
      d = `M${x0} ${y0} C${x0} ${y0 + 26}, ${ex - 34 * side} ${cy}, ${ex - 6 * side} ${cy}`;
    } else if (!left && rowRight + 44 + cw < innerWidth - 12 && r.bottom + 26 < innerHeight) {
      // no room below: run under the row of buttons and come up beside it, like a routed noodle
      y0 = r.bottom + 6; cx = rowRight + 44; cy = r.top + r.height / 2;
      const yl = Math.min(r.bottom + 20, innerHeight - 6);
      d = `M${x0} ${y0} C${x0} ${yl}, ${x0} ${yl}, ${x0 + 24} ${yl} L${cx - 54} ${yl} C${cx - 22} ${yl}, ${cx - 26} ${cy}, ${cx - 6} ${cy}`;
    } else {
      y0 = r.top - 6; cx = x0 + 46; cy = r.top - 34 - ch / 2;
      if (cx + cw > innerWidth - 12 || (left && x0 - 46 - cw >= 12)) { cx = x0 - 46 - cw; side = -1; }
      if (cx < 12) { cx = Math.max(12, Math.min(x0 + 20, innerWidth - 12 - cw)); side = 1; }   // narrow screens: keep it on screen
      const ex = side > 0 ? cx : cx + cw;
      d = `M${x0} ${y0} C${x0} ${y0 - 26}, ${ex - 34 * side} ${cy}, ${ex - 6 * side} ${cy}`;
    }
    line.setAttribute('d', d);
    // a button with a neighbour: Figma's red spacing measurement across the gap between them
    const sib = [...b.parentElement.children].filter((n) => n !== b && n.matches('.btn')).map((n) => n.getBoundingClientRect())
      .filter((q) => q.width && Math.abs(q.top + q.height / 2 - (r.top + r.height / 2)) < r.height / 2)
      .sort((a, c) => Math.min(Math.abs(a.left - r.right), Math.abs(r.left - a.right)) - Math.min(Math.abs(c.left - r.right), Math.abs(r.left - c.right)))[0];
    if (sib) {
      const l = sib.left >= r.right ? r.right : sib.right, w = sib.left >= r.right ? sib.left - r.right : r.left - sib.right;
      gap.style.cssText = `left:${l}px;top:${r.top + r.height / 2}px;width:${Math.max(0, w)}px`;
      gap.firstChild.textContent = Math.round(w);
      gap.hidden = w < 4;
    } else gap.hidden = true;
    node.style.cssText = `left:${x0}px;top:${y0}px`;
    chip.style.left = cx + 'px'; chip.style.top = cy - ch / 2 + 'px';
    chip.dataset.side = side > 0 ? 'r' : 'l';
    len = line.getTotalLength();
    line.style.setProperty('--len', len);
    layer.classList.remove('on', 'drawn'); void layer.offsetWidth; layer.classList.add('on');
    clearTimeout(show.t); show.t = setTimeout(() => layer.classList.add('drawn'), 450);
    layer.classList.toggle('demo', !!demo);
  }
  function hide(now) {
    clearTimeout(hideT);
    hideT = setTimeout(() => { layer.classList.remove('on', 'go', 'demo', 'drawn'); cur = null; }, now ? 0 : 80);
  }
  // click: a dot travels the noodle to the chip, then the page goes there
  function fire(b, e) {
    if (calm()) return;
    if (cur !== b) show(b);                       // a tap on a phone: draw the noodle, then send the dot
    if (cur !== b || !layer.classList.contains('on')) return;
    const href = b.getAttribute('href') || '';
    const fresh = !layer.classList.contains('drawn'), t0 = performance.now() + (fresh ? 380 : 0), D = 340;
    layer.classList.add('go');
    const run = (t) => {
      if (t < t0) return requestAnimationFrame(run);
      const k = Math.min(1, (t - t0) / D), p = line.getPointAtLength(len * (1 - Math.pow(1 - k, 3)));
      dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y);
      if (k < 1) requestAnimationFrame(run); else { chip.classList.add('hit'); setTimeout(() => chip.classList.remove('hit'), 400); }
    };
    requestAnimationFrame(run);
    // in-page links wait for the dot to land; links that open a new tab go straight away
    if (href.startsWith('#') && !e.metaKey && !e.ctrlKey) {
      e.preventDefault(); e.stopImmediatePropagation();
      setTimeout(() => { const t = document.querySelector(href); if (t) t.scrollIntoView({ behavior: 'smooth' }); history.replaceState(null, '', href); hide(true); }, D + 60 + (fresh ? 380 : 0));
    }
  }
  btns.forEach((b) => {
    if (b.closest('.bar') || b.closest('.letter')) return;   // the hero letter's buttons stay plain
    b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(b); });
    b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hide(); });
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) show(b); });
    b.addEventListener('blur', () => hide());
    b.addEventListener('click', (e) => fire(b, e), true);
  });
  addEventListener('scroll', () => { if (cur && !layer.classList.contains('go')) hide(true); }, { passive: true });

  // a demo on the hero's main button, so phones and first-time visitors see the idea once in a while
  const heroBtn = document.querySelector('#home .btn:not(.letter .btn)');
  let lastHover = 0;
  document.addEventListener('pointerover', (e) => { if (e.target.closest && e.target.closest('.btn')) lastHover = performance.now(); });
  if (heroBtn) setInterval(() => {
    const r = heroBtn.getBoundingClientRect();
    if (cur || calm() || document.hidden || r.bottom < 60 || r.top > innerHeight - 30 || performance.now() - lastHover < 8000) return;
    if (!heroBtn.closest('#home.s4')) return;
    show(heroBtn, true);
    setTimeout(() => { if (layer.classList.contains('demo')) hide(true); }, 2600);
  }, 9000);
})();

/* Sketch to final: every button rests on its own hand-drawn wireframe, a wobbly pencil outline
   peeking out a few pixels behind it. Hover and the sketch snaps into place under the finished
   button, while Figma's selection frame shows the layer's size. The LinkedIn button also peeks
   out a little profile card. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const list = [...document.querySelectorAll('.btn')].filter((b) => !b.closest('.bar, .letter, .proto'));
  let uid = 0;
  // a pencil line around a pill: points along the outline, each nudged a little, drawn twice like a real sketch
  function pill(w, h, r, jit, seed) {
    let s = seed;
    const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280 - .5; };
    const pts = [], straight = Math.max(0, w - 2 * r), per = 2 * straight + 2 * Math.PI * r, n = Math.max(14, Math.round(per / 16));
    for (let k = 0; k <= n + 2; k++) {                     // a couple of extra points: the line overshoots where it started
      let d = (k / n) * per % per, x, y;
      if (d < straight) { x = r + d; y = 0; }
      else if ((d -= straight) < Math.PI * r) { const a = -Math.PI / 2 + d / r; x = w - r + r * Math.cos(a); y = r + r * Math.sin(a); }
      else if ((d -= Math.PI * r) < straight) { x = w - r - d; y = h; }
      else { d -= straight; const a = Math.PI / 2 + d / r; x = r + r * Math.cos(a); y = r + r * Math.sin(a); }
      pts.push([x + rnd() * jit, y + rnd() * jit]);
    }
    // a smooth pencil stroke: curve through the midpoints, so the wobble reads as a hand, not a tear
    const f = (v) => v.toFixed(1);
    let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
    for (let k = 1; k < pts.length - 1; k++) { const m = [(pts[k][0] + pts[k + 1][0]) / 2, (pts[k][1] + pts[k + 1][1]) / 2]; d += `Q${f(pts[k][0])} ${f(pts[k][1])} ${f(m[0])} ${f(m[1])}`; }
    return d;
  }
  list.forEach((b) => {
    const id = 'bsk' + uid++;
    const sk = document.createElementNS(NS, 'svg');
    sk.setAttribute('class', 'bt-sk'); sk.setAttribute('aria-hidden', 'true');
    const tag = document.createElement('span');
    tag.className = 'bt-dim'; tag.setAttribute('aria-hidden', 'true');
    b.append(sk, tag);
    const draw = () => {
      const w = b.offsetWidth, h = b.offsetHeight;
      if (!w || !h) return;
      const r = Math.min(parseFloat(getComputedStyle(b).borderTopLeftRadius) || 0, h / 2);
      const seed = (w * 7 + h * 13 + uid) % 233280;
      const P = 8;                                       // room for the wobble outside the box
      sk.setAttribute('viewBox', `${-P} ${-P} ${w + 2 * P} ${h + 2 * P}`);
      sk.style.cssText = `width:${w + 2 * P}px;height:${h + 2 * P}px;left:${-P}px;top:${-P}px`;
      // only the part of the sketch outside the button shows, as if the button sits on the paper
      sk.innerHTML = `<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="${-P - 20}" y="${-P - 20}" width="${w + 2 * P + 40}" height="${h + 2 * P + 40}"><rect x="${-P - 20}" y="${-P - 20}" width="${w + 2 * P + 40}" height="${h + 2 * P + 40}" fill="#fff"/><rect class="bt-hole" width="${w}" height="${h}" rx="${r}" fill="#000"/></mask></defs>`
        + `<g mask="url(#${id})"><g class="bt-pen"><path d="${pill(w, h, r, 1.6, seed)}"/><path d="${pill(w, h, r, 2.4, seed + 99)}"/></g></g>`;
      tag.innerHTML = `<i>❖</i> Button · ${Math.round(w)} × ${Math.round(h)}`;
    };
    draw();
    if ('ResizeObserver' in window) new ResizeObserver(draw).observe(b);
    else addEventListener('resize', draw);
    if (document.fonts) document.fonts.ready.then(draw);
  });

})();

} catch (e) { console.error('[site.js] buttons.js', e); }
;
/* clock.js */
try {
/* Heramb's clock: what time it is in Markham and what he is probably doing, read against the
   visitor's own day. Little H uses it to sleep, drink coffee or work. Nothing leaves the
   browser: the visitor's time zone is only read from their own clock. The status is a guess
   from the clock, so the words say "probably". */
(() => {
  const TZ = 'America/Toronto';
  const WORK = [9 * 60, 17 * 60], SLEEP = [23 * 60, 8 * 60];
  const STATUS = {
    sleep: ['🌙', 'I’m probably asleep.'],
    coffee: ['☕', 'I’m probably on my first coffee.'],
    work: ['💻', 'I’m probably at my desk.'],
    weekend: ['🌤️', 'It’s the weekend here.'],
    eve: ['🌆', 'I’m probably done for the day.'],
  };
  const mod = (n) => ((n % 1440) + 1440) % 1440;
  const fmt = (min) => {
    min = mod(Math.round(min));
    const h = Math.floor(min / 60), m = min % 60, ap = h < 12 ? 'am' : 'pm', hh = h % 12 || 12;
    return m ? `${hh}:${String(m).padStart(2, '0')} ${ap}` : `${hh} ${ap}`;
  };

  function read() {
    const d = new Date();
    let p = {};
    try {
      p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', minute: 'numeric', hourCycle: 'h23', weekday: 'short' })
        .formatToParts(d).map((x) => [x.type, x.value]));
    } catch (e) { return null; }
    const mMin = (+p.hour % 24) * 60 + +p.minute, lMin = d.getHours() * 60 + d.getMinutes();
    let diff = lMin - mMin;
    if (diff > 720) diff -= 1440;
    if (diff < -720) diff += 1440;
    const weekend = p.weekday === 'Sat' || p.weekday === 'Sun';
    const st = (mMin >= SLEEP[0] || mMin < SLEEP[1]) ? 'sleep' : mMin < WORK[0] ? 'coffee' : mMin < WORK[1] ? (weekend ? 'weekend' : 'work') : 'eve';
    // how the two workdays line up, in the visitor's time
    let overlap = 0, oa = 0;
    for (const shift of [-1440, 0, 1440]) {
      const a = Math.max(WORK[0], WORK[0] + diff + shift), b = Math.min(WORK[1], WORK[1] + diff + shift);
      if (b - a > overlap) { overlap = b - a; oa = a; }
    }
    let line;
    if (diff === 0) line = st === 'work' || st === 'coffee' ? 'We’re in the same time zone.' : `Same time zone as you. I usually reply after ${fmt(WORK[0])}.`;
    else if (st === 'sleep' || st === 'eve' || st === 'weekend') line = `I usually reply after ${fmt(WORK[0] + diff)} your time.`;
    else if (overlap >= 60) line = `Our workdays overlap ${fmt(oa)} – ${fmt(oa + overlap)} your time.`;
    else line = `My workday is ${fmt(WORK[0] + diff)} – ${fmt(WORK[1] + diff)} your time.`;
    return { st, diff, lMin, mMin, emoji: STATUS[st][0], say: STATUS[st][1], time: fmt(mMin), local: fmt(lMin), line, replyAt: fmt(WORK[0] + diff) };
  }
  window.HPtime = read;
})();

} catch (e) { console.error('[site.js] clock.js', e); }
;
/* mini.js */
try {
/* Little H: a tiny me who directs visitors down the page. Each section has a ledge on the
   right edge. Scroll down and he falls to the next one; scroll up and a propeller cap carries
   him back. When his ledge has gone and the next isn't in view yet, he waits at the bottom
   looking down. Desktop only, and calm mode or reduced motion leave him out. */
(() => {
  const html = document.documentElement;
  // other pages (like a case study) set window.MINI_PAGE = { sel, lines, about } to reuse him
  const CFG = window.MINI_PAGE || null;
  const hero = document.getElementById('home');
  if (!hero && !CFG) return;
  const ok = () => innerWidth >= 1100 && !html.classList.contains('calm') && !matchMedia('(prefers-reduced-motion: reduce)').matches;

  // the visitor's first name, if they tell him: kept only in their own browser, never sent anywhere
  const store = { get: (k, w = localStorage) => { try { return w.getItem(k) || ''; } catch (e) { return ''; } },
    set: (k, v, w = localStorage) => { try { v ? w.setItem(k, v) : w.removeItem(k); } catch (e) {} } };
  const esc = (t) => t.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
  const clean = (t) => { const f = (t || '').trim().split(/\s+/)[0].replace(/[<>&"'`]/g, '').slice(0, 16); return f ? f[0].toUpperCase() + f.slice(1) : ''; };
  let guest = clean(store.get('hp-guest'));
  const returning = !!guest;
  const nm = () => (guest ? `, ${esc(guest)}` : '');
  const LINES = {
    home: () => { const t = window.HPtime && window.HPtime(); return t && t.st === 'sleep' ? '' : t && t.st === 'coffee' ? 'Coffee first ☕ then <b>scroll</b> ↓' : 'Action! <b>Scroll</b> ↓'; }, about: () => 'Psst… try <b>Dev Mode</b> 📏', skills: () => { const kb = matchMedia('(hover: hover) and (pointer: fine)').matches; if (kb) setTimeout(() => dispatchEvent(new CustomEvent('hp:fx', { detail: { key: 'a' } })), 500); return kb ? 'Psst… press <b>A</b> ⌨️' : 'Psst… <b>tap</b> a card 👆'; }, process: () => 'How it’s <b>made</b>',
    portfolio: () => `The <b>good</b> stuff${nm()}`, experience: () => 'The <b>backstory</b>', learning: () => 'Still <b>learning</b>', awards: () => '<b>Applause</b>, please',
    contact: () => `Your <b>line</b>${nm()}!`, foot: () => `That’s a <b>wrap</b>${nm()}!`,
  };
  if (CFG) { Object.keys(LINES).forEach((k) => delete LINES[k]); Object.entries(CFG.lines || {}).forEach(([k, v]) => { LINES[k] = () => v.replace('{name}', nm()); }); }
  const SKIN = '#ebbd9b', HAIR = '#2b1d17', INK = '#1a1a1a', ACC = '#ff8a65';
  // his outfit: the designer's hoodie everywhere, plus a costume for each case study (MINI_PAGE.outfit)
  const FIT = (CFG && CFG.outfit) || 'studio';
  const knit = FIT === 'elderly';                       // Elderly Watch: a warm cardigan instead of the hoodie
  const site = FIT === 'cyber';                         // Cyberstruct: a plum site jacket instead of the hoodie
  const HOOD = knit ? '#c08a5b' : site ? '#731148' : '#5b5b58', CUFF = knit ? '#9c6a42' : site ? '#4a0a2e' : ACC;
  const pen = `<g class="k-pen"><circle cx="36.5" cy="62" r="3.3" fill="${ACC}" stroke="${INK}" stroke-width=".9"/><path d="M36.5 59.5l1.7 2.7-1.7 2.1-1.7-2.1z" fill="#fff"/></g>`;
  const top = site
    ? `<path d="M23.4 47.4L30 53l6.6-5.6" fill="none" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/><path d="M30 53v21.6" stroke="#d9d9d4" stroke-width="1.3"/><path d="M16.4 65.6h27.2" stroke="#e8eef2" stroke-width="1.6" opacity=".85"/>`
    : knit
    ? `<path d="M25.6 47.2L30 61l4.4-13.8C33 46.6 27 46.6 25.6 47.2Z" fill="#f4efe6" stroke="${INK}" stroke-width="1.2"/><path d="M30 61v13.6" stroke="${INK}" stroke-width="1.2"/><g fill="#f4efe6" stroke="${INK}" stroke-width=".8"><circle cx="31.9" cy="64.6" r="1.1"/><circle cx="31.9" cy="69.4" r="1.1"/></g><path d="M19 64h6M35 64h6M17.4 71.6h25.2" stroke="#9c6a42" stroke-width="1.3" stroke-linecap="round"/>`
    : `<path d="M21 48c3 5 15 5 18 0" fill="none" stroke="${INK}" stroke-width="1.4"/><path d="M27 52v6M33 52v6" stroke="${ACC}" stroke-width="1.4" stroke-linecap="round"/><circle cx="27" cy="58.6" r=".9" fill="${ACC}"/><circle cx="33" cy="58.6" r=".9" fill="${ACC}"/><path d="M21.5 67h17" stroke="${INK}" stroke-width=".9" opacity=".45" stroke-linecap="round"/>${pen}`;
  const COSTUME = {
    // Cyberstruct: the project manager, with the schedule on a tablet and a walkie-talkie on his hip
    cyber: `<path d="M22.6 48.6L27.4 60.4M37.4 48.6L32.6 60.4" stroke="#ffd23f" stroke-width="1.5" stroke-linecap="round"/><g class="k-escort"><rect x="25.2" y="59.6" width="9.6" height="11" rx="1.4" fill="#fff" stroke="${INK}" stroke-width="1"/><rect x="25.7" y="60.1" width="8.6" height="3" rx=".6" fill="#ffd23f"/><path d="M27 65.6h6M27 67.8h4" stroke="#731148" stroke-width="1.1" stroke-linecap="round"/></g>`,
    elderly: `<g class="k-clip2" transform="translate(15.6 61) rotate(-12)"><rect x="-5" y="-6.8" width="10" height="13.4" rx="1.4" fill="#b07a4a" stroke="${INK}" stroke-width="1.1"/><rect x="-3.7" y="-4.6" width="7.4" height="10" rx=".6" fill="#fff"/><rect x="-2.4" y="-7.6" width="4.8" height="2.4" rx=".8" fill="#c3c8cf" stroke="${INK}" stroke-width=".8"/><path d="M-3.2 .6h1.6l.9-2.4 1.4 4.4 1-3 .7 1h1.4" fill="none" stroke="#e0262c" stroke-width=".85" stroke-linejoin="round" stroke-linecap="round"/><path d="M-2.6 3.6h5.2" stroke="#c3c8cf" stroke-width=".7"/></g>`,
    // PAWS: a paw-print bandana, and a dog treat poking out of his pocket
    paws: `<g class="k-max"><g class="k-ear"><path d="M19.6 60.6C18.2 61.4 17.6 64.4 18.6 66.2C19.8 65.6 20.6 63.4 21 61.6Z" fill="#6d6a66" stroke="${INK}" stroke-width=".9" stroke-linejoin="round"/></g><g class="k-ear r"><path d="M28.4 60.6C29.8 61.4 30.4 64.4 29.4 66.2C28.2 65.6 27.4 63.4 27 61.6Z" fill="#6d6a66" stroke="${INK}" stroke-width=".9" stroke-linejoin="round"/></g><ellipse cx="24" cy="64" rx="4.6" ry="4.2" fill="#a07358" stroke="${INK}" stroke-width="1"/><g fill="${INK}"><circle cx="22.3" cy="63.2" r=".75"/><circle cx="25.7" cy="63.2" r=".75"/><ellipse cx="24" cy="65" rx="1.1" ry=".8"/></g><circle cx="21.4" cy="64.8" r=".7" fill="#d16a6c"/><circle cx="26.6" cy="64.8" r=".7" fill="#d16a6c"/><path d="M19.4 67.4h9.2" stroke="#e0262c" stroke-width="1.6"/></g><path d="M18 66.6h12l-1 6.4H19Z" fill="#5b5b58" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>
      <path d="M17.6 47.8Q30 53.6 42.4 47.8L30.6 59.6Q30 60.2 29.4 59.6Z" fill="#e0262c" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/><g fill="#fff"><circle cx="24.6" cy="52.4" r="1"/><circle cx="30" cy="55.6" r="1.1"/><circle cx="35.4" cy="52.4" r="1"/><circle cx="28.6" cy="53.2" r=".5"/><circle cx="31.4" cy="53.2" r=".5"/></g>`,
    // HiveBuilds: on site, so a hi-vis vest (and a hard hat, below)
    hive: `<g class="k-vest" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"><path d="M16.6 52.4C17 49.4 20.6 47.6 25 47.4L25.6 74.6H18C16.4 74.6 15.4 73.6 15.6 72Z" fill="#d7f23c"/><path d="M43.4 52.4C43 49.4 39.4 47.6 35 47.4L34.4 74.6H42C43.6 74.6 44.6 73.6 44.4 72Z" fill="#d7f23c"/></g><path d="M16.2 62.6h9.2M34.6 62.6h9.2M15.9 68.6h9.6M34.5 68.6h9.6" stroke="#eef2f4" stroke-width="2.2"/><path d="M16.2 62.6h9.2M34.6 62.6h9.2M15.9 68.6h9.6M34.5 68.6h9.6" stroke="#9aa6ad" stroke-width=".5" stroke-dasharray="1 1.2"/><g class="k-plan"><path d="M3.6 63.6L25 57.2" stroke="${INK}" stroke-width="7.4" stroke-linecap="round"/><path d="M3.6 63.6L25 57.2" stroke="#3b7fd0" stroke-width="5.2" stroke-linecap="round"/><path d="M8 60.6l1.4 4.6M13 59.1l1.4 4.6M18 57.6l1.4 4.6M5.6 62.4l17.6-5.3" stroke="#cfe3ff" stroke-width=".55" opacity=".9"/><ellipse cx="3.4" cy="63.7" rx="2.2" ry="3.3" transform="rotate(-17 3.4 63.7)" fill="#e8f1ff" stroke="${INK}" stroke-width=".9"/><path d="M3.4 62.2a1.2 1.2 0 1 1-.4 2.1" fill="none" stroke="#3b7fd0" stroke-width=".7"/></g>`,
  };
  const HAT = site ? `<g class="k-hat"><path d="M12.4 17.4C12.4-1 47.6-1 47.6 17.4Z" fill="#f7f7f4" stroke="${INK}" stroke-width="1.4"/><path d="M21 7.4l1.6 9.8M39 7.4l-1.6 9.8" stroke="#d6d6cf" stroke-width="1.6" stroke-linecap="round"/><path d="M31.4 6.6L26 11.6l5.4 5M30 8.4l3.2 3M28.6 13l2.8 2.6" fill="none" stroke="#731148" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M9.4 17.8h41.2" stroke="${INK}" stroke-width="4.2" stroke-linecap="round"/><path d="M9.4 17.8h41.2" stroke="#f7f7f4" stroke-width="2.4" stroke-linecap="round"/></g>` : FIT === 'hive' ? `<g class="k-hat"><path d="M12.4 17.4C12.4-1 47.6-1 47.6 17.4Z" fill="#ffc21a" stroke="${INK}" stroke-width="1.4"/><path d="M30 4.6v12.4M21 7.4l1.6 9.8M39 7.4l-1.6 9.8" stroke="#e09a00" stroke-width="1.6" stroke-linecap="round"/><path d="M9.4 17.8h41.2" stroke="${INK}" stroke-width="4.2" stroke-linecap="round"/><path d="M9.4 17.8h41.2" stroke="#ffc21a" stroke-width="2.4" stroke-linecap="round"/></g>` : '';
  // the designer's pencil, tucked behind his right ear
  const PENCIL = `<g class="k-pencil"><path d="M43.6 11.4L50.6 24.4" stroke="${INK}" stroke-width="3.6" stroke-linecap="round"/><path d="M44.4 12.9L50.4 24" stroke="#ffc94d" stroke-width="2"/><path d="M43.8 11.8L44.6 13.3" stroke="#ff8a8a" stroke-width="2.2"/><path d="M44.5 13.2L45.4 14.8" stroke="#c3c8cf" stroke-width="2.2"/></g>`;
  // Markham's weather, worn lightly: snowflakes and a scarf, rain and an umbrella, sun and shades, or a cloud
  const flakes = [[-10, -4], [-2, 30], [4, 8], [-12, 52], [52, 18], [56, 46], [-6, 70], [50, 70]];
  const WX = `<g class="wx wx-snow">${flakes.map(([x, y], i) => `<circle style="--i:${i}" cx="${x}" cy="${y}" r="${2 + (i % 3) * .5}" fill="#cfe3f5"/>`).join('')}</g>
    <g class="wx wx-rain" stroke="#4f9fe0" stroke-width="1.8" stroke-linecap="round">${flakes.map(([x, y], i) => `<path style="--i:${i}" d="M${x} ${y}l-1.6 5"/>`).join('')}</g>
    <g class="wx wx-sun"><g class="wx-rays" stroke="#ffb400" stroke-width="1.8" stroke-linecap="round"><path d="M-6-14v-4M-6 6v4M-16-4h-4M4-4h4M-13-11l-2.8-2.8M1 3l2.8 2.8M-13 3l-2.8 2.8M1-11l2.8-2.8"/></g><circle cx="-6" cy="-4" r="6.4" fill="#ffc94d" stroke="#1a1a1a" stroke-width="1.2"/></g>
    <g class="wx wx-cloud"><path d="M-14 0C-19 0-19-7-13.6-7.4C-13.4-13 -5-14.4-2.6-9.6C.6-13.4 7.6-11.6 7.4-6.6C11.6-6.8 12-.2 7.6 0Z" fill="#fff" stroke="#1a1a1a" stroke-width="1.2"/></g>`;
  const svg = `<svg viewBox="0 -8 60 98" aria-hidden="true">
    <g class="lines up" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".5"><path d="M14 -6v-8M30 -8v-10M46 -6v-8"/></g>
    <g class="lines down" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".5"><path d="M20 92v6M30 92v9M40 92v6"/></g>
    <g class="leg-l"><path d="M25 73v11" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M25 73v11" stroke="#34405a" stroke-width="6" stroke-linecap="round"/><ellipse cx="23.5" cy="87" rx="5" ry="2.8" fill="${INK}"/></g>
    <g class="leg-r"><path d="M35 73v11" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M35 73v11" stroke="#34405a" stroke-width="6" stroke-linecap="round"/><ellipse cx="36.5" cy="87" rx="5" ry="2.8" fill="${INK}"/></g>
    <g class="arm-l"><g class="wx wx-rain"><path d="M11.4 69L4.4 3" stroke="${INK}" stroke-width="1.5"/><path d="M11.4 69q.4 3.4-2.4 3.2" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/><path d="M-14.4 4.4C-15-12 23-14 23.4 1.4Q18.8-1.6 14.4 2.4Q9.6-.8 4.8 3Q0-.6-4.8 3.4Q-9.6.2-14.4 4.4Z" fill="${ACC}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/><path d="M4.4-10.4L4.8 3M4.4-10.4C-2-8-4.4-2-4.8 3.4M4.4-10.4C10-8.4 13.6-3 14.4 2.4" fill="none" stroke="${INK}" stroke-width=".9" opacity=".55"/></g><path d="M17 52L12 67" stroke="${INK}" stroke-width="9.5" stroke-linecap="round"/><path d="M17 52L12 67" stroke="${HOOD}" stroke-width="6.5" stroke-linecap="round"/><path d="M13 64L12.4 65.9" stroke="${CUFF}" stroke-width="6.5"/>${FIT === 'elderly' ? `<g class="k-clip" transform="translate(7.6 67.4) rotate(8)"><rect x="-5" y="-6.8" width="10" height="13.4" rx="1.4" fill="#b07a4a" stroke="${INK}" stroke-width="1.1"/><rect x="-3.7" y="-4.6" width="7.4" height="10" rx=".6" fill="#fff"/><rect x="-2.4" y="-7.6" width="4.8" height="2.4" rx=".8" fill="#c3c8cf" stroke="${INK}" stroke-width=".8"/><path d="M-3.2 .6h1.6l.9-2.4 1.4 4.4 1-3 .7 1h1.4" fill="none" stroke="#e0262c" stroke-width=".85" stroke-linejoin="round" stroke-linecap="round"/><path d="M-2.6 3.6h5.2" stroke="#c3c8cf" stroke-width=".7"/></g>` : ''}<circle cx="11.6" cy="68.5" r="3.4" fill="${SKIN}" stroke="${INK}" stroke-width="1.4"/></g>
    <g class="arm-r"><path d="M43 52L48 67" stroke="${INK}" stroke-width="9.5" stroke-linecap="round"/><path d="M43 52L48 67" stroke="${HOOD}" stroke-width="6.5" stroke-linecap="round"/><path d="M47 64L47.6 65.9" stroke="${CUFF}" stroke-width="6.5"/><circle cx="48.4" cy="68.5" r="3.4" fill="${SKIN}" stroke="${INK}" stroke-width="1.4"/>
      <g class="mug"><path d="M52 69.5c3 0 4.5 1.5 4.5 3.3S55 76 52 76" fill="none" stroke="${INK}" stroke-width="1.6"/><rect x="43" y="65.5" width="10" height="12.5" rx="1.8" fill="#fff" stroke="${INK}" stroke-width="1.6"/><path d="M44.5 70h7" stroke="#f24e1e" stroke-width="2.2"/><g class="steam" stroke="#9aa0a8" stroke-width="1.4" fill="none" stroke-linecap="round"><path d="M46 62q-1.6-2 0-4t0-4"/><path d="M50 62q-1.6-2 0-4t0-4"/></g></g></g>
    <path d="M17 52c0-4 6-6 13-6s13 2 13 6l2 20c0 2-1.5 3-3 3H18c-1.5 0-3-1-3-3z" fill="${HOOD}" stroke="${INK}" stroke-width="1.6"/>
    ${top}${COSTUME[FIT] || ''}<g class="wx wx-scarf"><path d="M35 50.4l3.6 13.2-4.4 1.2-2.4-13" fill="#1a8f8a" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/><path d="M35.6 62.4l3.4-1M34.4 64.6l.8 1.8M36.6 64l.8 1.8" stroke="${INK}" stroke-width=".8"/><path d="M17.4 48.4Q30 55.4 42.6 48.4" fill="none" stroke="${INK}" stroke-width="6.4" stroke-linecap="round"/><path d="M17.4 48.4Q30 55.4 42.6 48.4" fill="none" stroke="#1a8f8a" stroke-width="4" stroke-linecap="round"/><path d="M22 50.6l-.6 2.2M27 52l-.4 2.2M33 52l.4 2.2M38 50.6l.6 2.2" stroke="#7fd0c8" stroke-width=".9"/></g>
    <g class="head">
      <ellipse cx="11" cy="29" rx="3.8" ry="5" fill="${SKIN}" stroke="${INK}" stroke-width="1.4"/><ellipse cx="49" cy="29" rx="3.8" ry="5" fill="${SKIN}" stroke="${INK}" stroke-width="1.4"/>
      <ellipse cx="30" cy="28" rx="18.5" ry="20.5" fill="${SKIN}" stroke="${INK}" stroke-width="1.6"/>
      <path d="M11.7 30.5C9.6 14 13 5 22 4C27 3 34 3 40 4.5C47.5 6.5 51 14 48.3 30.5C47.6 22 46 17.6 43.6 15.6C38 14 22 14 16.4 15.6C14 17.6 12.4 22 11.7 30.5Z" fill="${HAIR}" stroke="${INK}" stroke-width="1.2"/>
      ${PENCIL}
      <path d="M19.6 11l3.6-4.4M24.8 10.2l4.2-5M30.4 10l3.8-4.6M35.8 10.4l3.4-3.8" stroke="#6d5a52" stroke-width="1.1" stroke-linejoin="round" fill="none" stroke-linecap="round"/>
      <path d="M12 30C12 43 20 50.5 30 51.8C40 50.5 48 43 48 30C45.8 36.4 42.4 41.6 38.2 44.2C35.4 45.9 32.6 46.4 30 46.4C27.4 46.4 24.6 45.9 21.8 44.2C17.6 41.6 14.2 36.4 12 30Z" fill="${HAIR}"/>
      <path d="M22.6 44.6C22.4 40.6 23.4 37.6 26.6 37C27.8 36.8 29 37 30 37.5C31 37 32.2 36.8 33.4 37C36.6 37.6 37.6 40.6 37.4 44.6L35.4 44.8C35.6 42.6 35.2 40.8 34 40.1C32.8 39.5 31.4 39.4 30 39.8C28.6 39.4 27.2 39.5 26 40.1C24.8 40.8 24.4 42.6 24.6 44.8Z" fill="${HAIR}"/>
      <path d="M27.2 44.8C28.4 43.9 31.6 43.9 32.8 44.8L32 48.4H28Z" fill="${HAIR}"/>
      <path class="smile" d="M26.8 41.5q3.2 2 6.4 0" fill="none" stroke="#c98a7a" stroke-width="1.7" stroke-linecap="round"/>
      <ellipse class="yawn" cx="30" cy="42.5" rx="3" ry="3.4" fill="#7a3328"/>
      <path class="shut" d="M19.5 28.4q3 2.2 6 0M34.5 28.4q3 2.2 6 0" stroke="${HAIR}" stroke-width="1.9" fill="none" stroke-linecap="round"/>
      <ellipse cx="30" cy="34.4" rx="2.4" ry="1.4" fill="#d9a07e"/><path d="M30.8 29.8c.4 2 1.4 3.6.8 4.8-.6.9-2 1-2.9.4" fill="none" stroke="#a9745a" stroke-width="1.2" stroke-linecap="round"/>
      <g fill="#f2a48f" opacity=".6"><ellipse cx="20.6" cy="33.8" rx="2.4" ry="1.1"/><ellipse cx="39.4" cy="33.8" rx="2.4" ry="1.1"/></g>
      <g fill="${HAIR}"><path d="M16.8 22C19.4 19.2 23.4 18.6 26.8 20.1L26.3 21.8C23.2 20.8 20 21.2 17.6 22.8Z"/><path d="M43.2 22C40.6 19.2 36.6 18.6 33.2 20.1L33.7 21.8C36.8 20.8 40 21.2 42.4 22.8Z"/></g>
      <g class="eyes"><g><ellipse cx="22.5" cy="28.2" rx="2.8" ry="2" fill="#fff"/><circle cx="22.5" cy="28.2" r="1.6" fill="#6b4a2e"/><circle cx="22.5" cy="28.2" r=".75" fill="${HAIR}"/><circle cx="23.1" cy="27.6" r=".45" fill="#fff"/><path d="M19.5 27.9q3-2.6 6 0" fill="none" stroke="${HAIR}" stroke-width="0.9" stroke-linecap="round"/></g><g><ellipse cx="37.5" cy="28.2" rx="2.8" ry="2" fill="#fff"/><circle cx="37.5" cy="28.2" r="1.6" fill="#6b4a2e"/><circle cx="37.5" cy="28.2" r=".75" fill="${HAIR}"/><circle cx="38.1" cy="27.6" r=".45" fill="#fff"/><path d="M34.5 27.9q3-2.6 6 0" fill="none" stroke="${HAIR}" stroke-width="0.9" stroke-linecap="round"/></g></g>
      <g fill="rgba(255,255,255,.16)" stroke="#9aa0b5" stroke-width="1.3"><rect x="16.2" y="23.4" width="12.2" height="9.6" rx="3.8"/><rect x="31.6" y="23.4" width="12.2" height="9.6" rx="3.8"/></g>
      <path d="M28.4 26.6q1.6-1.1 3.2 0M16.2 26.4l-4.2-.8M43.8 26.4l4.2-.8" stroke="#9aa0b5" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      <g class="wx wx-sun" fill="rgba(22,22,30,.84)"><rect x="16.2" y="23.4" width="12.2" height="9.6" rx="3.8"/><rect x="31.6" y="23.4" width="12.2" height="9.6" rx="3.8"/></g>
      <path d="M18.6 25.4l2-1.4M34 25.4l2-1.4" stroke="#fff" stroke-width="0.8" opacity=".8" stroke-linecap="round"/>
      ${HAT}
      <g class="lamp"><path d="M12.5 17.5Q30 12 47.5 17.5" fill="none" stroke="#2b2b2b" stroke-width="2.4"/><rect x="25" y="11.5" width="10" height="7" rx="2" fill="#ffd23f" stroke="${INK}" stroke-width="1.3"/><circle cx="30" cy="15" r="2.2" fill="#fffbe0"/></g>
      <g class="cap"><path d="M14 13C15 3 45 3 46 13z" fill="#0a75c8" stroke="${INK}" stroke-width="1.4"/><path d="M22 6.5l2 6M30 5v8M38 6.5l-2 6" stroke="#ffc857" stroke-width="2"/><path d="M30 4V-1" stroke="${INK}" stroke-width="1.6"/><ellipse class="prop" cx="30" cy="-2" rx="11" ry="2.2" fill="#ff7a59" stroke="${INK}" stroke-width="1.2"/></g>
    </g>
    <g class="laptop"><rect x="14.5" y="56" width="31" height="18" rx="2.2" fill="#c9ced6" stroke="${INK}" stroke-width="1.6"/><path d="M27.5 63l2.5-2.5 2.5 2.5-2.5 2.5z" fill="#9747ff"/><path d="M12.5 74.5h35" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/></g>
    <g class="zz"><text x="46" y="8" font-size="10">z</text><text x="53" y="-2" font-size="13">Z</text></g></svg>`;

  const me = document.createElement('div');
  me.className = 'mini'; me.setAttribute('aria-hidden', 'true'); me.title = 'Little H · click me';
  me.innerHTML = `<span class="mini-say"></span><span class="mini-psst">psst… poke me</span><i class="mini-beam"></i><div class="mini-fig"><svg class="mini-wx" viewBox="0 -8 60 98">${WX}</svg>${svg}</div>`;
  const bubble = me.firstChild;
  // what he's doing follows the clock in Markham: asleep, coffee, at work, weekend or evening
  let awake = false;   // woken up for the night shift
  // Heramb's status in Mini's words (clock.js speaks as Heramb)
  const ABOUT_HIM = { sleep: 'Heramb’s probably asleep', coffee: 'Heramb’s probably having coffee', work: 'Heramb’s probably working', weekend: 'It’s the weekend there', eve: 'Heramb’s probably done for the day' };
  // the same, said the way Little H would say it on his notepad
  const HIS_DAY = { sleep: 'Heramb’s asleep, so I’m on night shift 🔦', coffee: 'Heramb’s on his first coffee ☕', work: 'Heramb’s probably mid-design ✏️', weekend: 'it’s the weekend, so he’s off somewhere 🌳', eve: 'Heramb’s clocked off for the day 🌆' };
  const tz = () => {
    const t = window.HPtime && window.HPtime();
    if (!t) return null;
    ['sleep', 'coffee', 'work', 'weekend', 'eve'].forEach((st) => me.classList.toggle('tz-' + st, t.st === st));
    if (awake) me.classList.remove('tz-sleep');
    // the browser's own tooltip would cover his notes, so it only shows while he's idle
    if (awake || bubble.classList.contains('big')) me.removeAttribute('title');
    else me.title = `${t.time} in Markham · ${ABOUT_HIM[t.st] || ''}${wxSay} · click me`;
    return t;
  };
  let wxSay = '';
  const WX_SAY = { snow: 'It’s snowing in Markham ❄️', rain: 'It’s raining in Markham ☔', sun: 'It’s sunny in Markham 😎', cloud: 'It’s cloudy in Markham ☁️', cold: 'It’s freezing in Markham 🧣' };
  function wear(w) {
    if (!w) return;
    ['snow', 'rain', 'sun', 'cloud', 'cold'].forEach((k) => me.classList.toggle('wx-' + k, w.k === k));
    window.HPwx = w; dispatchEvent(new CustomEvent('hp:wx', { detail: w }));   // the home photo's sky uses it too
    wxSay = WX_SAY[w.k] ? ` · ${WX_SAY[w.k]}${typeof w.t === 'number' ? `, ${Math.round(w.t)}°C` : ''}` : '';
    tz();
  }
  function kind(code, day, t) {
    if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) return 'rain';
    if (t <= 0) return 'cold';
    if (code <= 1) return day ? 'sun' : '';
    return 'cloud';
  }
  async function weather() {
    const test = new URLSearchParams(location.search).get('wx');
    if (test) return wear({ k: test });
    try {
      const c = JSON.parse(store.get('hp-wx') || 'null');
      if (c && Date.now() - c.at < 30 * 60e3) return wear(c);
    } catch (e) {}
    try {
      const r = await fetch('https://api.open-meteo.com/v1/forecast?latitude=43.86&longitude=-79.34&current=temperature_2m,weather_code,is_day&timezone=America%2FToronto');
      if (!r.ok) return;
      const cur = (await r.json()).current;
      const w = { k: kind(cur.weather_code, cur.is_day, cur.temperature_2m), t: cur.temperature_2m, at: Date.now() };
      store.set('hp-wx', JSON.stringify(w));
      wear(w);
    } catch (e) { /* no weather today: he just looks like himself */ }
  }
  tz(); setInterval(tz, 60000);
  weather(); setInterval(weather, 30 * 60e3);
  const rail = document.createElement('div'); rail.className = 'mini-rail'; rail.setAttribute('aria-hidden', 'true');

  // ledges: one per section, a little below its top; the footer's sits just above the crowd
  let S = [];
  function measure() {
    const els = [...document.querySelectorAll(CFG ? CFG.sel : 'main > section[id], footer')];
    S = els.map((el) => {
      const key = el.id || 'foot', r = el.getBoundingClientRect(), top = r.top + scrollY;
      let y = key === 'home' ? Math.max(top + 300, 300) : top + 130;
      if (el.tagName === 'FOOTER') y = Math.max(top + 130, r.bottom + scrollY - innerHeight * 0.25);
      if (CFG) return { key, name: el.dataset.name || key, y };
      return { key, name: (el.dataset.frame || key).replace('Selected work', 'Work').replace('Capabilities', 'Skills').replace('Recognition', 'Awards'), y };
    });
    // on the home page he perches on the B of the letterhead name instead of a ledge
    perch = null;
    const nameB = !CFG && document.querySelector('.lt-paper .ln-first');
    if (nameB && S[0] && S[0].key === 'home') {
      const r = nameB.getBoundingClientRect(), fs = parseFloat(getComputedStyle(nameB.closest('h1')).fontSize);
      if (r.width) { perch = { x: r.right - fs * 0.36, y: r.top + scrollY + fs * 0.05 }; S[0].y = perch.y; }
    }
    rail.innerHTML = S.map((s, i) => (perch && i === 0 ? '' : `<i class="mini-ledge" style="top:${Math.round(s.y)}px"><span>${s.name}</span></i>`)).join('');
  }

  let perch = null, curX = 0;
  let onC = -1, y = -120, vy = 0, c = 0, dir = 1, lastY = scrollY, raf = 0, glued = false, shown = false, said = new Set(), lastScroll = performance.now();
  let sayT = 0, waitT = 0, yawnT = 0, landT = 0;
  const set = (cls, on) => me.classList.toggle(cls, on);
  let napT = 0;   // the sleepy note's styling timer, shared by the landing note and the paper-plane wake-up
  let hush = 0;   // after the visitor waves a note away, he stays quiet for a few seconds
  // his landing line on the first section, on every page load (so a visitor showing the site to someone sees it too):
  // who he is and that he can be clicked. Asleep at night he says nothing; his "psst… poke me" does that job.
  function hello1() {
    if (bubble.classList.contains('big')) return;
    const tap = matchMedia('(hover: none)').matches ? 'tap' : 'click';
    // asleep at night: one sleepy note when he lands, then just his floating z's (a poke still wakes him)
    if (me.classList.contains('tz-sleep')) {
      say(`<b>Zzz… shhh! 🤫</b> Heramb is sleeping.<small>Need help? ${tap === 'tap' ? 'Tap' : 'Click'} to wake me up. Till then, I’m taking a nap.</small>`, 6500);
      bubble.classList.add('nap'); clearTimeout(napT); napT = setTimeout(() => bubble.classList.remove('nap'), 6800);
      return;
    }
    set('wave', true); setTimeout(() => set('wave', false), 1400);
    say(`Hi, I’m <b>Little H</b> 👋<br>Need help? Just ${tap} me!`, 6500);
    bubble.classList.add('intro'); setTimeout(() => bubble.classList.remove('intro'), 6500);
  }
  function say(html, ms = 2300) {
    if (bubble.classList.contains('big') || performance.now() < hush) return;
    bubble.innerHTML = html; bubble.classList.add('on');
    clearTimeout(sayT); sayT = setTimeout(() => bubble.classList.remove('on'), ms);
  }

  let lastT = 0;
  // his notes stay on screen: when he stands low (or high) on the page, an open note slides up (or down)
  // beside him, and its tail keeps pointing at his face
  function place() {
    if (!shown || !bubble.offsetHeight) return;
    const h = bubble.offsetHeight, feet = y - 64;
    const at = Math.max(70 - feet, Math.min(4, innerHeight - 18 - h - feet));
    bubble.style.top = `${at.toFixed(1)}px`;
    bubble.style.setProperty('--tail', `${Math.max(12, Math.min(h - 34, h - (30 - at) - 8)).toFixed(1)}px`);
  }
  if (window.ResizeObserver) new ResizeObserver(place).observe(bubble);

  function step(now) {
    raf = 0;
    if (!shown) return;
    // time-based, so he falls at the same speed on a slow frame as on a fast one
    const dt = lastT ? Math.min(4, (now - lastT) / 16.67) : 1; lastT = now;
    const H = innerHeight, TOP = 128, BOT = H - 150;
    const ly = (i) => S[i].y - scrollY;
    const scrolling = performance.now() - lastScroll < 260;
    // scrolling up: he flies up and hovers near the top; once the reader stops, he settles
    // back onto the right ledge (or drops to wait at the bottom)
    if (dir < 0 && !scrolling) { c = 0; while (c < S.length - 1 && ly(c + 1) <= BOT) c++; dir = 1; }
    if (dir > 0) while (c < S.length - 1 && ly(c) < TOP) c++;
    let t = ly(c), floor = false, hover = false;
    if (dir < 0) { t = TOP; hover = true; }
    else if (t > BOT) { t = BOT; floor = true; } else if (t < TOP) { t = TOP; hover = true; }
    const key = floor ? 'F' : hover ? 'H' : c;

    let falling = false, flying = false;
    // standing on a ledge (or waiting at an edge): stay glued to it however fast the page moves
    const ride = glued && key === onC && Math.abs(t - y) < 160;
    if (ride) { y = t; vy = 0; }
    else if (t > y + 0.5) {   // falls with gravity and lands with a squash
      vy = Math.min(vy + 1.15 * dt, 28); y = Math.min(t, y + vy * dt); falling = true;
      if (y >= t) { if (vy > 7) land(); vy = 0; }
    } else if (t < y - 0.5) {  // flies up
      y = Math.max(t, y + Math.max(-24, (t - y) * 0.16 - 2.5) * dt); flying = true; vy = 0;
    } else { y = t; vy = 0; }
    const settled = Math.abs(y - t) < 0.6;
    glued = settled;
    onC = settled ? key : -1;

    // sideways: over to the B while the reader is at the top, back to the right edge as they scroll on
    const onPerch = !!perch && c === 0 && !hover && !floor && dir > 0;
    const tx = onPerch ? perch.x - (innerWidth - 26.5) : 0;
    curX += (tx - curX) * Math.min(1, 0.12 * dt);
    if (Math.abs(tx - curX) < 0.6) curX = tx;
    const gliding = Math.abs(tx - curX) > 2;
    set('perched', onPerch && !gliding);
    set('fall', falling); set('fly', flying || gliding || (settled && hover)); set('rising', flying);
    set('wait', settled && floor && !flying);
    me.style.translate = `${curX.toFixed(1)}px ${(y - 64).toFixed(1)}px`;
    place();

    // a line the first time he lands on each section's ledge
    if (settled && !floor && !hover && !said.has(S[c].key)) { said.add(S[c].key); if (c === 0 && (S[c].key === 'home' || CFG)) hello1(); else { const line = LINES[S[c].key] ? LINES[S[c].key]() : S[c].name; if (line) say(line); } }   // asleep at night he says nothing: the paper plane does the talking
    // waiting at the bottom for a while: a nudge
    clearTimeout(waitT);
    if (settled && floor) waitT = setTimeout(() => { if (me.classList.contains('wait')) say(`Keep going${nm()}, there’s <b>more</b> ↓`, 2600); }, 3500);

    if (!settled || falling || flying || gliding || curX !== tx || performance.now() - lastScroll < 300) raf = requestAnimationFrame(step);
    else lastT = 0;
  }
  function land() {
    set('land', true); clearTimeout(landT); landT = setTimeout(() => set('land', false), 170);
  }
  const kick = () => { if (!raf && shown) raf = requestAnimationFrame(step); };

  // only real scrolling counts: tiny shifts (the page settling a few pixels) don't make him fly off
  let acc = 0, accT = 0, lastH = 0;
  addEventListener('scroll', () => {
    const now = performance.now(), h = document.documentElement.scrollHeight;
    if (h !== lastH) { lastH = h; lastY = scrollY; acc = 0; kick(); return; }   // the page changed height, not the reader
    if (now - accT > 220) acc = 0;
    acc += scrollY - lastY; lastY = scrollY; accT = now;
    if (Math.abs(acc) < 12) { kick(); return; }
    dir = acc > 0 ? 1 : -1; acc = 0;
    lastScroll = now;
    set('yawning', false); kick();
  }, { passive: true });

  // standing around too long: a yawn
  setInterval(() => {
    if (!shown || performance.now() - lastScroll < 9000 || me.className.match(/fall|fly|wave|cheer/)) return;
    set('yawning', true); clearTimeout(yawnT); yawnT = setTimeout(() => set('yawning', false), 1700);
  }, 7000);

  // cheers when the footer crowd raises their arms
  const crowd = document.querySelector('.fc-crowd');
  if (crowd) new MutationObserver(() => {
    const up = crowd.classList.contains('raise');
    set('cheer', up);
    if (up) say('High five! <b>✋</b>', 1800);
  }).observe(crowd, { attributes: true, attributeFilter: ['class'] });

  // click: he waves hello and explains the section you're in
  const ABOUT = {
    home: 'Heramb’s hello, and the quickest way to say hi back.',
    about: 'Heramb up close: how he works and why research comes first.',
    skills: 'His toolkit, from UX principles to interaction design.',
    process: 'How a design gets made: Discover, Define, Ideate, all the way to launch.',
    portfolio: 'The good stuff: PAWS, Elderly Watch, HiveBuilds and Cyberstruct. Pick one!',
    experience: 'Where he’s studied and worked, and what each place taught him.',
    learning: 'What he’s learning right now. It never really stops.',
    awards: 'The shiny bits, like the Google UX Design Certificate and HackUTD.',
    contact: 'Got a project in mind? This is where you tell him. He’d love to hear it.',
    foot: 'The end credits. Press “High five the crew” and everyone cheers.',
  };
  if (CFG) { Object.keys(ABOUT).forEach((k) => delete ABOUT[k]); Object.assign(ABOUT, CFG.about || {}); }
  let greeted = false, bigT = 0, bigY = 0, touring = false;
  const SEC = () => [...document.querySelectorAll(CFG ? CFG.sel : 'main > section[id], footer')];
  const keyOf = (el) => (el ? el.id || 'foot' : 'home');
  const here = () => {
    const mid = innerHeight / 2;
    const el = SEC().find((x) => { const r = x.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; }) || (CFG ? SEC().pop() : document.querySelector('footer'));
    const k = keyOf(el);
    return { k, el, name: (S.find((x) => x.key === k) || {}).name || k };
  };
  const nameOf = (k) => (S.find((x) => x.key === k) || {}).name || k;
  const readOf = (k) => { const el = k === 'foot' ? null : document.getElementById(k); return el && el.dataset.read ? ` · ${el.dataset.read}` : ''; };
  const CV = (document.querySelector('.bar-cv') || {}).href || '';

  // 1 · hello for the time of day, on the visitor's own clock
  const TIMES = [[5, 'Up late', '?', '🌙'], [12, 'Morning', '!', '☀️'], [17, 'Afternoon', '!', '🌤️'], [22, 'Evening', '!', '🌆'], [24, 'Up late', '?', '🌙']];
  const hello = () => { const h = new Date().getHours(), [, a, q, e] = TIMES.find(([to]) => h < to); return `${a}${nm()}${q} ${e}`; };

  function closeBig() { bubble.classList.remove('on', 'big', 'ask'); clearTimeout(bigT); tz(); }
  function open(htmlStr, cls, ms) {
    clearTimeout(sayT); clearTimeout(bigT);
    bubble.innerHTML = htmlStr;
    bubble.classList.remove('ask'); bubble.classList.add('big', 'on');
    me.removeAttribute('title');
    if (cls) bubble.classList.add(cls);
    bigY = scrollY;
    set('wave', true); setTimeout(() => set('wave', false), 1200);
    if (ms) bigT = setTimeout(closeBig, ms);
  }
  const btn = (act, label, cls = '') => `<button type="button" class="${cls}" data-act="${act}">${label}</button>`;
  const link = (act, label) => `<button class="say-link" type="button" data-act="${act}">${label}</button>`;
  let role = store.get('hp-role');
  // who he is, said once per visit the first time a note opens
  const INTRO = 'I’m Little H, Heramb’s pocket-sized sidekick.';
  let introduced = false;
  const intro = (more = '') => { if (introduced) return ''; introduced = true; return `<span class="what intro">${INTRO}${more ? ' ' + more : ''}</span>`; };

  // the "you are here" map: a dashed route down the page with a pin on the visitor's spot; every stop can be clicked
  const ROUTE = ['home', 'about', 'skills', 'process', 'portfolio', 'experience', 'learning', 'contact'];
  const NEAR = { awards: 'learning', foot: 'contact' };
  const label = (k) => (k === 'home' && !CFG ? 'Letter' : nameOf(k)).replace(/\s*·.*$/, '');
  function routeMap(keys, cur) {
    let ci = keys.indexOf(cur);
    if (ci < 0) ci = keys.indexOf(NEAR[cur]);
    const all = keys.length <= 8;
    return `<span class="pn-map${all ? '' : ' few'}" role="group" aria-label="Where you are on the page">${keys.map((k, i) => {
      const n = esc(label(k));
      return `<button type="button" class="pn-st${i === ci ? ' here' : i < ci ? ' past' : ''}" data-act="go:${k}" aria-label="${i === ci ? 'You are here: ' : 'Go to '}${n}"${i === ci ? ' aria-current="location"' : ''}><i>${n}</i></button>`;
    }).join('')}</span>`;
  }
  const timeLine = (t) => (t ? `<span class="pn-time">${t.time} in Markham · ${HIS_DAY[t.st] || ''}</span>` : '');
  const pin = (k) => `<span class="pn-here"><span class="what">${ABOUT[k] || ''}</span></span>`;   // the map's red pin already says where you are

  // the note for the section you're in: his notepad, the map, then where to next
  // one smart next step for where the visitor is (the top bar already says where that is)
  const EMAIL = ((document.querySelector('a[href^="mailto:"]') || {}).href || '').replace('mailto:', '');
  function nextStep(k) {
    if (CFG) {
      const nc = document.querySelector('.nc-card');
      return nc ? `<a class="pn-step" href="${nc.getAttribute('href')}">Next up: <b>${esc(nc.querySelector('b').textContent)}</b> →</a>` : '';
    }
    const go = (act, txt) => `<button type="button" class="pn-step" data-act="${act}">${txt}</button>`;
    const S1 = {
      home: go('go-work', 'Start with the <b>good stuff</b> →'),
      about: go('dm-on', 'Flip on <b>Dev Mode</b> and check his spacing 📏'),
      skills: matchMedia('(hover: hover) and (pointer: fine)').matches ? go('fx-a', 'Press a <b>letter</b> on your keyboard ⌨️ <small>(try A)</small>') : go('close', '<b>Tap</b> any card to see the fix 👆'),
      process: go('go-work', 'See the process in a <b>real project</b> →'),
      portfolio: `<a class="pn-step" href="paws.html">Start with <b>PAWS</b> 🐾 →</a>`,
      experience: CV ? `<a class="pn-step" href="${CV}">Want the full story? <b>Grab the CV</b> →</a>` : '',
      learning: go('go-contact', 'Seen enough? <b>Say hi</b> →'),
      awards: go('go-contact', 'Seen enough? <b>Say hi</b> →'),
      contact: EMAIL ? go('copy-email', 'Copy his <b>email</b> ✉️') : '',
      foot: go('go-top', 'Back to the <b>top</b> ↑'),
    };
    return S1[k] || '';
  }
  // quick questions, answered from what the site itself says
  const QA = [
    ['open', 'Open to work?', `Yes! <b>Full-time roles</b> and <b>freelance</b> work.${CV ? ` <a href="${CV}">Here’s the CV →</a>` : ''}`],
    ['where', 'Based where?', 'Markham, Ontario, just outside <b>Toronto</b> 🇨🇦'],
    ['tools', 'What tools?', 'Mostly <b>Figma</b>, plus Adobe XD and Illustrator. He codes too: <b>HTML, CSS and JavaScript</b>.'],
    ['reply', 'Reply time?', `Usually <b>within a day</b>.${CFG ? '' : ` <button type="button" class="say-link" data-act="go-contact">Write to him →</button>`}`],
  ];
  const qa = () => `<span class="pn-qh">you might be wondering…</span><span class="pn-qs">${QA.map(([id, q]) => `<button type="button" class="pn-q" data-act="qa:${id}" aria-expanded="false">${q}</button>`).join('')}</span><span class="pn-a" aria-live="polite" hidden></span>`;

  // the note: hello, the Markham time, one next step, quick questions, then the tick boxes
  function note(hi) {
    const { k } = here();
    const t = tz();
    const first = !introduced; introduced = true;
    const ticks = [CFG ? '' : btn('tour', 'Take me on the grand tour', 'main'), !CFG && role === 'hire' ? btn('fast', 'The recruiter route') : '',
      CV ? `<a href="${CV}">Fetch the CV <small>(I’m quick)</small></a>` : '', CFG ? `<a href="index.html#portfolio">See the other case studies</a>` : btn('go-contact', 'Slip Heramb a note')].filter(Boolean).join('');
    const rename = guest ? `<span class="say-links">${link('rename', `not ${esc(guest)}?`)}</span>` : '';
    const step = nextStep(k);
    open(`<b class="hi">${hi}</b>${timeLine(t)}${first ? `<span class="what intro">I’m <b>Little H</b>, Heramb’s pocket-sized sidekick.</span>` : ''}${step ? `<span class="pn-tip">my tip${nm()}:</span>${step}` : ''}${qa()}${ticks ? `<span class="pn-next">or I can…</span><span class="say-chips">${ticks}</span>` : ''}${rename}`, '', 20000);
  }
  // first click: he asks what to call you (one click to skip, asked once per visit)
  function ask() {
    open(`<b class="hi">${hello()}</b><span class="what intro">${(introduced = true, '')}I’m <b>Little H</b>, Heramb’s pocket-sized sidekick 👋 Before I show you around… what do I call you?</span>
      <form class="say-form"><input name="n" type="text" maxlength="40" autocomplete="given-name" placeholder="your first name" aria-label="Your first name" required><button type="submit">That’s me</button></form>
      <span class="say-foot">${link('skip', 'skip, I’m mysterious')}<small>🔒 stays in your browser, promise</small></span>`, 'ask');
    setTimeout(() => bubble.querySelector('input').focus({ preventScroll: true }), 60);
  }
  // 3 · hiring or browsing?
  function intent(hi) {
    open(`<b class="hi">${hi}</b><span class="what">Quick question, so I can be useful: are you here <b>hiring</b>, or just having a look around?</span>
      <span class="say-chips">${btn('hire', 'I’m hiring', 'main')}${btn('browse', 'Just looking')}</span>`, 'ask');
  }
  function fast() {
    open(`<b class="hi">Got it${nm()}! ⚡</b><span class="pn-time">the recruiter route · three stops, a few minutes</span>
      <ol class="say-steps"><li>${btn('go-work', 'A case study (PAWS is a good start)')}</li>${CV ? `<li><a href="${CV}" target="_blank" rel="noopener">The CV ↗</a></li>` : ''}<li>${btn('go-contact', 'Say hello to Heramb')}</li></ol>`, 'ask');
  }
  function browse() {
    open(`<b class="hi">Enjoy the show${nm()}! 🍿</b><span class="what">Want the 30-second tour, or would you rather wander on your own?</span>
      <span class="say-chips">${btn('tour', 'Show me around', 'main')}${btn('close', 'I’ll wander')}</span>`, 'ask', 12000);
  }
  const goTo = (el) => { if (el) scrollTo({ top: el.getBoundingClientRect().top + scrollY - 64, behavior: still() ? 'auto' : 'smooth' }); };
  const still = () => html.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 5 · a short guided tour: he scrolls you through four stops, reading each one out
  const STOPS = ['about', 'process', 'portfolio', 'contact'];
  let tT = 0;
  function stop(i) {
    touring = true; clearTimeout(tT); closeBig();
    const k = STOPS[i], last = i === STOPS.length - 1;
    goTo(document.getElementById(k));
    tT = setTimeout(() => {
      if (!touring) return;
      open(`<b class="hi">Stop ${i + 1} of ${STOPS.length} · ${esc(label(k))}</b>${pin(k)}
        <span class="say-chips">${last ? btn('end-done', 'That’s a wrap', 'main') : btn('next', 'Next stop →', 'main')}${last ? '' : link('end', 'I’ll take it from here')}</span>`, 'ask');
      tT = setTimeout(() => { if (touring) last ? endTour(true) : stop(i + 1); }, 7500);
    }, still() ? 100 : 1100);
    stop.i = i;
  }
  function endTour(done) {
    if (!touring) return;
    touring = false; clearTimeout(tT); closeBig();
    if (done) setTimeout(() => say(`That’s the tour${nm()}! 🎬`, 2400), 50);
  }
  // the reader taking over (wheel, touch or keys) ends the tour
  ['wheel', 'touchstart'].forEach((ev) => addEventListener(ev, () => endTour(false), { passive: true }));
  addEventListener('keydown', (e) => { if (touring && ['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(e.key) && !e.target.closest('input, textarea')) endTour(false); });

  // 9 · the visitor's name in the end credits ("Special thanks … You")
  function credit() {
    const n = guest || 'You';
    document.querySelectorAll('.fw-roll li[data-tool="you"] b, .fw-card[data-tool="you"] .fw-txt b').forEach((b) => { b.textContent = n; });
    document.querySelectorAll('[data-tool="you"] .por text.nm').forEach((t) => {
      t.textContent = n;
      if (n.length > 3) { t.setAttribute('textLength', '40'); t.setAttribute('lengthAdjust', 'spacingAndGlyphs'); } else t.removeAttribute('textLength');
    });
  }
  function remember(n) { guest = n; store.set('hp-guest', n); fillForm(); credit(); }
  // carry the name into the contact form so it's already filled in
  function fillForm() {
    const f = document.getElementById('cf-name');
    if (f && guest && !f.value) f.value = guest;
  }
  fillForm(); credit();
  // the hero chat can ask the name too; he learns it from there and won't ask again
  addEventListener('hp:guest', (e) => { guest = clean(e.detail || ''); if (!guest) store.set('hp-guest', ''); fillForm(); credit(); });

  me.addEventListener('click', (e) => {
    if (e.target.closest('.mini-say')) return;          // clicks inside the bubble are handled below
    if (me.classList.contains('tz-sleep')) return nightShift();   // asleep at night: a poke wakes him for the night shift
    if (touring) return endTour(false);
    if (bubble.classList.contains('big')) return closeBig();
    if (!guest && !greeted && !store.get('hp-guest-skip', sessionStorage)) { greeted = true; return ask(); }
    note(greeted ? `Hey again${nm()}! 👋` : returning ? `${hello()} Welcome back.` : hello());
    greeted = true;
  });
  // the night shift: Heramb is asleep in Markham, so Little H puts his headlamp on and helps
  let dozeT = 0;
  function nightShift() {
    const t = window.HPtime && window.HPtime();
    awake = true;
    me.classList.remove('tz-sleep'); me.classList.add('nightshift', 'waking');
    setTimeout(() => me.classList.remove('waking'), 700);
    dispatchEvent(new CustomEvent('hp:lamp'));
    const reply = t ? `Heramb usually replies after ${t.replyAt}${t.diff ? ' your time' : ''}.` : '';
    setTimeout(() => open(`<b class="hi">Okay, okay, I’m up! ☕</b>${t ? `<span class="pn-time">${t.time} in Markham · Heramb’s still asleep, so I’m on night shift 🔦</span>` : ''}<span class="what intro">${introduced ? '' : 'I’m <b>Little H</b>, Heramb’s pocket-sized sidekick. '}${(introduced = true, '')}Until he’s up${nm()}, I can:</span>
      <span class="say-chips">${CFG ? '' : btn('tour', 'Take you on the grand tour', 'main')}${CV ? `<a href="${CV}">Fetch the CV</a>` : ''}${CFG ? '' : btn('go-contact', 'Pass him a note for the morning')}</span>${reply ? `<span class="say-foot"><small>${reply}</small></span>` : ''}`, 'ask', 22000), still() ? 0 : 450);
    lastActive = performance.now();
  }
  // he stays up while the visitor is around; after two quiet minutes he says so and dozes off
  let lastActive = performance.now();
  ['pointermove', 'pointerdown', 'scroll', 'keydown', 'touchstart', 'wheel'].forEach((ev) => addEventListener(ev, () => { lastActive = performance.now(); }, { passive: true }));
  setInterval(() => {
    if (!awake || touring || performance.now() - lastActive < 120000) return;
    doze();
  }, 10000);
  function doze() {
    closeBig();
    say('Dozing off… poke me if you need me <b>😴</b>', 2600);
    clearTimeout(dozeT);
    dozeT = setTimeout(() => { awake = false; me.classList.remove('nightshift'); tz(); }, 1800);
  }
  // the hero avatar points at him while he sleeps: he stirs
  let calledT = 0;
  addEventListener('hp:stir', (e) => {
    if (!me.classList.contains('tz-sleep')) return;
    me.classList.remove('stir'); void me.offsetWidth; me.classList.add('stir');
    setTimeout(() => me.classList.remove('stir'), 1400);
    // a paper plane just hit him: he wakes up for a few seconds, reads the note, and dozes off again.
    // The full wake-up plays once per visit; after that it's a quick peek, so hovering the photo
    // again and again doesn't get noisy. Clicking him while he's up opens the night-shift menu as usual.
    if (e.detail && e.detail.hold) {
      me.classList.remove('stir', 'called');
      const first = !planeWoke; planeWoke = true;
      const tap = matchMedia('(hover: none)').matches ? 'Tap' : 'Click';
      me.classList.add('peek'); if (!still()) { me.classList.remove('jolt'); void me.offsetWidth; me.classList.add('jolt'); }
      setTimeout(() => {
        if (!me.classList.contains('tz-sleep')) return;
        say(first ? `<b>Huh? Oh, a note! 📨</b><small>Need help? ${tap} me. Till then, I’ll take a nap 😴</small>` : 'Zzz… still napping <b>😴</b>', first ? 3300 : 1500);
        clearTimeout(napT); bubble.classList.toggle('nap', first); if (first) napT = setTimeout(() => bubble.classList.remove('nap'), 3600);
      }, still() ? 0 : 400);
      clearTimeout(calledT); calledT = setTimeout(() => me.classList.remove('peek', 'jolt'), first ? 3800 : 1900);
    }
  });
  let planeWoke = false;
  bubble.addEventListener('submit', (e) => {
    e.preventDefault();
    const n = clean(e.target.n.value);
    if (!n) return e.target.n.focus();
    remember(n);
    if (CFG) note(`Nice to meet you, ${esc(n)}! 🎉`); else intent(`Nice to meet you, ${esc(n)}! 🎉`);
  });
  bubble.addEventListener('click', (e) => {
    // the choices are tick boxes: a click draws the tick, then the choice happens
    const choice = e.target.closest('.say-chips > button:not(.say-link), .say-chips > a, .say-steps button, .say-steps a');
    if (choice && !choice.classList.contains('ticked')) {
      e.preventDefault(); e.stopPropagation();
      choice.classList.add('ticked');
      setTimeout(() => {
        if (choice.tagName === 'A') { if (choice.target === '_blank') window.open(choice.href, '_blank', 'noopener'); else location.href = choice.href; choice.classList.remove('ticked'); }
        else choice.click();
      }, still() ? 0 : 380);
      return;
    }
    const act = e.target.closest('[data-act]');
    if (!act) return;
    e.stopPropagation();
    const a = act.dataset.act;
    if (a === 'skip') { store.set('hp-guest-skip', '1', sessionStorage); if (CFG) note('No problem! 👋'); else intent('No problem! 👋'); }
    else if (a === 'rename') { guest = ''; store.set('hp-guest', ''); credit(); ask(); }
    else if (a === 'hire') { role = 'hire'; store.set('hp-role', role); fast(); }
    else if (a === 'browse') { role = 'browse'; store.set('hp-role', role); browse(); }
    else if (a === 'fast') fast();
    else if (a === 'tour') stop(0);
    else if (a === 'next') stop((stop.i || 0) + 1);
    else if (a === 'end') endTour(false);
    else if (a === 'end-done') endTour(true);
    else if (a === 'close') closeBig();
    else if (a.startsWith('qa:')) {
      const id = a.slice(3), row = QA.find((x) => x[0] === id), box = bubble.querySelector('.pn-a');
      bubble.querySelectorAll('.pn-q').forEach((q) => { const on = q === act && q.getAttribute('aria-expanded') !== 'true'; q.setAttribute('aria-expanded', on); q.classList.toggle('on', on); });
      const open1 = act.classList.contains('on');
      box.hidden = !open1; box.innerHTML = open1 && row ? row[2] : '';
      clearTimeout(bigT); bigT = setTimeout(closeBig, 30000);   // reading an answer: he waits longer
      return;
    }
    else if (a === 'copy-email') {
      (navigator.clipboard ? navigator.clipboard.writeText(EMAIL) : Promise.reject()).then(() => { act.innerHTML = 'Copied! <b>' + esc(EMAIL) + '</b> ✓'; }, () => { location.href = 'mailto:' + EMAIL; });
      return;
    }
    else if (a === 'dm-on') { closeBig(); dispatchEvent(new Event('hp:dm')); }
    else if (a === 'fx-a') { closeBig(); dispatchEvent(new CustomEvent('hp:fx', { detail: { key: 'a' } })); }
    else if (a === 'go-top') { closeBig(); scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' }); }
    else if (a.startsWith('go:')) { const k = a.slice(3); if (touring) endTour(false); closeBig(); goTo(SEC().find((x) => keyOf(x) === k)); }
    else if (a === 'go-work') { closeBig(); goTo(document.querySelector('#portfolio .project') || document.getElementById('portfolio')); setTimeout(() => say(`PAWS is a <b>good</b> place to start${nm()}`, 3200), 1300); }
    else if (a === 'go-contact') { closeBig(); goTo(document.getElementById('contact')); }
    else if (a === 'resume') { closeBig(); goTo(resumeEl); }
  });
  bubble.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (touring) endTour(false); else closeBig(); } });
  addEventListener('scroll', () => { if (!touring && bubble.classList.contains('big') && Math.abs(scrollY - bigY) > 240) closeBig(); }, { passive: true });
  // a click or tap anywhere outside him and his note puts the note away (and ends a tour)
  addEventListener('pointerdown', (e) => {
    if (me.contains(e.target)) return;
    if (bubble.classList.contains('on')) hush = performance.now() + 8000;
    if (touring) { endTour(false); return; }
    if (bubble.classList.contains('big')) closeBig();
    else if (bubble.classList.contains('on')) { clearTimeout(sayT); bubble.classList.remove('on'); }
  }, true);

  // 2 · remember where the reader got to, and offer to go back there next visit
  let saveT = 0, resumeEl = null;
  addEventListener('scroll', () => {
    if (saveT || CFG) return;
    saveT = setTimeout(() => { saveT = 0; const { k } = here(); store.set('hp-last', JSON.stringify({ k, t: Date.now() })); }, 1000);
  }, { passive: true });
  function offerResume() {
    let last = null, fresh = false;
    try { last = JSON.parse(store.get('hp-last') || 'null'); fresh = !sessionStorage.getItem('hp-visit'); sessionStorage.setItem('hp-visit', '1'); } catch (e) {}
    if (!fresh || !last || ['home', 'foot'].includes(last.k) || Date.now() - last.t < 60000 || scrollY > 200) return;
    resumeEl = document.getElementById(last.k);
    if (!resumeEl) return;
    greeted = true;
    setTimeout(() => open(`<b class="hi">${hello()}</b><span class="what">Welcome back! Last time you got as far as <b>${esc(label(last.k))}</b>. Pick up where you left off?</span>
      <span class="say-chips">${btn('resume', 'Take me back there', 'main')}${btn('close', 'Start fresh')}</span>`, 'ask', 15000), 2200);
  }

  // 6 · lingering in one place for a long while: a gentle "looking for something?"
  let stuckN = 0;
  const stuckSeen = new Set();
  setInterval(() => {
    if (CFG || !shown || !ok() || touring || bubble.classList.contains('on') || stuckN >= 2 || document.hidden) return;
    if (performance.now() - lastScroll < 30000) return;
    const { k } = here();
    if (['home', 'contact', 'foot'].includes(k) || stuckSeen.has(k)) return;
    if (document.activeElement && document.activeElement.closest('input, textarea, select, .pp')) return;
    stuckSeen.add(k); stuckN++;
    open(`<b class="hi">Looking for something${nm()}?</b><span class="say-chips">${btn('go-work', 'The work', 'main')}${btn('go-contact', 'How to reach him')}</span>${link('close', 'nah, just reading')}`, 'ask', 12000);
  }, 5000);

  function apply() {
    const on = ok() && shown;
    html.classList.toggle('mini-on', on);
    if (on) { measure(); kick(); }
  }
  // he drops in once the hero has finished building (never during the intro)
  function start() {
    if (shown || html.classList.contains('studio-on') || html.classList.contains('intro-pending')) return;
    if (!CFG && html.classList.contains('js') && !hero.classList.contains('s4')) return;
    shown = true;
    document.body.append(rail, me);
    // start on the ledge that matches where the reader is
    measure();
    c = 0; while (c < S.length - 1 && S[c + 1].y - scrollY < innerHeight - 150) c++;
    y = -60; vy = 4; said.add(S[c].key === 'home' || (CFG && c === 0) ? '' : S[c].key);
    apply();
    if (ok() && !CFG) offerResume();
  }
  if (hero) new MutationObserver(() => setTimeout(start, 900)).observe(hero, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(() => setTimeout(start, 900)).observe(html, { attributes: true, attributeFilter: ['class'] });
  setTimeout(start, 1200);

  // a cameo in the last frame: he flies in from the corner towing a thank-you banner, lands, and
  // takes high fives from the reader
  if (CFG && CFG.cameo) {
    const stage = document.querySelector(CFG.cameo);
    if (stage) {
      stage.querySelector('.mh-big').innerHTML = svg;
      const banner = stage.querySelector('.banner b'), hi = stage.querySelector('.hi5'), count = stage.querySelector('.hi5-count');
      const name = () => (guest ? `, ${guest}` : '');
      new IntersectionObserver(([e], o) => {
        if (!e.isIntersecting) return;
        o.disconnect();
        banner.textContent = `Thanks for reading${name()}! ${CFG.emoji || '🐾'}`;
        stage.classList.add('fly');
        setTimeout(() => stage.classList.add('landed'), still() ? 0 : 2000);
      }, { threshold: 0.4 }).observe(stage);
      // the edge Little H steps aside while this one is on stage
      new IntersectionObserver(([e]) => html.classList.toggle('mini-cameo', e.isIntersecting), { threshold: 0.3 }).observe(stage);
      let n = 0;
      hi.addEventListener('click', () => {
        n++;
        stage.classList.add('landed');
        stage.classList.remove('slap'); void stage.offsetWidth; stage.classList.add('slap');
        count.textContent = n === 1 ? 'Up high! 1 high five ✋' : `${n} high fives 🙌`;
        banner.textContent = n === 1 ? `You rock${name()}! ✋` : n < 5 ? `Again${name()}? 🙌` : 'Best reader ever 🏆';
        dispatchEvent(new CustomEvent('paws:burst'));
      });
    }
  }

  // index.html?tour=1 (the moodboard's game links here): start the tour once the page has settled
  if (!CFG && ok() && new URLSearchParams(location.search).has('tour')) addEventListener('load', () => setTimeout(() => { greeted = true; stop(0); }, 2400));

  addEventListener('resize', apply);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (shown) { measure(); kick(); } });   // the name's size settles once its font loads
  addEventListener('hp:calm', apply);
  if (window.ResizeObserver) new ResizeObserver(() => { if (shown && ok()) { measure(); kick(); } }).observe(document.body);
})();

} catch (e) { console.error('[site.js] mini.js', e); }
;
/* layers.js */
try {
/* Phone menu: the page as Figma's layers panel. The current section is the selected layer,
   the version-history scrubber and the theme / accessibility buttons live in its footer,
   so nothing floats over the page on a phone. Below 861px only; on wider screens the
   tab bar does this job. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const panel = $('#lp'), dim = $('.lp-dim'), html = document.documentElement;
  if (!panel) return;
  const openers = $$('.lp-open, .lp-cur');
  const cur = $('.lp-cur span');
  const links = $$('.lp-layers a');
  const reduce = () => html.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lastFocus = null, hideT = 0;

  // reading times come from the same counts the sections show ("⏱ 1 min read")
  const fillTimes = () => links.forEach((a) => {
    const sec = document.getElementById(a.dataset.sec), rt = $('.lp-rt', a);
    if (sec && sec.dataset.read && rt) rt.textContent = sec.dataset.read.replace(' read', '');
  });

  function open() {
    clearTimeout(hideT); fillTimes(); mark(true);
    lastFocus = document.activeElement;
    panel.hidden = false; dim.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => html.classList.add('lp-on')));
    html.classList.add('lp-lock');
    openers.forEach((b) => b.setAttribute('aria-expanded', 'true'));
    const on = $('.lp-layers a.on') || $('.lp-x');
    setTimeout(() => { on.focus({ preventScroll: true }); on.scrollIntoView({ block: 'nearest' }); }, reduce() ? 0 : 60);
  }
  function close(back = true) {
    html.classList.remove('lp-on', 'lp-lock');
    openers.forEach((b) => b.setAttribute('aria-expanded', 'false'));
    hideT = setTimeout(() => { panel.hidden = true; dim.hidden = true; }, reduce() ? 0 : 320);
    if (back && lastFocus) lastFocus.focus({ preventScroll: true });
  }
  const isOpen = () => html.classList.contains('lp-on');
  openers.forEach((b) => b.addEventListener('click', () => (isOpen() ? close() : open())));
  $('.lp-x').addEventListener('click', () => close());
  dim.addEventListener('click', () => close());
  addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    if (e.key === 'Tab') {   // keep focus inside the panel while it is open
      const f = $$('a, button', panel).filter((x) => x.offsetParent);
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  // swipe the panel back to the left to close it
  let sx = null;
  panel.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
  panel.addEventListener('touchend', (e) => { if (sx !== null && sx - e.changedTouches[0].clientX > 60) close(); sx = null; }, { passive: true });
  // picking a layer closes the panel first, then the page scrolls to it
  $$('.lp-layers a, .lp-pages a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const t = document.getElementById(a.getAttribute('href').slice(1));
    if (!t) return;
    e.preventDefault(); close(false);
    setTimeout(() => {
      t.scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth' });
      history.replaceState(null, '', a.getAttribute('href'));
      // sections above can grow while they build, so land exactly once the scroll settles
      let done = false;
      const settle = () => { if (done) return; done = true; if (Math.abs(t.getBoundingClientRect().top - 60) > 40) t.scrollIntoView(); };
      addEventListener('scrollend', settle, { once: true });
      setTimeout(settle, 2500);
    }, reduce() ? 0 : 200);
  }));
  addEventListener('resize', () => { if (isOpen() && innerWidth > 860) close(false); });

  // the selected layer and the pill in the bar follow the section in view
  let curId = '';
  function mark(force) {
    const y = innerHeight * 0.4;
    const sec = $$('main section[id]').find((s) => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; });
    const id = sec ? sec.id : 'home';
    if (id === curId && !force) return;
    curId = id;
    let name = 'Home';
    links.forEach((a) => {
      const on = a.dataset.sec === id;
      a.classList.toggle('on', on);
      if (on) { a.setAttribute('aria-current', 'location'); name = $('b', a).textContent; } else a.removeAttribute('aria-current');
    });
    if (cur) cur.textContent = name;
    $('.lp-cur')?.setAttribute('aria-label', `In ${name}. Open the sections menu`);
  }
  addEventListener('scroll', () => requestAnimationFrame(() => mark()), { passive: true });
  mark();

  // version history: the same scrubber as the desktop HUD, as five segments
  const scrub = $('#vh'), out = $('.lp-vh output'), segs = $$('.lp-seg button');
  const NAMES = ['Wireframe', 'Typography', 'Colour', 'Imagery', 'Polish'];
  const sync = () => {
    const v = scrub ? +scrub.value : 4;
    segs.forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.v === v)));
    if (out) out.textContent = NAMES[v];
  };
  segs.forEach((b) => b.addEventListener('click', () => {
    if (!scrub) return;
    scrub.value = b.dataset.v; scrub.dispatchEvent(new Event('input', { bubbles: true })); sync();
  }));
  scrub?.addEventListener('input', sync);

  // theme and accessibility reuse the real controls, which stay hidden on phones
  $('.lp-theme').addEventListener('click', () => $('.theme-btn')?.click());
  $('.lp-a11y').addEventListener('click', () => { close(false); setTimeout(() => $('.a11y-btn')?.click(), reduce() ? 0 : 250); });
})();

} catch (e) { console.error('[site.js] layers.js', e); }
;
/* lang.js */
try {
// EN / FR switch in the top bar. It shows the other language, the way Canadian sites do.
(() => {
  document.querySelectorAll('.lang-btn').forEach((b) => b.addEventListener('click', () => {
    const to = document.documentElement.lang === 'fr-CA' ? 'en' : 'fr';
    try { localStorage.setItem('hp-lang', to); } catch (e) {}
    try { sessionStorage.setItem('hp-studio-seen', '1'); } catch (e) {}   // changing language should not replay the intro
    const here = [...document.querySelectorAll('main section[id], .cs-canvas > .fr[id]')].filter((s) => s.getBoundingClientRect().top < innerHeight * .4).pop();
    const u = new URL(location.href); u.searchParams.set('lang', to); u.hash = here && !/^(home|creative)$/.test(here.id) ? here.id : '';
    location.href = u.href;
  }));
})();

} catch (e) { console.error('[site.js] lang.js', e); }