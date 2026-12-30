/* Hive Builds: the building that is the case study. The floor you're reading has its lights on
   (like HiveBuilds' occupancy lighting); the lobby's tower and the elevator panel follow along.
   Plus the fault panel, persona and journey tabs, and the control room's modules. */
(() => {
  const html = document.documentElement;
  const calm = () => html.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const floors = [...document.querySelectorAll('.cs-canvas > .fr')];
  const N = floors.length;

  /* ---------- the tower in the lobby: one row of windows per floor ---------- */
  const tw = document.querySelector('.tw-floors');
  if (tw) {
    const top = 56, h = (384 - 12 - top) / N;
    tw.innerHTML = floors.map((f, i) => {
      const y = top + (N - 1 - i) * h;                         // the lobby at the bottom, the roof at the top
      const wins = [0, 1, 2, 3, 4].map((k) => `<rect x="${62 + k * 44}" y="${(y + 4).toFixed(1)}" width="30" height="${(h - 10).toFixed(1)}" rx="2"/>`).join('');
      return `<g data-i="${i}">${wins}<text x="${50}" y="${(y + h / 2 + 4).toFixed(1)}" text-anchor="middle">${f.dataset.floor}</text></g>`;
    }).join('');
  }

  /* ---------- the elevator panel ---------- */
  const lift = document.querySelector('.lift');
  const list = lift && lift.querySelector('.lift-f');
  if (list) {
    list.innerHTML = floors.slice().reverse().map((f) => `<li><a href="#${f.id}" aria-label="${f.dataset.name.replace(/&amp;/g, '&')}">${f.dataset.floor}</a></li>`).join('');
    lift.querySelector('.lift-all').textContent = N;
  }
  const btns = list ? [...list.querySelectorAll('a')] : [];
  const pct = lift && lift.querySelector('.lift-pct');
  let current = -1, shown = 0, target = 0, raf = 0;
  const disp = document.querySelector('.ld'), dn = disp && disp.querySelector('.ld-n'), dt = disp && disp.querySelector('.ld-t');
  let prev = -1;

  // counting the saving up: with one floor lit out of N, the empty floors' lights aren't used
  const count = () => {
    raf = 0;
    shown += (target - shown) * (calm() ? 1 : 0.08);
    if (Math.abs(target - shown) < 0.4) shown = target;
    if (pct) pct.textContent = Math.round(shown) + '%';
    if (shown !== target) raf = requestAnimationFrame(count);
  };

  function light(i) {
    if (i === current) return;
    current = i;
    floors.forEach((f, k) => f.classList.toggle('lit', k === i));
    if (tw) tw.querySelectorAll('g').forEach((g) => g.classList.toggle('lit', +g.dataset.i === i));
    const id = floors[i].id;
    btns.forEach((b) => { const on = b.getAttribute('href') === '#' + id; b.classList.toggle('here', on); b.parentElement.classList.toggle('cur', on); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    // the floor display at the top: new number flips in, the arrow shows which way you're riding
    if (disp) {
      const f = floors[i], up = prev < 0 || i > prev;
      disp.classList.toggle('down', !up);
      dn.textContent = f.dataset.floor;
      dt.textContent = f.dataset.name.replace(/&amp;/g, '&').split(' · ').slice(1).join(' · ') || f.dataset.name;
      disp.classList.toggle('roof', f.dataset.floor === 'R');
      if (!calm() && prev >= 0) { disp.classList.remove('flip'); void disp.offsetWidth; disp.classList.add('flip'); }
    }
    prev = i;
    target = Math.round((1 - 1 / N) * 100);
    if (!raf) raf = requestAnimationFrame(count);
  }
  // the floor whose body crosses the middle of the screen is the one you're on
  const pick = () => {
    const mid = innerHeight * 0.45;
    let best = 0;
    floors.forEach((f, k) => { const r = f.getBoundingClientRect(); if (r.top < mid) best = k; });
    light(best);
  };
  addEventListener('scroll', pick, { passive: true });
  addEventListener('resize', pick);
  pick();

  /* ---------- floor 1 · switch HiveBuilds on and the faults clear, one by one ---------- */
  const faults = document.querySelector('.faults');
  if (faults) {
    const go = faults.querySelector('.fault-go'), say = faults.querySelector('.fault-s'), items = [...faults.querySelectorAll('.fault-l li')];
    let timers = [];
    go.addEventListener('click', () => {
      const on = go.getAttribute('aria-pressed') !== 'true';
      go.setAttribute('aria-pressed', on);
      go.textContent = on ? 'Switch it off again' : 'Switch HiveBuilds on';
      timers.forEach(clearTimeout); timers = [];
      faults.dataset.state = on ? 'on' : 'off';
      items.forEach((li) => li.classList.remove('ok'));
      if (!on) { say.innerHTML = `<b>${items.length} faults</b> on the panel`; return; }
      items.forEach((li, k) => timers.push(setTimeout(() => {
        li.classList.add('ok');
        const left = items.length - k - 1;
        say.innerHTML = left ? `<b>${left} fault${left === 1 ? '' : 's'}</b> left` : '<b>All clear</b> every fault has a fix';
      }, calm() ? 0 : 260 * (k + 1))));
    });
  }

  /* ---------- tabs: personas and the journey ---------- */
  function tabs(listEl, onPick) {
    if (!listEl) return;
    const ts = [...listEl.querySelectorAll('[role="tab"]')];
    const pickTab = (t, focus) => {
      ts.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; });
      onPick(t); if (focus) t.focus();
    };
    ts.forEach((t) => t.addEventListener('click', () => pickTab(t)));
    listEl.addEventListener('keydown', (e) => {
      const i = ts.indexOf(document.activeElement); if (i < 0) return;
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      let n = null;
      if (d) n = (i + d + ts.length) % ts.length; else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = ts.length - 1;
      if (n === null) return;
      e.preventDefault(); pickTab(ts[n], true);
    });
  }
  tabs(document.querySelector('.hp-tabs'), (t) => {
    document.querySelectorAll('.hp-p').forEach((p) => { p.hidden = p.id !== t.getAttribute('aria-controls'); });
  });
  tabs(document.querySelector('.jr-stops'), (t) => {
    document.querySelectorAll('.jr-c').forEach((c) => { c.hidden = c.dataset.s !== t.dataset.s; });
  });

  /* ---------- floor 7 · the control room: switch modules on ---------- */
  const ctl = document.querySelector('.ctl');
  if (ctl) {
    const mods = [...ctl.querySelectorAll('.mod')], c = document.querySelector('.ctl-c');
    ctl.addEventListener('click', (e) => {
      const m = e.target.closest('.mod'); if (!m) return;
      m.setAttribute('aria-pressed', m.getAttribute('aria-pressed') !== 'true');
      const n = mods.filter((x) => x.getAttribute('aria-pressed') === 'true').length;
      c.innerHTML = n === mods.length ? '<b>All 12 on</b> the whole building, in one place' : `<b>${n} of ${mods.length}</b> modules on`;
    });
  }
})();

