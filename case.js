/* Case study pages: layers that follow your reading, frames that slide in, survey charts
   drawn from their data, persona tabs, a lightbox for screens, and a way back to the
   portfolio that doesn't replay its build. */
(() => {
  const html = document.documentElement;
  html.classList.add('js');
  const frames = [...document.querySelectorAll('.fr')];
  const STILL = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // layers panel, built from the frames
  const tree = document.querySelector('.cs-tree');
  if (tree) tree.innerHTML = frames.map((f) => `<li><a href="#${f.id}">${f.dataset.name}</a></li>`).join('');
  const links = tree ? [...tree.querySelectorAll('a')] : [];

  // survey charts from their data
  document.querySelectorAll('.chart[data-chart]').forEach((fig) => {
    let rows = [];
    try { rows = JSON.parse(fig.dataset.chart); } catch (e) { return; }
    const max = Math.max(...rows.filter((r) => r[1] != null).map((r) => r[1]));
    const ul = document.createElement('ul');
    ul.className = 'bars';
    // the cards start blank: pick your answer first, then the 500 owners' answers are revealed
    ul.innerHTML = rows.map(([l, v], i) => v == null
      ? `<li class="none"><button type="button" aria-pressed="false" data-v=""><span class="lbl">${l}</span><span class="track"><span class="fill na"></span></span><span class="pct">n/a</span></button></li>`
      : `<li class="${v === max ? 'top' : ''}"><button type="button" aria-pressed="false" data-v="${v}"><span class="lbl">${l}</span><span class="track"><span class="fill" style="--w:${v}%;--d:${i * 0.08}s"></span></span><span class="pct">${v}%</span></button></li>`).join('');
    const note = document.createElement('p');
    note.className = 'you-note'; note.setAttribute('aria-live', 'polite');
    const peek = document.createElement('button');
    peek.type = 'button'; peek.className = 'peek'; peek.textContent = 'Just show me';
    fig.classList.add('blank');
    fig.append(ul, note, peek);
    if (fig.dataset.note) { const n = document.createElement('p'); n.className = 'chart-note'; n.textContent = fig.dataset.note; fig.append(n); }
    fig._reveal = () => { fig.classList.remove('blank'); fig.classList.add('shown'); peek.remove(); unlock(); };
    peek.addEventListener('click', () => fig._reveal());
    ul.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      ul.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
      fig.classList.add('answered');
      fig._reveal();
      const l = b.querySelector('.lbl').textContent;
      if (b.dataset.v === '') {
        // no pets: a playful screen-out that also explains what a screener question is
        note.innerHTML = `🐾 <b>Screened out!</b> This survey was only for pet owners. In research that first question is a <i>screener</i>: it makes sure you hear from the right people. You can still answer the rest as if you had a pet.`;
        note.classList.add('out');
      } else {
        const v = +b.dataset.v;
        note.classList.remove('out');
        note.innerHTML = v === max ? `🙌 <b>Same as most owners:</b> ${v}% picked “${l}”.`
          : v <= 10 ? `🦄 <b>Rare answer:</b> only ${v}% picked “${l}”.`
          : `👍 <b>You’re with ${v}%</b> of owners who picked “${l}”.`;
      }
      const done = document.querySelectorAll('.chart.answered').length;
      const c = document.querySelector('.you-count');
      if (c) c.textContent = done === 6 ? 'All 6 answered 🎉' : `${done} of 6`;
    });
  });
  // the headline (75% would use one app) unlocks with the last question, since it gives that answer away
  function unlock() {
    const last = document.querySelector('.chart.hot');
    const top = document.querySelector('.rp-top.locked');
    if (top && last && last.classList.contains('shown')) top.classList.remove('locked');
  }
  const revealAll = document.querySelector('.reveal-all');
  if (revealAll) revealAll.addEventListener('click', () => { document.querySelectorAll('.chart.blank').forEach((f, i) => setTimeout(() => f._reveal(), STILL() ? 0 : i * 120)); revealAll.hidden = true; });

  // frames slide in, charts fill, layers follow
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  frames.forEach((f) => io.observe(f));
  document.querySelectorAll('.chart').forEach((c) => io.observe(c));
  const spy = () => {
    const mid = innerHeight * 0.35;
    let cur = frames[0];
    frames.forEach((f) => { if (f.getBoundingClientRect().top <= mid) cur = f; });
    links.forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + cur.id));
    frames.forEach((f) => f.classList.toggle('on', f === cur));
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.round((scrollY / max) * 100) : 0;
    const bar = document.querySelector('.fg-read');
    if (bar) { bar.querySelector('i').style.setProperty('--p', p + '%'); bar.querySelector('b').textContent = p + '%'; }
    const on = tree && tree.querySelector('a.on');
    if (on && on.scrollIntoViewIfNeeded) on.scrollIntoViewIfNeeded(false);
  };
  addEventListener('scroll', spy, { passive: true });
  spy();
  // tabbing to something below the fold always brings it into view
  addEventListener('keyup', (e) => {
    const t = document.activeElement; if (e.key !== 'Tab' || !t || t === document.body) return;
    const r = t.getBoundingClientRect(); if (r.height && (r.top > innerHeight - 20 || r.bottom < 60)) t.scrollIntoView({ block: 'center', behavior: 'instant' });
  });
  // HiveBuilds and Cyberstruct keep a box at the foot of the left panel: reserve exactly its height, so it never covers a link
  const foot = document.querySelector('.lift, .gantt'), side = document.querySelector('.cs-layers');
  if (foot && side) new ResizeObserver(() => side.style.setProperty('--boxh', Math.ceil(foot.offsetHeight) + 28 + 'px')).observe(foot);

  // reading time, counted from the words on the page
  const words = (document.querySelector('.cs-canvas').innerText || '').split(/\s+/).filter(Boolean).length;
  document.querySelectorAll('[data-read]').forEach((el) => { el.textContent = `⏱ ${Math.max(1, Math.round(words / 230))} min read`; });

  // persona tabs
  const tabs = [...document.querySelectorAll('.tabs [role="tab"]')];
  const pick = (t) => {
    tabs.forEach((x) => {
      const on = x === t;
      x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
    });
    const panels = tabs.map((x) => document.getElementById(x.getAttribute('aria-controls'))), to = document.getElementById(t.getAttribute('aria-controls'));
    const from = panels.find((x) => !x.hidden);
    const swap = () => panels.forEach((x) => { x.hidden = x !== to; x.classList.remove('leaving'); });
    clearTimeout(pick.t);
    // illustrated people walk off before the next one walks on
    if (from && from !== to && from.classList.contains('pp') && !STILL()) { from.classList.add('leaving'); pick.t = setTimeout(swap, 420); } else swap();
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      pick(n); n.focus();
    });
  });

  // personas: tap a label and the person acts it out, with their points in a speech bubble
  document.querySelectorAll('.pp').forEach((pp) => {
    const KEY = ['goals', 'pains', 'chal', 'gains'], say = pp.querySelector('.pp-say'), START = say.innerHTML;
    const boxes = [...pp.querySelectorAll('.ps-box')], bs = [...pp.querySelectorAll('.pp-t')], grid = pp.querySelector('.ps-grid'), all = pp.querySelector('.pp-all');
    bs.forEach((b) => b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      bs.forEach((x) => x.setAttribute('aria-pressed', on && x === b));
      pp.dataset.t = on ? b.dataset.t : '0';
      say.innerHTML = on ? boxes[KEY.indexOf(b.dataset.t)].innerHTML : START;
      say.classList.remove('pop'); void say.offsetWidth; say.classList.add('pop');
    }));
    all.addEventListener('click', () => { grid.hidden = !grid.hidden; all.setAttribute('aria-expanded', !grid.hidden); all.textContent = grid.hidden ? 'Show all four' : 'Hide the lists'; });
  });

  // research numbers count up when they arrive
  document.querySelectorAll('[data-count]').forEach((el) => {
    const to = +el.dataset.count;
    if (STILL()) return;
    el.textContent = '0';
    const run = () => {
      const t0 = performance.now(), D = 1300;
      const f = (t) => { const k = Math.min(1, (t - t0) / D); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); };
      requestAnimationFrame(f);
    };
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); run(); } }, { threshold: 0.6 }).observe(el);
  });

  // solution: prototype noodles from each problem to its feature
  const nd = document.querySelector('.noodles');
  if (nd) {
    const svg = nd.querySelector('.nd-svg');
    const L = [...nd.querySelectorAll('.nd-l li')], R = [...nd.querySelectorAll('.nd-r li')];
    const draw = () => {
      const box = nd.getBoundingClientRect();
      if (getComputedStyle(svg).display === 'none') return;
      svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
      svg.innerHTML = L.map((l, i) => {
        const r = R.find((x) => x.dataset.k === l.dataset.k);
        if (!r) return '';
        const a = l.getBoundingClientRect(), b = r.getBoundingClientRect();
        const x1 = a.right - box.left + 2, y1 = a.top + a.height / 2 - box.top, x2 = b.left - box.left - 2, y2 = b.top + b.height / 2 - box.top;
        const m = (x2 - x1) / 2;
        return `<path data-k="${l.dataset.k}" style="--d:${i * 0.09}s" d="M${x1} ${y1} C${x1 + m} ${y1}, ${x2 - m} ${y2}, ${x2} ${y2}"/><circle cx="${x1}" cy="${y1}" r="4.5"/>`;
      }).join('');
      svg.querySelectorAll('path').forEach((p) => p.style.setProperty('--len', Math.ceil(p.getTotalLength())));
    };
    const hot = (k) => {
      [...L, ...R].forEach((x) => x.classList.toggle('hot', x.dataset.k === k));
      svg.querySelectorAll('path').forEach((p) => p.classList.toggle('hot', p.dataset.k === k));
    };
    [...L, ...R].forEach((x) => { x.addEventListener('pointerenter', () => hot(x.dataset.k)); x.addEventListener('pointerleave', () => hot(null)); });
    draw();
    addEventListener('resize', draw);
    if (document.fonts) document.fonts.ready.then(draw);
  }

  // personas: an emotion curve across the journey (tabs hide one panel, so this works while hidden)
  document.querySelectorAll('.journey[data-mood]').forEach((j, ji) => {
    const v = j.dataset.mood.split(',').map(Number), W = 1000, H = 110, n = v.length;
    const pts = v.map((m, i) => [W * (i + 0.5) / n, H - 14 - (m - 1) / 4 * (H - 28)]);
    let d = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < n; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], cx = (x0 + x1) / 2; d += ` C${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`; }
    const area = `${d} L${pts[n - 1][0]} ${H} L${pts[0][0]} ${H} Z`;
    const id = 'moodFill' + ji;
    const s = `<svg class="mood" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ff9f29" stop-opacity=".35"/><stop offset="1" stop-color="#ff9f29" stop-opacity="0"/></linearGradient></defs><path class="area" fill="url(#${id})" d="${area}"/><path class="line" vector-effect="non-scaling-stroke" d="${d}"/>${pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" vector-effect="non-scaling-stroke"/>`).join('')}</svg>`;
    j.querySelector('h4').insertAdjacentHTML('afterend', `<div class="scrub">${s}<span class="scrub-dot" aria-hidden="true"></span><input class="scrub-r" type="range" min="0" max="${n - 1}" step="1" value="0" aria-label="Move through the journey stages"></div>`);
    // drag along the curve to walk through the journey, one stage at a time
    const wrap = j.querySelector('.scrub'), r = wrap.querySelector('.scrub-r'), dot = wrap.querySelector('.scrub-dot');
    const stages = [...j.querySelectorAll('ol > li')];
    // a small version of the person walks the curve, and their face changes at each stage
    const walk = j.dataset.walker && j.parentElement.querySelector(`.wk-${j.dataset.walker}`);
    if (walk) { dot.append(walk.content.cloneNode(true)); dot.classList.add('walker'); wrap.classList.add('tall'); }
    const go = (i) => {
      dot.style.left = (pts[i][0] / W * 100) + '%'; dot.style.top = (pts[i][1] / H * 100) + '%';
      const was = dot.dataset.f;
      if (walk) { dot.dataset.f = i; if (was != null && +was !== i) { dot.classList.toggle('back', i < +was); dot.classList.add('walking'); clearTimeout(dot._t); dot._t = setTimeout(() => dot.classList.remove('walking', 'back'), 620); } }
      else dot.textContent = (stages[i].querySelector('em') || {}).textContent?.split(' ')[0] || '';
      stages.forEach((st, k) => st.classList.toggle('now', k === i));
      j.classList.add('scrubbed');
    };
    r.addEventListener('input', () => go(+r.value));
    stages.forEach((st, k) => st.addEventListener('click', () => { r.value = k; go(k); }));
    go(0); j.classList.remove('scrubbed');
  });

  // wireframe → final: a wipe you can drag (or use the arrow keys on)
  const cmp = document.querySelector('.compare');
  if (cmp) {
    const range = cmp.querySelector('.cmp-range'), wf = cmp.querySelector('.cmp-wf'), fin = cmp.querySelector('.cmp-fin');
    const setX = (v) => cmp.style.setProperty('--x', v + '%');
    range.addEventListener('input', () => setX(range.value));
    const ctabs = [...document.querySelectorAll('.cmp-tabs [role="tab"]')];
    ctabs.forEach((t) => t.addEventListener('click', () => {
      ctabs.forEach((x) => x.setAttribute('aria-selected', x === t));
      wf.src = `assets/paws/${t.dataset.wf}.webp`; wf.alt = `${t.textContent} wireframe`;
      fin.src = `assets/paws/${t.dataset.fin}.webp`; fin.alt = `Final ${t.textContent.toLowerCase()} screen`;
      range.value = 50; setX(50);
    }));
    // a little demo sweep the first time it scrolls into view
    if (!STILL()) new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      const t0 = performance.now();
      const f = (t) => { const k = Math.min(1, (t - t0) / 1600), v = 50 + Math.sin(k * Math.PI * 2) * 30; setX(v); range.value = v; if (k < 1) requestAnimationFrame(f); else { setX(50); range.value = 50; } };
      requestAnimationFrame(f);
    }, { threshold: 0.5 }).observe(cmp);
  }

  // the cover greets you for your time of day; the receipt thanks you by name if Little H knows it
  const h = new Date().getHours();
  document.querySelectorAll('[data-hello]').forEach((el) => { el.textContent = h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : h < 22 ? 'Good evening' : 'Up late'; });
  let guest = '';
  try { guest = (localStorage.getItem('hp-guest') || '').replace(/[<>&"'`]/g, '').slice(0, 16); } catch (e) {}
  document.querySelectorAll('[data-guest]').forEach((el) => { el.textContent = guest ? `, ${guest}` : ''; });
  document.querySelectorAll('[data-read-short]').forEach((el) => { el.textContent = `${Math.max(1, Math.round(words / 230))} min`; });

  // the ending: today's date on the receipt, and a burst of paw-print confetti
  document.querySelectorAll('[data-today]').forEach((el) => { el.textContent = new Date().toLocaleDateString('en-CA', { day: 'numeric', month: 'short', year: 'numeric' }); });
  const conf = document.querySelector('.confetti');
  const burst = (delay = 0.9) => {
    if (!conf || STILL()) return;
    const C = ['#ff9f29', '#ffd66b', '#ffffff', '#7fd3ff', '#ff7a8a', '#9be7b0'];
    conf.innerHTML = Array.from({ length: 46 }, (_, i) => {
      const paw = i % 4 === 0, s = paw ? 16 + Math.random() * 14 : 7 + Math.random() * 8;
      const v = `--x:${(Math.random() * 100).toFixed(1)}%;--s:${s.toFixed(0)}px;--c:${C[i % C.length]};--t:${(2.4 + Math.random() * 2).toFixed(2)}s;--d:${(Math.random() * delay).toFixed(2)}s;--dx:${((Math.random() - 0.5) * 160).toFixed(0)}px;--r:${((Math.random() - 0.5) * 900).toFixed(0)}deg`;
      return paw ? `<i class="paw" style="${v}"><svg viewBox="0 0 40 40"><use href="#paw"/></svg></i>` : `<i style="${v}"></i>`;
    }).join('');
  };
  burst();
  addEventListener('paws:burst', () => burst(0.3));   // Little H's high five
  // PAWS ending: the pets run out to say thank you, then pose for a photo the reader can keep
  const fam = document.querySelector('.fam');
  if (fam) {
    const svg = fam.querySelector('.fm-svg'), fsay = document.querySelector('.fam-say'), fphoto = document.querySelector('.fam-photo');
    const TALK = {
      max: ['Max', 'rolls right over. Best. Day. Ever.'],
      mini: ['Little H', 'thanks you for reading, with a proper high five.'],
      luna: [['Luna', 'looks away. She’s thinking about it.'], ['Luna', 'is still thinking about it.'], ['Luna', 'purrs. You’re in.']],
    };
    const met = new Set(), T = {};
    let lu = 0, done = false;
    fam.querySelector('.fm-n').textContent = `Thank you, ${guest || 'friend'}!`;
    const act = (k) => {
      const a = svg.querySelector(`.fm-act[data-p="${k}"]`), f = svg.querySelector(`.fm-fx[data-f="${k}"]`);
      let talk = TALK[k], love = true;
      if (k === 'luna') { talk = TALK.luna[Math.min(lu, 2)]; love = lu >= 2; lu++; }
      [a, f].forEach((x) => x.classList.remove('do', 'shy')); void a.getBoundingClientRect();
      a.classList.add(love ? 'do' : 'shy'); if (love) f.classList.add('do');
      clearTimeout(T[k]); T[k] = setTimeout(() => [a, f].forEach((x) => x.classList.remove('do', 'shy')), 1800);
      met.add(k);
      fam.querySelector(`.fm-b[data-p="${k}"]`).classList.add('met');
      const all = met.size === 3;
      fsay.innerHTML = `<b>${talk[0]} <i>${talk[1]}</i></b><span><em class="fam-n">${all ? 'Everyone’s greeted 🎉' : `${met.size} of 3 greeted`}</em></span>`;
      if (all && !done) { done = true; burst(0.3); }
    };
    // phones: start on the pets rather than the house
    // (phones now show the whole scene, so there's nothing to scroll)
    fam.querySelectorAll('.fm-b').forEach((b) => b.addEventListener('click', () => act(b.dataset.p)));

    // the photo is drawn here in the browser and never sent anywhere
    async function shoot() {
      const c = svg.cloneNode(true);
      c.querySelectorAll('.fm-fx, .fm-env').forEach((x) => x.remove());
      const sym = document.getElementById('paw');
      if (sym) c.prepend(sym.cloneNode(true));
      c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', 1120); c.setAttribute('height', 526); c.setAttribute('font-family', 'Nunito Sans, Verdana, sans-serif');
      const im = new Image();
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c));
      await im.decode();
      try { await document.fonts.load('700 54px Caveat'); } catch (e) {}
      const k = document.createElement('canvas'); k.width = 1200; k.height = 720;
      const x = k.getContext('2d');
      x.fillStyle = '#fffdf8'; x.fillRect(0, 0, 1200, 720);
      x.drawImage(im, 40, 40, 1120, 526);
      x.fillStyle = '#3a2a24'; x.textAlign = 'center'; x.font = '700 58px Caveat, cursive';
      const day = new Date().toLocaleDateString('en-CA', { day: 'numeric', month: 'short', year: 'numeric' });
      const T = window.hpTr || ((s) => s);
      x.fillText(T(`${guest ? `${guest}’s visit` : 'Thanks for visiting'} · ${day}`), 600, 638);
      x.fillStyle = '#6f6660'; x.font = '600 20px "Nunito Sans", sans-serif'; x.fillText(T('PAWS case study · madheramb.com'), 600, 684);
      const url = k.toDataURL('image/png');
      const i = fphoto.querySelector('img'), a = fphoto.querySelector('a');
      i.src = url; i.alt = `A polaroid of Max, Luna and Little H with the caption “${guest ? `${guest}’s visit` : 'Thanks for visiting'}, ${day}”`;
      a.href = url; i.hidden = false; a.hidden = false; fphoto.classList.add('in');
    }
    const end = () => { fam.classList.add('flash'); shoot().catch(() => {}); };
    new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting) return;
      o.disconnect(); fam.classList.add('go');
      setTimeout(() => { fam.classList.add('set'); end(); }, STILL() ? 0 : 4200);
    }, { threshold: 0.35 }).observe(fam);
    // the edge Little H steps aside while this one is on stage
    new IntersectionObserver(([e]) => html.classList.toggle('mini-cameo', e.isIntersecting), { threshold: 0.3 }).observe(fam);
  }

  // the certificate: the reader's name (or "you"), and a seal that celebrates again when pressed
  document.querySelectorAll('[data-guest-name]').forEach((el) => { el.textContent = guest || 'you'; });
  const seal = document.querySelector('.seal');
  if (seal) seal.addEventListener('click', () => { seal.classList.remove('pop'); void seal.offsetWidth; seal.classList.add('pop'); burst(0.3); });

  // problem: resolve each alert and it turns into the PAWS feature that fixes it
  const alerts = document.querySelector('.alerts');
  if (alerts) {
    const badge = alerts.closest('.app').querySelector('.badge');
    const left = () => alerts.querySelectorAll('li:not(.fixed):not(.clear)').length;
    const resolve = (li) => {
      if (li.classList.contains('fixed')) return;
      li.classList.add('fixed');
      const body = li.querySelector('div');
      body.innerHTML = `<b>✓ ${li.dataset.fix}</b><p>${li.dataset.fixd}</p>`;
      li.querySelector('.resolve').remove();
      li.querySelector('small').textContent = 'fixed';
      const n = left();
      badge.textContent = n;
      badge.classList.toggle('zero', n === 0);
      if (n === 0 && !alerts.querySelector('.clear')) {
        alerts.insertAdjacentHTML('beforeend', `<li class="clear"><span>🎉</span><div><b>All caught up!</b><p>${alerts.dataset.clear || 'Seven problems, one app.'}</p></div></li>`);
        const all = alerts.closest('.app').querySelector('.resolve-all');
        if (all) all.hidden = true;
      }
    };
    alerts.addEventListener('click', (e) => { const b = e.target.closest('.resolve'); if (b) resolve(b.closest('li')); });
    const all = alerts.closest('.app').querySelector('.resolve-all');
    if (all) all.addEventListener('click', () => [...alerts.querySelectorAll('li:not(.fixed):not(.clear)')].forEach((li, i) => setTimeout(() => resolve(li), STILL() ? 0 : i * 160)));
  }

  // problem: look around one kitchen and find the seven problems. No fixes here, just the mess
  const kt = document.querySelector('.kt');
  if (kt) {
    const dots = [...kt.querySelectorAll('.kt-dot')], say = kt.querySelector('.kt-say'), n = kt.querySelector('.kt-n'), bar = kt.querySelector('.kt-meter em');
    const again = kt.querySelector('.kt-again'), objs = [...kt.querySelectorAll('.kt-obj')], view = kt.querySelector('.kt-view');
    const START = say.innerHTML, found = new Set();
    let timer = 0;
    const hot = (k) => { objs.forEach((o) => o.classList.toggle('hot', o.dataset.k === k)); kt.classList.toggle('looking', !!k); };
    const paint = () => {
      const c = found.size;
      n.textContent = `${c} of 7 found`;
      bar.style.width = `${c / 7 * 100}%`;
      kt.dataset.mood = c < 3 ? 0 : c < 6 ? 1 : 2;
    };
    const pick = (d) => {
      clearTimeout(timer); kt.classList.remove('over');
      dots.forEach((x) => x.setAttribute('aria-pressed', x === d));
      found.add(d.dataset.k); d.classList.add('seen');
      say.innerHTML = `<small>${d.dataset.o}</small><b>${d.dataset.t}</b><span>${d.dataset.d}</span>`;
      hot(d.dataset.k); paint();
      const r = d.offsetLeft - view.clientWidth / 2;
      if (view.scrollWidth > view.clientWidth + 2) view.scrollTo({ left: r, behavior: STILL() ? 'auto' : 'smooth' });
      if (found.size === 7) {
        again.hidden = false;
        timer = setTimeout(() => {
          hot(null); kt.classList.add('over'); view.scrollLeft = 0;
          dots.forEach((x) => x.setAttribute('aria-pressed', 'false'));
          say.innerHTML = '<b>Seven problems. None of them talk to each other.</b><span>So the next step was to ask pet owners about it.</span>';
        }, 3200);
      }
    };
    dots.forEach((d) => d.addEventListener('click', () => pick(d)));
    // the objects themselves can be tapped too
    objs.forEach((o) => {
      o.addEventListener('click', () => pick(dots.find((d) => d.dataset.k === o.dataset.k)));
      o.addEventListener('mouseenter', () => o.classList.add('near')); o.addEventListener('mouseleave', () => o.classList.remove('near'));
    });
    again.addEventListener('click', () => {
      clearTimeout(timer); found.clear(); kt.classList.remove('over'); hot(null); say.innerHTML = START; again.hidden = true; paint();
      dots.forEach((x) => { x.classList.remove('seen'); x.setAttribute('aria-pressed', 'false'); });
      dots[0].focus({ preventScroll: true });
    });
  }

  // market: plan a Saturday. Send five errands to the apps that can do them, then watch one app take them all
  const dy = document.querySelector('.dy');
  if (dy) {
    const $ = (q) => dy.querySelector(q), $$ = (q) => [...dy.querySelectorAll(q)];
    const CAN = { petfinder: ['adopt'], rover: ['walk'], chewy: ['food'], wag: ['walk'], memo: ['health', 'walk', 'food', 'cam', 'adopt'] };
    const BEST = { health: 'memo', walk: 'rover', food: 'chewy', cam: 'memo', adopt: 'petfinder' };
    const msg = $('.dy-msg'), sum = $('.dy-sum'), pile = $('.dy-pile');
    const START = msg.textContent;
    let sel = null, skipped = false, timers = [];
    const later = (f, ms) => timers.push(setTimeout(f, STILL() ? 0 : ms));
    const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    const used = () => $$('.dy-app:not([data-a="memo"])').filter((x) => x.querySelector('.dy-chip'));
    const memos = () => $$('[data-a="memo"] .dy-chip').length;
    const nameOf = (x) => x.querySelector('b').textContent;
    const tally = (n, m) => [['apps', n], ['log', n], ['memo', m]].forEach(([k, v]) => {
      const d = $(`[data-t="${k}"]`);
      if (d.textContent === String(v)) return;
      d.textContent = v; d.classList.remove('bump'); void d.offsetWidth; d.classList.add('bump');
    });
    const pick = (b) => { sel = b; $$('.dy-err').forEach((x) => x.setAttribute('aria-pressed', x === b)); dy.classList.toggle('picking', !!b); };
    // move something and let it glide there from where it was
    const glide = (el, from) => {
      if (STILL() || !el.animate) return;
      const r = el.getBoundingClientRect();
      el.animate([{ transform: `translate(${from.left - r.left}px, ${from.top - r.top}px)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.3, 1.2, .4, 1)' });
    };
    const junk = (html, cls) => { const p = document.createElement('p'); const n = pile.children.length; p.className = cls; p.innerHTML = html; p.style.setProperty('--r', [-4, 3, -2, 5, -5, 2][n % 6] + 'deg'); pile.append(p); };
    function place(b, box, from) {
      const k = b.dataset.k, a = box.dataset.a;
      if (!CAN[a].includes(k)) {
        box.classList.remove('nope'); void box.offsetWidth; box.classList.add('nope');
        msg.textContent = a === 'wag' && k === 'cam' ? 'Close: Wag! tracks walks, but it can’t show you Max at home.'
          : `${nameOf(box)} can’t do that one. It’s made for ${box.querySelector('small').textContent.toLowerCase()}.`;
        return false;
      }
      const first = a !== 'memo' && !box.querySelector('.dy-chip');
      const chip = document.createElement('span');
      chip.className = 'dy-chip'; chip.innerHTML = b.innerHTML;
      from = from || b.getBoundingClientRect();
      const li = b.closest('li'); li.hidden = true;
      box.querySelector('.dy-got').append(chip);
      glide(chip, from);
      if (first) junk(`🔐 <b>${nameOf(box)}</b> Create an account`, 'pop');
      if (a === 'memo') junk(`📝 ${b.querySelector('span').textContent}`, 'memo'); else junk(`🔔 <b>${nameOf(box)}</b> ${b.querySelector('span').textContent}`, 'ping');
      pick(null);
      const left = $$('.dy-errs li:not([hidden])').length;
      $('.dy-left').textContent = left ? `${left} left` : 'Done';
      tally(used().length, memos());
      if (left) {
        msg.textContent = a === 'memo' ? 'Noted. Now you have to remember it.' : first ? `Booked, but that’s a new account with ${nameOf(box)}.` : `${nameOf(box)} takes that one too.`;
        $('.dy-errs li:not([hidden]) .dy-err').focus({ preventScroll: true });
      } else {
        msg.textContent = 'Saturday is planned. Look at your phone, though.';
        sum.innerHTML = `${skipped ? 'One way to do it takes' : 'You used'} <b>${pl(used().length, 'app')}</b>, <b>${pl(used().length, 'login')}</b> and left <b>${pl(memos(), 'thing')}</b> to remember.`;
        dy.dataset.stage = '2';
        $('.dy-next').hidden = false; $('.dy-skip').hidden = true;
        if (!skipped) $('.dy-next').focus({ preventScroll: true });
      }
      return true;
    }
    function withPaws() {
      const n = used().length, m = memos();
      const chips = $$('.dy-apps .dy-chip');
      $('.dy-next').hidden = true;
      const from = chips.map((c) => c.getBoundingClientRect());
      dy.dataset.stage = '3';
      msg.textContent = 'Same five errands, one app.';
      const got = $('.dy-paws .dy-got');
      chips.forEach((c, i) => { got.append(c); });
      chips.forEach((c, i) => glide(c, from[i]));
      [...pile.children].forEach((p, i) => later(() => p.classList.add('bye'), i * 90));
      later(() => { pile.replaceChildren(); dy.classList.add('calm'); tally(1, 0); }, 900);
      sum.innerHTML = `${skipped ? 'Without PAWS' : 'Your Saturday'}: <b>${pl(n, 'app')}</b>, <b>${pl(n, 'login')}</b>, <b>${pl(m, 'thing')}</b> to remember. With PAWS: <b>1 app, 1 login</b> and nothing to remember.`;
      const ag = $('.dy-again'); ag.hidden = false; ag.focus({ preventScroll: true });
      $('.dy-skip').hidden = true;
    }
    function reset() {
      timers.forEach(clearTimeout); timers = []; skipped = false;
      $$('.dy-got').forEach((x) => x.replaceChildren()); pile.replaceChildren();
      $$('.dy-errs li').forEach((li) => { li.hidden = false; });
      $$('.dy-app').forEach((x) => x.classList.remove('nope'));
      dy.dataset.stage = '1'; dy.classList.remove('calm'); pick(null); tally(0, 0);
      $('.dy-left').textContent = '5 left'; msg.textContent = START; sum.textContent = '';
      $('.dy-next').hidden = true; $('.dy-again').hidden = true; $('.dy-skip').hidden = false;
    }
    let dragged = false;
    $$('.dy-err').forEach((b) => {
      b.addEventListener('click', () => { if (dragged) { dragged = false; return; } pick(sel === b ? null : b); if (sel) msg.textContent = 'Now choose an app, or remember it yourself.'; });
      // drag with a mouse or pen; touch uses tap, so the page still scrolls
      b.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch' || e.button) return;
        const x0 = e.clientX, y0 = e.clientY; let on = false, over = null;
        const move = (ev) => {
          const dx = ev.clientX - x0, dy2 = ev.clientY - y0;
          if (!on && Math.hypot(dx, dy2) < 6) return;
          if (!on) { on = true; b.classList.add('drag'); b.setPointerCapture(e.pointerId); pick(b); }
          b.style.transform = `translate(${dx}px, ${dy2}px) rotate(-2deg)`;
          const el = document.elementFromPoint(ev.clientX, ev.clientY);
          const t = el && el.closest('.dy-app');
          if (t !== over) { if (over) over.classList.remove('over'); over = t; if (t) t.classList.add('over'); }
        };
        const up = (ev) => {
          b.removeEventListener('pointermove', move); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up);
          if (!on) return;
          dragged = true; setTimeout(() => { dragged = false; }, 0);
          const from = b.getBoundingClientRect();
          b.classList.remove('drag'); b.style.transform = '';
          if (over) over.classList.remove('over');
          if (ev.type === 'pointerup' && over && place(b, over, from)) return;
          glide(b, from); pick(null);
        };
        b.addEventListener('pointermove', move); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
      });
      b.addEventListener('dragstart', (e) => e.preventDefault());
    });
    $$('.dy-open').forEach((o) => o.addEventListener('click', () => {
      if (dy.dataset.stage !== '1') return;
      if (!sel) { msg.textContent = 'Pick an errand first, then choose where it goes.'; return; }
      place(sel, o.closest('.dy-app'));
    }));
    dy.addEventListener('keydown', (e) => { if (e.key === 'Escape') pick(null); });
    $('.dy-next').addEventListener('click', withPaws);
    $('.dy-again').addEventListener('click', () => { reset(); $('.dy-err').focus({ preventScroll: true }); });
    $('.dy-skip').addEventListener('click', () => {
      skipped = $$('.dy-errs li[hidden]').length === 0 || dy.dataset.stage === '1';
      $$('.dy-errs li:not([hidden]) .dy-err').forEach((b) => place(b, $(`[data-a="${BEST[b.dataset.k]}"]`)));
      $('.dy-skip').hidden = true; withPaws();
    });
  }

  // storyboard: chapters spotlight their moments, and hovering a moment lights up its chapter
  const chaps = document.querySelector('.chaps');
  if (chaps) {
    const bs = [...chaps.querySelectorAll('.ch')], cards = [...document.querySelectorAll('.feed > li')];
    const of = (li) => (li.classList.contains('before') ? 'before' : li.classList.contains('turn') ? 'turn' : 'after');
    bs.forEach((b) => b.addEventListener('click', () => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      bs.forEach((x) => x.setAttribute('aria-pressed', on && x === b));
      chaps.classList.toggle('picked', on);
      cards.forEach((li) => li.classList.toggle('away', on && of(li) !== b.dataset.ch));
      // on small screens the moments are further down, so bring the first one into view
      const first = on && cards.find((li) => of(li) === b.dataset.ch);
      if (first && first.getBoundingClientRect().bottom > innerHeight) first.scrollIntoView({ behavior: STILL() ? 'auto' : 'smooth', block: 'center' });
    }));
    cards.forEach((li) => ['mouseenter', 'mouseleave'].forEach((t) => li.addEventListener(t, () => bs.find((b) => b.dataset.ch === of(li)).classList.toggle('lit', t === 'mouseenter'))));
  }

  // user flow, part 1: four steps along a path of paw prints, and the house opens at the end
  const gp = document.querySelector('.gp');
  if (gp) {
    const say = gp.querySelector('.gp-say'), acts = gp.querySelector('.gp-acts'), auto = gp.querySelector('.gp-auto');
    const name = gp.querySelector('.gp-name');
    let step = 0, sub = 0, timer = 0, who = '';
    try { who = (localStorage.getItem('hp-guest') || '').replace(/[<>&"'`]/g, '').slice(0, 14); } catch (e) {}
    const S = [
      ['Step 1 of 4', 'Log in or sign up', 'The gate is locked. Choose a way in.', ['🔑 Log in', '✨ Sign up']],
      ['Step 2 of 4', 'Google or email', 'The gate is open. How should PAWS reach you?', ['Google', '✉️ Email']],
      ['Step 3 of 4', 'Pet profile', 'Who are you bringing home?', ['🐶 Add Max']],
      ['Step 4 of 4', '3 onboarding steps', 'Three quick steps, one paw print each.', ['🐾 Next step']],
      ['You’re in', 'Home', 'The door opens, the lights come on, and Max and Luna are home.', ['↻ Play again']],
    ];
    const draw = (focus) => {
      gp.dataset.step = step; gp.dataset.sub = sub;
      for (let i = 1; i <= 4; i++) gp.classList.toggle('s' + i, step >= i);
      gp.querySelectorAll('.gp-print').forEach((p) => {
        const n = p.dataset.n, k = parseInt(n, 10), c = 'abc'.indexOf(n[1]);
        p.classList.toggle('on', c < 0 ? step >= k : step > 3 || (step === 3 && sub > c));
      });
      gp.querySelectorAll('.gp-stone').forEach((x) => x.classList.toggle('on', step + 1 >= +x.dataset.n));
      const [a, b, c, btn] = S[step];
      say.innerHTML = `<small>${a}</small><b>${b}</b><span>${step === 3 && sub ? `${sub} of 3 done.` : c}</span>`;
      acts.innerHTML = btn.map((t) => `<button type="button">${t}</button>`).join('');
      name.textContent = who ? `Welcome home, ${who}!` : 'Welcome home!';
      if (focus) acts.querySelector('button').focus({ preventScroll: true });
    };
    const stop = () => { clearTimeout(timer); timer = 0; auto.textContent = '▶ Auto-play'; };
    const next = (i, focus) => {
      if (step === 4) { step = 0; sub = 0; gp.classList.remove('mail-e'); return draw(focus); }
      if (step === 1) gp.classList.toggle('mail-e', i === 1);
      if (step === 3 && sub < 2) sub++;
      else { if (step === 3) sub = 3; step++; }
      draw(focus);
    };
    acts.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; stop(); next([...acts.children].indexOf(b), true); });
    auto.addEventListener('click', () => {
      if (timer) return stop();
      if (step === 4) next(0);
      auto.textContent = '❚❚ Pause';
      const go = () => { next(0); if (step === 4) return stop(); timer = setTimeout(go, STILL() ? 500 : 1300); };
      timer = setTimeout(go, 300);
    });
    draw();
  }

  // user flow, part 2: click through the app like a Figma prototype. One path of noodles at a time
  const nn = document.querySelector('.nn');
  if (nn) {
    const NS = 'http://www.w3.org/2000/svg';
    const THUMB = { Dashboard: 'ui-dashboard', Health: 'ui-health', Shopping: 'c-product', Services: 'ic-groom', Training: 'c-training', Track: 'ui-track', 'Adopt a pet': 'c-story', Support: 'c-faq', Settings: 'ui-settings' };
    const sections = [...document.querySelectorAll('.nn-map .sm')].map((d) => {
      const h = d.querySelector('.sm-h');
      const name = h.lastChild.textContent.trim();
      return { icon: h.querySelector('span').textContent, name, key: h.dataset.en || name,   // key: the English name, also when the page is in French
        items: [...d.querySelectorAll('li')].map((li) => ({ name: li.firstChild.textContent.trim(), key: li.dataset.en || li.firstChild.textContent.trim(), acts: li.querySelector('i') ? li.querySelector('i').textContent.split(',').map((t) => t.trim()) : [] })) };
    });
    nn.innerHTML = `<p class="nn-path" aria-live="polite"></p><div class="nn-stage"><svg class="nn-svg" aria-hidden="true"></svg>
      <div class="nn-card nn-home"><p class="nn-t"><span>🏠</span>Home</p><div class="nn-dock">${sections.map((s, i) => `<button type="button" data-s="${i}"><span>${s.icon}</span>${s.name}</button>`).join('')}</div></div>
      <div class="nn-card nn-sec empty"></div><div class="nn-card nn-end empty"></div></div>`;
    const $n = (q) => nn.querySelector(q);
    const stage = $n('.nn-stage'), svg = $n('.nn-svg'), sec = $n('.nn-sec'), end = $n('.nn-end'), path = $n('.nn-path');
    const task = document.querySelector('.task'), tgo = task.querySelector('.task-go'), tstat = task.querySelector('.task-stat');
    let si = -1, ii = -1, ghosts = [], run = false, clicks = 0, t0 = 0;
    const wide = () => stage.clientWidth > 700;
    const line = (from, to, off = 0) => {
      const B = stage.getBoundingClientRect(), a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
      if (wide()) {
        const x0 = a.right - B.left, y0 = a.top - B.top + a.height / 2, x1 = b.left - B.left - 7, y1 = b.top - B.top + 30 + off, d = Math.max(40, (x1 - x0) / 2);
        return `M${x0} ${y0}C${x0 + d} ${y0} ${x1 - d} ${y1} ${x1} ${y1}`;
      }
      const x0 = a.left - B.left + a.width / 2, y0 = from.closest('.nn-card').getBoundingClientRect().bottom - B.top, x1 = b.left - B.left + b.width / 2 + off, y1 = b.top - B.top - 7, d = Math.max(22, (y1 - y0) / 2);
      return `M${x0} ${y0}C${x0} ${y0 + d} ${x1} ${y1 - d} ${x1} ${y1}`;
    };
    const el = (t, a) => { const n = document.createElementNS(NS, t); Object.entries(a).forEach(([k, v]) => n.setAttribute(k, v)); return n; };
    function noodle(d, cls, anim) {
      const w = el('path', { d, class: 'nn-halo' }), p = el('path', { d, class: cls, pathLength: 1 });
      svg.append(w, p);
      const L = p.getTotalLength(), a = p.getPointAtLength(0), z = p.getPointAtLength(L);
      svg.append(el('circle', { cx: a.x, cy: a.y, r: 4.5, class: 'nn-dot ' + cls }));
      const tip = el('path', { d: wide() ? `M${z.x - 2} ${z.y - 6}l9 6l-9 6Z` : `M${z.x - 6} ${z.y - 2}l6 9l6-9Z`, class: 'nn-tip ' + cls });
      svg.append(tip);
      if (!anim || STILL()) return;
      p.classList.add('grow'); tip.classList.add('late');
      const run = el('circle', { r: 6, class: 'nn-run' }); svg.append(run);
      const s = performance.now();
      const f = (t) => { const k = Math.min(1, (t - s) / 480), q = p.getPointAtLength(L * k); run.setAttribute('cx', q.x); run.setAttribute('cy', q.y); if (k < 1 && run.isConnected) requestAnimationFrame(f); else run.remove(); };
      requestAnimationFrame(f);
    }
    // a wrong turn: a short red noodle that ends in a cross
    function stub(from) {
      const B = stage.getBoundingClientRect(), a = from.getBoundingClientRect(), c = from.closest('.nn-card').getBoundingClientRect();
      const x0 = wide() ? a.right - B.left : a.left - B.left + a.width / 2 + (from.dataset.i ? 40 + 22 * +from.dataset.i : 0), y0 = wide() ? a.top - B.top + a.height / 2 : c.bottom - B.top;
      const x1 = wide() ? c.right - B.left + 24 : x0, y1 = wide() ? y0 : y0 + 20;
      svg.append(el('path', { d: `M${x0} ${y0}L${x1} ${y1}`, class: 'ghost', pathLength: 1 }), el('circle', { cx: x0, cy: y0, r: 4.5, class: 'nn-dot ghost' }), el('path', { d: `M${x1 - 5} ${y1 - 5}l10 10m0-10l-10 10`, class: 'ghost x' }));
    }
    // everything is measured from the cards, so a resize just draws it again
    function wires(anim) {
      svg.replaceChildren();
      ghosts.forEach((g, i) => {
        const dock = $n(`.nn-dock [data-s="${g.s}"]`);
        if (g.i == null) { if (g.s !== si) stub(dock); }
        else if (g.s === si && g.i !== ii) { const o = sec.querySelector(`[data-i="${g.i}"]`); if (o) stub(o); }
      });
      if (si >= 0) noodle(line($n(`.nn-dock [data-s="${si}"]`), sec), 'live', anim === 1);
      if (ii >= 0) noodle(line(sec.querySelector(`[data-i="${ii}"]`), end), 'live', anim === 2);
    }
    function crumbs() {
      const s = sections[si], it = s && s.items[ii];
      path.innerHTML = `<button type="button" data-c="0">🏠 Home</button>${s ? `<i>›</i><button type="button" data-c="1">${s.name}</button>` : ''}${it ? `<i>›</i><b>${it.name}</b>` : ''}`;
    }
    const pop = (c) => { c.classList.remove('empty', 'pop'); void c.offsetWidth; c.classList.add('pop'); };
    const blank = (c, t) => { c.className = c.className.replace(/ pop| empty/g, '') + ' empty'; c.innerHTML = `<p>${t}</p>`; };
    function show(anim, key) {
      nn.querySelectorAll('.nn-dock button').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.s === si));
      const s = sections[si];
      if (!s) blank(sec, 'Choose a section');
      else if (anim === 1) {
        sec.innerHTML = `<p class="nn-t"><span>${s.icon}</span>${s.name}</p><img class="nn-th${/^ic/.test(THUMB[s.key]) ? ' ic' : ''}" src="assets/paws/${THUMB[s.key]}.webp" alt=""><ul>${s.items.map((x, i) => `<li><button type="button" data-i="${i}" aria-pressed="false">${x.name}</button></li>`).join('')}</ul>`;
        pop(sec);
      }
      sec.querySelectorAll('[data-i]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.i === ii));
      const it = s && s.items[ii];
      if (!it) blank(end, s ? 'Then pick a screen' : 'It opens here');
      else {
        end.innerHTML = `<p class="nn-t"><span>${s.icon}</span>${it.name}</p>${it.acts.length ? `<p class="nn-d">What you can do here</p>${it.acts.map((a) => `<button type="button" class="nn-act">${a[0].toUpperCase() + a.slice(1)}</button>`).join('')}` : '<p class="nn-arr">🐾<span>You’ve arrived. This screen is for viewing.</span></p>'}`;
        pop(end);
      }
      crumbs();
      requestAnimationFrame(() => wires(anim));
      const c = anim === 1 ? sec : anim === 2 ? end : null;
      if (c && key) { const f = c.querySelector('ul button, .nn-act'); if (f) f.focus({ preventScroll: true }); }
      if (c && !wide() && c.getBoundingClientRect().bottom > innerHeight) c.scrollIntoView({ behavior: STILL() ? 'auto' : 'smooth', block: 'center' });
    }
    const tick = (t) => { if (!run) return; clicks++; tstat.textContent = `${clicks} click${clicks === 1 ? '' : 's'}. ${t}`; };
    function leave() {   // during the task, wrong turns stay on the canvas in red
      if (!run || si < 0) return;
      const okS = sections[si].key === 'Services';
      if (!okS) { if (!ghosts.some((g) => g.s === si && g.i == null)) ghosts.push({ s: si }); }
      else if (ii >= 0 && sections[si].items[ii].key !== 'View services' && !ghosts.some((g) => g.s === si && g.i === ii)) ghosts.push({ s: si, i: ii });
    }
    nn.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const key = e.detail === 0;
      if (b.dataset.s != null) {
        if (+b.dataset.s === si && ii < 0) return;
        leave(); si = +b.dataset.s; ii = -1;
        tick(sections[si].key === 'Services' ? 'Looks promising.' : 'Not there yet. You can try another section.');
        show(1, key);
      } else if (b.dataset.i != null) {
        if (+b.dataset.i === ii) return;
        if (ii >= 0) leave();
        ii = +b.dataset.i;
        tick(sections[si].key === 'Services' && sections[si].items[ii].key === 'View services' ? 'One more to go.' : 'Not there yet.');
        show(2, key);
      } else if (b.dataset.c != null) {
        leave();
        if (b.dataset.c === '0') { si = -1; ii = -1; } else ii = -1;
        tick('Going back.'); show(0);
      } else if (b.classList.contains('nn-act')) {
        b.classList.add('did'); b.textContent = b.textContent.replace(/ ✓$/, '') + ' ✓';
        if (!run) return;
        clicks++;
        if (sections[si].key === 'Services' && sections[si].items[ii].key === 'View services') {
          run = false; task.classList.add('won'); nn.classList.add('won');
          const secs = ((performance.now() - t0) / 1000).toFixed(1), wrong = ghosts.length;
          tstat.innerHTML = `✓ <b>Booked! Your path: ${clicks} clicks in ${secs}s.</b> Shortest path: 3. ${wrong ? `${wrong} wrong turn${wrong === 1 ? '' : 's'}, drawn in red.` : clicks === 3 ? 'You took it. 🏆' : ''}`;
          wires();
        } else tstat.textContent = `${clicks} clicks. That isn’t a grooming booking.`;
      }
    });
    tgo.addEventListener('click', () => {
      run = true; clicks = 0; ghosts = []; si = -1; ii = -1; t0 = performance.now();
      task.classList.add('on'); task.classList.remove('won'); nn.classList.remove('won');
      tgo.textContent = 'Restart'; tstat.textContent = 'Go! Find where to book grooming.';
      show(0); $n('.nn-dock button').focus({ preventScroll: true });
    });
    show(0);
    if (window.ResizeObserver) new ResizeObserver(() => wires()).observe(stage);
    stage.addEventListener('load', () => wires(), true);
  }

  // research: the group chat plays out, one message at a time
  const chat = document.querySelector('.chat');
  if (chat) {
    const msgs = [...chat.querySelectorAll('li:not(.typing)')], typing = chat.querySelector('.typing');
    const showAll = () => [...msgs, typing].forEach((m) => m.classList.add('shown'));
    if (!STILL()) {   // reserve the finished chat's height, so the page never grows while the messages arrive
      msgs.forEach((m) => m.classList.add('shown')); const full = chat.offsetHeight; msgs.forEach((m) => m.classList.remove('shown'));
      chat.style.minHeight = full + 'px';
      addEventListener('resize', () => { chat.style.minHeight = ''; }, { once: true });
    }
    if (STILL()) showAll();
    else new IntersectionObserver(([e], o) => {
      if (!e.isIntersecting) return;
      o.disconnect();
      msgs.forEach((m, i) => setTimeout(() => {
        m.classList.add('shown', 'pop');
        typing.classList.toggle('shown', i < msgs.length - 1);
        if (typing.classList.contains('shown')) chat.appendChild(typing);
      }, 350 + i * 650));
    }, { threshold: 0.35 }).observe(chat);
  }

  // the live Figma prototype loads only when asked, so the page stays fast
  document.querySelectorAll('.proto-stage').forEach((stage) => {
    stage.querySelector('.proto-play').addEventListener('click', () => {
      const f = document.createElement('iframe');
      f.src = stage.dataset.src;
      f.title = stage.dataset.title || 'PAWS clickable prototype in Figma';
      f.allowFullscreen = true;
      f.setAttribute('sandbox', 'allow-same-origin allow-scripts allow-pointer-lock allow-forms allow-popups allow-popups-to-escape-sandbox');
      stage.appendChild(f);
      stage.classList.add('live');
      f.focus();
    });
  });

  // lightbox for screens and wireframes
  const box = document.querySelector('.lightbox');
  if (box && box.showModal) {
    const img = box.querySelector('img');
    document.querySelectorAll('.zoom').forEach((b) => b.addEventListener('click', () => {
      const s = b.querySelector('img');
      img.src = s.currentSrc || s.src; img.alt = s.alt;
      box.showModal();
    }));
    box.querySelector('.lb-x').addEventListener('click', () => box.close());
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
  }

  // back to the portfolio without replaying its build (same idea as the moodboard)
  let fromSite = false;
  try {
    const r = document.referrer && new URL(document.referrer);
    fromSite = !!r && r.origin === location.origin && /\/(index\.html)?$/.test(r.pathname);
  } catch (e) {}
  const seen = () => { try { return sessionStorage.getItem('hp-studio-seen') === '1'; } catch (e) { return false; } };
  document.querySelectorAll('a[href^="index.html"]').forEach((a) => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const href = a.getAttribute('href');
    if ((href === 'index.html' || href === 'index.html#portfolio') && fromSite && history.length > 1) { e.preventDefault(); history.back(); return; }
    if (!seen()) return;
    try { sessionStorage.setItem('hp-return', JSON.stringify({ y: 0, t: Date.now() })); } catch (err) {}
  }));
  if (STILL()) frames.forEach((f) => f.classList.add('in'));

  // ---------- user flow: the paw walks the onboarding steps ----------
  (() => {
    const wrap = document.querySelector('.steps'); if (!wrap) return;
    const items = [...wrap.querySelectorAll('.stepper li')];
    const STILL = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    let timers = [];
    const rail = wrap.querySelector('.st-rail');
    // on phones the rail runs down the left, from the first card's node to the last one's
    function place() {
      const W = wrap.getBoundingClientRect(), a = items[0].getBoundingClientRect(), z = items[items.length - 1].getBoundingClientRect();
      rail.style.setProperty('--rt', (a.top + a.height / 2 - W.top) + 'px');
      rail.style.setProperty('--rh', (z.top + z.height / 2 - a.top - a.height / 2) + 'px');
    }
    addEventListener('resize', place);
    function run() {
      timers.forEach(clearTimeout); timers = [];
      place();
      items.forEach((li) => li.classList.remove('lit'));
      wrap.classList.remove('run', 'done');
      if (STILL()) { items.forEach((li) => li.classList.add('lit')); wrap.classList.add('done'); return; }
      void wrap.offsetWidth;
      wrap.classList.add('run');
      // the rail eases, so light each card when the paw actually passes it
      const at = [0, 0.25, 0.5, 0.75, 1];
      items.forEach((li, i) => timers.push(setTimeout(() => li.classList.add('lit'), 120 + at[i] * 2480)));
      timers.push(setTimeout(() => { wrap.classList.remove('run'); wrap.classList.add('done'); }, 2700));
    }
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); run(); } }, { threshold: 0.5 });
      io.observe(wrap);
    } else run();
    wrap.querySelector('.steps-re').addEventListener('click', run);
  })();
})();

/* floating chips step aside while the page scrolls (phones and tablets; see case.css) */
(() => {
  let t = 0; const h = document.documentElement;
  addEventListener('scroll', () => { h.classList.add('cs-scrolling'); clearTimeout(t); t = setTimeout(() => h.classList.remove('cs-scrolling'), 700); }, { passive: true });
})();
