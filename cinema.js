// Animate only positions still on screen, respecting reduced-motion preferences.
const cinema = (() => {
  const kind = { 0: 'Brilliant', 1: 'Great', 3: 'Excellent', 7: 'Blunder' };
  const colors = {
    Brilliant: '#44ffda',
    Great: '#60aaff',
    Excellent: '#70efa1',
    Blunder: '#ff585d',
    Promotion: '#ffcf75',
    Checkmate: '#f8deaf',
  };
  const enabled = () => prefs.cinema && !reduced() && !!Element.prototype.animate;
  function run(type, container, square, king = null) {
    if (!enabled() || !square) return;
    if (type === 'Blunder' && container === board) container = document.body;
    const color = colors[type],
      rect = square.getBoundingClientRect(),
      bounds = container.getBoundingClientRect();
    const x = rect.left - (container === document.body ? 0 : bounds.left) + rect.width / 2,
      y = rect.top - (container === document.body ? 0 : bounds.top) + rect.height / 2;
    const size = rect.width;
    const layer = document.createElement('div');
    layer.className = 'cinema';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText =
      '--fxColor:' + color + ';--cx:' + x + 'px;--cy:' + y + 'px;--unit:' + size + 'px';
    if (container === document.body) {
      layer.style.position = 'fixed';
      layer.style.zIndex = '100';
    }
    container.append(layer);
    setTimeout(() => layer.remove(), 1450);
    function spark(n, scale, delay = 0) {
      for (let i = 0; i < n; i++) {
        const s = document.createElement('i');
        layer.append(s);
        const a = (2 * Math.PI * i) / n,
          r = (0.65 + Math.random()) * size * scale;
        s.animate(
          [
            { transform: 'rotate(' + a + 'rad) translateX(0) scale(.2)', opacity: 0 },
            { opacity: 1, offset: 0.17 },
            { transform: 'rotate(' + a + 'rad) translateX(' + r + 'px) scale(.06)', opacity: 0 },
          ],
          { duration: 530 + Math.random() * 405, delay, easing: 'ease-out', fill: 'both' },
        );
      }
    }
    function ripple(times, scale) {
      for (let i = 0; i < times; i++) {
        const band = document.createElement('em');
        layer.append(band);
        band.animate(
          [
            { transform: 'scale(.25)', opacity: 0.92 },
            { transform: 'scale(' + scale + ')', opacity: 0 },
          ],
          { duration: 690, delay: i * 105, easing: 'cubic-bezier(.1,.65,.38,1)', fill: 'both' },
        );
      }
    }
    if (type === 'Blunder') {
      const paths = [];
      for (let j = 0; j < 10; j++) {
        let a = (Math.PI * j) / 5,
          d = 'M' + x + ' ' + y;
        for (
          let k = 1;
          k <= (container === document.body ? Math.ceil(Math.hypot(innerWidth, innerHeight) / size) : 9);
          k++
        ) {
          const angle = a + (Math.random() - 0.5) * 0.15;
          const px = x + Math.cos(angle) * size * k,
            py = y + Math.sin(angle) * size * k;
          d += ' L' + px + ' ' + py;
          if (k === 2 || k === 4)
            paths.push(
              'M' + px + ' ' + py + ' l' + Math.cos(a + 0.67) * size + ' ' + Math.sin(a + 0.67) * size,
            );
        }
        paths.push(d);
      }
      layer.innerHTML = `<svg width="100%" height="100%"><path fill="none" stroke="currentColor" stroke-width="1.6" d="${paths.join(' ')}"/></svg>`;
      layer.style.boxShadow = 'inset 0 0 50px #c51c315e';
      layer.animate([{ opacity: 0 }, { opacity: 0.82, offset: 0.15 }, { opacity: 0 }], {
        duration: 710,
        fill: 'both',
      });
      return;
    }
    if (type === 'Checkmate') {
      const target = king || square.querySelector('.piece');
      target?.animate(
        [
          { transform: 'rotate(0)', transformOrigin: '50% 92%' },
          {
            transform: 'rotate(-73deg) translate(-8%,14%)',
            transformOrigin: '50% 92%',
            opacity: 1,
            offset: 0.54,
          },
          { transform: 'rotate(-82deg) scale(.6)', transformOrigin: '50% 92%', opacity: 0 },
        ],
        { duration: 1170, fill: 'forwards', easing: 'ease-in' },
      );
      spark(36, 1, 415);
      return;
    }
    if (type === 'Promotion') {
      const target = square.querySelector('.piece');
      if (target) {
        const pawn = document.createElement('span');
        pawn.className = 'metamorph';
        pawn.innerHTML = piece('p', square.dataset.sq ? view.get(square.dataset.sq)?.color || 'w' : 'w');
        layer.append(pawn);
        pawn.animate(
          [{ opacity: 1 }, { opacity: 0, transform: 'translateY(-30%) scale(.25) rotateY(140deg)' }],
          { duration: 430, fill: 'both' },
        );
        target.animate(
          [
            { opacity: 0, transform: 'scale(.25) rotateY(-140deg)' },
            { opacity: 1, transform: 'scale(1) rotateY(0deg)' },
          ],
          { delay: 190, duration: 440, fill: 'both' },
        );
      }
      spark(26, 1.18, 135);
    }
    if (type === 'Brilliant') spark(36, 1.65);
    ripple(type === 'Excellent' ? 3 : 2, type === 'Great' ? 5 : type === 'Excellent' ? 2.3 : 3.5);
  }
  const live = new WeakSet();
  function move(m) {
    if (!enabled() || (session.format === 'blind' && !session.end)) return;
    live.add(m);
    if (m.end === 'mate') run('Checkmate', board, board.querySelector('.checked'));
    if (m.code.length === 5) run('Promotion', board, $('sq-' + m.to));
  }
  function grade(m) {
    if (!enabled() || !live.has(m) || !kind[m.report.grade] || m.end || m.code.length === 5) return;
    live.delete(m);
    run(kind[m.report.grade], board, $('sq-' + m.to));
  }
  function previews() {
    return `<label class="toggle prefToggle">Cinematic effects<input type="checkbox" role="switch" data-check="cinema" ${prefs.cinema ? 'checked' : ''}></label><div class="effectGrid">${Object.keys(
      colors,
    )
      .map((k) => `<button style="--dot:${colors[k]}" data-effect="${k}">${k}</button>`)
      .join('')}</div>`;
  }
  $('settingsPage').addEventListener('click', (e) => {
    const t = e.target.closest('[data-effect]')?.dataset.effect;
    if (!t) return;
    if (!enabled()) {
      toast(reduced() ? 'Reduced motion is on.' : 'Enable cinematic effects to preview.');
      return;
    }
    preview(false);
    const rect = $('preview').getBoundingClientRect();
    if (rect.bottom > innerHeight || rect.top < 0) $('preview').scrollIntoView({ block: 'center' });
    const sq = $('preview').querySelector(
      '[data-preview="' + (t === 'Checkmate' ? 'e8' : t === 'Promotion' ? 'd8' : 'f3') + '"]',
    );
    if (t === 'Promotion') sq.innerHTML = piece('q', 'w');
    run(t, $('preview'), sq);
  });
  return { move, grade, previews };
})();