/* floor 9 · point at a note and its pin on the screen lights up */
(() => {
  document.querySelectorAll('.scr').forEach((f) => {
    const pins = f.querySelectorAll('.pin');
    if (!pins.length) return;
    const set = (n) => {
      pins.forEach((p) => p.classList.toggle('on', p.dataset.n === n));
      f.querySelectorAll('.scr-n li').forEach((l) => l.classList.toggle('on', l.dataset.n === n));
    };
    f.querySelectorAll('.scr-n li').forEach((l) => {
      l.addEventListener('pointerenter', () => set(l.dataset.n));
      l.addEventListener('pointerleave', () => set(null));
      l.addEventListener('click', () => set(l.classList.contains('on') ? null : l.dataset.n));
    });
  });
})();

/* the roof: the visitor's name in lights. The name only lives in this browser (localStorage), like the letter on the home page. */
(() => {
  const sign = document.querySelector('.rf-sign'), form = document.querySelector('.rf-name');
  if (!sign) return;
  const clean = (v) => (v || '').replace(/[<>&"'`]/g, '').trim().slice(0, 16);
  let guest = '';
  try { guest = clean(localStorage.getItem('hp-guest')); } catch (e) {}
  const bulbs = (el, text, from) => {
    el.innerHTML = '';
    [...text].forEach((ch, k) => {
      const s = document.createElement('span');
      if (ch === ' ') s.className = 'sp'; else { s.className = 'b'; s.textContent = ch; s.style.setProperty('--i', from + k); }
      el.append(s);
    });
  };
  function draw() {
    const FR = document.documentElement.lang === 'fr-CA', l1 = guest ? (FR ? 'MERCI,' : 'THANK YOU,') : FR ? 'MERCI DE' : 'THANKS FOR', l2 = guest ? guest.toUpperCase() + '!' : FR ? 'VOTRE VISITE!' : 'VISITING!';
    sign.style.setProperty('--n', Math.max(l1.length, l2.length, 8));
    bulbs(sign.querySelector('.rf-l1'), l1, 0);
    bulbs(sign.querySelector('.rf-l2'), l2, l1.length);
    sign.setAttribute('aria-label', guest ? `A rooftop sign in lights: Thank you, ${guest}!` : 'A rooftop sign in lights: Thanks for visiting!');
    document.querySelectorAll('[data-guest]').forEach((el) => { el.textContent = guest ? `, ${guest}` : ''; });
    // the name field is only for visitors who haven't given one yet (e.g. they came straight to this case study)
    if (form) form.hidden = !!guest;
  }
  const relight = () => { sign.classList.remove('on'); void sign.offsetWidth; sign.classList.add('on'); };
  draw();
  // the lights come on when you reach the roof
  new IntersectionObserver((es, io) => { if (es.some((e) => e.isIntersecting)) { sign.classList.add('on'); io.disconnect(); } }, { threshold: 0.5 }).observe(sign);
  if (form) form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = clean(form.n.value);
    if (!v) { form.n.focus(); return; }
    guest = v;
    try { localStorage.setItem('hp-guest', v); } catch (err) {}
    form.n.value = '';
    draw(); relight();
  });
})();
