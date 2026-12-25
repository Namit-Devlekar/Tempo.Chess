// Render static details once per resize. Animate a sparse foreground at 24 fps.
const landscapes = {
  hole: 'Black Hole',
  japan: 'Japanese Midnight',
  marble: 'Royal Marble',
  ocean: 'Deep Ocean',
  eclipse: 'Eclipse',
};
const scenery = (() => {
  const screen = $('scenery');
  let raf, timer, lastKey;
  function refresh() {
    const theme = prefs.theme;
    const key = [theme, innerWidth, innerHeight, reduced()].join('/');
    if (lastKey === key) return;
    lastKey = key;
    cancelAnimationFrame(raf);
    screen.hidden = !landscapes[theme] || !window.CanvasRenderingContext2D;
    if (screen.hidden) return;
    const base = document.createElement('canvas'),
      rand = generator(614);
    const ratio = Math.min(devicePixelRatio || 1, 1.6, 1800 / innerWidth);
    const w = (screen.width = base.width = Math.ceil(innerWidth * ratio)),
      h = (screen.height = base.height = Math.ceil(innerHeight * ratio));
    let ctx = base.getContext('2d');
    const output = screen.getContext('2d');
    if (!ctx || !output) return;
    const small = w / h < 1,
      unit = Math.min(w, h),
      cx = w * (small ? 0.75 : 0.77),
      cy = h * (small ? 0.24 : 0.44);
    const tau = Math.PI * 2,
      accent = themes[theme][2];
    const ellipse = (x, y, a, b, angle, color, fill = true, line = 1) => {
      ctx.beginPath();
      ctx.ellipse(x, y, a, b, angle, 0, tau);
      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      ctx.lineWidth = line;
      if (fill) ctx.fill();
      else ctx.stroke();
    };
    const glow = (x, y, r, color) => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    };
    const fill = (a, b) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    };
    const dot = (x, y, r, c) => ellipse(x, y, r, r, 0, c);
    const stars = () => {
      for (let n = 0; n < 1400; n++) {
        ctx.globalAlpha = rand() * 0.64;
        dot(rand() * w, rand() * h, rand() ** 4 * 1.7 + 0.34, '#ffefe7');
      }
      ctx.globalAlpha = 1;
    };
    const particles = Array.from({ length: theme === 'hole' ? 690 : 92 }, () => [
      rand(),
      rand(),
      rand(),
      rand(),
    ]);
    const R = unit * 0.213;
    if (theme === 'hole' || theme === 'eclipse') {
      fill(theme === 'hole' ? '#0b0920' : '#200f1d', '#060710');
      stars();
      const eclipse = theme === 'eclipse';
      glow(cx, cy, R * 2.73, eclipse ? '#ff8246a8' : '#7143ffc7');
      if (!eclipse) {
        for (let i = 0; i < 470; i++) {
          const u = rand(),
            r = R * (0.72 + u * 2.7);
          ctx.globalAlpha = 0.035 + 0.25 * (1 - u) ** 3;
          ellipse(
            cx,
            cy,
            r,
            r * (0.14 + rand() * 0.05),
            -0.23,
            i % 2 ? '#dfbaff' : '#698fff',
            false,
            1 + rand() * 1.8,
          );
        }
        ctx.globalAlpha = 1;
      }
      const rad = eclipse ? R : R * 0.78;
      for (let i = 0; i < 1650; i++) {
        const a = rand() * tau;
        const b = rad * (1 + rand() ** 5 * (eclipse ? 0.68 : 0.29));
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
        ctx.lineTo(cx + Math.cos(a) * b, cy + Math.sin(a) * b);
        ctx.lineWidth = rand() * 2 + 0.45;
        ctx.strokeStyle = eclipse ? '#ffb56814' : '#e2abff18';
        ctx.stroke();
      }
      ctx.shadowColor = accent;
      ctx.shadowBlur = 26;
      ellipse(cx, cy, rad, rad, 0, accent, false, 7);
      ctx.shadowBlur = 5;
      ellipse(cx, cy, rad, rad, 0, '#fff8dc', false, 2.8);
      ctx.shadowBlur = 0;
      dot(cx, cy, rad - 1, '#070611');
      if (eclipse) glow(cx + R * 0.71, cy - R * 0.71, R * 0.73, '#fff2bdcc');
    } else if (theme === 'japan') {
      fill('#11102c', '#55314e');
      stars();
      const x = w * 0.84,
        y = h * 0.245;
      glow(x, y, unit * 0.355, '#ffbddb70');
      dot(x, y, unit * 0.092, '#ffe2da');
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let i = 0; i <= w; i += 3)
          ctx.lineTo(
            i,
            h *
              (0.62 +
                k * 0.106 +
                0.07 * Math.sin((8 * i) / w + 3 * k) +
                0.041 * Math.sin((20 * i) / w + k) +
                0.003 * rand()),
          );
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fillStyle = ['#392445', '#2c1937', '#20162f', '#170f24'][k];
        ctx.fill();
      }
      function twig(x, y, l, a, depth) {
        const tx = x + Math.cos(a) * l,
          ty = y + Math.sin(a) * l;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + (tx - x) * 0.55, y + (ty - y) * 0.38, tx, ty);
        ctx.lineWidth = Math.max(0.8, depth * depth * unit * 0.0007);
        ctx.strokeStyle = '#1d101f';
        ctx.stroke();
        if (depth > 0) {
          twig(tx, ty, l * 0.78, a - 0.22 - rand() * 0.64, depth - 1);
          twig(tx, ty, l * 0.76, a + 0.1 + rand() * 0.67, depth - 1);
        }
        if (depth < 3)
          for (let b = 0; b < 18; b++) {
            const u = tx + (rand() - 0.5) * unit * 0.088,
              v = ty + (rand() - 0.5) * unit * 0.075;
            ellipse(
              u,
              v,
              unit * 0.008,
              unit * 0.0038,
              rand() * tau,
              ['#ed97bf88', '#eeacc990', '#ae567899', '#ffd3df88'][b % 4],
            );
          }
      }
      twig(w * 1.025, h * 0.58, unit * 0.23, 4, 7);
      twig(-0.01 * w, h * 0.33, unit * 0.14, -0.67, 6);
    } else if (theme === 'ocean') {
      fill('#124863', '#020c1e');
      glow(w * 0.76, 0, h * 0.92, '#3accc585');
      for (let i = 0; i < 90; i++) {
        const a = w * (0.46 + rand() * 0.54);
        const g = ctx.createLinearGradient(0, 0, 0, h * 0.85);
        g.addColorStop(0, '#a7ffff10');
        g.addColorStop(1, 'transparent');
        ctx.beginPath();
        ctx.moveTo(a, 0);
        ctx.lineTo(a + rand() ** 2 * w * 0.07, 0);
        ctx.lineTo(a - w * 0.25, h * 0.85);
        ctx.lineTo(a - w * 0.32, h * 0.85);
        ctx.closePath();
        ctx.fillStyle = g;
        ctx.fill();
      }
      for (let i = 0; i < 470; i++)
        ellipse(
          rand() * w,
          h * rand() ** 3 * 0.22,
          rand() * w * 0.073,
          1 + rand() * 4,
          0,
          '#acffff0d',
          false,
          rand() * 3,
        );
      for (let i = 0; i < 100; i++) {
        const x = rand() * w,
          l = h * (0.11 + rand() * 0.25);
        ctx.beginPath();
        ctx.moveTo(x, h);
        ctx.bezierCurveTo(x + 28, h - 0.35 * l, x - 40, h - 0.6 * l, x + 16, h - l);
        ctx.quadraticCurveTo(x - 20, h - 0.5 * l, x + 13, h);
        ctx.fillStyle = '#030f1f80';
        ctx.fill();
      }
    } else {
      fill('#231f20', '#0d0e13');
      for (let i = 0; i < 70; i++) glow(w * rand(), h * rand(), unit * rand() * 0.4, '#c7baaf0b');
      function vein(x, y, b, d) {
        const n = 24 + d * 23;
        for (let j = 0; j < n; j++) {
          const a = x,
            k = y;
          b += (rand() - 0.5) * 0.42;
          x += Math.cos(b) * unit * 0.009;
          y += Math.sin(b) * unit * 0.009;
          ctx.beginPath();
          ctx.moveTo(a, k);
          ctx.lineTo(x, y);
          ctx.lineWidth = rand() * 1.5 + 0.18;
          ctx.strokeStyle = d >= 2 ? '#d5af709b' : '#e4d7c535';
          ctx.stroke();
          if (d && rand() < 0.04) vein(x, y, b + (rand() > 0.5 ? 1 : -1) * 0.57, d - 1);
        }
      }
      for (let i = 0; i < 16; i++) vein(w * rand(), h * rand(), rand() * tau, i < 6 ? 2 : 1);
    }
    ctx = output;
    let prev = -100;
    function animate(now) {
      if (!reduced()) raf = requestAnimationFrame(animate);
      if (!reduced() && (now - prev < 41 || document.hidden || $('cosmos'))) return;
      prev = now;
      const t = now / 1000;
      ctx.drawImage(base, 0, 0);
      if (theme === 'marble')
        glow(
          w * (0.6 + 0.34 * Math.cos(t * 0.27)),
          h * (0.5 + 0.3 * Math.sin(t * 0.32)),
          unit * 0.68,
          '#f2be643c',
        );
      if (theme === 'eclipse') {
        const q = -0.77 + Math.sin(t * 0.43) * 0.19;
        glow(cx + R * Math.cos(q), cy + R * Math.sin(q), R * 0.35, '#fff3bfce');
      }
      for (const [u, v, a, b] of particles) {
        const phase = v * tau + t;
        if (theme === 'japan') {
          const x = w * u + 32 * Math.sin(t * 0.54 + a * 17),
            y = (h + 22) * ((v + t * (0.022 + 0.03 * a)) % 1) - 10;
          ellipse(
            x,
            y,
            unit * (0.004 + 0.004 * b),
            unit * (0.001 + 0.0025 * Math.abs(Math.sin(phase))),
            phase,
            '#ffa8cfab',
          );
        } else if (theme === 'ocean') {
          const x = w * u + 18 * Math.sin(phase * 0.69),
            y = h * (1 - ((v + t * (0.01 + 0.026 * a)) % 1));
          ellipse(x, y, 1 + 4 * b, 1 + 4 * b, 0, '#b1fff954', false, 1);
          dot(x - 1, y - 1, 1.2, '#baffff80');
        } else if (theme === 'hole') {
          const angle = u * tau + (t * 0.22) / (v + 0.44),
            r = R * (0.86 + v * 2.43),
            x = Math.cos(angle) * r,
            y = Math.sin(angle) * r * 0.16;
          if (Math.sin(angle) < 0 && Math.hypot(x, y) < R * 0.78) continue;
          ellipse(
            cx + x * 0.974 + y * 0.228,
            cy + y * 0.974 - x * 0.228,
            1 + a * 7,
            0.4 + b,
            -0.23,
            '#efdeff7a',
          );
        } else dot(u * w, v * h, 0.55 + Math.abs(Math.sin(phase)) * 0.94, '#fbd49187');
      }
    }
    animate(0);
  }
  window.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(refresh, 180);
  });
  return refresh;
})();
