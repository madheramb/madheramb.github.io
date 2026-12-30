/* "Read this to me": Little H reads the page aloud, one sentence at a time, and the words light up as he goes.
   He only uses voices already on the visitor's own device: nothing is sent anywhere, nothing is stored, and he never starts by himself.
   On a device with no voices the buttons don't appear.
   Edit this file or read.css, then run `node build.mjs`: it writes read.js (this, plus the styles and Little H's face from index.html).

   PAGES says what each page reads, in order: id (or `at`, any selector) = the section, sel = the text in it,
   say = a line of his own at the start, after = one at the end, tabs = buttons that change one box of text.
   `start` is what the visible button goes after; `open` finds the control that shows a part before he reads it. */
(() => {
const STATE = (b) => (b && ['aria-pressed', 'aria-expanded', 'aria-selected'].some((a) => b.getAttribute(a) === 'false') ? b : null);
const PAGES = {
  paws: { start: '#cover .cv-read', sections: [
    { id: 'cover', name: 'PAWS', say: 'PAWS, a UX case study.', sel: '.cv-sub, .tile' },
    { id: 'overview', name: 'The project', sel: 'h2, .lede, .checks li' },
    { id: 'problem', name: 'The problem', sel: 'h2, .lede, .kt-all li' },
    { id: 'research', name: 'Research', sel: 'h2, .lede, .stat, .more li' },
    { id: 'survey', name: 'Survey', sel: 'h2', after: 'This part is a guessing game. Pause me, tap your answers, then see how 500 pet owners voted.' },
    { id: 'market', name: 'Market', sel: 'h2, .lede' },
    { id: 'solution', name: 'The solution', sel: 'h2, .lede, .ft b, .ft p, .who li' },
    { id: 'personas', name: 'Personas', sel: 'h2, .pp-name, .pp-say blockquote' },
    { id: 'storyboard', name: 'Storyboard', sel: 'h2, .before p, .turn p, li > p' },
    { id: 'flow', name: 'User flow', sel: 'h2' },
    { id: 'wireframes', name: 'Wireframes', sel: 'h2, .lede' },
    { id: 'visual', name: 'Visual design', sel: 'h2, .sw' },
    { id: 'screens', name: 'Final design', sel: 'h2, .lede, figcaption' },
    { id: 'prototype', name: 'Prototype', sel: 'h2, .lede' },
    { id: 'end', name: 'The end', sel: 'h2, .lede' }] },
  elderly: { start: '#cover .dawn-r', sections: [
    { id: 'cover', name: 'Elderly Watch', say: 'Elderly Watch, a UX case study.', sel: '.dawn-s' },
    { id: 'problem', name: 'The problem', sel: 'h2, .lede, .morn-q, .morn-l li' },
    { id: 'personas', name: 'Personas', sel: 'h2, .lede, li.m, li.d' },
    { id: 'audience', name: 'Audience', sel: 'h2, .lede', tabs: { btn: 'button[data-t]', out: '.circle-say' } },
    { id: 'challenges', name: 'Challenges', sel: 'h2, .lede, .risks .in' },
    { id: 'overview', name: 'Goals', sel: 'h2, .lede, .cal ol li, .cal ul li, .ew-h3, .tears li' },
    { id: 'flow', name: 'User flow', sel: 'h2, .lede, .path li' },
    { id: 'solution', name: 'The solution', sel: 'h2, .lede, .wins li', skip: 'small', more: '.dusk-h, .lamps li' },
    { id: 'visual', name: 'Visual design', sel: 'h2, .lede, .sw, .ts-note' },
    { id: 'app', name: 'Final design', sel: 'h2, .lede, .ew-shot figcaption' },
    { id: 'prototype', name: 'Prototype', sel: 'h2, .lede' },
    { id: 'fall', name: 'The fall', sel: 'h2, .fl-intro, .fl-note' },
    { id: 'end', name: 'The end', sel: 'h2, .lede' }],
    open: (el, l) => {
      if (el.matches('#personas li')) return /^(Doesn|Ne le dit)/.test(l.text) && STATE(document.querySelector('.cl-un'));
      if (el.matches('.risks .in')) return STATE(el.closest('.pill-b'));
      const shot = el.closest('.ew-shot'); return shot && STATE(document.querySelector(`.ew-tabs [data-p="${shot.dataset.s}"]`));
    } },
  hive: { start: '#lobby .lb-a', sections: [
    { id: 'lobby', name: 'HiveBuilds', say: 'HiveBuilds, a UX case study.', sel: '.lb-s, dl > div' },
    { id: 'problem', name: 'The problem', sel: 'h2, .lede, .fault-l li', skip: '.fix' },
    { id: 'people', name: 'Personas', sel: 'h2, .lede, .hp-bg, .hp-g h3, .hp-g li' },
    { id: 'needs', name: 'Needs', sel: 'h2, .lede, .cell, .sub, .aud li' },
    { id: 'competitors', name: 'Competitors', sel: 'h2, .lede, .nb-b h3, .nb-s, .nb-w, .nb-gap' },
    { id: 'process', name: 'Process', sel: 'h2, .proc li' },
    { id: 'challenges', name: 'Challenges', sel: 'h2, .lede, .wb li' },
    { id: 'solution', name: 'The solution', sel: 'h2, .lede, .mod' },
    { id: 'flow', name: 'User flow', sel: 'h2, .lede, .on-path li' },
    { id: 'screens', name: 'Final screens', sel: 'h2, .lede, .scr-h, .scr-n li, .on-st li', skip: 'em' },
    { id: 'roof', name: 'The roof', sel: 'h2, .lede' }],
    open: (el) => el.matches('.mod') && STATE(el) },
  cyber: { start: '#gate .gt-a', sections: [
    { id: 'gate', name: 'Cyberstruct', say: 'Cyberstruct, a UX case study.', sel: '.gt-s' },
    { id: 'problem', name: 'The problem', sel: 'h2, .lede, .mess em' },
    { id: 'scope', name: 'Goals and risks', sel: 'h2, .lede, .storeys li, .signs li' },
    { id: 'crew', name: 'The crew', sel: 'h2, .lede, .rack li, .sub, .wo-b' },
    { id: 'people', name: 'Personas', sel: 'h2, .lede, .bd-f h3, .bd-role, .bd-bio, .bd-goal li, .bd-b h4, .bd-b li' },
    { id: 'bids', name: 'Competitors', sel: 'h2, .lede, .bid-env > b, .bid-in p' },
    { id: 'screens', name: 'Final screens', sel: 'h2, .lede, .feats li, .scr-h, .scr-n li', skip: 'em' },
    { id: 'system', name: 'Design system', sel: 'h2, .lede, .dy-note' },
    { id: 'handover', name: 'The exit', sel: 'h2, .lede' }],
    open: (el) => {
      if (el.closest('.bid-in')) return STATE(el.closest('.bid').querySelector('.bid-env'));
      const side = el.closest('.bd-f, .bd-b'); return side && side.hidden && side.parentElement.closest('li, article, div:has(> .bd-flip)')?.querySelector('.bd-flip');
    } },
  resume: { start: '#creative .cv-tools .present, .frame-label:has(+ #resume)', sections: [
    { at: '#creative [data-name="About"]', name: 'About', sel: '.sw-name, .role', more: '.pcd-msg p:not(.ltr-sign)' },
    { id: 'cv-experience', name: 'Experience', say: 'Experience.', sel: 'summary, details li', skip: '.tj-tag' },
    { id: 'cv-impact', name: 'Impact', say: 'The impact.', sel: '.rc-items button' },
    { at: '#creative [data-name="Skills"]', name: 'Skills', say: 'Skills, starting with the ones used the most.', sel: '.tsp-w button', skip: 'sup, .fx' },
    { id: 'cv-awards', name: 'Awards', say: 'Awards.', sel: '.sr-only li' },
    { at: '#creative [data-name="Projects"]', name: 'Projects', say: 'Projects.', sel: '.pt-ttl, .pt-abs' },
    { at: '#creative [data-name="Education"]', name: 'Education', say: 'Education.', sel: '.ptc .sr-only' }],
    // the plain CV, when that is the view on screen
    alt: { when: () => document.getElementById('resume')?.checkVisibility(), sections: [
      { at: '#resume .r-head', name: 'Heramb', sel: '.r-name, .r-title' },
      ...['Summary', 'Skills', 'Experience', 'Projects', 'Education', 'Awards'].map((name) => ({ head: name, name, sel: 'h2, h3, p, li' }))] },
    open: (el) => {
      const page = el.closest('[id^="pg-"]'); if (page && !el.checkVisibility()) return document.getElementById('pt-' + page.id.slice(3));
      const sheet = el.closest('.pt-sh'); return sheet && STATE(document.getElementById(sheet.getAttribute('aria-labelledby')));
    } },
  moodboard: { start: '#f-cover .cv-go', frames: true, sections: (window.hpFrames || []).map(([id, name, words]) => ({ id, name, words })) },   // one open frame at a time; his words live in moodboard-words.js
  privacy: { start: '.hero .upd', sections: [
    { at: 'main .hero', name: 'Privacy and terms', sel: 'h1, .lede, .facts li > div' },
    { id: 'send', name: 'What you send me', sel: 'h2, .flow > div, p' },
    { id: 'others', name: 'Who else sees your visit', sel: 'h2, p, .who li', skip: 'em' },
    { id: 'browser', name: 'What your browser keeps', sel: 'h2, h2 + div > p, td:nth-child(2)' },
    { id: 'safe', name: 'How I keep it safe', sel: 'h2, .chk li, h2 + div > p', skip: 'em' },
    { id: 'choices', name: 'Your choices', sel: 'h2, li, p', skip: '.pr' },
    { id: 'terms', name: 'Terms of use', sel: 'h2, li, p' }] },
  home: { sections: [
    { id: 'home', name: 'Hello', sel: '.hero-name, .lt-body, .lt-ps:not([hidden])' },
    { id: 'about', name: 'About', sel: 'h2, .quote, .ntc figcaption, .about-copy p' },
    { id: 'skills', name: 'Capabilities', sel: 'h2, .card.fx h3, .card.fx p' },
    { id: 'process', name: 'Process', sel: 'h2, .ph-main h3, .ph-desc' },
    { id: 'portfolio', name: 'Selected work', sel: 'h2, .project-text h3, .project-text > p:not(.tag)' },
    { id: 'experience', name: 'Experience', sel: '.jr-head h2, .jr-head p, h3, .jr-role, .jr-list li' },
    { id: 'learning', name: 'Education', sel: '.learn-head h2, .learn-head p, .book.deg, .as-count', buttons: true },
    { id: 'awards', name: 'Recognition', sel: 'h2, .aw-front h3, .aw-front .aw-sub' },
    { id: 'contact', name: 'Contact', sel: '.ct-info h2, .ct-lead' }] },
  404: { sections: [
    { at: 'main', name: 'Lost page', sel: 'h1, .lead', after: 'On the bright side, if you can hear me, at least one thing on this page works.' }] },
};
const PAGE = document.currentScript.dataset.page;
const go = () => setTimeout(() => {
  const html = document.documentElement, $ = (s, r = document) => r.querySelector(s);
  const calm = () => html.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const synth = window.speechSynthesis, HL = window.Highlight && CSS.highlights;

  const T = (s) => window.hpTr?.(s) ?? s;                             // French page: say it in French
  let CFG = PAGES[PAGE]; if (!CFG || !window.speechSynthesis) return;
  const ALL = CFG, pick = () => { CFG = ALL.alt?.when() ? { ...ALL, ...ALL.alt } : ALL; }; pick();
  const rootOf = (c) => (c.id ? document.getElementById(c.id) : c.head ? [...document.querySelectorAll('#resume section')].find((s) => $('h2', s)?.textContent.trim().startsWith(T(c.head))) : $(c.at));

  // ---------- Little H ----------
  const face = `<g class="ra-head"><ellipse cx="11" cy="29" rx="3.8" ry="5" fill="#ebbd9b" stroke="#1a1a1a" stroke-width="1.4"/><ellipse cx="49" cy="29" rx="3.8" ry="5" fill="#ebbd9b" stroke="#1a1a1a" stroke-width="1.4"/> <ellipse cx="30" cy="28" rx="18.5" ry="20.5" fill="#ebbd9b" stroke="#1a1a1a" stroke-width="1.6"/> <path d="M11.7 30.5C9.6 14 13 5 22 4C27 3 34 3 40 4.5C47.5 6.5 51 14 48.3 30.5C47.6 22 46 17.6 43.6 15.6C38 14 22 14 16.4 15.6C14 17.6 12.4 22 11.7 30.5Z" fill="#2b1d17" stroke="#1a1a1a" stroke-width="1.2"/> <g ><path d="M43.6 11.4L50.6 24.4" stroke="#1a1a1a" stroke-width="3.6" stroke-linecap="round"/><path d="M44.4 12.9L50.4 24" stroke="#ffc94d" stroke-width="2"/><path d="M43.8 11.8L44.6 13.3" stroke="#ff8a8a" stroke-width="2.2"/><path d="M44.5 13.2L45.4 14.8" stroke="#c3c8cf" stroke-width="2.2"/></g> <path d="M19.6 11l3.6-4.4M24.8 10.2l4.2-5M30.4 10l3.8-4.6M35.8 10.4l3.4-3.8" stroke="#6d5a52" stroke-width="1.1" stroke-linejoin="round" fill="none" stroke-linecap="round"/> <path d="M12 30C12 43 20 50.5 30 51.8C40 50.5 48 43 48 30C45.8 36.4 42.4 41.6 38.2 44.2C35.4 45.9 32.6 46.4 30 46.4C27.4 46.4 24.6 45.9 21.8 44.2C17.6 41.6 14.2 36.4 12 30Z" fill="#2b1d17"/> <path d="M22.6 44.6C22.4 40.6 23.4 37.6 26.6 37C27.8 36.8 29 37 30 37.5C31 37 32.2 36.8 33.4 37C36.6 37.6 37.6 40.6 37.4 44.6L35.4 44.8C35.6 42.6 35.2 40.8 34 40.1C32.8 39.5 31.4 39.4 30 39.8C28.6 39.4 27.2 39.5 26 40.1C24.8 40.8 24.4 42.6 24.6 44.8Z" fill="#2b1d17"/> <path d="M27.2 44.8C28.4 43.9 31.6 43.9 32.8 44.8L32 48.4H28Z" fill="#2b1d17"/> <path d="M26.8 41.5q3.2 2 6.4 0" fill="none" stroke="#c98a7a" stroke-width="1.7" stroke-linecap="round"/> <ellipse cx="30" cy="34.4" rx="2.4" ry="1.4" fill="#d9a07e"/><path d="M30.8 29.8c.4 2 1.4 3.6.8 4.8-.6.9-2 1-2.9.4" fill="none" stroke="#a9745a" stroke-width="1.2" stroke-linecap="round"/> <g fill="#f2a48f" opacity=".6"><ellipse cx="20.6" cy="33.8" rx="2.4" ry="1.1"/><ellipse cx="39.4" cy="33.8" rx="2.4" ry="1.1"/></g> <g fill="#2b1d17"><path d="M16.8 22C19.4 19.2 23.4 18.6 26.8 20.1L26.3 21.8C23.2 20.8 20 21.2 17.6 22.8Z"/><path d="M43.2 22C40.6 19.2 36.6 18.6 33.2 20.1L33.7 21.8C36.8 20.8 40 21.2 42.4 22.8Z"/></g> <g class="ra-eyes"><g><ellipse cx="22.5" cy="28.2" rx="2.8" ry="2" fill="#fff"/><circle cx="22.5" cy="28.2" r="1.6" fill="#6b4a2e"/><circle cx="22.5" cy="28.2" r=".75" fill="#2b1d17"/><circle cx="23.1" cy="27.6" r=".45" fill="#fff"/><path d="M19.5 27.9q3-2.6 6 0" fill="none" stroke="#2b1d17" stroke-width="0.9" stroke-linecap="round"/></g><g><ellipse cx="37.5" cy="28.2" rx="2.8" ry="2" fill="#fff"/><circle cx="37.5" cy="28.2" r="1.6" fill="#6b4a2e"/><circle cx="37.5" cy="28.2" r=".75" fill="#2b1d17"/><circle cx="38.1" cy="27.6" r=".45" fill="#fff"/><path d="M34.5 27.9q3-2.6 6 0" fill="none" stroke="#2b1d17" stroke-width="0.9" stroke-linecap="round"/></g></g> <g fill="rgba(255,255,255,.16)" stroke="#9aa0b5" stroke-width="1.3"><rect x="16.2" y="23.4" width="12.2" height="9.6" rx="3.8"/><rect x="31.6" y="23.4" width="12.2" height="9.6" rx="3.8"/></g> <path d="M28.4 26.6q1.6-1.1 3.2 0M16.2 26.4l-4.2-.8M43.8 26.4l4.2-.8" stroke="#9aa0b5" stroke-width="1.3" fill="none" stroke-linecap="round"/> <path d="M18.6 25.4l2-1.4M34 25.4l2-1.4" stroke="#fff" stroke-width="0.8" opacity=".8" stroke-linecap="round"/><g class="ra-lids" fill="#dba985"><ellipse cx="22.5" cy="28.2" rx="3.2" ry="2.5"/><ellipse cx="37.5" cy="28.2" rx="3.2" ry="2.5"/></g><g fill="none" stroke-linecap="round"><path d="M9.6 24C7.6 7 16 .2 30 .2S52.4 7 50.4 24" stroke="#1a1a1a" stroke-width="5.4"/><path d="M9.6 24C7.6 7 16 .2 30 .2S52.4 7 50.4 24" stroke="#ff8a65" stroke-width="2.8"/></g><g stroke="#1a1a1a" stroke-width="1.4"><rect x="10.2" y="22.6" width="4.2" height="13.4" rx="2.1" fill="#3a3d44"/><rect x="45.6" y="22.6" width="4.2" height="13.4" rx="2.1" fill="#3a3d44"/><rect x="4.8" y="21" width="7.4" height="16.6" rx="3.7" fill="#ff8a65"/><rect x="47.8" y="21" width="7.4" height="16.6" rx="3.7" fill="#ff8a65"/></g><path d="M7.2 25v5M50.2 25v5" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".7"/></g>`;
  const css = document.createElement('style'); css.textContent = `::highlight(ra-line){background-color: #fff2ad;color: #121418}::highlight(ra-word){background-color: #ffe24d;color: #121418}[data-theme="dark"] *::highlight(ra-line){background-color: #4b431c;color: #fffdf6}[data-theme="dark"] *::highlight(ra-word){background-color: #ffe24d;color: #121418}[data-theme="dark"] .letter *::highlight(ra-line){background-color: #fff2ad;color: #121418}#experience .jr-stage{transition: translate .4s}#experience.ra-lift .jr-stage{translate: 0 clamp(-250px, calc(100vh - 1080px), -120px)}.ra-open .mini, .ra-open .mini-rail{visibility: hidden}.ra-cta{display: flex;align-items: center;gap: 13px;width: 268px;max-width: 100%;margin: 18px 0 10px;padding: 9px 14px 9px 9px;border: 2px solid #121418;border-radius: 15px;background: #2b2e36;color: #fffdf6;font: 500 calc(13.5px * var(--ts, 1))/1.2 Chivo, sans-serif;text-align: left;cursor: var(--cur-hand, pointer);box-shadow: 0 3px 0 #121418;transition: translate .15s, box-shadow .15s}.ra-cta:hover{translate: 0 -2px;box-shadow: 0 5px 0 #121418}.ra-cta:active{translate: 0 3px;box-shadow: none}.ra-art{flex: none;display: grid;place-items: end center;width: 56px;height: 56px;overflow: hidden;border-radius: 9px;background: #ffd84a}.ra-art svg{display: block;width: 50px;height: 53px}.ra-np{flex: 1;min-width: 0}.ra-np b, .ra-by{display: block}.ra-np b{font-weight: 900;font-size: calc(17px * var(--ts, 1));line-height: 1.1;letter-spacing: -.01em}.ra-by{margin-top: 3px}.ra-cta small{font-size: 1em;color: #fffdf6}.ra-ln{display: flex;align-items: center;flex-wrap: wrap;gap: 4px 9px;margin-top: 5px}.ra-ln small{flex: 0 1 auto}.ra-ln i{position: relative;flex: 1;min-width: 24px;height: 5px;overflow: hidden;border-radius: 3px;background: #6b707c}.ra-ln i::before{content: "";position: absolute;inset: 0;border-radius: 3px;background: #ff8a65;transform-origin: 0 50%;scale: max(var(--g, 0), .06) 1;transition: scale .4s}.ra-open .tour{visibility: hidden}.cover .ra-cta{align-self: flex-start;margin-top: 14px}@media (min-width: 901px){.cover .ra-cta{font-size: 13.5px}.cover .ra-np b{font-size: 17px}}.frame-label + .ra-cta{margin: 0 0 16px}[data-theme="dark"] .ra-cta{border-color: #7d828e;box-shadow: 0 3px 0 rgba(255, 253, 246, .22)}:is(.ra-cta, .ra button, .ra select):focus-visible{outline: 3px solid #0b6fcf;outline-offset: 3px}.ra{position: fixed;z-index: 100001;left: 50%;bottom: 0;width: 560px;margin-left: -280px;--g: 18px;color: #121418;font-family: Chivo, sans-serif;filter: drop-shadow(0 -6px 16px rgba(0, 0, 0, .3))}.ra[hidden]{display: none}.ra-h{position: absolute;left: 32px;bottom: calc(100% + 1px);width: 76px;height: 73px;overflow: visible}.ra-card{position: relative;z-index: 1;box-sizing: border-box;padding: 6px 18px 8px;border: solid #121418;border-width: 0 2px;background: #fffdf6}.ra-side{fill: none;stroke: #121418;stroke-width: 2}.ra-torn{position: absolute;left: -2px;width: calc(100% + 4px);bottom: calc(100% - 1px);display: block}.ra-top{display: flex;align-items: baseline;gap: 10px;margin: 0 0 3px;padding: 5px 0;font-size: 15px;line-height: 1.3}.ra-top b{font-weight: 800}.ra-top span{color: #4a4d53;white-space: nowrap}.ra-say{height: 2.7em;height: 2lh;margin: 0;overflow: hidden;font-size: 20px;font-weight: 500;line-height: 1.35;color: #6a6c70;scroll-behavior: smooth}.ra-say i{font-style: normal}.ra-say i.was{color: #121418}.ra-say i.now{color: #121418;background: #ffe24d;box-shadow: 0 0 0 3px #ffe24d;border-radius: 2px}.ra-say[hidden], .ra-more[hidden]{display: none}.ra-more{display: flex;justify-content: space-between;align-items: center;gap: 12px;box-sizing: border-box;width: 100%;height: 50px;margin: 0 0 12px;padding: 0 18px;border: 2px solid #121418;border-radius: 12px;background: #ffe24d;color: #121418;font: 500 18px/1.2 Chivo, sans-serif;text-align: left;cursor: var(--cur-hand, pointer)}.ra-more:hover{background: #ffd21f}.ra-map{position: relative;flex: 1;min-width: 0;height: 44px;margin: 0 6px 0 14px;cursor: grab;touch-action: none}.ra-map.held{cursor: grabbing}.ra-map > svg, .ra-ink, .ra-marks{position: absolute;left: var(--l, 0px);top: 0;height: 44px}.ra-rest, .ra-marks{width: calc(100% - var(--l, 0px) - var(--r, 46px))}.ra-rest{overflow: visible}.ra .ra-rest line{stroke: #b5ad99;stroke-width: 3;stroke-linecap: round;stroke-dasharray: .1 9}.ra-ink{width: calc((100% - var(--l, 0px) - var(--r, 46px)) * var(--p, 0) + 3px);overflow: hidden;background: linear-gradient(#fffdf6, #fffdf6) 0 50% / 100% 8px no-repeat;transition: width .28s linear}.ra-ink svg{width: auto;height: 44px;fill: none}.ra-ink path{fill: none;stroke: #2b2d33;stroke-width: 3.2;stroke-linecap: round;stroke-linejoin: round}.ra-marks i{position: absolute;top: 30px;width: 2px;height: 7px;border-radius: 1px;background: #8b8473}.ra .ra-map > .ra-pencil{left: calc((100% - var(--l, 0px) - var(--r, 46px)) * var(--p, 0) + 1px);top: 14px;width: 60px;height: 15px;fill: none;overflow: visible;transform: rotate(-36deg);transform-origin: 1px 50%;transition: left .28s linear;pointer-events: none}.ra .ra-map > :is(.ra-tip, .ra-rear){fill: none;overflow: visible;pointer-events: none}.ra .ra-map > .ra-tip{left: calc(var(--l) + (100% - var(--l) - var(--r)) * var(--p, 0) + var(--dx));transition: left .28s linear}.ra-map.rub > .ra-tip{transition-duration: .6s}.ra-map.held > .ra-tip{transition-duration: 0s}[data-k] .ra-marks i > svg{position: absolute;display: block;overflow: visible;translate: -50% 0}.ra-tip g, .ra-tip path, .ra-rear path{transform-box: fill-box}[data-k="paws"]{--dx: -13px}.ra [data-k="paws"] > .ra-rear{left: 0;top: -6px;width: 34px;height: 48px}.ra [data-k="paws"] > .ra-tip{top: -6px;width: 60px;height: 48px}.ra [data-k="paws"] > .ra-rest{top: 17px}[data-k="paws"] > .ra-ink{left: 5px;top: 6.5px;width: calc(var(--l) + (100% - var(--l) - var(--r)) * var(--p, 0) - 12px);height: 18px;border: 1.8px solid #121418;border-right: 0;border-radius: 9px 0 0 9px;background: #b06c3a}[data-k="paws"] > .ra-ink svg{display: none}[data-k="paws"] .ra-marks i{top: 37px;height: 6px}[data-k="paws"] .ra-marks i:has(svg){top: 34px;background: none}[data-k="paws"] .ra-marks svg{width: 16px;height: 9px}[data-k="paws"] .ra-marks i{transition: opacity .15s}[data-k="paws"] .ra-marks i.done{opacity: 0}.ra-e2, .ra-tongue, .rub .ra-e1{opacity: 0}.rub .ra-e2, .fin .ra-tongue{opacity: 1}.ra-tail{transform-origin: 100% 100%}.ra-leg{transform-origin: 50% 0}[data-k="elderly"]{--dx: -13px}.ra [data-k="elderly"] > .ra-tip{top: 12px;width: 26px;height: 24px;transform-origin: 50% 60%}[data-k="elderly"]::before{content: "";position: absolute;inset: 0;border-radius: 6px;background: linear-gradient(90deg, #e9e2f3 1px, #0000 0) 0 0 / 11px 11px, linear-gradient(#e9e2f3 1px, #0000 0) 0 0 / 11px 11px}.ra [data-k="elderly"] > .ra-rest{top: 2px}[data-k="elderly"] > .ra-ink{background: none}[data-k="elderly"] > .ra-ink path{stroke: #5b4a8a;stroke-width: 2.6}[data-k="elderly"] .ra-marks i{top: 37px}[data-k="hive"]{--dx: -18px}.ra [data-k="hive"] > .ra-tip{top: -3px;width: 36px;height: 28px}.ra-map.rub .ra-bee{transform: scaleX(-1)}.ra-bee{transform-origin: 50% 50%;transition: transform .2s}.ra-wing{transform-origin: 60% 100%}.ra [data-k="hive"] > .ra-rest line{stroke: #dcd3bd;stroke-width: 2;stroke-dasharray: none}.ra [data-k="hive"] > .ra-rest{top: 12px}[data-k="hive"] > .ra-ink{background: none}[data-k="hive"] > .ra-ink path{stroke: #17565c;stroke-width: 2.8;stroke-dasharray: .1 7}[data-k="hive"] .ra-marks i{top: 34px;width: 0;height: 0}[data-k="hive"] .ra-marks i > svg{top: 0;translate: -50% -50%}[data-k="hive"] .ra-marks path{fill: #fffdf6;stroke: #8b8473;stroke-width: 1.8;stroke-linejoin: round;transition: fill .25s, stroke .25s}[data-k="hive"] .done path{fill: #f2a01c;stroke: #121418}[data-k="cyber"]{--dx: -15px}.ra [data-k="cyber"] > .ra-rear{left: 0;top: -12px;width: 34px;height: 56px}.ra [data-k="cyber"] > .ra-tip{top: -7px;width: 30px;height: 36px}.ra-beam{position: absolute;left: 27px;right: 0;top: -7px;height: 9px;border: 1.8px solid #121418;border-radius: 0 3px 3px 0;background: #ffc531 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='6'%3E%3Cpath d='M0 6L6 0l6 6' fill='none' stroke='%23121418' stroke-width='1.2'/%3E%3C/svg%3E") 0 0 / 12px 100%;box-sizing: border-box}[data-k="cyber"] > .ra-ink{display: none}.ra [data-k="cyber"] > .ra-rest{top: 21px}.ra [data-k="cyber"] > .ra-rest line{stroke: #121418;stroke-width: 1.8;stroke-dasharray: none}[data-k="cyber"] .ra-marks i{top: 43px;width: 0;height: 0}[data-k="cyber"] .ra-marks svg{bottom: 0}[data-k="cyber"] .f{fill: #fffdf6;stroke: #a39b89;stroke-width: 1.5;stroke-dasharray: 2.5 2.5}[data-k="cyber"] .w{stroke: none}[data-k="cyber"] .done .f{fill: #731148;stroke: #121418;stroke-dasharray: none}[data-k="cyber"] .done .w{stroke: #ffd98a;stroke-width: 1.8;stroke-dasharray: 2.5 2}.ra-sway{transform-origin: 50% 0}.ra-pencil g{transform-box: fill-box;transform-origin: 50% 50%;transition: transform .22s}.ra-map.rub .ra-pencil g{transform: rotate(180deg)}.ra-map.rub :is(.ra-ink, .ra-pencil){transition-duration: .6s}.ra-map.held :is(.ra-ink, .ra-pencil){transition-duration: 0s}.ra-row{display: flex;align-items: center;gap: 6px}.ra-row button, .ra-x{display: inline-grid;place-items: center;min-width: 44px;height: 44px;padding: 0;border: 0;border-radius: 50%;background: none;color: inherit;font: 800 15px/1 Chivo, sans-serif;cursor: var(--cur-hand, pointer)}.ra-row button:hover, .ra-x:hover{background: #efe9d9}.ra-row button svg{width: 22px;height: 22px;fill: currentColor}.ra-row .ra-play{width: 52px;height: 52px;background: #121418;color: #fffdf6}.ra-row .ra-play:hover{background: #0b5cad}.ra-play .pa, .ra[data-on] .ra-play .pl{display: none}.ra[data-on] .ra-play .pa{display: block}.ra-row .ra-rate{width: 58px;border-radius: 22px}.ra select{max-width: 150px;height: 44px;padding: 0 8px;border: 0;border-radius: 22px;background: none;color: inherit;font: 700 15px Chivo, sans-serif;cursor: var(--cur-hand, pointer)}.ra select:hover{background: #efe9d9}.ra-x{position: absolute;right: 4px;top: -3px;font-size: 24px;font-weight: 500}.ra-bub{position: absolute;z-index: 2;left: 126px;bottom: calc(100% + 26px);display: flex;flex-wrap: wrap;align-items: center;gap: 0 8px;box-sizing: border-box;width: max-content;min-height: 44px;margin: 0;padding: 6px 15px;border: 2px solid #121418;border-radius: 26px 20px 28px 18px / 20px 26px 18px 24px;background: #fffdf6;color: #121418;font: 700 16px/1.3 Chivo, sans-serif;rotate: -1.5deg;transform-origin: -14px 100%}.ra-bub[hidden], .ra-bub button[hidden]{display: none}.ra-bub svg{position: absolute;left: -20px;bottom: 7px;width: 24px;height: 20px;overflow: visible}.ra-bub button{padding: 1px 3px;border: 0;border-radius: 2px;background: #ffe24d;color: #121418;font: 800 16px/1.3 Chivo, sans-serif;cursor: var(--cur-hand, pointer)}.ra-bub button::after{content: "";position: absolute;inset: -3px}.ra-bub button:hover{background: #121418;color: #ffe24d}.ra-back{position: absolute;z-index: 2;right: 12px;bottom: calc(100% + 26px);min-height: 44px;padding: 0 18px;border: 2px solid #121418;border-radius: 999px;background: #ffe24d;color: #121418;font: 800 15px Chivo, sans-serif;cursor: var(--cur-hand, pointer)}.ra-back[hidden]{display: none}.ra-eyes{transition: transform .3s}.ra[data-on] .ra-eyes{transform: translateY(.9px)}@media (prefers-reduced-motion: no-preference){html:not(.calm) .ra:not([hidden]) .ra-h{animation: raUp .5s cubic-bezier(.3, 1.4, .5, 1) backwards .12s}html:not(.calm) .ra:not([hidden]) .ra-card{animation: raCard .4s cubic-bezier(.2, .8, .3, 1)}html:not(.calm) .ra[data-on] .ra-map:not(.held) .ra-pencil{animation: raWrite .42s ease-in-out infinite alternate}html:not(.calm) .ra[data-on] [data-k="paws"] .ra-tail{animation: raWag .28s ease-in-out infinite alternate}html:not(.calm) .ra[data-on] [data-k="paws"] .ra-leg{animation: raStep .36s ease-in-out infinite alternate}html:not(.calm) .ra[data-on] .ra-leg.b{animation-direction: alternate-reverse !important}html:not(.calm) .ra[data-on] [data-k="elderly"] .ra-tip{animation: raBeat 1.1s ease-out infinite}html:not(.calm) .ra[data-on] [data-k="hive"] .ra-tip{animation: raHover .8s ease-in-out infinite alternate}html:not(.calm) .ra[data-on] .ra-wing{animation: raFlap .12s linear infinite alternate}html:not(.calm) .ra[data-on] .ra-sway{animation: raSway 1.3s ease-in-out infinite alternate}html:not(.calm) .ra-bub:not([hidden]){animation: raPop .35s cubic-bezier(.3, 1.6, .5, 1) backwards .45s}html:not(.calm) .ra-lids{animation: raBlink 4.6s infinite}html:not(.calm) .ra-cta[data-on] g.ra-head, html:not(.calm) .ra-cta:hover g.ra-head, html:not(.calm) .ra[data-on] .ra-h g.ra-head{animation: raNod 3.2s ease-in-out infinite;transform-origin: 30px 52px}}.ra-lids{opacity: 0}@keyframes raBlink{0%, 95%, 100%{opacity: 0}96%, 98.5%{opacity: 1}}@keyframes raWrite{from{translate: 0 1px;rotate: -3deg}to{translate: 0 -1.5px;rotate: 4deg}}@keyframes raWag{from{rotate: -10deg}to{rotate: 16deg}}@keyframes raStep{from{rotate: -14deg}to{rotate: 14deg}}@keyframes raBeat{0%, 45%, 100%{scale: 1}12%{scale: 1.22}24%{scale: 1}34%{scale: 1.12}}@keyframes raHover{from{translate: 0 -2px}to{translate: 0 2.5px}}@keyframes raFlap{to{transform: scaleY(.55)}}@keyframes raSway{from{rotate: -5deg}to{rotate: 5deg}}@keyframes raPop{from{transform: scale(0)}}@keyframes raUp{from{transform: translateY(70px)}}@keyframes raCard{from{transform: translateY(100%)}}@keyframes raNod{50%{transform: rotate(-2.2deg) translateY(.6px)}}@media (max-width: 640px){.ra{left: 0;width: 100%;margin: 0}.ra-side{display: none}.ra-top{margin-right: 40px;padding: 4px 0 0}.ra-h{left: 26px;width: 72px;height: 69px}.ra-bub{left: 116px;bottom: calc(100% + 20px);max-width: calc(100% - 176px);padding: 6px 11px;font-size: 15px}.ra-bub button{font-size: 15px}.ra-card{padding: 6px 16px 8px;border: 0}.ra-torn{left: 0;width: 100%}.ra-card{padding-bottom: max(8px, env(safe-area-inset-bottom))}.ra-say{margin-right: 0;font-size: 20px}.ra-more{width: 100%;height: 48px;margin-bottom: 6px}.ra-x{top: -10px}.ra-row{flex-wrap: wrap;gap: 0}.ra-map{order: -1;flex: 0 0 100%;margin: 12px 0 0}.ra-rate{margin-left: auto !important}.ra select{max-width: 126px;padding: 0 4px}}@media (max-width: 640px){.ra-map[data-k]{margin-bottom: 9px}.ra-map[data-k="cyber"]{margin-top: 19px}}@media (max-width: 360px){.ra-bub{left: 112px;max-width: calc(100% - 170px);padding: 5px 9px;font-size: 14px}.ra-bub button{font-size: 14px}.ra select{max-width: 88px}}@media (min-width: 641px){.ra-row{margin-top: 8px;gap: 0}.ra-row .ra-play{width: 48px;height: 48px}.ra-map{margin: 0 0 0 12px}.ra-row .ra-rate, .ra select{position: absolute;top: 2px;height: 36px}.ra-row .ra-rate{right: 176px;width: 48px}.ra select{right: 46px;width: 130px;font-size: 14px}.ra-top b{overflow: hidden;max-width: 210px;text-overflow: ellipsis;white-space: nowrap}}@media (prefers-reduced-motion: reduce){.ra-ink, .ra .ra-map > .ra-pencil, .ra-pencil g, .ra .ra-map > .ra-tip, .ra-bee{transition: none !important}}.calm :is(.ra-ink, .ra .ra-map > .ra-pencil, .ra-pencil g, .ra .ra-map > .ra-tip, .ra-bee){transition: none !important}@media print{.ra, .ra-cta{display: none}body{padding-bottom: 0 !important}}`; document.head.append(css);
  const ui = document.createElement('div'); ui.className = 'ra'; ui.hidden = true; ui.setAttribute('role', 'region'); ui.setAttribute('aria-label', 'Little H reads this page');
  ui.innerHTML = `<svg class="ra-h" viewBox="0 -4 60 57" aria-hidden="true">${face}</svg>
    <div class="ra-bub" hidden><svg viewBox="0 0 24 20" aria-hidden="true"><path d="M23 2.5C15 5 9 11 1.5 18 10 18.5 17 17.5 23 15.5" fill="#fffdf6" stroke="#121418" stroke-width="2" stroke-linejoin="round"/></svg><span role="status"></span><button type="button" aria-label="Swap? Change the voice">Swap?</button></div>
    <button type="button" class="ra-back" hidden>Back to where he is</button>
    <div class="ra-card"><svg class="ra-torn" aria-hidden="true" width="100%" height="20"><defs><pattern id="ra-tear" width="360" height="20" patternUnits="userSpaceOnUse" patternTransform="scale(.77778 1)"><path d="M0 11L15 9L34 9L49 10L68 9L87 7L96 9L115 10L134 9L143 5L158 8L167 5L186 9L193 12L208 10L227 14L236 12L243 9L262 5L269 5L278 7L297 5L312 8L327 12L336 12L345 14L360 11V20H0z" fill="#fffdf6"/><path d="M0 11L15 9L34 9L49 10L68 9L87 7L96 9L115 10L134 9L143 5L158 8L167 5L186 9L193 12L208 10L227 14L236 12L243 9L262 5L269 5L278 7L297 5L312 8L327 12L336 12L345 14L360 11" transform="translate(0 4)" fill="none" stroke="#e4dcc9" stroke-width="1.5"/><path d="M0 11L15 9L34 9L49 10L68 9L87 7L96 9L115 10L134 9L143 5L158 8L167 5L186 9L193 12L208 10L227 14L236 12L243 9L262 5L269 5L278 7L297 5L312 8L327 12L336 12L345 14L360 11" fill="none" stroke="#121418" stroke-width="2" stroke-linejoin="round"/></pattern></defs><rect width="100%" height="20" fill="url(#ra-tear)"/><path class="ra-side" d="M1 11v9"/><svg x="100%" overflow="visible"><path class="ra-side" d="M-1 11v9"/></svg></svg>
      <p class="ra-top"><b></b><span></span></p>
      <p class="ra-say" aria-hidden="true"></p><button type="button" class="ra-more" hidden></button>
      <div class="ra-row">
        <button type="button" class="ra-prev" aria-label="Previous section"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 5v14L8 12zM5 5h2.600v14H5z"/></svg></button>
        <button type="button" class="ra-play" aria-label="Play"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="pl" d="M8 4.500v15L20 12z"/><path class="pa" d="M6.500 5h4v14h-4zM13.500 5h4v14h-4z"/></svg></button>
        <button type="button" class="ra-next" aria-label="Next section"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5v14l11-7zM16.400 5H19v14h-2.6z"/></svg></button>
        <div class="ra-map" aria-hidden="true"><svg class="ra-rest"><line x1="2" y1="22" x2="100%" y2="22"/></svg><span class="ra-ink"><svg><path/></svg></span><span class="ra-marks"></span><svg class="ra-pencil" viewBox="0 0 64 16" aria-hidden="true"><g stroke="#121418" stroke-width="1.6" stroke-linejoin="round"><path d="M1 8l13-6v12z" fill="#f3d3a8"/><path d="M1 8l5-2.3v4.6z" fill="#121418"/><path d="M14 2h32v12H14z" fill="#ffc94d"/><path d="M14 6h32M14 10h32" stroke="#c98f1e" stroke-width="1"/><path d="M46 2h7v12h-7z" fill="#c3c8cf"/><path d="M53 2h5q5 0 5 6t-5 6h-5z" fill="#ff8a8a"/></g></svg></div>
        <button type="button" class="ra-rate" aria-label="Speed: normal">1×</button>
        <select aria-label="Voice"></select>
      </div>
      <button type="button" class="ra-x" aria-label="Stop reading and close">×</button>
    </div>`;
  document.body.append(ui);
  const top = $('.ra-top b', ui), count = $('.ra-top span', ui), say = $('.ra-say', ui), map = $('.ra-map', ui), back = $('.ra-back', ui), more = $('.ra-more', ui), bub = $('.ra-bub', ui), sel = $('select', ui);

  // ---------- what to read ----------
  const QUIET = '[aria-hidden="true"], .spec, svg, script, style, template, code, button';
  function textOf(el, skip, buttons) {                         // the text plus where every character lives on the page
    let t = '', was = null; const at = [], w = document.createTreeWalker(el, 4);
    const push = (s, n, o) => { for (let i = 0; i < s.length; i++) { t += s[i]; at.push([n, n ? Math.min(o + i, n.length) : 0]); } };
    while (w.nextNode()) {
      const n = w.currentNode, e = n.parentElement; const q = e.closest(buttons ? QUIET.replace(', button', '') : QUIET), k = skip && e.closest(skip); if ((q && el.contains(q) && q !== el) || (k && el.contains(k))) continue;
      const c = e.dataset.count, raw = c || n.full || n.data;
      // two neighbouring bits of text with no space between them: say them apart ("Vital signs" + "Heart rate" → "Vital signs. Heart rate")
      let join = '';
      if (t && !/\s$/.test(t) && e !== was) {
        const a = /[\p{L}\p{N}]$/u.test(t), first = raw[0];
        if (/^\p{Lu}/u.test(raw)) join = a || t.endsWith(')') ? '. ' : /[.!?%+”]$/.test(t) ? ' ' : ''; else if (first === '“') join = a ? ': ' : ' '; else if (/^\p{N}/u.test(raw)) join = a ? ', ' : ''; else if (/^\p{L}/u.test(raw)) join = !/[\p{L}\p{N}%+]$/u.test(t) ? '' : /^(SMALL|I)$/.test(e.tagName) ? ', ' : ' ';
      }
      if (!join && /[\p{L}\p{N}]$/u.test(t) && n.previousSibling?.nodeName === 'B' && n.previousSibling === el.firstElementChild && !el.firstChild.data?.trim() && /^\s+\p{Lu}/u.test(raw)) join = '. ';
      if (join) push(join, at[at.length - 1][0], at[at.length - 1][1]);
      was = e;
      push(raw.replace(/(?![©®™])[\p{Extended_Pictographic}\uFE0F\u200D→←↓↑↗·]/gu, (m) => (m === '·' ? ',' : ' ').padEnd(m.length)).replace(/\s/g, ' '), n, 0);
    }
    return { t, at };
  }
  const seg = window.Intl?.Segmenter ? new Intl.Segmenter('en', { granularity: 'sentence' }) : null;
  const cut = (t) => seg ? [...seg.segment(t)].map((s) => [s.index, s.segment]) : [...t.matchAll(/[^.!?]+[.!?”]*\s*/g)].map((m) => [m.index, m[0]]);
  const glue = (a) => a.reduce((r, [o, x]) => { const p = r[r.length - 1]; if (p && (p[1].trim().length < 7 || /^\p{Ll}/u.test(x))) p[1] += x; else r.push([o, x]); return r; }, []);   // keeps “P.S.” with what follows
  let LINES = [];                                // { s: section, text, at, off, el }
  function build() {
    pick(); LINES = [];
    CFG.sections.forEach((c, s) => {
      const root = rootOf(c); if (!root) return;
      if (c.words) return glue(cut(c.words)).forEach(([, x]) => LINES.push({ s, text: x.trim(), el: root, whole: true }));
      if (c.say) LINES.push({ s, text: T(c.say), el: root.querySelector('h1, h2') || root, whole: true });
      [c.sel, c.more].forEach((sel) => sel && root.querySelectorAll(sel).forEach((el) => { const { t, at } = textOf(el, c.skip, c.buttons); glue(cut(t)).forEach(([o, x]) => { const a = x.length - x.trimStart().length; const y = x.trim(); if (/\p{L}/u.test(y)) LINES.push({ s, text: y, at, off: o + a, el, skip: c.skip, buttons: c.buttons }); }); }));
      if (c.tabs) root.querySelectorAll(c.tabs.btn).forEach((b) => cut(T(b.dataset.t) + '. ' + T(b.dataset.d)).forEach(([, x]) => LINES.push({ s, text: x.trim(), at: null, off: 0, el: $(c.tabs.out, root), tab: b })));
      if (c.after) LINES.push({ s, text: T(c.after), el: root, aside: true });
    });
  }
  build();
  const words = (t) => t.split(/\s+/).length, RATES = [.75, 1, 1.25, 1.5];
  const mins = () => Math.max(1, Math.round(LINES.reduce((n, l) => n + words(l.text), 0) / 165));

  // ---------- voices on this device only ----------
  const ODD = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Junior|Kathy|Ralph|Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley)\b/;
  // Daniel reads first, then other men's voices; the visitor can change that
  const short = (v) => v.name.replace(/^(Microsoft|Google)\s+/, '').replace(/\s*[-(].*$/, '');
  const his = (v) => !!v && /^(Daniel|Rishi|Alex|Aaron|Arthur|Gordon|Tom|Oliver|Evan|Nathan|Jamie|Lee|David|Mark|Guy|George|Ryan|James|Ravi|Christopher|Eric|Roger|Steffan|Brian|Andrew|Liam|William)\b/.test(short(v));
  const best = (v) => (/^fr[-_]CA/i.test(v.lang) ? -300 : 0) + (/^Daniel\b/.test(short(v)) ? -200 : his(v) ? -100 : 0) +  (/premium|enhanced|natural|siri/i.test(v.name) ? 0 : 10) + (/^(Samantha|Daniel|Karen|Moira|Ava|Allison|Microsoft (Aria|Jenny|Mark|Zira))/.test(v.name) ? 0 : 3) + (/en[-_](US|GB|CA)/i.test(v.lang) ? 0 : 1);
  const FR = document.documentElement.lang === 'fr-CA', OURS = FR ? /^fr/i : /^en/i;   // French page, French voices (Canadian ones first)
  let VO = [], voice = null, deaf = false; const bad = new Set(), spoke = new Set(); let tries = 0;
  const NAT = { US: 'US', GB: 'UK', AU: 'Australia', IE: 'Ireland', IN: 'India', ZA: 'South Africa', CA: FR ? 'CA' : 'Canada', FR: 'FR', BE: 'BE', CH: 'CH' };
  function voices() {
    if (deaf) return;
    VO = (synth ? synth.getVoices() : []).filter((v) => OURS.test(v.lang) && v.localService && !ODD.test(v.name) && !bad.has(v.name)).sort((a, b) => best(a) - best(b)).slice(0, 8);
    voice = VO.find((v) => v.name === voice?.name) || VO[0] || null;
    sel.innerHTML = VO.length ? VO.map((v, i) => `<option value="${i}">${short(v)}${innerWidth > 640 ? ' · ' + (NAT[v.lang.slice(3, 5).toUpperCase()] || v.lang) : ''}</option>`).join('') : '<option>No sound here</option>';
    sel.disabled = !VO.length; sel.selectedIndex = Math.max(0, VO.indexOf(voice));
  }
  voices(); synth?.addEventListener?.('voiceschanged', () => { const had = VO.length; voices(); if (!had && VO.length && on) read(); });

  // ---------- reading ----------
  let i = 0, on = false, rate = 1, run = 0, follow = true, first = true, waiting = 0, shown = '', offered = false, tick = 0, utter = null, chars = [];
  const secs = () => [...new Set(LINES.map((l) => l.s))];
  const clear = () => { if (HL) { CSS.highlights.delete('ra-line'); CSS.highlights.delete('ra-word'); } };
  const range = (l, a, b) => { if (!l.at) return null; const s = l.at[l.off + a], e = l.at[l.off + b - 1]; if (!s?.[0] || !e?.[0]) return null; try { const r = new Range(); r.setStart(s[0], s[1]); r.setEnd(e[0], Math.min(e[1] + 1, e[0].length)); return r; } catch (_) { return null; } };
  function fresh(l) {                             // some headings type themselves in, which swaps their text: find the words again
    const same = (k) => { const a = l.at?.[l.off + k]; return a?.[0]?.isConnected && a[0].data[a[1]] === l.text[k]; };
    if (l.whole || l.aside || (same(0) && same(l.text.length - 1))) return;
    const m = textOf(l.el, l.skip, l.buttons), o = m.t.indexOf(l.text); l.at = o < 0 ? null : m.at; l.off = Math.max(0, o);
    if (l.at && HL) { const r = range(l, 0, l.text.length); if (r) CSS.highlights.set('ra-line', new Highlight(r)); }
  }
  const box = (l) => { const r = range(l, 0, l.text.length)?.getBoundingClientRect(); return r && r.width ? r : l.el.checkVisibility() ? l.el.getBoundingClientRect() : rootOf(CFG.sections[l.s]).getBoundingClientRect(); };
  function bring(l, force) {
    const ph = l.el.closest('.ph-detail'); if (ph?.hidden) document.querySelectorAll('.flow-row [role="tab"]')[[...document.querySelectorAll('.ph-detail')].indexOf(ph)]?.click();
    const tab = l.el.closest('[role="tabpanel"][hidden]'); if (tab && !ph) document.getElementById(tab.getAttribute('aria-labelledby'))?.click();
    if (!follow && !force) return;
    if (CFG.frames) { const f = l.el, off = shown === f.id && innerWidth <= 900 && Math.abs(f.getBoundingClientRect().top - 60) > 60; if (force || off || shown !== f.id) { shown = f.id; window.hpBoard?.go(f); } return; }
    document.querySelectorAll('.ra-lift').forEach((x) => { if (!x.contains(l.el)) x.classList.remove('ra-lift'); });
    const card = l.el.closest('.jr-card'), sec = card?.closest('section');      // the roles slide sideways as the page scrolls
    if (card) { const tr = card.parentElement, x = card.offsetLeft - tr.firstElementChild.offsetLeft, how = calm() ? 'instant' : 'smooth'; if (!sec.classList.contains('jr-static')) { sec.classList.add('ra-lift'); const y = scrollY + $('.jr-pin', sec).getBoundingClientRect().top - 52 + x; if (Math.abs(y - scrollY) > 4) scrollTo({ top: y, behavior: how }); return; } tr.scrollTo({ left: x, behavior: how }); }
    const r = box(l), H = innerHeight, low = ui.getBoundingClientRect().top - 110;
    if (!card && (r.right > innerWidth || r.left < 0)) { let e = l.el.parentElement; while (e && !(e.scrollWidth > e.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(e).overflowX))) e = e.parentElement; e?.scrollBy({ left: (l.el.closest('article, li') || l.el).getBoundingClientRect().left - 40, behavior: calm() ? 'instant' : 'smooth' }); }
    if (!force && r.top > 90 && r.bottom < low) return;
    scrollTo({ top: scrollY + r.top - Math.min(H * .3, 240), behavior: calm() ? 'instant' : 'smooth' });
  }
  function reveal(l) {                            // open whatever this line is tucked away in
    const b = l.tab ? STATE(l.tab) : CFG.open?.(l.el, l); if (!b) return;
    const f = document.activeElement, y = scrollY; b.click(); if (document.activeElement !== f) f?.focus({ preventScroll: true }); if (Math.abs(scrollY - y) > 2 && !follow) scrollTo({ top: y, behavior: 'instant' });
  }
  // ---------- the pencil line: how far through the page he is. The pencil draws it, and rubs it out when you go back ----------
  // the case studies swap the pencil for something of their own. l and r = the room it needs at each end of the line
  const SKINS = {
    paws: { l: 32, r: 38, back: `<svg class="ra-rear" viewBox="0 0 34 48"><g stroke="#121418" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="#b06c3a"><path class="ra-tail" d="M8 17C2 14 1 8 3 3" fill="none" stroke-width="5"/><path class="ra-tail" d="M8 17C2 14 1 8 3 3" fill="none" stroke="#b06c3a" stroke-width="2"/><path d="M7 26v16q0 2 2 2h6v-16zM18 28v14q0 2 2 2h6v-16z"/></g></svg>`, tip: `<svg class="ra-tip" viewBox="0 0 60 48"><g stroke="#121418" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="#b06c3a"><path class="ra-leg" d="M3 26v16q0 2 2 2h6V26z"/><path class="ra-leg b" d="M13 26v16q0 2 2 2h6V26z"/><g class="ra-headd"><path d="M2 13.5C9 12 9 2 21 1.5q9-.5 12 6l13 2.5q4.5 1.5 3.5 6-1 4.5-6 4.5H33q-5 0-8 5-3 5-9 5.5H2" /><path d="M0 14.5h4v15H0z" stroke="none"/><path d="M12.5 11.5l13 10-3 4.5-13-10.5z" fill="#ff8a65"/><path d="M19 4c-7 1-10 8-9 16q5 2.5 8-2 3.5-5 4-12z" fill="#7a4524"/><circle class="ra-e1" cx="29" cy="8.5" r="1.9" fill="#121418" stroke="none"/><path class="ra-e2" d="M26 8.5q3-2.5 5.5 0" fill="none"/><path d="M45 9.5q5 0 5 3.5t-4 2.5q-3-1-1-6z" fill="#121418" stroke="none"/><path class="ra-tongue" d="M36 20.5q0 7 3.5 7t3.5-7z" fill="#ff8a9a"/><path d="M34 16.5q6 2.5 11 .5" fill="none" stroke-width="1.4"/></g></g></svg>`, mark: (w) => (w < 15 ? '' : '<svg viewBox="0 0 16 9"><path d="M4.5 3a2 2 0 1 0-2.5 1.5A2 2 0 1 0 4.5 6h7A2 2 0 1 0 14 4.5 2 2 0 1 0 11.5 3z" fill="#fff" stroke="#6b665a" stroke-width="1.3"/></svg>') },
    elderly: { l: 13, r: 22, tip: `<svg class="ra-tip" viewBox="0 0 26 24"><path d="M13 22C4 15 1.5 11 1.5 7.5a5.8 5.8 0 0 1 11.5-2 5.8 5.8 0 0 1 11.5 2C24.5 11 22 15 13 22z" fill="#ff7f93" stroke="#121418" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><path d="M6 8.5q0-3 3-3.5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`, mark: () => '' },
    hive: { l: 16, r: 20, tip: `<svg class="ra-tip" viewBox="0 0 36 28"><g class="ra-bee" stroke="#121418" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><g fill="#dff1f5"><path class="ra-wing" d="M15 11C8 7 7 0 12 0s7 6 6 11z"/><path class="ra-wing b" d="M18 11c-2-6 1-11 5-10s3 7-1 10.5z"/></g><path d="M5 17l-4-1.5 4-2" fill="#121418"/><path d="M4.5 15.5C5 10 11 9.5 18 9.5S32 11 32 17s-6 8.5-14 8.5S4 22 4.5 15.5z" fill="#f2a01c"/><path d="M11 10.5q-3 7 0 14M18 9.5q-3 8 0 16" fill="none" stroke-width="3.6" stroke-linecap="butt"/><circle cx="26.5" cy="15.5" r="1.8" fill="#121418" stroke="none"/><path d="M25 20q2 1.8 4 .3M28 10.5q1-5 4-5.5M24.5 9.8q1.5-4.5 4-5.3" fill="none" stroke-width="1.5"/></g></svg>`, end: true, mark: (w) => (w < 12 ? '' : `<svg viewBox="0 0 18 20" style="width:${Math.min(17, w - 1)}px"><path d="M9 1.2l7.5 4.3v9L9 18.8 1.5 14.5v-9z"/></svg>`) },
    cyber: { l: 44, r: 18, back: `<svg class="ra-rear" viewBox="0 0 34 56"><g stroke="#121418" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="M10 54V10M22 54V10" stroke="#121418" stroke-width="5"/><path d="M10 54V10M22 54V10M10 52l12-9-12-9 12-9-12-9" stroke="#ffc531" stroke-width="2.2"/><path d="M16 1L4 11h26z" fill="#ffc531"/><path d="M8 11h18v13H8z" fill="#ffc531"/><path d="M17 13.5h7v6h-7z" fill="#cfe6f5"/><path d="M4 54h24" stroke-width="3.5"/></g></svg><b class="ra-beam"></b>`, tip: `<svg class="ra-tip" viewBox="0 0 30 36"><g stroke="#121418" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M8 1h14v6H8z" fill="#ff8a65"/><g class="ra-sway"><path d="M15 7v7M15 14l-8 6M15 14l8 6" fill="none" stroke-width="1.5"/><path d="M5 20h20v10H5z" fill="#d9a3bf"/><path d="M12 20v10M19 20v10" stroke-width="1.2"/></g></g></svg>`, end: true, mark: (w, j, n) => { if (w < 11) return ''; const W = Math.min(18, w - 2), H = 12 + Math.round(8 * j / (n - 1)) - (j % 3 === 1 ? 3 : 0); return `<svg viewBox="0 0 ${W} ${H}" style="width:${W}px;height:${H}px"><path class="f" d="M.9 ${H}V.9h${W - 1.8}V${H}z"/>${W > 11 ? `<path class="w" d="M4 4.5h${W - 8}${H > 10 ? `M4 8.5h${W - 8}` : ''}${H > 14 ? `M4 12.5h${W - 8}` : ''}"/>` : ''}</svg>`; } },
  };
  const skin = SKINS[PAGE] || { l: 0, r: 46 }, span = () => map.clientWidth - skin.l - skin.r;
  if (skin.tip) { map.dataset.k = PAGE; map.style.setProperty('--l', skin.l + 'px'); map.style.setProperty('--r', skin.r + 'px'); $('.ra-pencil', map).remove(); map.insertAdjacentHTML('beforeend', skin.tip); if (skin.back) map.insertAdjacentHTML('afterbegin', skin.back); }
  const LINE = {
    elderly(W, stops) {                              // one strong beat where each section ends, soft ones in between: never a flat line
      let d = 'M0 24', x = 0; const beats = stops.filter((s, j) => s > 14 && s < W - 13 && (!j || s - stops[j - 1] > 25));
      for (const s of [...beats, W + 12]) { const n = Math.max(1, Math.round((s - 11 - x) / 24)), g = (s - 11 - x) / n; for (let k = 0; k < n; k++) d += `h${g * .3}q${g * .2} -9 ${g * .4} 0h${g * .3}`; if (s < W) d += 'l4 -3l3 5l4 -21l5 30l4 -13l2 2'; x = s + 11; }
      return d;
    },
    hive(W) { let d = 'M0 13', up = 1; for (let x = 0; x < W; x += 26, up = -up) d += `q13 ${-13 * up} 26 0`; return d; },   // the bee's dotted trail
  };
  let marks = [], starts = [], total = 1, now = 0, held = false, rub = 0;
  const at = (l, ci) => ((starts[LINES.indexOf(l)] || 0) + ci) / total;
  function rail() {
    total = 0; starts = LINES.map((l) => { const n = total; total += l.text.length + 12; return n; }); total = total || 1;
    const S = secs(), W = span(); marks = S.map((s) => ({ s, f: starts[LINES.findIndex((l) => l.s === s)] / total }));
    const cuts = [...marks.slice(1).map((m) => m.f), ...(skin.end ? [1] : [])];
    const room = W / S.length > 24, stops = marks.slice(1).map((m) => m.f * W); let x = 2, d = 'M2 22', k = 0, lp = -99;
    const wob = [-2.5, 1.5, -1, 2.5, -2, 1, -.5, 2];
    if (LINE[PAGE]) d = LINE[PAGE](W, stops); else while (x < W) {
      const s = stops.find((v) => v > x + .01); let to = Math.min(x + 15, s ?? W, W); if (s && s - to < 4) to = s; const y = 22 + wob[k++ % 8];
      d += ` Q${(x + to) / 2} ${y - 2} ${to} ${to === s ? 22 : y}`; x = to;
      if (to === s && room && to - lp > 16 && (lp = to)) d += ` c9 0 9 -13 0 -13 s-8 13 2 13`;                 // a little loop where a section ends
      if (x >= W - .5) break;
    }
    const svg = $('.ra-ink svg', map); svg.setAttribute('width', W + 12); svg.setAttribute('height', 44); $('path', svg).setAttribute('d', d);
    $('.ra-marks', map).innerHTML = cuts.map((f, j) => `<i data-f="${f}" style="left:${(f * 100).toFixed(2)}%">${skin.mark ? skin.mark((f - (cuts[j - 1] || 0)) * W, j, cuts.length) : ''}</i>`).join('');
  }
  function pen(f, force) {
    if (held && !force) return; f = Math.max(0, Math.min(1, f));
    if (f < now - .004) { map.classList.add('rub'); clearTimeout(rub); rub = setTimeout(() => map.classList.remove('rub'), 800); } else if (f > now + .002 && !held) { clearTimeout(rub); map.classList.remove('rub'); }
    now = f; map.style.setProperty('--p', f); if (skin.tip) { $('.ra-marks', map).childNodes.forEach((m) => m.classList.toggle('done', +m.dataset.f <= f + .0005)); map.classList.toggle('fin', f > .999); }
  }
  const spot = (e) => { const b = map.getBoundingClientRect(); return Math.max(0, Math.min(1, (e.clientX - b.left - (skin.l || 2)) / span())); };
  const lineAt = (f) => { let n = 0; starts.forEach((s, k) => { if (s / total <= f + .0001) n = k; }); return n; };
  map.addEventListener('pointerdown', (e) => { if (e.button) return; held = true; map.setPointerCapture(e.pointerId); map.classList.add('held'); pen(spot(e), true); });
  map.addEventListener('pointermove', (e) => { const l = LINES[lineAt(spot(e))]; if (l) map.title = CFG.sections[l.s].name; if (held) pen(spot(e), true); });
  const drop1 = (e) => { if (!held) return; held = false; map.classList.remove('held'); if (e.type === 'pointerup') go(lineAt(spot(e))); else pen(at(LINES[i] || LINES[0], 0)); };
  map.addEventListener('pointerup', drop1); map.addEventListener('pointercancel', drop1);
  addEventListener('resize', () => { if (!ui.hidden) { rail(); pen(now); } });
  function show(l) {
    if (offered) { offered = false; const f = document.activeElement === more; more.hidden = true; say.hidden = false; if (f) $('.ra-play', ui).focus({ preventScroll: true }); }
    reveal(l); card();
    const S = secs(), k = S.indexOf(l.s), c = CFG.sections[l.s];
    top.textContent = c.name; count.textContent = `${k + 1} of ${S.length}`;
    say.innerHTML = ''; chars = []; const re = /\S+/g; let m; while ((m = re.exec(l.text))) { if (!/[\p{L}\p{N}]/u.test(m[0]) && chars.length && m[0].length < 2 && m[0] !== '&') { chars[chars.length - 1][2].textContent += m[0]; continue; } const x = document.createElement('i'); x.textContent = m[0]; say.append(x, ' '); chars.push([m.index, m.index + m[0].length, x]); }
    say.scrollTop = 0;
    if (!marks.length) rail(); pen(at(l, 0));
    clear(); fresh(l); const d = l.el.closest('details'); if (d && !d.open) d.open = true;
    const r = range(l, 0, l.text.length); if (HL && r) CSS.highlights.set('ra-line', new Highlight(r));
  }
  function word(l, ci) {
    const n = chars.findIndex(([a, b]) => ci < b); if (n < 0) return; chars.forEach(([, , x], j) => { x.className = j < n ? 'was' : j === n ? 'now' : ''; });
    pen(at(l, ci)); const [a, b, x] = chars[n]; if (x.offsetTop - say.offsetTop > say.scrollTop + say.clientHeight * .6) say.scrollTop = x.offsetTop - say.offsetTop - 2;
    fresh(l); const r = range(l, a, b); if (HL && r) { const h = new Highlight(r); h.priority = 2; CSS.highlights.set('ra-word', h); }
  }
  // the bubble: Little H says who is reading and offers someone else. He never speaks himself
  let told = '', picked = false, hush = 0;
  // the visible button is a small "now playing" card: who is reading, and how far they are
  const cards = [], NONAME = /^(English|en[-_]|Android|Voice)/i, PHONE = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  const card = () => cards.forEach((b) => { const n = voice ? short(voice) : '', t = 'Narrated by ' + (n && !NONAME.test(n) ? n : PHONE ? 'your phone' : 'your computer'), by = $('.ra-by', b); if (by.dataset.t !== t) { by.dataset.t = t; by.textContent = t; }
    b.toggleAttribute('data-on', on); b.style.setProperty('--g', ui.hidden ? 0 : Math.min(1, i / LINES.length).toFixed(3)); });
  const hide = () => { if (bub.hidden) return; const f = bub.contains(document.activeElement); bub.hidden = true; if (f) $('.ra-play', ui).focus({ preventScroll: true }); };
  const later = () => { clearTimeout(hush); hush = setTimeout(() => (bub.matches(':hover') || bub.contains(document.activeElement) ? later() : hide()), 9000); };
  function intro() {
    card(); told = voice.name; const n = short(voice), named = !NONAME.test(n), who = named ? n : PHONE ? 'Your phone' : 'Your computer';
    const many = VO.length > 1; $('span', bub).textContent = picked ? `Over to ${named ? n : 'the next voice'}.` : `${who}’s reading.`;
    $('button', bub).hidden = picked || !many; picked = false; bub.hidden = false; later();
  }
  const drop = () => { if (spoke.has(voice?.name) || !tries++) { synth.cancel(); clearTimeout(tick); run++; tick = setTimeout(() => { if (on) read(); }, 300); return; } tries = 0; bad.add(voice?.name); voice = null; synth.cancel(); voices(); if (!VO.length) mute(); read(); };      // this voice won't speak: try the next one
  const mute = () => { VO = []; voice = null; deaf = true; sel.innerHTML = '<option>No sound here</option>'; sel.disabled = true; };
  const guess = (l, me) => {                      // paces the words when a voice doesn't say where it is (or there is no voice)
    let n = 0; const step = () => { if (me !== run || !on) return; if (n >= chars.length) return VO.length ? 0 : (tick = setTimeout(next, 260 / rate)); const [a, b, x] = chars[n++]; word(l, a); tick = setTimeout(step, (150 + 38 * (b - a) + (/[,.;:!?]$/.test(x.textContent) ? 190 : 0)) / rate); }; step();
  };
  function read() {
    const me = ++run; clearTimeout(tick); const l = LINES[i]; if (!l) return done();
    if (on && waiting && performance.now() - waiting < 1500) { show(l); tick = setTimeout(() => { if (me === run) read(); }, 50); return; }   // Chrome jams if a sentence is cancelled before it has begun
    waiting = 0; synth?.cancel(); show(l); bring(l); let y = scrollY, n = 0; const settle = () => { if (me !== run || n++ > 14) return; fresh(l); if (scrollY === y) { bring(l); if (n > 6) return; } y = scrollY; setTimeout(settle, 350); }; setTimeout(settle, 500);   // the page can still be settling: look again
    if (!on) return; ui.dataset.on = '';
    if (!VO.length) return guess(l, me);
    const talk = () => {
      if (me !== run) return;
      if (told !== voice.name) intro();
      let heard = false; utter = new SpeechSynthesisUtterance(l.text.replace(/ ,/g, ', ').replace(/[—–]/g, ',')); utter.voice = voice; utter.lang = voice.lang; utter.rate = rate;
      utter.onboundary = (e) => { if (me !== run || (e.name && e.name !== 'word')) return; heard = true; word(l, e.charIndex); };
      let began = false; waiting = performance.now(); setTimeout(() => { if (me === run && on && !began) drop(); }, 1800);
      utter.onstart = () => { began = true; waiting = 0; tries = 0; spoke.add(voice?.name); if (me === run) { word(l, 0); setTimeout(() => { if (me === run && on && !heard) guess(l, me); }, 700); } };
      const t0 = performance.now();
      utter.onend = () => { if (me !== run || !on) return; if (!heard && performance.now() - t0 < l.text.length * 14 / rate) return drop(); next(); };   // "finished" without speaking: this browser has no sound
      utter.onerror = (e) => { if (me === run && on && !/cancel|interrupt/.test(e.error)) (/not-allowed/.test(e.error) ? pause : drop)(); };
      synth.speak(utter);
    };
    if (first) { first = false; talk(); } else tick = setTimeout(talk, 70);   // phones only allow speech that starts inside the tap
  }
  const next = () => { const a = LINES[i]; i++; const b = LINES[i]; if (!b) return done(); if (CFG.frames && a.s !== b.s) return offer(a, b); if (a.s !== b.s && VO.length) { const me = ++run; tick = setTimeout(() => { if (me === run && on) read(); }, 450); } else read(); };
  function offer(a, b) {                          // the moodboard: stop after the open frame, then offer the next one
    on = false; run++; offered = true; delete ui.dataset.on; label(); const n = CFG.sections[b.s].name; say.innerHTML = ''; more.innerHTML = '<span>Next frame: <b></b></span> <span aria-hidden="true">→</span>'; $('b', more).textContent = n; more.hidden = false; say.hidden = true;
    pen(starts[i] / total); if (ui.contains(document.activeElement)) more.focus({ preventScroll: true });
  }
  function play() { if (offered) follow = true; if (i >= LINES.length) i = 0; on = true; label(); read(); }
  function pause() { on = false; run++; clearTimeout(tick); synth?.cancel(); delete ui.dataset.on; label(); }
  function done() { on = false; run++; delete ui.dataset.on; label(); clear(); i = LINES.length; top.textContent = 'The end'; count.textContent = ''; say.innerHTML = ''; const x = document.createElement('i'); x.className = 'was'; x.textContent = CFG.frames ? 'That was the last frame. Press play to go again from the cover.' : 'And that’s the whole page. Thanks for listening.'; say.append(x); pen(1); }
  const label = () => { $('.ra-play', ui).setAttribute('aria-label', on ? 'Pause' : 'Play'); rows(); card(); };
  function go(n) { i = Math.max(0, Math.min(LINES.length - 1, n)); follow = true; back.hidden = true; read(); }
  const jump = (d) => { const S = secs(), l = LINES[Math.min(i, LINES.length - 1)], k = S.indexOf(l.s), first = LINES.findIndex((x) => x.s === l.s); go(d < 0 && i - first > 1 ? first : LINES.findIndex((x) => x.s === S[Math.max(0, Math.min(S.length - 1, k + d))])); };
  let from = null;
  function open(where, btn) {
    from = btn; if (ui.hidden) { build(); marks = []; now = 0; map.style.setProperty('--p', 0); } ui.hidden = false; follow = true; back.hidden = true; i = 0;
    shown = ''; told = ''; picked = false; if (CFG.frames) i = Math.max(0, LINES.findIndex((l) => l.el === window.hpBoard?.now()));
    else if (where) { const mid = innerHeight * .4, s = CFG.sections.findIndex((c) => { const r = rootOf(c)?.getBoundingClientRect(); return r && r.top <= mid && r.bottom > mid; }); if (s > 0) i = Math.max(0, LINES.findIndex((l) => l.s === s)); }
    html.classList.add('ra-open'); if (!CFG.frames || innerWidth <= 900) document.body.style.paddingBottom = ui.offsetHeight + 20 + 'px'; dock(true); play(); $('.ra-play', ui).focus({ preventScroll: true });
  }
  function close() { pause(); hide(); clear(); ui.hidden = true; card(); html.classList.remove('ra-open'); document.body.style.paddingBottom = ''; if (CFG.frames && follow && innerWidth > 900) window.hpBoard?.go(window.hpBoard.now()); $('.ra-lift')?.classList.remove('ra-lift'); dock(false); rows(); (from?.isConnected && from.checkVisibility() ? from : null)?.focus({ preventScroll: true }); }

  $('.ra-play', ui).onclick = () => (on ? pause() : play()); $('.ra-prev', ui).onclick = () => jump(-1); $('.ra-next', ui).onclick = () => (offered ? play() : jump(1)); more.onclick = play; $('.ra-x', ui).onclick = close;
  $('.ra-rate', ui).onclick = (e) => { rate = RATES[(RATES.indexOf(rate) + 1) % RATES.length]; e.currentTarget.textContent = rate + '×'; e.currentTarget.setAttribute('aria-label', 'Speed: ' + rate + ' times'); if (on) read(); };
  $('button', bub).onclick = () => { sel.focus({ preventScroll: true }); try { sel.showPicker(); } catch (_) { /* older browsers: the menu is focused, ready to open */ } };
  sel.onchange = () => { voice = VO[sel.selectedIndex]; picked = true; if (!on) intro(); if (on) read(); };
  back.onclick = () => { follow = true; back.hidden = true; const l = LINES[i]; if (l) bring(l, true); };
  const wander = (e) => { if (ui.hidden || !on || (e.target instanceof Node && ui.contains(e.target))) return; follow = false; back.hidden = false; hide(); };
  addEventListener('wheel', wander, { passive: true }); addEventListener('touchmove', wander, { passive: true });
  addEventListener('keydown', (e) => { if (ui.hidden) return; if (e.key === 'Escape' && ui.contains(document.activeElement)) close(); else if (/^(PageDown|PageUp|Home|End|ArrowDown|ArrowUp)$/.test(e.key) && !e.target.closest('select, input, textarea')) wander(e); });
  addEventListener('pagehide', () => { if (!ui.hidden) close(); });

  if (CFG.frames) {                               // the visitor opens another frame while he's here: he reads that one
    addEventListener('mb:frame', (e) => { if (ui.hidden || e.detail === shown) return; const n = LINES.findIndex((l) => l.el.id === e.detail); if (n < 0 || (offered && LINES[i].el.id === e.detail)) return; shown = e.detail; i = n; read(); });
    for (const [c, t] of [['prev', 'Previous frame'], ['next', 'Next frame']]) $('.ra-' + c, ui).setAttribute('aria-label', t);
  }

  // ---------- the two ways in ----------
  const tools = () => $('#hp-tools')?.shadowRoot || document; let row = null, there = false;
  function ways() {
  if (there || !VO.length) return; there = true;
  if (CFG.start) document.querySelectorAll(CFG.start).forEach((spot) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ra-cta'; b.innerHTML = `<span class="ra-art"><svg viewBox="3 -4 54 57" aria-hidden="true">${face}</svg></span><span class="ra-np"><b>Read this to me</b> <small class="ra-by"></small> <span class="ra-ln"><i aria-hidden="true"></i><small>${CFG.frames ? 'One frame at a time' : `About ${mins()} min`}</small></span></span>`; b.onclick = () => open(false, b);
    // voices can load late: if the visitor has already scrolled past this spot, wait until they come back, so the page never jumps
    const add = () => { if (spot.getBoundingClientRect().bottom < 0) return; removeEventListener('scroll', add); spot.after(b); };
    addEventListener('scroll', add, { passive: true }); add(); cards.push(b); }); card();
  const list = $('.wb-list', tools());
  if (list) {
    const pen = $('.wb-tick', list).outerHTML; row = document.createElement('button'); row.type = 'button'; row.className = 'a11y-opt'; row.setAttribute('aria-pressed', 'false');
    row.innerHTML = `<svg class="wb-pp" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><g class="t-no"><g transform="translate(13,2)"><circle cx="0" cy="9" r="5.5" fill="none" class="k-bg"/><path d="M0 15V30M0 30l-6 13M0 30l6 13M0 20l9-8M0 20l-8-7" fill="none" stroke-width="2.4"/></g><rect x="26" y="3" width="19" height="41" rx="1" fill="#ffea3d" stroke-width="2.4"/><path d="M30 10h11M30 15h11M30 20h11M30 25h11M30 30h11M30 35h11" fill="none" stroke="#121418" stroke-width="1.800"/></g><g class="t-ok"><g transform="translate(14,4)"><circle cx="0" cy="9" r="5.5" fill="none" class="k-bg"/><path d="M0 15V30M0 30h11l3 9M0 20l9-7M0 20l-7 7" fill="none" stroke-width="2.4"/></g><path d="M29 9q4 4 0 9M35 5q7 8 0 17M41 1q10 12 0 25" fill="none" stroke-width="2.600"/><circle cx="25" cy="14" r="1.500" fill="#ffea3d" stroke="none"/></g></svg><span class="wb-t"><span class="wb-q" aria-hidden="true"><span class="q-off">“That’s a lot of reading.”</span><span class="q-on"><mark>“Go on, I’m listening.”</mark></span></span><small><b>Read this to me</b><span class="wb-d"> · Out loud</span></small></span>${pen}`;
    row.onclick = () => { if (!ui.hidden) return close(); $('.a11y-x', tools()).click(); open(true, $('.a11y-btn', tools())); };
    $('.wb-size', list).after(row);
  }
  }
  function dock(up) { const d = $('.dock', tools()); if (!d) return; d.style.transition = 'none'; d.style.bottom = ''; if (up && innerWidth <= 900) d.style.bottom = parseFloat(getComputedStyle(d).bottom) + d.getBoundingClientRect().bottom - (innerHeight - ui.offsetHeight - 32) + 'px'; }
  const rows = () => row?.setAttribute('aria-pressed', String(!ui.hidden));
  ways(); synth.addEventListener?.('voiceschanged', ways); [400, 1500, 4000].forEach((ms) => setTimeout(() => { if (!there) { voices(); ways(); } }, ms));   // Safari has no 'voiceschanged'

  window.hpRead = { lines: () => LINES, get sections() { return CFG.sections; }, state: () => ({ i, on, offered, rate, follow, voices: VO.map((v) => v.name) }), go };
}, 300);
if (document.readyState === 'complete') go(); else addEventListener('load', go);
})();
