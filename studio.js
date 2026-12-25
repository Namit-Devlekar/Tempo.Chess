const themes = {
  hole: ['#e3e1ff', '#655d99', '#bcacff', 'orbit'],
  japan: ['#ffe3e9', '#a46582', '#ffc3da', 'flower-2'],
  marble: ['#f0e3c7', '#796854', '#efd299', 'gem'],
  ocean: ['#d4f1ed', '#42818d', '#8be4dd', 'waves'],
  eclipse: ['#ffead5', '#995c4f', '#ffb17e', 'eclipse'],
  iris: ['#eeeaf8', '#8980b2', '#c0a6ff', 'moon'],
  moss: ['#f0eed9', '#739789', '#a4debe', 'leaf'],
  clay: ['#f7e7d5', '#bb8465', '#ffc497', 'sunset'],
  fjord: ['#dfebf7', '#6489aa', '#8fcaff', 'mountain'],
  rose: ['#f6e8ee', '#ab738f', '#f4a6ca', 'sparkles'],
};
const boards = {
  auto: null,
  lavender: themes.iris,
  sage: themes.moss,
  sand: ['#f8e4c6', '#a7724d'],
  ice: themes.fjord,
  slate: ['#dddfe4', '#69727f'],
};
const sizes = { small: 0.8, normal: 0.96, large: 1.05 };
const speeds = { slow: 480, normal: 265, fast: 135 };
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement,
  cap = (s) => s[0].toUpperCase() + s.slice(1);
function applyPrefs() {
  root.dataset.color = prefs.theme;
  scenery();
  sound.sync();
  root.dataset.finish = prefs.finish;
  const [light, dark] = boards[prefs.board] || themes[prefs.theme];
  root.style.setProperty('--light', light);
  root.style.setProperty('--dark', dark);
  root.style.setProperty('--scale', sizes[prefs.size]);
}
function animateMove(el, m) {
  if (!el?.animate || reduced() || prefs.motion === 'off') return;
  const [x, y] = position(m.from),
    [a, b] = position(m.to),
    dx = ((x - a) * 100) / sizes[prefs.size],
    dy = ((y - b) * 100) / sizes[prefs.size];
  const start = { transform: `translate(${dx}%,${dy}%)` },
    end = { transform: 'translate(0,0)' };
  let frames = [start, end];
  if (prefs.motion === 'hop')
    frames = [
      start,
      { transform: `translate(${dx / 2}%,${dy / 2 - 37}%) scale(1.14) rotate(-6deg)` },
      end,
    ];
  if (prefs.motion === 'fade')
    frames = [
      { opacity: 0, transform: 'scale(.6)' },
      { opacity: 1, transform: 'scale(1)' },
    ];
  el.animate(frames, { duration: speeds[prefs.speed], easing: 'cubic-bezier(.22,.61,.36,1)' });
}
let shattering = false;
// Cut the exact flying knight into triangles once, then move small sprites on one canvas.
async function splitKnight(svg, diameter) {
  const size = Math.ceil(diameter),
    random = () => Math.random() - 0.5;
  const source = new Image();
  source.src =
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(
      svg.replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" `),
    );
  await source.decode();
  const bits = [],
    n = 7;
  const grid = Array.from({ length: n + 1 }, (_, j) =>
    Array.from({ length: n + 1 }, (_, i) => [
      (size * (i + (i && i < n ? random() * 0.78 : 0))) / n,
      (size * (j + (j && j < n ? random() * 0.78 : 0))) / n,
    ]),
  );
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]];
      for (const tri of Math.random() < 0.5
        ? [
            [a, b, c],
            [a, c, d],
          ]
        : [
            [a, b, d],
            [b, c, d],
          ]) {
        const [mx, my] = [0, 1].map((k) => tri.reduce((v, p) => v + p[k], 0) / 3);
        const x = mx - size / 2,
          y = my - size / 2;
        const tile = document.createElement('canvas'),
          r = Math.ceil(Math.max(...tri.map(([u, v]) => Math.hypot(u - mx, v - my)))) + 2;
        tile.width = tile.height = r * 2;
        const brush = tile.getContext('2d');
        brush.translate(r - mx, r - my);
        brush.beginPath();
        tri.forEach(([u, v]) => brush.lineTo(u, v));
        brush.closePath();
        brush.clip();
        brush.drawImage(source, 0, 0, size, size);
        brush.globalCompositeOperation = 'source-atop';
        brush.strokeStyle = '#fffe';
        brush.lineWidth = 1.25;
        brush.stroke();
        const dir = Math.atan2(y, x) + random() * 0.87,
          dist = size * (0.65 + Math.random() * 1.12);
        bits.push({
          tile,
          r,
          x,
          y,
          vx: dist * Math.cos(dir) + size * 0.15,
          vy: dist * Math.sin(dir) - size * 0.5,
          spin: random() * 10,
        });
      }
    }
  return bits;
}
function burst(host, bits) {
  const canvas = document.createElement('canvas'),
    ctx = canvas.getContext('2d');
  const x = (canvas.width = innerWidth) / 2,
    y = (canvas.height = innerHeight) / 2;
  canvas.style.cssText = 'position:absolute;inset:0;z-index:3;pointer-events:none';
  host.append(canvas);
  return new Promise((resolve) => {
    let start;
    function frame(time) {
      start ??= time;
      const t = Math.min(1, (time - start) / 850),
        travel = t * (2 - t);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = Math.min(1, (1 - t) * 2.1);
      for (const f of bits) {
        ctx.save();
        ctx.translate(x + f.x + f.vx * travel, y + f.y + f.vy * travel + t * t * innerHeight * 0.42);
        ctx.rotate(f.spin * t);
        ctx.scale((1 - 0.35 * t) * Math.cos(f.spin * t * 0.7), 1 - 0.5 * t);
        ctx.drawImage(f.tile, -f.r, -f.r);
        ctx.restore();
      }
      if (t < 1 && host.isConnected) requestAnimationFrame(frame);
      else resolve();
    }
    requestAnimationFrame(frame);
  });
}

