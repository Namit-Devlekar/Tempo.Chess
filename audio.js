// Local sound design. Short noise transients excite a set of damped resonances.
const sound = (() => {
  let ctx, noise, air, filter, wind;
  function ready() {
    if (!prefs.audioOn) return false;
    try {
      if (!ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return false;
        ctx = new Audio();
        noise = ctx.createBuffer(1, Math.round(ctx.sampleRate * 3.6), ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1;
        const src = ctx.createBufferSource();
        src.buffer = noise;
        src.loop = true;
        filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 0.52;
        air = ctx.createGain();
        air.gain.value = 0;
        src.connect(filter).connect(air).connect(ctx.destination);
        wind = ctx.createOscillator();
        wind.frequency.value = 0.09;
        const depth = ctx.createGain();
        depth.gain.value = 75;
        wind.connect(depth).connect(filter.frequency);
        wind.start();
        src.start();
        sync();
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    } catch {
      return false;
    }
  }
  function sync() {
    if (!air) return;
    const t = ctx.currentTime;
    filter.frequency.setTargetAtTime(
      { ocean: 315, japan: 820, marble: 510, eclipse: 220, hole: 179 }[prefs.theme] || 400,
      t,
      0.42,
    );
    air.gain.setTargetAtTime(
      prefs.audioOn && !document.hidden && !$('cosmos') ? prefs.airVol * 0.0017 : 0,
      t,
      0.21,
    );
  }
  function play(kind, preview = false) {
    if (!ready() || document.hidden) return;
    const t = ctx.currentTime,
      level =
        (kind === 'tick'
          ? prefs.ticksVol
          : kind === 'win' || kind === 'end'
            ? prefs.winVol
            : prefs.movesVol) / 100;
    if (!level) return;
    function pulse(f, vol, length, delay = 0, noisy = false) {
      const at = t + delay,
        g = ctx.createGain(),
        src = noisy ? ctx.createBufferSource() : ctx.createOscillator();
      if (noisy) {
        src.buffer = noise;
        const band = ctx.createBiquadFilter();
        band.type = 'bandpass';
        band.frequency.value = f;
        band.Q.value = 1.15;
        src.connect(band).connect(g);
      } else {
        src.frequency.value = f;
        src.frequency.exponentialRampToValueAtTime(f * 0.975, at + length);
        src.connect(g);
      }
      g.gain.setValueAtTime(0.00001, at);
      g.gain.linearRampToValueAtTime(level * vol, at + 0.002);
      g.gain.exponentialRampToValueAtTime(0.00001, at + length);
      g.connect(ctx.destination);
      if (noisy) src.start(at, Math.random() * 1.5);
      else src.start(at);
      src.stop(at + length + 0.01);
    }
    if (kind === 'tick') {
      pulse(4470, 0.29, 0.043, 0, true);
      pulse(1360, 0.092, 0.038);
      return;
    }
    if (kind === 'win' || kind === 'end') {
      // A single contrasting metal strike with inharmonic overtones.
      const f = kind === 'win' ? 728 : 194;
      pulse(3600, 0.31, 0.09, 0, true);
      [1, 1.006, 2.71, 4.24, 6.52].forEach((ratio, i) =>
        pulse(ratio * f, 0.18 / (1 + i * 0.48), 1.68 / (1 + i * 0.32)),
      );
      return;
    }
    function knock(freq, delay, vol) {
      pulse(2450, vol * 0.68, 0.064, delay, true);
      pulse(850, vol * 0.46, 0.098, delay, true);
      pulse(freq, vol * 0.39, 0.109, delay);
      pulse(freq * 2.14, vol * 0.19, 0.066, delay);
      pulse(freq * 4.74, vol * 0.082, 0.048, delay);
    }
    if (kind === 'capture') knock(530, 0, 0.69);
    knock((kind === 'capture' ? 224 : 312) + Math.random() * 25, kind === 'capture' ? 0.074 : 0, 1);
  }
  function finish() {
    play(session.mode === 'local' || playerScore(session) === 1 ? 'win' : 'end');
  }
  for (const ev of ['pointerdown', 'keydown'])
    document.addEventListener(
      ev,
      () => {
        if (!ctx || ctx.state === 'suspended') ready();
      },
      { capture: true },
    );
  document.addEventListener('visibilitychange', sync);
  return { sync, play, finish, ready };
})();
function soundOptions() {
  return `<label class="toggle prefToggle">Enable sound<input type="checkbox" role="switch" data-check="audioOn" ${prefs.audioOn ? 'checked' : ''}></label>
 ${[
   ['movesVol', 'Moves & captures'],
   ['ticksVol', 'Clock ticks'],
   ['winVol', 'Game result'],
   ['airVol', 'Atmosphere'],
 ]
   .map(
     ([id, label]) =>
       `<label class="levelControl">${label}<output id="${id}Value">${prefs[id]}%</output><input type="range" aria-label="${label}" min="0" max="100" value="${prefs[id]}" data-volume="${id}"></label>`,
   )
   .join('')}
 <p>Clock ticks sound in the last ten seconds. The background sound changes with your theme.</p>
 <div class="choices soundChecks">${['move', 'capture', 'tick', 'win'].map((k) => `<button data-test="${k}">${cap(k)}</button>`).join('')}</div>`;
}
$('settingsPage').addEventListener('input', (e) => {
  const k = e.target.dataset.volume;
  if (!k) return;
  prefs[k] = Number(e.target.value);
  $(k + 'Value').textContent = prefs[k] + '%';
  write('prefs', prefs);
  sound.sync();
});
$('settingsPage').addEventListener('click', (e) => {
  const k = e.target.closest('[data-test]')?.dataset.test;
  if (k) {
    if (!prefs.audioOn) toast('Enable sound to preview.');
    else if (!sound.ready()) toast('Audio is unavailable in this browser.');
    else sound.play(k);
  }
});
