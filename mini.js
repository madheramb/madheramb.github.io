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
