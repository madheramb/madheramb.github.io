/* Elderly Watch case study: the care circle, the risk board filter, sitemap search,
   text-size previews, and a clickable Elderly Watch app (menu, medication doses,
   a press-and-hold SOS, and a video call). Everything here is local to the page. */
(() => {
  const STILL = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const press = (group, btn) => group.forEach((b) => b.setAttribute('aria-pressed', b === btn));

  // ---------- one day: the light changes, the clock moves and a heartbeat runs down the page ----------
  const canvas = document.querySelector('.cs-canvas'), hours = [...document.querySelectorAll('.fr[data-hour]')];
  const clk = document.querySelector('.ew-clock'), beat = document.querySelector('.ew-pulse');
  const SKY = [[6, 36, 29, 66], [7, 122, 100, 150], [8, 150, 160, 200], [11, 158, 190, 220], [14, 172, 200, 224], [16.5, 206, 170, 160], [18, 176, 116, 128], [19, 92, 72, 120], [20.5, 44, 36, 80], [22, 26, 21, 48], [29, 26, 21, 48], [31, 132, 112, 168]];
  const mix = (h) => { let i = SKY.findIndex((x) => x[0] > h); if (i < 1) i = i < 0 ? SKY.length - 1 : 1; const a = SKY[i - 1], b = SKY[i], k = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0]))); return [1, 2, 3].map((n) => Math.round(a[n] + (b[n] - a[n]) * k)); };
  let dq = 0;
  function day() {
    dq = 0;
    const mid = innerHeight * 0.45;
    const tops = hours.map((f) => f.getBoundingClientRect().top - mid);
    let i = 0; tops.forEach((t, n) => { if (t <= 0) i = n; });
    const h0 = +hours[i].dataset.hour, h1 = hours[i + 1] ? +hours[i + 1].dataset.hour : h0;
    const k = hours[i + 1] ? Math.max(0, Math.min(1, -tops[i] / (tops[i + 1] - tops[i]))) : 0;
    // at the very top it is exactly six o'clock
    const k0 = i === 0 && tops[1] ? Math.max(0, Math.min(1, scrollY / (scrollY + tops[1]))) : k;
    const h = h0 + (h1 - h0) * k0;
    canvas.style.setProperty('--sky', `rgb(${mix(h)})`);
    // the clock shows whole quarter hours, so it ticks instead of spinning
    const q = Math.round(h * 4) / 4 % 24, hh = Math.floor(q), mm = Math.round((q - hh) * 60);
    clk.querySelector('b').textContent = `${hh % 12 || 12}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'am' : 'pm'}`;
    clk.classList.toggle('night', q < 6.5 || q >= 19);
    const r = canvas.getBoundingClientRect();
    beat.style.setProperty('--y', Math.max(0, Math.min(r.height, innerHeight * 0.62 - r.top)) + 'px');
  }
  const dayQ = () => { if (!dq) dq = requestAnimationFrame(day); };
  addEventListener('scroll', dayQ, { passive: true }); addEventListener('resize', dayQ); day();

  // summary
  const sum = document.querySelector('.ew-sum');
  document.querySelectorAll('[data-sum]').forEach((b) => b.addEventListener('click', () => sum.showModal()));
  sum.addEventListener('click', (e) => { if (e.target === sum || e.target.closest('.sum-x, [data-close]')) sum.close(); });

  // ---------- 7 am: one small job, the way many older adults experience it ----------
  const sim = document.querySelector('.sim');
  if (sim) {
    const $ = (q) => sim.querySelector(q);
    const go = $('.sim-go'), opts = [...sim.querySelectorAll('.sim-opts button')], say2 = $('.sim-say'), scr = $('.sim-scr'), dev = $('.sim-dev'), cur = $('.sim-cur');
    const next = $('.sim-next'), again = $('.sim-again'), score = $('.sim-score');
    // people who already use these settings don't need a simulation put on top of them
    const own = matchMedia('(prefers-contrast: more), (forced-colors: active)').matches;
    let on = false, miss = 0, done = false, raf = 0, px = 0, py = 0, inside = false, fx = 0, fy = 0;
    const use = (o) => on && opts.find((b) => b.dataset.o === o).getAttribute('aria-pressed') === 'true';
    const paint = () => {
      sim.classList.toggle('on', on); sim.classList.toggle('blur', use('blur')); sim.classList.toggle('pale', use('pale')); sim.classList.toggle('shake', use('shake') && !STILL());
      go.setAttribute('aria-pressed', on); go.textContent = on ? '✕ Back to my own eyes' : '👁 See it through older eyes'; $('.sim-opts').hidden = !on;
    };
    const set = (v) => {
      on = v; miss = 0; done = false; paint();
      say2.innerHTML = on ? (own ? 'You already use contrast settings on this device, so only turn on what helps.' : 'Now confirm the tablet. Don’t rush.') : 'Simulation off. <kbd>Esc</kbd> works any time too.';
      if (!on) cur.classList.remove('show');
    };
    go.addEventListener('click', () => { if (!on && own) opts.forEach((b) => b.setAttribute('aria-pressed', 'false')); set(!on); });
    opts.forEach((b) => b.addEventListener('click', () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); paint(); }));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && on) set(false); });
    new IntersectionObserver(([e]) => { if (!e.isIntersecting && on) set(false); }).observe(sim);
    const stage = () => sim.dataset.stage;
    function hit(el) {
      const b = el && el.closest('[data-ok], [data-x], .sim-scr');
      if (!b || done) return;
      if (b.matches('[data-ok]')) {
        done = true;
        const n = miss + 1, t = `${n} ${n === 1 ? 'try' : 'tries'}`;
        score.hidden = false; $(`[data-r="${stage()}"]`).textContent = t;
        scr.classList.remove('yes'); void scr.offsetWidth; scr.classList.add('yes');
        if (stage() === 'old') { say2.innerHTML = on ? (miss ? `Done, after <b>${miss} miss${miss === 1 ? '' : 'es'}</b>. Now imagine that three times a day.` : 'Done first time. Now imagine it three times a day, without anyone to ask.') : 'Easy, with your own eyes and hands. Try it the other way too.'; next.hidden = false; }
        else { say2.innerHTML = 'Big target, big type, strong contrast, one job per screen. That’s the whole idea.'; again.hidden = false; }
      } else {
        miss++;
        scr.classList.remove('no'); void scr.offsetWidth; scr.classList.add('no');
        say2.innerHTML = b.dataset.x ? `Oops: that was <b>${b.dataset.x}</b>. ${miss} miss${miss === 1 ? '' : 'es'} so far.` : `Missed the button. ${miss} miss${miss === 1 ? '' : 'es'} so far.`;
      }
    }
    // unsteady hands: the pointer you see wanders around your real one, and that is where the tap lands
    const loop = (t) => {
      if (!inside || !sim.classList.contains('shake')) { cur.classList.remove('show'); raf = 0; return; }
      const s = t / 1000, r = dev.getBoundingClientRect();
      fx = px + Math.sin(s * 21) * 12 + Math.sin(s * 13.7 + 1) * 11 + Math.sin(s * 3.1) * 8; fy = py + Math.cos(s * 19) * 11 + Math.sin(s * 11.3 + 2) * 10 + Math.cos(s * 2.7) * 8;
      cur.style.transform = `translate(${fx - r.left}px, ${fy - r.top}px)`; cur.classList.add('show');
      raf = requestAnimationFrame(loop);
    };
    scr.addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; px = e.clientX; py = e.clientY; inside = true; if (!raf && sim.classList.contains('shake')) raf = requestAnimationFrame(loop); });
    scr.addEventListener('pointerleave', () => { inside = false; });
    scr.addEventListener('click', (e) => {
      // keyboard presses are exact; only a pointer gets the unsteady landing
      let el = e.target;
      if (e.detail > 0 && sim.classList.contains('shake')) {
        const touch = e.pointerType === 'touch', a = Math.random() * 6.28, d = 6 + Math.random() * 18;
        const x = touch ? e.clientX + Math.cos(a) * d : fx || e.clientX, y = touch ? e.clientY + Math.sin(a) * d : fy || e.clientY;
        el = document.elementFromPoint(x, y);
        if (!el || !scr.contains(el)) el = scr;
      }
      hit(el);
    });
    const show = (st) => { sim.dataset.stage = st; $('.old').hidden = st !== 'old'; $('.new').hidden = st !== 'new'; miss = 0; done = false; };
    next.addEventListener('click', () => { show('new'); next.hidden = true; if (!on && !own) { set(true); } say2.textContent = 'Same eyes, same hands, same tablet.'; });
    again.addEventListener('click', () => { show('old'); again.hidden = true; score.hidden = true; sim.querySelectorAll('[data-r]').forEach((x) => { x.textContent = '–'; }); set(false); go.focus({ preventScroll: true }); });
    paint();
  }

  // ---------- care circle ----------
  const nodes = [...document.querySelectorAll('.c-node')];
  const say = document.querySelector('.circle-say');
  nodes.forEach((n) => n.addEventListener('click', () => {
    press(nodes, n);
    say.innerHTML = `<b>${n.dataset.t}</b><p>${n.dataset.d}</p>`;
    say.classList.remove('pop'); void say.offsetWidth; say.classList.add('pop');
  }));

  // ---------- risk board filter ----------
  const fbtn = [...document.querySelectorAll('.risk-filter button')];
  const risks = [...document.querySelectorAll('.risks li')];
  const rn = document.querySelector('.risk-n');
  fbtn.forEach((b) => b.addEventListener('click', () => {
    press(fbtn, b);
    const f = b.dataset.f;
    let n = 0;
    risks.forEach((r) => { const on = f === 'all' || r.dataset.c === f; r.classList.toggle('dim', !on); if (on) n++; });
    rn.textContent = `${n} risk${n === 1 ? '' : 's'}`;
  }));

  // ---------- sitemap search ----------
  const find = document.querySelector('.map-find input');
  const groups = [...document.querySelectorAll('.sitemap details')];
  const mapN = document.querySelector('.map-n');
  groups.forEach((g) => g.querySelectorAll('li').forEach((li) => { li.dataset.t = li.textContent; }));
  const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');   // “pression arterielle” also finds “artérielle”
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  if (find) find.addEventListener('input', () => {
    const q = fold(find.value.trim());
    let hits = 0;
    groups.forEach((g) => {
      const title = fold(g.querySelector('summary').textContent);
      let any = false;
      g.querySelectorAll('li').forEach((li) => {
        const t = li.dataset.t, i = q ? fold(t).indexOf(q) : -1;
        li.classList.toggle('found', i >= 0);
        li.innerHTML = i >= 0 ? esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + q.length)) + '</mark>' + esc(t.slice(i + q.length)) : esc(t);
        if (i >= 0) { any = true; hits++; }
      });
      g.classList.toggle('miss', !!q && !any && !title.includes(q));
      if (q && any) g.open = true;
    });
    mapN.textContent = q ? (hits ? `${hits} screen${hits === 1 ? '' : 's'} found` : 'No match') : '13 sections';
  });

  // ---------- 9 am: what the call leaves unsaid ----------
  const un = document.querySelector('.cl-un');
  if (un) un.addEventListener('click', () => { const v = un.getAttribute('aria-pressed') !== 'true'; un.setAttribute('aria-pressed', v); un.textContent = v ? 'Just what they say' : 'Hear what they don’t say'; un.closest('.callf').classList.toggle('heard', v); });

  // ---------- 1 pm: open the compartments ----------
  const pb = [...document.querySelectorAll('.pill-b')], pall = document.querySelector('.pill-all');
  const pset = (b, v) => b.setAttribute('aria-expanded', v);
  pb.forEach((b) => b.addEventListener('click', () => { pset(b, b.getAttribute('aria-expanded') !== 'true'); label(); }));
  const label = () => { if (pall) pall.textContent = pb.every((b) => b.getAttribute('aria-expanded') === 'true') ? 'Close all' : 'Open all'; };
  if (pall) pall.addEventListener('click', () => { const v = !pb.every((b) => b.getAttribute('aria-expanded') === 'true'); pb.forEach((b, n) => setTimeout(() => { pset(b, v); label(); }, STILL() ? 0 : n * 55)); });

  // ---------- 5 pm: switch on a room ----------
  const hb = [...document.querySelectorAll('.hs-b')], hsay = document.querySelector('.hs-say');
  hb.forEach((b) => b.addEventListener('click', () => {
    press(hb, b);
    document.querySelectorAll('.rm').forEach((r) => r.classList.toggle('lit', r.dataset.r === b.dataset.r));
    b.closest('.house').classList.add('dim');
    const l = b.dataset.l.split('|');
    hsay.innerHTML = `<b>${b.textContent.replace(/^\S+?(?=[A-Z])/u, '')}</b><p>${l.length} screen${l.length === 1 ? '' : 's'}: ${l.join(' · ')}</p>`;
    hsay.classList.remove('pop'); void hsay.offsetWidth; hsay.classList.add('pop');
  }));

  // ---------- 8 pm: text size and contrast for the whole page ----------
  document.querySelectorAll('.knobs [data-k]').forEach((g) => {
    const bs = [...g.querySelectorAll('button')], root = document.body, ks = document.querySelector('.knob-say');
    bs.forEach((b) => b.addEventListener('click', () => {
      press(bs, b);
      const y = g.getBoundingClientRect().top;
      if (g.dataset.k === 'size') { root.classList.toggle('big1', b.dataset.v === '1'); root.classList.toggle('big2', b.dataset.v === '2'); } else root.classList.toggle('hicon', b.dataset.v === '1');
      // keep these controls where they were, because everything above just changed height
      window.scrollBy({ top: g.getBoundingClientRect().top - y, behavior: 'instant' });
      ks.textContent = root.matches('.big1, .big2, .hicon') ? 'The whole page just changed. Scroll up or down and see.' : 'Back to the standard page.';
      dayQ();
    }));
  });

  // ---------- 2 am: the same night, twice ----------
  const ff = document.querySelector('.fallf');
  if (ff) {
    const RUN = {
      a: [['2:04 am', 'Mary gets up for some water.'], ['2:05 am', 'She falls. Her phone is in the other room.'], ['3:30 am', 'She can’t reach anyone.'], ['5:00 am', 'David is asleep. Nobody knows.'], ['7:00 am', 'It’s morning, and still nobody knows.']],
      b: [['2:04 am', 'Mary gets up for some water.'], ['2:05 am', 'She falls. Her watch notices.'], ['Then', 'Ten seconds to cancel, in case she’s all right. She doesn’t cancel.'], ['Then', 'Her emergency contacts are alerted, with her location.'], ['Then', 'David’s phone lights up. He knows, and he’s already calling.']],
    };
    const fsay = ff.querySelector('.fl-say'), fb = [...ff.querySelectorAll('[data-run]')].filter((b) => b.tagName === 'BUTTON');
    let ft = 0;
    const go2 = (k) => {
      clearTimeout(ft); fb.forEach((b) => b.setAttribute('aria-pressed', b.dataset.run === k));
      ff.dataset.run = k; let n = 0;
      const step = () => {
        ff.dataset.step = n + 1;
        fsay.innerHTML = `<b>${RUN[k][n][0]}</b>${RUN[k][n][1]}`;
        fsay.classList.remove('pop'); void fsay.offsetWidth; fsay.classList.add('pop');
        n++;
        if (n < 5) ft = setTimeout(step, STILL() ? 2600 : 3000);
      };
      step();
    };
    fb.forEach((b) => b.addEventListener('click', () => go2(b.dataset.run)));
    new IntersectionObserver(([x]) => { if (!x.isIntersecting) clearTimeout(ft); }).observe(ff);
  }

  // ---------- 7 am: Mary calls ----------
  const callEl = document.querySelector('.mcall');
  if (callEl) {
    let nm = ''; try { nm = (localStorage.getItem('hp-guest') || '').replace(/[<>&"'`]/g, '').slice(0, 16); } catch (x) {}
    const rs = callEl.querySelector('.ring-s'), ra = callEl.querySelector('.ring-a');
    const SAY = [`Good morning${nm ? `, ${nm}` : ''}!`, 'Thank you for spending the day with me.', 'It helps to know somebody is there.', 'Now go and have a lovely day. 💜'];
    let rt = 0;
    const end2 = (t) => { callEl.dataset.state = 'done'; rs.textContent = t; ra.innerHTML = '<button type="button" class="r-ok">Call back</button>'; };
    ra.addEventListener('click', (x) => {
      const b = x.target.closest('button'); if (!b) return;
      clearTimeout(rt);
      if (b.classList.contains('r-no')) return end2(callEl.dataset.state === 'live' ? 'Call ended' : 'Maybe later. She understands.');
      callEl.dataset.state = 'live'; callEl.querySelector('.ring-h').textContent = 'On a call';
      ra.innerHTML = '<button type="button" class="r-no">End call</button>';
      let n = 0;
      const next2 = () => { rs.textContent = `“${SAY[n]}”`; rs.classList.remove('pop'); void rs.offsetWidth; rs.classList.add('pop'); n++; if (n < SAY.length) rt = setTimeout(next2, 2600); else rt = setTimeout(() => end2('Call ended'), 4200); };
      next2();
    });
  }

  // ---------- text size previews ----------
  document.querySelectorAll('.ts').forEach((ts) => {
    const bs = [...ts.querySelectorAll('button')];
    const target = ts.closest('.ewapp') || ts.closest('.set-row')?.querySelector('.type-scale');
    if (!target) return;
    bs.forEach((b) => b.addEventListener('click', () => {
      press(bs, b);
      target.style.setProperty(target.classList.contains('ewapp') ? '--fs' : '--k', b.dataset.s);
    }));
  });

  // ---------- the clickable app ----------
  const app = document.querySelector('#app');
  if (!app) return;
  const tabs = [...app.querySelectorAll('.ew-tabs button')], shots = [...app.querySelectorAll('.ew-shot')], view = app.querySelector('.ew-view');
  function open(id, jump) {
    tabs.forEach((b) => b.setAttribute('aria-pressed', b.dataset.p === id));
    shots.forEach((x) => { x.hidden = x.dataset.s !== id; });
    const t = tabs.find((b) => b.dataset.p === id);
    if (t) t.parentElement.scrollTo({ left: t.offsetLeft - t.parentElement.clientWidth / 2 + 60, behavior: STILL() ? 'auto' : 'smooth' });
    // screens differ in height, so start each one at its top
    if (jump && view.getBoundingClientRect().top < 0) view.scrollIntoView({ behavior: STILL() ? 'auto' : 'smooth', block: 'start' });
  }
  app.addEventListener('click', (e) => {
    const b = e.target.closest('[data-p]');
    if (b && b.matches('button')) return open(b.dataset.p, true);
    if (e.target.closest('[data-sos]')) { const t = app.querySelector('.ew-try'); t.scrollIntoView({ behavior: STILL() ? 'auto' : 'smooth', block: 'center' }); app.querySelector('.sos-big').focus({ preventScroll: true }); }
  });

  // a heart rate that breathes a little
  const bpms = [...document.querySelectorAll('.bpm')];
  if (!STILL()) setInterval(() => { const v = 63 + Math.round(Math.random() * 5); bpms.forEach((b) => { b.textContent = v; }); }, 2400);

  // SOS: press and hold for two seconds (a bump shouldn't call anyone), with a clear cancel
  const sos = app.querySelector('.sos-big'), ring = sos.querySelector('circle'), state = app.querySelector('.sos-state');
  const HOLD = 2000, LEN = 340;
  let t0 = 0, raf = 0, sent = false;
  const setState = (b, p, btn) => { state.innerHTML = `<b>${b}</b><p>${p}</p>${btn ? `<button type="button" class="sos-x">${btn}</button>` : ''}`; };
  const ready = () => { sent = false; sos.classList.remove('sent', 'holding'); sos.querySelector('b').textContent = 'SOS'; sos.querySelector('small').textContent = 'Hold'; ring.style.strokeDashoffset = LEN; setState('Ready', 'Holding the button alerts David and shares your location and health data.'); };
  const tick = (t) => {
    const k = Math.min(1, (t - t0) / HOLD);
    ring.style.strokeDashoffset = LEN * (1 - k);
    if (k < 1) { raf = requestAnimationFrame(tick); return; }
    sent = true; sos.classList.remove('holding'); sos.classList.add('sent');
    sos.querySelector('b').textContent = '✓'; sos.querySelector('small').textContent = 'Sent';
    setState('Help is on the way', 'David has been alerted with your location. Pressed by mistake? Cancel now.', 'Cancel alert');
  };
  const down = (e) => {
    if (sent || (e.type === 'keydown' && e.key !== ' ' && e.key !== 'Enter') || (e.type === 'keydown' && e.repeat)) return;
    e.preventDefault();
    sos.classList.add('holding'); t0 = performance.now();
    setState('Keep holding…', 'Let go to stop. Nothing is sent until the ring is full.');
    raf = requestAnimationFrame(tick);
  };
  const up = () => {
    if (sent || !sos.classList.contains('holding')) return;
    cancelAnimationFrame(raf); sos.classList.remove('holding'); ring.style.strokeDashoffset = LEN;
    setState('Not sent', 'You let go early, so nobody was alerted. Hold for two full seconds to send.');
  };
  sos.addEventListener('pointerdown', down);
  sos.addEventListener('keydown', down);
  ['pointerup', 'pointerleave', 'pointercancel', 'keyup', 'blur'].forEach((ev) => sos.addEventListener(ev, up));
  sos.addEventListener('contextmenu', (e) => e.preventDefault());
  state.addEventListener('click', (e) => {
    if (!e.target.closest('.sos-x')) return;
    ready();
    setState('Alert cancelled', 'David was told it was a false alarm. Just like Mary in her journey.');
  });

  // video call: join and end
  const scr = app.querySelector('.call-scr'), go = app.querySelector('.call-go'), end = app.querySelector('.call-end'), ct = app.querySelector('.call-t');
  let timer = 0;
  go.addEventListener('click', () => {
    scr.classList.add('live'); go.hidden = true; end.hidden = false;
    let s = 0; ct.textContent = '00:00';
    timer = setInterval(() => { s++; ct.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }, 1000);
  });
  end.addEventListener('click', () => { clearInterval(timer); scr.classList.remove('live'); go.hidden = false; end.hidden = true; ct.textContent = 'Call ended · Calling again?'; });
})();