async function reveal(update) {
  if (shattering) return;
  if (reduced() || prefs.transition === 'off' || !Element.prototype.animate) {
    update();
    return;
  }
  shattering = true;
  const stage = $('stage'),
    layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.className = 'fx';
  const svg = piece('n', 'w', 'classic', 'classic').replaceAll('#fffcf2', themes[prefs.theme][2]);
  let updated = false;
  try {
    if (prefs.transition === 'fade') {
      await stage.animate([{ opacity: 1 }, { opacity: 0.25 }], { duration: 150 }).finished;
      update();
      updated = true;
      await stage.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 240 }).finished;
      return;
    }
    document.body.append(layer);
    stage.inert = true;
    layer.innerHTML = `<div class="veil"></div><div class="flight">${svg}</div>`;
    const flight = layer.lastElementChild;
    layer.firstElementChild.animate(
      [{ opacity: 0 }, { opacity: 1, offset: 0.36 }, { opacity: 1, offset: 0.47 }, { opacity: 0 }],
      { duration: 1050, fill: 'forwards' },
    );
    const fragments = splitKnight(svg, flight.offsetWidth);
    await flight.animate(
      [
        { transform: 'translate(-82vw,22vh) rotate(-63deg) scale(.24)' },
        { transform: 'translate(-18vw,-10vh) rotate(17deg) scale(.96)', offset: 0.57 },
        { transform: 'translate(0,0) rotate(0deg) scale(1)' },
      ],
      { duration: 495, easing: 'cubic-bezier(.21,.55,.43,1)' },
    ).finished;
    const bits = await fragments;
    flight.remove();
    const shards = burst(layer, bits);
    update();
    updated = true;
    const y = innerHeight / 2 - stage.getBoundingClientRect().top;
    const clip = (r) => `circle(${r}px at 50% ${y}px)`;
    stage.animate(
      [{ clipPath: clip(0) }, { clipPath: clip(Math.hypot(innerWidth, innerHeight) * 0.57) }],
      { duration: 475, easing: 'ease-out' },
    );
    const ring = document.createElement('div');
    ring.className = 'wave';
    layer.append(ring);
    ring.animate(
      [
        { opacity: 1, transform: 'scale(.25)' },
        { opacity: 0, transform: 'scale(5)' },
      ],
      { duration: 650, fill: 'forwards' },
    );
    await shards;
  } finally {
    layer.remove();
    stage.inert = false;
    shattering = false;
    if (!updated) update();
  }
}
let tabKey = 'board';
function group(title, key, choices, draw = () => '', cls = '') {
  return `<div class="pref"><h3>${title}</h3><div class="choices ${cls}">${choices.map((v) => `<button data-key="${key}" data-value="${v}" aria-pressed="${prefs[key] === v}">${draw(v)}${key === 'theme' ? landscapes[v] || cap(v) : cap(v)}</button>`).join('')}</div></div>`;
}
function showSettings() {
  const tabs = [
    ['board', 'palette', 'Board'],
    ['pieces', 'crown', 'Pieces'],
    ['motion', 'zap', 'Motion'],
    ['game', 'sliders-horizontal', 'Game'],
    ['sound', 'volume-2', 'Sound'],
  ];
  const sections = {
    sound: soundOptions,
    board: () =>
      group(
        'Theme',
        'theme',
        ['iris', 'moss', 'clay', 'fjord', 'rose', ...Object.keys(landscapes)],
        (v) => `<i style="color:${themes[v][2]}">${icon(themes[v][3])}</i>`,
        'stack themeList',
      ) +
      group(
        'Board colors',
        'board',
        Object.keys(boards),
        (v) => {
          const [a, b] = boards[v] || themes[prefs.theme];
          return `<i class="swatch" style="--a:${a};--b:${b}"></i>`;
        },
        'swatches',
      ) +
      group('Surface', 'finish', ['flat', 'grain', 'glass', 'grid']) +
      '<p>Auto matches the board to your theme. Choose another color to keep it across themes.</p>',
    pieces: () =>
      group(
        'Pawn design',
        'pawn',
        ['classic', 'orb', 'spire', 'royal'],
        (p) => piece('p', 'w', p),
        'stack',
      ) +
      group(
        'Piece style',
        'set',
        ['classic', 'ebony', 'frost', 'ink'],
        (d) =>
          '<span class="setIcons">' +
          piece('n', 'w', prefs.pawn, d) +
          piece('n', 'b', prefs.pawn, d) +
          '</span>',
        'stack pair',
      ) +
      group('Piece size', 'size', Object.keys(sizes)),
    motion: () =>
      group('Move animation', 'motion', ['slide', 'hop', 'fade', 'off']) +
      group('Move speed', 'speed', Object.keys(speeds)) +
      group('Theme transition', 'transition', ['shatter', 'fade', 'off']) +
      '<p>' +
      (reduced()
        ? 'Your device has reduced motion turned on, so animations are paused.'
        : 'Choose Shatter to see the knight fly across the screen and break apart when you change themes.') +
      '</p>' +
      cinema.previews() +
      button('tryFx', 'sparkles', 'Preview transition', 'Preview transition', 'soft wide') +
      button('replaySky', 'orbit', 'Replay intro', 'Replay intro', 'soft wide'),
    game: () =>
      [
        ['adaptive', 'Adaptive bots'],
        ['dots', 'Legal move indicators'],
        ['coords', 'Board coordinates'],
        ['badges', 'Move ratings on board'],
      ]
        .map(
          ([k, l]) =>
            `<label class="toggle prefToggle">${l}<input type="checkbox" role="switch" data-check="${k}" ${prefs[k] ? 'checked' : ''}></label>`,
        )
        .join('') +
      '<p>Adaptive bots adjust slightly within their level. Games and preferences stay in this browser.</p>' +
      button(
        'credits',
        'cpu',
        (failed ? 'Basic engine' : 'Stockfish 19 Lite') + ' · About',
        'About Tempo',
        'soft wide',
      ),
  };
  $('settingsPage').innerHTML =
    `<div class="pageLine"><h1>Settings</h1>${button('done', 'check', 'Done', 'Done', 'primary')}</div>
 <div class="studio"><div class="editor"><div class="tabs">${tabs.map(([id, i, t]) => `<button data-tab="${id}" aria-pressed="${id === tabKey}">${icon(i)}${t}</button>`).join('')}</div>
 <div class="controls">${sections[tabKey]()}</div><div class="settingsFoot">${button('reset', 'rotate-ccw', 'Reset settings')}<span>${icon('check')} Saved automatically</span></div></div>
 <div class="sample"><div class="rosterHead"><h2>Board preview</h2>${button('tryMove', 'play', 'Test move')}</div><div id="preview"></div></div></div>`;
  preview(false);
  $('done').onclick = () => go(lastPage);
  $('tryMove').onclick = () => preview(true);
  if ($('tryFx')) $('tryFx').onclick = () => reveal(() => preview(true));
  if ($('replaySky')) $('replaySky').onclick = () => intro(true);
  if ($('credits')) $('credits').onclick = credits;
  $('reset').onclick = () => {
    const reset = () => {
      prefs = { ...defaults };
      commit();
    };
    if (prefs.theme !== defaults.theme) reveal(reset);
    else reset();
  };
}
function preview(move) {
  const g = new Chess();
  g.move('e4');
  g.move('e5');
  const m = g.move('Nf3');
  $('preview').innerHTML = g
    .board()
    .flat()
    .map((p, i) => {
      const s = 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8));
      return `<div class="cell ${(i + Math.floor(i / 8)) % 2 ? 'dark' : ''} ${['f3', 'g1'].includes(s) ? 'last' : ''}" data-preview="${s}">${prefs.coords && i % 8 === 0 ? '<i class="rank">' + s[1] + '</i>' : ''}${prefs.coords && i >= 56 ? '<i class="file">' + s[0] + '</i>' : ''}${p ? piece(p.type, p.color) : ''}${prefs.badges && s === 'f3' ? badge(2) : ''}</div>`;
    })
    .join('');
  if (move) animateMove($('preview').querySelector('[data-preview=f3] svg'), m);
}
function commit() {
  write('prefs', prefs);
  applyPrefs();
  showSettings();
  renderBoard();
}
$('settingsPage').onclick = (e) => {
  if (shattering) return;
  const btn = e.target.closest('button');
  if (!btn) return;
  const { tab, key, value } = btn.dataset;
  if (tab) {
    tabKey = tab;
    showSettings();
    return;
  }
  if (!key || prefs[key] === value) return;
  const update = () => {
    prefs[key] = value;
    commit();
    if (key === 'motion' || key === 'speed') preview(true);
  };
  if (key === 'theme') reveal(update);
  else update();
};
$('settingsPage').onchange = (e) => {
  const k = e.target.dataset.check;
  if (k) {
    prefs[k] = e.target.checked;
    if (k === 'audioOn') {
      if (prefs.audioOn) sound.ready();
      sound.sync();
    }
    write('prefs', prefs);
    preview(false);
    renderBoard();
  }
};
