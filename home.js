let category = 'bot',
  selectedBot = 0,
  selectedTrainer = 0,
  sideChoice = 'w';
const sideOptions = [
  ['w', 'White'],
  ['b', 'Black'],
  ['random', 'Random'],
];
const portrait = (i) =>
  `<span class="miniModel">${piece(bots[i].kind, 'w', 'classic', 'classic')}</span>`;
function showHome() {
  const assisted = category === 'coach',
    survival = !assisted && formatChoice.format === 'survival',
    index = assisted ? selectedTrainer : survival ? 0 : selectedBot,
    options = assisted ? trainers : bots,
    p = options[index];
  const continueRun =
    session.format === 'survival' &&
    !!session.end &&
    (playerScore(session) === 0.5 || nextRound(session) > 0);
  const resume =
    continueRun ||
    ((session.limit ||
      session.format === 'blind' ||
      session.format === 'random' ||
      session.format === 'survival' ||
      session.plies.length ||
      session.trainer ||
      session.mode === 'local' ||
      session.color === 'b') &&
      !session.end &&
      session.mode !== 'import');
  $('homePage').innerHTML = `
 <canvas id="sky" aria-hidden="true" width="1640" height="830"></canvas>
 <div class="observatory">
  <div class="selector">
   <div class="modes" aria-label="Choose a mode">
    <button data-mode="bot" aria-pressed="${!assisted}">${icon('bot')}Bots</button>
    <button data-mode="coach" aria-pressed="${assisted}">${icon('graduation-cap')}Coaches</button>
    <button disabled>${icon('globe')}<span>Global players<small>Under development</small></span></button>
   </div>
   <div class="identityBlock" aria-live="polite">
    <div class="kicker"><i></i>${p.level}<span>·</span>${assisted ? 'Coach' : p.points + ' point' + (p.points === 1 ? '' : 's')}</div>
    <h1>${p.name}</h1>
    <p>${survival ? 'Win four games in a row. Start with Pawn and face a stronger opponent after each win.' : p.bio}</p>
   </div>
   <div class="lineup" aria-label="Choose a ${assisted ? 'coach' : 'bot'}">${options.map((b, i) => `<button class="opponent" ${survival ? 'disabled' : ''} data-opponent="${i}" aria-pressed="${index === i}" aria-label="${b.name} ${b.level}" title="${b.name} · ${assisted ? b.level : b.points + ' pt'}">${piece(b.kind, 'w', 'classic', 'classic')}<span>${b.level}</span></button>`).join('')}</div>
   ${assisted ? '' : formatButton()}<div class="launchRow">
    <div class="sides" role="group" aria-label="Play as">${sideOptions.map(([v, name]) => `<button data-side="${v}" aria-label="Play as ${name}" title="Play as ${name}" aria-pressed="${v === sideChoice}">${v === 'random' ? icon('shuffle') : piece('k', v)}</button>`).join('')}</div>
    <button class="primary" id="start">${assisted ? 'Start lesson' : survival ? 'Start run' : 'Play ' + p.name}${icon('arrow-right')}</button>
   </div>
   <div class="subOptions">${assisted ? '<span>Opponent · Easy Pawn</span>' : `<label class="toggle"><input type="checkbox" id="adapt" role="switch" ${prefs.adaptive ? 'checked' : ''}>Adaptive difficulty</label><button id="adaptHelp" aria-label="About adaptive bots">${icon('info')}</button>`}
   ${resume ? button('resume', 'play', continueRun ? 'Continue run' : 'Resume game') : ''}</div>
  </div>
  <div class="dais" aria-hidden="true">
   <div class="shell"></div><div class="orbit"></div><div class="orbit second"></div>
   <div class="floor"><i></i></div>
   <div id="model"><div class="silhouette">${piece(p.kind, 'w', 'classic', 'classic')}</div></div>
  </div>
 </div>`;
  if (window.CanvasRenderingContext2D) nightSky($('sky'));
  figures.display($('model'), p.kind);

  if ($('format')) $('format').onclick = () => chooseFormat();
  if ($('resume'))
    $('resume').onclick = () => {
      if (continueRun) {
        rematch();
        return;
      }
      setReview(false);
      go('game');
    };
  if ($('adapt')) {
    $('adapt').onchange = (e) => {
      prefs.adaptive = e.target.checked;
      write('prefs', prefs);
    };
    $('adaptHelp').onclick = () =>
      openPanel(
        'Adaptive bots',
        '<p>After four rated moves, your bot considers your last eight moves in this game. Consistently accurate play nudges it up a little. If you struggle, it eases off.</p><p>An arrow ↑ marks a stronger response. A bot stays in its chosen level. Easy still misses most tactics. Coach games always use a fixed Easy opponent.</p>',
      );
  }
  $('start').onclick = () => {
    const g = fresh(
      'bot',
      sideChoice === 'random' ? pick(['w', 'b']) : sideChoice,
      assisted ? 'Easy' : p.level,
      assisted ? p.id : '',
    );
    launch(assisted ? g : prepareMatch(g, formatChoice));
  };
}
$('homePage').onclick = (e) => {
  const btn = e.target.closest('button');
  if (!btn || btn.disabled) return;
  const { mode, opponent, side } = btn.dataset;
  if (side) {
    sideChoice = side;
    document
      .querySelectorAll('[data-side]')
      .forEach((x) => x.setAttribute('aria-pressed', x.dataset.side === side));
    return;
  }
  if (mode) category = mode;
  else if (opponent !== undefined) {
    if (category === 'bot') selectedBot = +opponent;
    else selectedTrainer = +opponent;
  } else return;
  showHome();
  const t = $('homePage').querySelector(
    mode ? '[data-mode="' + category + '"]' : '[data-opponent="' + opponent + '"]',
  );
  t?.focus({ preventScroll: true });
};
function launch(g) {
  loadGame(g);
  go('game');
  save();
}
function go(next) {
  if (page === 'game' && playing() && next !== 'game') save();
  if (page !== 'settings') lastPage = page;
  if (next !== 'home') figures.stop();
  page = next;
  clockSample = performance.now();
  sound.sync();
  $('profile').classList.toggle('active', page === 'profile');
  if (page === 'profile') showProfile();
  updateStreak();
  $('practice').classList.toggle('active', next === 'practice');
  document.body.dataset.page = page;
  for (const key of ['home', 'practice', 'settings', 'game', 'profile'])
    $(key + 'Page').hidden = page !== key;
  $('lobby').classList.toggle('active', page === 'home');
  $('settings').classList.toggle('active', page === 'settings');
  $('play').hidden = page !== 'game' || !reviewing;
  $('play').classList.toggle('active', false);
  $('review').classList.toggle('active', page === 'game' && reviewing);
  const friend = page === 'home';
  $('new').innerHTML = icon(friend ? 'users' : 'plus') + (friend ? 'Play a friend' : 'New game');
  $('new').title = friend ? 'Play a friend' : 'New game';
  $('new').setAttribute('aria-label', $('new').title);
  if (page === 'practice') showDrill();
  if (page === 'home') showHome();
  if (page === 'settings') showSettings();
  if (page === 'game') {
    render();
    maybeReply();
  }
  document.documentElement.scrollTop = 0;
  document.body.scrollTop = 0;
}
$('lobby').onclick = $('logoBtn').onclick = () => go('home');
$('settings').onclick = () => go(page === 'settings' ? lastPage : 'settings');
$('new').onclick = () => {
  if (page !== 'home') {
    go('home');
    return;
  }
  chooseFormat(true);
};
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && page === 'settings' && !modal.open && !shattering) go(lastPage);
});
applyPrefs();
startEngine();
try {
  loadGame(read('current', fresh()));
} catch {
  loadGame(fresh());
}
go('home');

intro();
