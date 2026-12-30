/* Cyberstruct: blueprint → built. Each sheet is built when you reach it, and the schedule in the
   corner approves the sheets you've finished. Plus the visitor pass, the site office to file,
   the badges, the sealed bids, the pinned screens and the ribbon at the handover.
   The visitor's name only lives in this browser (localStorage), like everywhere else on the site. */
(() => {
  const html = document.documentElement;
  const calm = () => html.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const frames = [...document.querySelectorAll('.cs-canvas > .fr')];
  const N = frames.length;
  const store = { get: (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  const clean = (t) => { const f = (t || '').trim().split(/\s+/)[0].replace(/[<>&"'`]/g, '').slice(0, 16); return f ? f[0].toUpperCase() + f.slice(1) : ''; };
  let guest = clean(store.get('hp-guest'));

  /* ---------- blueprint → built: a sheet is built when it reaches the middle of the screen ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    setTimeout(() => e.target.classList.add('built'), calm() ? 0 : 250);
  }), { rootMargin: '-30% 0px -30% 0px' });
  frames.forEach((f) => io.observe(f));

  /* ---------- the schedule: one bar per sheet, staggered like a Gantt chart ---------- */
  const list = document.querySelector('.gt-l'), count = document.querySelector('.gt-c');
  const w = 100 / N * 2.2;
  if (list) list.innerHTML = frames.map((f, i) => `<li><a href="#${f.id}"><span>${f.dataset.short}</span><b class="tr"><i style="--s:${(i * (100 - w) / (N - 1)).toFixed(1)}%;--w:${w.toFixed(1)}%"></i></b></a></li>`).join('');
  const rows = list ? [...list.querySelectorAll('a')] : [];
  let reached = 0, signed = false;
  // what this visitor actually did here, for the receipt at the exit (kept on this page only)
  const visit = { t0: Date.now(), bids: new Set(), badges: new Set(), stops: new Set() };
  const paint = (cur) => {
    reached = Math.max(reached, cur);
    rows.forEach((r, i) => { r.classList.toggle('here', i === cur && !signed); r.classList.toggle('done', i < reached || signed); });
    if (count) count.textContent = `${signed ? N : reached}/${N}`;
  };
  const pick = () => {
    const mid = innerHeight * 0.45;
    let best = 0;
    frames.forEach((f, k) => { if (f.getBoundingClientRect().top < mid) best = k; });
    paint(best);
  };
  addEventListener('scroll', pick, { passive: true });
  addEventListener('resize', pick);
  pick();

  /* ---------- today's date in Markham ---------- */
  try {
    const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date());
    document.querySelectorAll('.pass-date').forEach((el) => { el.textContent = day; });
  } catch (e) {}

  /* ---------- the visitor pass ---------- */
  const pass = document.querySelector('.pass'), form = document.querySelector('.pass-form');
  const who = document.querySelector('.cert-who');
  function name() {
    if (pass) pass.querySelector('.pass-n').textContent = guest || 'Guest';
    if (form) form.hidden = !!guest;
    if (who) who.textContent = guest || 'You';
    document.querySelectorAll('.sc-n').forEach((el) => { el.textContent = guest || 'Guest'; });
    document.querySelectorAll('.dk-who').forEach((el) => { el.textContent = guest || 'You'; });
    document.querySelectorAll('[data-guest]').forEach((el) => { el.textContent = guest ? `, ${guest}` : ''; });
  }
  name();
  if (form) form.addEventListener('submit', (e) => {
    e.preventDefault();
    const v = clean(form.n.value);
    if (!v) { form.n.focus(); return; }
    guest = v; store.set('hp-guest', v); form.n.value = '';
    name();
  });
  if (pass) {
    const boxes = [...pass.querySelectorAll('.pass-check input')], stamp = pass.querySelector('.pass-stamp');
    boxes.forEach((b) => b.addEventListener('change', () => {
      const ok = boxes.every((x) => x.checked);
      pass.classList.toggle('cleared', ok);
      stamp.textContent = ok ? 'Cleared' : '';
    }));
  }

  /* ---------- the cover: the crane lowers the dashboard in, then the hook compares blueprint and built ---------- */
  const crane = document.querySelector('.crane');
  if (crane) {
    const range = crane.querySelector('.dash-r');
    const set = (v) => { crane.style.setProperty('--p', v); range.value = v; };
    range.addEventListener('input', () => { stopSweep(); crane.style.setProperty('--p', range.value); });
    let raf = 0;
    const stopSweep = () => { cancelAnimationFrame(raf); raf = 0; };
    // after it lands, the hook sweeps from all-blueprint to halfway, to show it can be dragged
    const sweep = () => {
      const t0 = performance.now(), from = 100, to = 50, dur = 1300;
      const step = (t) => { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); set(Math.round(from + (to - from) * e)); if (k < 1) raf = requestAnimationFrame(step); else raf = 0; };
      raf = requestAnimationFrame(step);
    };
    if (calm()) set(50);
    else {
      crane.classList.add('lifting');
      const go = new IntersectionObserver(([e], o) => {
        if (!e.isIntersecting) return;
        o.disconnect();
        setTimeout(() => {
          crane.classList.add('lowering'); crane.classList.remove('lifting');
          setTimeout(() => { crane.classList.remove('lowering'); sweep(); }, 1600);
        }, 500);
      }, { threshold: 0.15 });
      go.observe(crane);
    }
  }

  /* ---------- the site office: file each paper in the right folder ---------- */
  const desk = document.querySelector('.desk');
  if (desk) {
    const papers = [...desk.querySelectorAll('.paper')], bins = [...desk.querySelectorAll('.bin')], say = desk.querySelector('.desk-say');
    const NAME = { task: 'Tasks', doc: 'Documents', msg: 'Messages', rep: 'Reports' };
    const ICON = { task: '☑', doc: '🗂', msg: '💬', rep: '📈' };
    const list = desk.querySelector('.ca-list'), cn = desk.querySelector('.chaos-n'), cbar = desk.querySelector('.chaos-bar i');
    const total = papers.length;
    let sel = null, left = papers.length, dragged = false;
    const select = (p) => { papers.forEach((x) => x.classList.toggle('sel', x === p)); sel = p; };
    const msg = (h) => { say.innerHTML = h; };
    function file(p, key) {
      const bin = bins.find((b) => b.dataset.bin === key);
      if (p.dataset.to !== key) {
        p.classList.remove('no'); void p.offsetWidth; p.classList.add('no');
        msg(`<b>Not quite</b> “${p.querySelector('b').textContent}” doesn’t belong in ${NAME[key]}. Try another folder.`);
        return;
      }
      p.classList.add('filed'); p.classList.remove('sel'); p.disabled = true; sel = null;
      const c = bin.querySelector('.bin-c'); c.textContent = +c.textContent + 1;
      bin.classList.remove('got'); void bin.offsetWidth; bin.classList.add('got');
      left--;
      // the app gains a tidy row, and the chaos drops
      const e = list.querySelector('.ca-empty'); if (e) e.remove();
      const li = document.createElement('li');
      li.innerHTML = `<span class="ca-i" aria-hidden="true">${ICON[key]}</span><b></b><small>${NAME[key]} · synced just now</small>`;
      li.querySelector('b').textContent = p.querySelector('b').textContent;
      list.prepend(li);
      const pct = Math.round(left / total * 100);
      cn.textContent = pct + '%'; cbar.style.width = pct + '%'; cbar.style.setProperty('--cc', pct > 60 ? '#d0343a' : pct > 25 ? '#e0a400' : '#1f9d55'); desk.style.setProperty('--calm', 1 - left / total);
      if (left) msg(`<b>Filed in ${NAME[key]}</b> ${left} loose paper${left === 1 ? '' : 's'} left.`);
      else { desk.classList.add('done'); msg('<b>All 6 filed</b> Every update, document and number has a home.'); }
      setTimeout(() => { p.parentElement.hidden = true; }, calm() ? 0 : 320);
    }
    papers.forEach((p) => {
      p.addEventListener('click', () => { if (dragged) { dragged = false; return; } select(sel === p ? null : p); if (sel) msg(`<b>${p.querySelector('b').textContent}</b> Now tap the folder it belongs in.`); });
      // drag with a finger or a mouse
      p.addEventListener('pointerdown', (e) => {
        if (e.button > 0) return;
        const x0 = e.clientX, y0 = e.clientY;
        let moving = false, over = null;
        const move = (ev) => {
          const dx = ev.clientX - x0, dy = ev.clientY - y0;
          if (!moving && Math.hypot(dx, dy) < 6) return;
          if (!moving) { moving = true; p.classList.add('drag'); p.setPointerCapture(e.pointerId); }
          p.style.translate = `${dx}px ${dy}px`;
          p.style.pointerEvents = 'none';
          const el = document.elementFromPoint(ev.clientX, ev.clientY);
          p.style.pointerEvents = '';
          const b = el && el.closest('.bin');
          if (b !== over) { if (over) over.classList.remove('hot'); over = b; if (b) b.classList.add('hot'); }
        };
        const up = () => {
          removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
          if (!moving) return;
          dragged = true; p.classList.remove('drag'); p.style.translate = '';
          if (over) { over.classList.remove('hot'); file(p, over.dataset.bin); }
          setTimeout(() => { dragged = false; }, 0);
        };
        addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
      });
    });
    bins.forEach((b) => b.addEventListener('click', () => {
      if (sel) file(sel, b.dataset.bin);
      else msg(`<b>${NAME[b.dataset.bin]}</b> Pick a loose paper first, then tap a folder.`);
    }));
    desk.querySelector('.desk-skip').addEventListener('click', () => papers.filter((p) => !p.classList.contains('filed')).forEach((p) => file(p, p.dataset.to)));
  }

  /* ---------- badges: flip to see the challenges and how Cyberstruct helps ---------- */
  document.querySelectorAll('.idb').forEach((b) => {
    const btn = b.querySelector('.bd-flip'), inner = b.querySelector('.bd-in'), front = b.querySelector('.bd-f'), back = b.querySelector('.bd-b');
    btn.addEventListener('click', () => {
      const show = btn.getAttribute('aria-expanded') !== 'true';
      visit.badges.add(b);
      const swap = () => { front.hidden = show; back.hidden = !show; btn.textContent = show ? 'Flip it back ↻' : 'Flip the badge ↻'; btn.setAttribute('aria-expanded', show); };
      if (calm()) { swap(); return; }
      inner.classList.remove('flipping'); void inner.offsetWidth; inner.classList.add('flipping');
      setTimeout(swap, 250);
    });
  });

  /* ---------- the tender board: open a sealed bid ---------- */
  document.querySelectorAll('.bid-env[aria-expanded]').forEach((env) => env.addEventListener('click', () => {
    const open = env.getAttribute('aria-expanded') !== 'true';
    env.setAttribute('aria-expanded', open);
    if (open) visit.bids.add(env);
    env.nextElementSibling.hidden = !open;
    env.querySelector('small').textContent = open ? 'Bid opened' : 'Sealed bid · open';
  }));

  /* ---------- the site walk: five stops on a route, one screen at a time ---------- */
  const route = document.querySelector('.route');
  if (route) {
    const ts = [...route.querySelectorAll('[role="tab"]')];
    const go = (t, focus) => {
      visit.stops.add(t.id);
      ts.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !on; });
      if (focus) t.focus();
    };
    ts.forEach((t) => t.addEventListener('click', () => go(t)));
    route.addEventListener('keydown', (e) => {
      const i = ts.indexOf(document.activeElement); if (i < 0) return;
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      let n = null;
      if (d) n = (i + d + ts.length) % ts.length; else if (e.key === 'Home') n = 0; else if (e.key === 'End') n = ts.length - 1;
      if (n === null) return;
      e.preventDefault(); go(ts[n], true);
    });
  }

  /* ---------- the site walk: point at a note and its pin lights up ---------- */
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

  /* ---------- equipment return: put back what you signed out at the gate ---------- */
  const gear = document.querySelector('.gear');
  if (gear) {
    const items = [...gear.querySelectorAll('.gi')], cnt = gear.querySelector('.gear-c'), gsay = gear.querySelector('.gear-say');
    items.forEach((li) => li.querySelector('.gi-b').addEventListener('click', () => {
      if (li.classList.contains('back')) return;
      li.classList.add('back');
      const b = li.querySelector('.gi-b'); b.setAttribute('aria-disabled', 'true'); b.setAttribute('aria-label', `${li.querySelector('b').textContent}: returned`);
      li.querySelector('.gi-st').textContent = 'Returned ✓';
      visit.returned = items.filter((x) => x.classList.contains('back')).length;
      cnt.textContent = `${visit.returned}/3 returned`;
      if (visit.returned === 3) { gear.classList.add('done'); gsay.textContent = `All equipment returned${guest ? `, ${guest}` : ''}. Thanks for looking after it.`; }
      else gsay.textContent = `${li.querySelector('b').textContent} is back on the rack.`;
    }));
  }

  /* ---------- the exit gate: scan the pass, and the receipt lists what this visitor actually did ---------- */
  const out = document.querySelector('.out');
  if (out) {
    const go = out.querySelector('.sc-go'), rc = out.querySelector('.receipt'), msg = out.querySelector('.sc-msg');
    const row = (label, val) => `<li><span>${label}</span><i></i><b>${val}</b></li>`;
    const receipt = () => {
      const desk = document.querySelector('.desk'), pass = document.querySelector('.pass');
      const built = frames.filter((f) => f.classList.contains('built')).length;
      const filed = desk ? desk.querySelectorAll('.paper.filed').length : 0;
      const walked = document.querySelector('#screens.built') ? 1 + new Set(['tb-projects', ...visit.stops]).size : 0;
      const mins = Math.max(1, Math.round((Date.now() - visit.t0) / 60000));
      const now = new Date();
      let stamp = '';
      try { stamp = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(now); } catch (e) { stamp = now.toLocaleString(); }
      return `<p class="rc-h"><b>Cyberstruct site</b><span>Exit gate · visitor receipt</span><span>${stamp}</span></p>
        <ul class="rc-l">
          ${row('Sheets built', `${built}/${N}`)}
          ${row('Loose papers filed', `${filed}/6`)}
          ${row('Badges flipped', `${visit.badges.size}/2`)}
          ${row('Sealed bids opened', `${visit.bids.size}/3`)}
          ${row('Screens inspected', `${walked} of 17`)}
          ${row('Equipment returned', `${visit.returned || 0}/3`)}
          ${row('Safety check', pass && pass.classList.contains('cleared') ? 'Passed ✓' : 'Skipped')}
        </ul>
        <p class="rc-t"><span>Time on site</span><b>${mins} min</b></p>
        <span class="rc-bar" aria-hidden="true"></span>
        <p class="rc-f">Checked out by <b>${guest || 'a guest'}</b>. Thanks for visiting!</p>`;
    };
    go.addEventListener('click', () => {
      out.classList.remove('done', 'scan'); void out.offsetWidth;
      out.classList.add('scan'); msg.textContent = 'Scanning…'; go.disabled = true;
      setTimeout(() => {
        out.classList.remove('scan'); out.classList.add('done'); msg.textContent = '✓ Checked out';
        rc.innerHTML = receipt();
        go.textContent = 'Print it again'; go.disabled = false;
        signed = true; pick();
      }, calm() ? 0 : 1300);
    });
  }
})();
