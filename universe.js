// A camera flight through a seeded star field. Text is sampled into individual lights.
function generator(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function nightSky(canvas, live = false) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const rand = generator(2027),
    w = canvas.width,
    h = canvas.height;
  const tint = themes[prefs.theme][2];
  ctx.clearRect(0, 0, w, h);
  const cx = live ? w * 0.51 : w * 0.71,
    cy = live ? h * 0.51 : h * 0.5;
  ctx.globalCompositeOperation = 'lighter';
  function cloud(x, y, r, c) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, c);
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const unit = Math.min(w, h);
  for (let i = 0; i < 86; i++) {
    const u = (rand() - 0.5) * 1.46;
    const xx = cx + u * w * 0.81,
      yy = cy + (rand() - 0.5) * h * 0.36 - h * u * 0.54 - Math.sin(u * 7) * h * 0.1;
    cloud(xx, yy, (0.08 + rand() * 0.39) * unit, (i % 3 ? tint : '#7796ff') + (live ? '0d' : '06'));
  }
  for (let i = 0; i < (live ? 3600 : 1440); i++) {
    const x = rand() * w,
      y = rand() * h,
      r = 0.34 + rand() ** 7 * 1.42;
    ctx.globalAlpha = (0.17 + rand() * 0.74) * (live ? 1 : 0.69);
    ctx.fillStyle = i % 4 ? '#e9ecff' : tint;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
    if (i % 44 === 0) {
      cloud(x, y, r * 9, tint + '80');
      ctx.fillStyle = '#ffffffbb';
      ctx.fillRect(x - r * 4, y - 0.46, r * 8, 0.92);
      ctx.fillRect(x - 0.46, y - r * 4, 0.92, r * 8);
    }
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}
function intro(manual = false) {
  if ($('cosmos')) return;
  const still = !manual && reduced();
  if (!window.CanvasRenderingContext2D) return;
  const layer = document.createElement('div');
  layer.id = 'cosmos';
  layer.setAttribute('aria-label', 'Tempo.Chess introduction');
  layer.innerHTML =
    '<canvas aria-hidden="true"></canvas><button id="skip">Skip ' + icon('fast-forward') + '</button>';
  const canvas = layer.firstElementChild,
    ctx = canvas.getContext('2d');
  if (!ctx) return;
  document.body.append(layer);
  $('stage').inert = true;
  let frame,
    timeout,
    ended = false;
  const close = () => {
    if (ended) return;
    ended = true;
    cancelAnimationFrame(frame);
    clearTimeout(timeout);
    document.removeEventListener('keydown', onKey);
    $('stage').inert = false;
    layer.remove();
    sound.sync();
    $('logoBtn').focus({ preventScroll: true });
    $('logoBtn').blur();
  };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
  };
  document.addEventListener('keydown', onKey);
  $('skip').onclick = close;
  $('skip').focus({ preventScroll: true });
  timeout = setTimeout(close, still ? 1800 : 8500);
  const bg = document.createElement('canvas'),
    letters = document.createElement('canvas');
  const lc = letters.getContext('2d');
  const ease = (x) => {
    const y = Math.min(1, Math.max(0, x));
    return y * y * (3 - 2 * y);
  };
  const rand = generator(97083);
  const stars = Array.from({ length: 1050 }, () => [
    rand() * 2 - 1,
    rand() * 2 - 1,
    rand(),
    rand(),
    rand() * 6,
  ]);
  let w,
    h,
    hero = [],
    fontReady = false;
  function size() {
    const scale = Math.min(2, devicePixelRatio || 1, 1820 / innerWidth);
    w = canvas.width = bg.width = Math.round(innerWidth * scale);
    h = canvas.height = bg.height = Math.round(innerHeight * scale);
    nightSky(bg, true);
    letters.width = w;
    letters.height = h;
    const px = Math.min(w / 7.95, h * 0.266);
    lc.font = '700 ' + px + 'px Outfit, Arial, sans-serif';
    lc.fillStyle = 'white';
    lc.textAlign = 'center';
    lc.textBaseline = 'middle';
    lc.fillText('Tempo.Chess', w / 2, h * 0.49, w * 0.845);
    const data = lc.getImageData(0, 0, w, h).data,
      step = Math.max(2, Math.round(px / 32));
    const draw = generator(223);
    hero = [];
    for (let y = 0; y < h; y += step)
      for (let x = 0; x < w; x += step) {
        if (data[4 * (y * w + x) + 3] > 85)
          hero.push([
            x + (draw() - 0.5) * step * 0.72,
            y + (draw() - 0.5) * step * 0.72,
            (draw() - 0.5) * w * 1.4,
            (draw() - 0.5) * h * 1.7,
            draw(),
            step * (0.23 + draw() * 0.38),
          ]);
      }
  }
  size();
  document.fonts
    ?.load('700 100px Outfit')
    .then(() => {
      if (!ended) fontReady = true;
    })
    .catch(() => {});
  const start = performance.now();
  function film(now) {
    if (ended) return;
    const t = still ? 4.8 : (now - start) / 1000;
    if (t >= 6.25) {
      close();
      return;
    }
    if (fontReady || Math.abs(w / h - innerWidth / innerHeight) > 0.02) {
      fontReady = false;
      size();
    }
    const arrive = ease((t - 1.7) / 2.25),
      pull = ease((t - 2.9) / 1.56),
      zoom = 1.29 - 0.29 * pull;
    const panX = w * 0.077 * Math.sin(t * 1.1) * (1 - arrive),
      panY = h * 0.065 * Math.cos(t * 1.4) * (1 - arrive);
    ctx.fillStyle = '#050611';
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2 + panX, h / 2 + panY);
    ctx.scale(zoom, zoom);
    ctx.rotate(-0.165 * (1 - arrive));
    ctx.globalAlpha = 0.72 - 0.35 * arrive;
    ctx.drawImage(bg, -w / 2, -h / 2);
    ctx.restore();
    ctx.globalCompositeOperation = 'lighter';
    const time = t < 1.7 ? t : 1.7 + (1 - Math.exp(-(t - 1.7) * 1.8)) / 1.8;
    const speed = (1 - ease((t - 1.05) / 1.85)) * 0.034;
    ctx.globalAlpha = 0.85;
    for (const [x, y, d, size, phase] of stars) {
      const z = 0.045 + ((d + 4 - time * 0.49) % 1),
        dx = (x * w * 0.57) / z,
        dy = (y * h * 0.66) / z;
      const a = dx + w / 2 + panX,
        b = dy + h / 2 + panY;
      if (a < 0 || a > w || b < 0 || b > h) continue;
      const radius = Math.min(4, 0.23 + (size * 0.75) / z);
      ctx.globalAlpha = (1 - z * 0.65) * (0.7 + 0.29 * Math.sin(t * 2 + phase)) * (1 - arrive * 0.65);
      ctx.strokeStyle = size > 0.75 ? '#a09cff' : '#eeeeff';
      ctx.lineWidth = radius;
      ctx.beginPath();
      ctx.moveTo(a, b);
      ctx.lineTo(a + (dx * speed) / z + 0.65, b + (dy * speed) / z + 0.65);
      ctx.stroke();
    }
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-w / 2, -h / 2);
    if (t > 1.3) {
      ctx.globalAlpha = ease((t - 3.2) / 0.95) * 0.42;
      ctx.drawImage(letters, 0, 0);
      const fade = ease((t - 1.3) / 1.4);
      for (const [x, y, ox, oy, k, r] of hero) {
        const remain = 1 - ease((t - 1.35 - k * 0.89) / 1.91);
        ctx.globalAlpha = fade * (0.63 + 0.35 * Math.sin(t * 3 + k * 36));
        ctx.fillStyle = k < 0.35 ? '#9daeff' : k < 0.66 ? '#ddbdff' : '#ffffff';
        const xx = x + remain * ox,
          yy = y + remain * oy;
        ctx.beginPath();
        ctx.arc(xx, yy, r * (1 - remain * 0.6), 0, Math.PI * 2);
        ctx.fill();
        if (k > 0.976) {
          ctx.fillRect(xx - r * 4, yy - 0.7, r * 8, 1.4);
          ctx.fillRect(xx - 0.7, yy - r * 4, 1.4, r * 8);
        }
      }
    }
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    layer.style.opacity = 1 - ease((t - 5.63) / 0.6);
    if (!still) frame = requestAnimationFrame(film);
  }
  frame = requestAnimationFrame(film);
}
