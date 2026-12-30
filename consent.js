/* Privacy choice ("rememberMe") — the console message on a first visit.
   The site sets no cookies. This decides whether the optional "remember me" notes may be
   saved in the visitor's own browser. Until someone says "sure", only the essentials are kept.
   Loaded early (not deferred) on every page so it can gate storage before other scripts run. */
(() => {
  const KEY = 'hp-consent';
  // the notes that only exist to remember a returning visitor
  const OPTIONAL = ['hp-guest', 'hp-role', 'hp-last', 'hp-almanac', 'hp-wx', 'hp-tried'];
  let ls = null;
  try { ls = window.localStorage; } catch (e) { return; }   // storage blocked: nothing is saved anyway
  const realSet = Storage.prototype.setItem;
  const choice = () => { try { return ls.getItem(KEY); } catch (e) { return null; } };
  const allowed = () => choice() === 'yes';

  // the gate: optional notes are silently not saved unless the visitor said yes
  Storage.prototype.setItem = function (k, v) {
    if (this === ls && OPTIONAL.includes(String(k)) && !allowed()) return;
    return realSet.call(this, k, v);
  };

  const set = (yes) => {
    try { realSet.call(ls, KEY, yes ? 'yes' : 'no'); } catch (e) {}
    if (!yes) OPTIONAL.forEach((k) => { try { ls.removeItem(k); } catch (e) {} });
    dispatchEvent(new CustomEvent('hp:consent', { detail: yes }));
  };
  window.HPConsent = { get: choice, set, optional: OPTIONAL.slice() };

  if (choice() || document.currentScript?.dataset.ui === 'off') return;

  const show = () => {
    const calm = () => document.documentElement.classList.contains('calm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const home = !!document.getElementById('home');
    const css = document.createElement('style');
    css.textContent = `
.hpc{all:initial;box-sizing:border-box;display:block;margin:0;padding:0;min-height:0;position:fixed;right:24px;left:auto;bottom:88px;z-index:100000;width:min(580px,calc(100vw - 48px));background:#202124;color:#e8eaed;border:1px solid #3c4043;border-radius:10px;box-shadow:0 24px 60px rgba(0,0,0,.6);font:500 14px/1.6 "Chivo Mono",ui-monospace,Menlo,monospace;text-align:left}
.hpc *{box-sizing:border-box;letter-spacing:normal;text-transform:none}.hpc p{margin:0;padding:0}
.hpc-h{display:flex;align-items:center;padding:0 14px;height:36px;background:#292a2d;border-bottom:1px solid #3c4043;border-radius:10px 10px 0 0;font:600 12.5px Chivo,system-ui,sans-serif;color:#9aa0a6}
.hpc-h b{display:flex;align-items:center;height:100%;color:#e8eaed;box-shadow:inset 0 -2px 0 #8ab4f8}
.hpc-h em{margin-left:auto;font:600 11.5px "Chivo Mono",ui-monospace,monospace;font-style:normal;color:#81c995}
.hpc-b{padding:14px 16px 16px}.hpc-l{display:flex;gap:10px;margin:0}.hpc-g{flex:none;width:12px;color:#5f6368}
.hpc .k{color:#f28b82}.hpc .n{color:#81c995}.hpc .m{color:#9aa0a6}.hpc .f{color:#8ab4f8}.hpc .s{color:#fdd663}
.hpc-cur{display:inline-block;width:8px;height:16px;margin-left:2px;vertical-align:-3px;background:#8ab4f8}
.hpc-btns{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0 0 22px}
.hpc button{min-height:44px;padding:10px 14px;border-radius:5px;font:600 14px "Chivo Mono",ui-monospace,monospace;cursor:pointer}
.hpc .y{background:#8ab4f8;color:#202124;border:1px solid #8ab4f8}.hpc .y:hover{background:#aecbfa}
.hpc .no{background:transparent;color:#e8eaed;border:1px solid #5f6368}.hpc .no:hover{border-color:#9aa0a6;background:#ffffff0d}
.hpc button:focus-visible,.hpc a:focus-visible{outline:2px solid #8ab4f8;outline-offset:3px}
.hpc a{display:inline-block;padding:5px 0;margin:7px 0 0 22px;color:#8ab4f8;font:500 13px "Chivo Mono",ui-monospace,monospace;text-decoration:underline;text-underline-offset:3px}
.hpc.anim{transition:opacity .35s ease,transform .35s cubic-bezier(.2,.8,.2,1)}.hpc.anim.out{opacity:0;transform:translateY(16px)}
@media (prefers-reduced-motion:no-preference){html:not(.calm) .hpc-cur{animation:hpcBlink 1s steps(1) infinite}}
@keyframes hpcBlink{50%{opacity:0}}
@media (max-width:600px){.hpc{left:10px;right:10px;bottom:10px;width:auto;font-size:13px}.hpc-btns{flex-direction:column;margin-left:0}.hpc button{width:100%}.hpc a{margin-left:0}}
@media print{.hpc{display:none}}`;
    document.head.append(css);
    const el = document.createElement('div');
    el.className = 'hpc'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Privacy choice');
    el.innerHTML = `<div class="hpc-h"><b>Console</b><em>0 cookies · 0 trackers</em></div><div class="hpc-b" aria-live="polite">
<p class="hpc-l"><span class="hpc-g" aria-hidden="true">›</span><span><span class="k">cookies</span>: <span class="n">0</span>, <span class="k">trackers</span>: <span class="n">0</span></span></p>
<p class="hpc-l"><span class="hpc-g" aria-hidden="true"> </span><span class="m">// No cookies here. A few small notes in your browser let Little H remember your name, your settings and where you stopped reading. They never leave your device.</span></p>
<p class="hpc-l"><span class="hpc-g" aria-hidden="true">›</span><span><span class="f">rememberMe</span>(<span class="s">?</span>)<i class="hpc-cur" aria-hidden="true"></i></span></p>
<div class="hpc-btns"><button type="button" class="y">sure, Little H 👋</button><button type="button" class="no">maybe next time</button></div>
<a href="/privacy.html#browser">see every note →</a></div>`;
    document.body.append(el);
    if (!calm()) { el.classList.add('anim', 'out'); requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('out'))); }
    const answer = (yes) => {
      set(yes);
      const b = el.querySelector('.hpc-b');
      b.innerHTML = `<p class="hpc-l"><span class="hpc-g" aria-hidden="true">›</span><span><span class="f">rememberMe</span>(<span class="n">${yes}</span>)</span></p>
<p class="hpc-l"><span class="hpc-g n" aria-hidden="true">✓</span><span class="n">${yes ? 'saved. Welcome back next time 👋' : 'got it. Only the essentials.'}</span></p>
<p class="hpc-l"><span class="hpc-g" aria-hidden="true"> </span><span class="m">// change it any time on the <a href="/privacy.html#browser" style="margin:0">Privacy &amp; terms</a> page</span></p>`;
      setTimeout(() => {
        if (calm() || !el.classList.contains('anim')) return el.remove();
        el.classList.add('out'); setTimeout(() => el.remove(), 400);
      }, 2600);
    };
    el.querySelector('.y').addEventListener('click', () => answer(true));
    el.querySelector('.no').addEventListener('click', () => answer(false));
  };
  // wait for the page (and the home intro) to settle before asking
  const go = () => setTimeout(show, 1200);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
