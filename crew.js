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
