// Untimed is the default. Time controls are seconds per side with no increment.
const formats = {
  classic: ['Classic', 'infinity', 'Untimed play with move feedback.'],
  bullet: ['Bullet', 'zap', 'One minute per player.', 60],
  blitz: ['Blitz', 'timer', 'Three or five minutes per player.', 180, 300],
  rapid: ['Rapid', 'clock-3', 'Ten or fifteen minutes per player.', 600, 900],
  survival: [
    'Survival',
    'shield',
    'Beat Pawn, Knight, Rook and Queen in order. Replay a draw. One loss ends the run.',
  ],
  blind: [
    'Blindfold',
    'eye-off',
    'Memorize the board for five seconds, then play by tapping squares. Review reveals the pieces.',
  ],
  random: [
    'Chess960',
    'shuffle',
    'A shuffled back rank with mirrored pieces. Castle by moving your king onto your own rook.',
  ],
};
let formatChoice = read('format', { format: 'classic', limit: 0 });
if (!formats[formatChoice.format]) formatChoice = { format: 'classic', limit: 0 };
function formatName(g) {
  const f = g.format || 'classic';
  return (
    formats[f][0] +
    (g.limit
      ? ' · ' + g.limit / 60 + ' min'
      : f === 'survival'
        ? ' · ' + ((g.round || 0) + 1) + '/4'
        : f === 'random' && g.seed != null
          ? ' · #' + g.seed
          : '')
  );
}
function formatButton() {
  const f = formatChoice.format;
  return `<button id="format" aria-label="Game mode" title="Choose game mode">${icon(formats[f][1])}<span>Game mode</span><b>${formatName(formatChoice)}</b>${icon('chevron-down')}</button>`;
}
function chooseFormat(local = false) {
  let key = formatChoice.format;
  if (local && key === 'survival') key = 'classic';
  let limit = key === formatChoice.format ? formatChoice.limit : 0;
  function draw() {
    const [title, , description, ...times] = formats[key];
    openPanel(
      local ? 'Play a friend' : 'Game mode',
      `<div class="formats">${Object.entries(formats)
        .filter(([id]) => !local || id !== 'survival')
        .map(
          ([id, [name, symbol]]) =>
            `<button data-format="${id}" aria-pressed="${id === key}">${icon(symbol)}${name}</button>`,
        )
        .join('')}</div>
 <p id="modeDesc">${description} ${times.length ? 'Clocks pause away from the board.' : ''}${local ? ' Take turns on this device.' : ''}</p>
 ${times.length ? `<div class="choices durations">${times.map((t) => `<button data-seconds="${t}" aria-pressed="${limit === t}">${t / 60} min</button>`).join('')}</div>` : ''}
 ${button(local ? 'localStart' : 'applyMode', local ? 'users' : 'check', local ? 'Start local game' : 'Use ' + title, undefined, 'wide primary')}`,
    );
    $('body')
      .querySelectorAll('[data-format]')
      .forEach(
        (b) =>
          (b.onclick = () => {
            key = b.dataset.format;
            limit = formats[key][3] || 0;
            draw();
          }),
      );
    $('body')
      .querySelectorAll('[data-seconds]')
      .forEach(
        (b) =>
          (b.onclick = () => {
            limit = +b.dataset.seconds;
            draw();
          }),
      );
    $(local ? 'localStart' : 'applyMode').onclick = () => {
      closePanel();
      const choice = { format: key, limit };
      if (local) {
        launch(prepareMatch(fresh('local'), choice));
        return;
      }
      formatChoice = choice;
      write('format', choice);
      showHome();
    };
  }
  draw();
}
// Scharnagl numbering, including the standard position at #518.
function backRank(seed) {
  const rank = Array(8).fill(''),
    put = (n, type) => {
      const i = rank.map((x, j) => (x ? -1 : j)).filter((i) => i >= 0)[n];
      rank[i] = type;
    };
  rank[1 + 2 * (seed % 4)] = 'b';
  seed = Math.floor(seed / 4);
  rank[2 * (seed % 4)] = 'b';
  seed = Math.floor(seed / 4);
  put(seed % 6, 'q');
  seed = Math.floor(seed / 6);
  const [a, b] = [
    [0, 1],
    [0, 2],
    [0, 3],
    [0, 4],
    [1, 2],
    [1, 3],
    [1, 4],
    [2, 3],
    [2, 4],
    [3, 4],
  ][seed];
  put(b, 'n');
  put(a, 'n');
  put(0, 'r');
  put(0, 'k');
  put(0, 'r');
  return rank.join('');
}
function prepareMatch(game, choice, round = 0) {
  game.format = choice.format || 'classic';
  game.limit = choice.limit || 0;
  if (game.format === 'random') {
    game.seed = Math.floor(Math.random() * 960);
    const rank = backRank(game.seed),
      rooks = [...rank].map((x, i) => (x === 'r' ? 'abcdefgh'[i] : '')).join('');
    game.start =
      rank +
      '/pppppppp/8/8/8/8/PPPPPPPP/' +
      rank.toUpperCase() +
      ' w ' +
      rooks.toUpperCase() +
      rooks +
      ' - 0 1';
  }
  if (game.format === 'survival') {
    game.round = round;
    game.level = bots[round].level;
    game.names[opposite(game.color)] = bots[round].name;
  }
  if (game.format === 'blind') game.preview = 5;
  return game;
}
function playerScore(g) {
  if (!g.end) return null;
  return g.end === '1/2-1/2' ? 0.5 : g.end === (g.color === 'w' ? '1-0' : '0-1') ? 1 : 0;
}
function nextRound(g) {
  if (g.format !== 'survival') return 0;
  return playerScore(g) === 0.5 ? g.round : playerScore(g) === 1 && g.round < 3 ? g.round + 1 : 0;
}
function rematchLabel(g) {
  if (g.format !== 'survival') return 'Rematch';
  return playerScore(g) === 0.5 ? 'Retry round' : nextRound(g) ? 'Next round' : 'New run';
}
function rematch() {
  const g = session;
  launch(prepareMatch(fresh(g.mode, g.color, g.level, g.trainer), g, nextRound(g)));
}
function modeNotice() {
  const g = session;
  let text = g.format && g.format !== 'classic' ? formatName(g) : '';
  if (g.format === 'blind' && playing())
    text += g.preview > 0 ? ' · Memorize · ' + Math.ceil(g.preview) : ' · Tap squares';
  if (g.format === 'random' && playing()) text += ' · Castle on rook';
  if (g.format === 'survival' && g.end)
    text +=
      ' · ' +
      (playerScore(g) === 1
        ? g.round === 3
          ? 'Cleared!'
          : 'Won!'
        : playerScore(g) === 0.5
          ? 'Draw'
          : 'Run over');
  $('modeNotice').textContent = text;
  $('modeNotice').hidden = !text;
  board.classList.toggle('blind', g.format === 'blind' && playing() && !g.preview);
}
function timeText(c) {
  const t = session.elapsed[c];
  return msClock(session.limit ? Math.max(0, Math.ceil(session.limit - t)) : Math.floor(t));
}
let clockSample = performance.now();
function clockStep(now = performance.now()) {
  const delta = Math.max(0, (now - clockSample) / 1000);
  clockSample = now;
  if (
    !session ||
    !playing() ||
    retryPending() ||
    document.hidden ||
    (modal.open && !$('body').querySelector('[data-promote]'))
  )
    return;
  if (session.preview > 0) {
    session.preview = Math.max(0, session.preview - delta);
    if (!session.preview) {
      render();
      maybeReply();
    } else modeNotice();
    return;
  }
  if (!cursor && !session.limit) return;
  const c = view.turn(),
    old = timeText(c);
  session.elapsed[c] += delta;
  const el = $('time-' + c);
  if (session.limit && session.elapsed[c] >= session.limit) {
    session.elapsed[c] = session.limit;
    release();
    if (modal.open) closePanel();
    const other = opposite(c);
    const pieces = view
      .board()
      .flat()
      .filter((p) => p?.color === other && p.type !== 'k');
    const loneMinor =
      pieces.length === 1 &&
      'nb'.includes(pieces[0].type) &&
      view
        .board()
        .flat()
        .every((p) => !p || p.color === other || p.type === 'k');
    const minorOnly = pieces.every((p) => p.type === 'b' || p.type === 'n');
    const draw = !pieces.length || loneMinor || (minorOnly && lacksMatingMaterial(view, other));
    session.end = draw ? '1/2-1/2' : c === 'b' ? '1-0' : '0-1';
    session.reason = draw ? 'Time · insufficient material' : 'Time out';
    selected = null;
    targets = [];
    hint = null;
    creditGame();
    save();
    render();
    sound.finish();
    return;
  }
  const text = timeText(c);
  if (el && text !== old) {
    el.textContent = text;
    el.parentElement.classList.toggle(
      'urgent',
      !!session.limit && session.limit - session.elapsed[c] <= 10,
    );
    if (session.limit && session.limit - session.elapsed[c] <= 10) sound.play('tick');
  }
}
setInterval(clockStep, 100);
document.addEventListener('visibilitychange', () => {
  clockSample = performance.now();
  if (document.hidden && session && playing()) save();
});
function lacksMatingMaterial(board, side) {
  try {
    return new Variant.Board960(board.fen()).pos.hasInsufficientMaterial(
      side === 'w' ? 'white' : 'black',
    );
  } catch {
    return false;
  }
}
function variantImport(source) {
  const game = Variant.parsePgn(source)[0];
  const headers = Object.fromEntries(game.headers);
  const start = Variant.normalize(headers.FEN);
  const board = new Variant.Board960(start),
    hist = [];
  for (const step of game.moves.mainline()) {
    if (hist.length >= 600 || board.isGameOver()) throw Error();
    hist.push(board.move(step.san));
  }
  return { getHeaders: () => headers, history: () => hist };
}
