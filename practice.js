// Local day numbers keep consecutive days stable across daylight saving changes.
function localDay(now = new Date()) {
  return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
}
function streakStats(days = read('days', []), today = localDay()) {
  const active = new Set(days.filter((day) => day <= today));
  let best = 0,
    run = 0,
    previous = null;
  for (const d of [...active].sort((a, b) => a - b)) {
    run = previous === d - 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = d;
  }
  return { current: previous >= today - 1 ? run : 0, best, active, today };
}
function updateStreak() {
  const { current, today, active } = streakStats();
  $('streak').innerHTML = icon('flame') + '<span>' + current + '</span>';
  $('streak').classList.toggle('earned', active.has(today));
  $('streak').title =
    current + ' day streak · ' + (active.has(today) ? 'Today complete' : 'Play or practice today');
}
function earnDay() {
  const today = localDay(),
    days = read('days', []);
  if (days.includes(today)) return;
  write('days', days.concat(today));
  updateStreak();
  if (read('days', []).includes(today))
    toast(
      'Daily streak · ' + streakStats().current + ' ' + (streakStats().current === 1 ? 'day' : 'days'),
    );
}
function creditGame() {
  if (
    session.mode !== 'import' &&
    session.plies.length &&
    (session.reason !== 'Resignation' || session.plies.length >= 8)
  )
    sound.play('win');
  earnDay();
}
$('streak').onclick = () => {
  const { best, current, active, today } = streakStats();
  const week = Array.from({ length: 7 }, (_, i) => today - 6 + i);
  openPanel(
    'Daily streak',
    `<div class="stats"><div><b>${current}</b>Current days</div><div><b>${best}</b>Best streak</div><div><b>${active.size}</b>Days active</div></div>
 <div class="week">${week.map((d) => `<span class="${active.has(d) ? 'lit' : ''}">${icon(active.has(d) ? 'star' : 'circle-dot')}${d === today ? 'Today' : new Date(d * 86400000).toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' })}</span>`).join('')}</div>
 <p>${active.has(today) ? 'You’ve earned today’s star.' : 'Earn today’s star by solving a puzzle, correcting a missed move or finishing a game.'} A full day without a star breaks your streak. Your best stays saved.</p><p>One star per local calendar day. Resignations count after eight moves by both sides combined. Imports and reviews alone don’t count.</p>${button('trainToday', 'puzzle', 'Practice now', 'Practice now', 'primary wide')}`,
  );
  $('trainToday').onclick = () => {
    closePanel();
    startPractice();
  };
};
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) updateStreak();
});
setInterval(updateStreak, 60000);

let drill;
const studyKey = (m, g) => g.id + '.' + m.before.split(' ').slice(0, 2).join('.') + '.' + m.code;
function mistakes() {
  const found = [];
  for (const g of archive) {
    if (g.mode === 'import' || g.demo) continue;
    for (const m of g.plies) {
      if (m.report?.grade >= 5 && (g.mode === 'local' || m.color === g.color))
        found.push({ m, g, key: studyKey(m, g) });
    }
  }
  const done = read('learned', []);
  return found.sort(
    (a, b) =>
      Number(done.includes(a.key)) - Number(done.includes(b.key)) || b.m.report.grade - a.m.report.grade,
  );
}
function startPractice(index = localDay() % tactics.length) {
  const g = new Chess(tactics[index]),
    answer = g.moves({ verbose: true }).find((m) => m.san.endsWith('#'));
  drill = { index, fen: g.fen(), solution: uci(answer), attempts: 0, help: 0 };
  go('practice');
}
function openDrill(m, g, review = false) {
  const a = new Chess(m.before).move(m.report.best);
  drill = {
    fen: m.before,
    solution: uci(a),
    original: m.san,
    key: studyKey(m, g),
    grade: grades[m.report.grade][0],
    review,
    attempts: 0,
    help: 0,
  };
  go('practice');
}
$('practice').onclick = () => startPractice();
function missedMenu() {
  const list = mistakes(),
    done = read('learned', []);
  openPanel(
    'Your missed moves',
    list.length
      ? '<p>Try positions from your own games. Unsolved moves appear first.</p>' +
          list
            .map(
              ({ g, m, key }, i) =>
                `<button class="missed" data-study="${i}">${done.includes(key) ? icon('circle-check') : badge(m.report.grade)}<span>${esc(g.names.w)} vs ${esc(g.names.b)}<small>${label(m.color)} · Move ${m.before.split(' ')[5]} · ${m.san}</small></span>${icon('chevron-right')}</button>`,
            )
            .join('')
      : '<p>Play a game to build this collection. Tempo saves positions where you made an inaccuracy, mistake or blunder.</p>',
  );
  $('body')
    .querySelectorAll('[data-study]')
    .forEach(
      (b) =>
        (b.onclick = () => {
          const { m, g } = list[+b.dataset.study];
          closePanel();
          openDrill(m, g);
        }),
    );
}
function showDrill() {
  if (!drill) return;
  const d = drill,
    game = new Chess(d.fen),
    color = game.turn(),
    daily = d.index === localDay() % tactics.length;
  const count = mistakes().length;
  $('practicePage').innerHTML =
    `<div class="sandboxBoard" id="puzzleBoard" role="group" aria-label="Practice board"></div>
 <div class="exercise">
 <div class="kicker">${icon('puzzle')}${d.key ? 'Your missed moves' : daily ? 'Daily puzzle' : 'Puzzle ' + (d.index + 1) + ' of ' + tactics.length}</div>
 <h1>${d.key ? 'Try again' : 'Mate in one'}</h1>
 <p>${label(color)} to move. ${d.key ? 'You played ' + esc(d.original) + '. Find the engine’s suggested move.' : 'Find a move that puts the king in check with no escape.'}</p>
 <div id="drillFeedback" role="status"></div>
 <div id="practiceActions"></div>
 <div class="practiceLinks">${button('myMoves', 'history', 'Missed moves (' + count + ')') + button('today', 'calendar-days', 'Daily puzzle') + button('exitStudy', 'arrow-left', d.review ? 'Back to review' : 'Home')}</div>
 </div>`;
  $('myMoves').onclick = missedMenu;
  $('today').onclick = () => startPractice();
  $('exitStudy').onclick = () => go(d.review ? 'game' : 'home');
  const container = $('puzzleBoard'),
    feedback = $('drillFeedback');
  let origin = '',
    targets = [],
    holding = null;
  function draw(last) {
    const cells = game.board().flat();
    if (color === 'b') cells.reverse();
    container.innerHTML = cells
      .map((p, i) => {
        const n = color === 'w' ? i : 63 - i,
          sq = 'abcdefgh'[n % 8] + (8 - Math.floor(n / 8));
        const classes = [
          'cell',
          (i + Math.floor(i / 8)) % 2 ? 'dark' : '',
          (d.help && d.solution.slice(0, 2) === sq) || (d.help === 2 && d.solution.slice(2, 4) === sq)
            ? 'hint'
            : '',
          sq === origin ? 'selected' : '',
          prefs.dots && targets.some((m) => m.to === sq) ? 'dest' : '',
          p && targets.some((m) => m.to === sq) ? 'take' : '',
          last && [last.from, last.to].includes(sq) ? 'last' : '',
        ];
        return `<button class="${classes.join(' ')}" data-puzzle="${sq}" aria-label="${sq}${p ? ' ' + label(p.color) + ' ' + names[p.type] : ''}">${p ? piece(p.type, p.color) : ''}${prefs.coords && i % 8 === 0 ? '<i class="rank">' + sq[1] + '</i>' : ''}${prefs.coords && i >= 56 ? '<i class="file">' + sq[0] + '</i>' : ''}</button>`;
      })
      .join('');
    if (last) animateMove(container.querySelector('[data-puzzle="' + last.to + '"] svg'), last);
  }
  function controls() {
    $('practiceActions').innerHTML = d.solved
      ? button('another', 'arrow-right', d.key ? 'Next position' : 'Next puzzle', undefined, 'primary')
      : button('clue', 'lightbulb', d.help ? 'Show move' : 'Hint', undefined, 'soft') +
        button('pass', 'fast-forward', 'Skip');
    const another = () => {
      if (d.key) {
        const next = mistakes().find((x) => x.key !== d.key && !read('learned', []).includes(x.key));
        if (next) {
          openDrill(next.m, next.g);
          return;
        }
      }
      startPractice(((d.index ?? localDay()) + 1) % tactics.length);
    };
    if (d.solved) {
      $('another').onclick = another;
      return;
    }
    $('pass').onclick = another;
    $('clue').onclick = () => {
      origin = '';
      targets = [];
      d.help = Math.min(2, d.help + 1);
      draw();
      controls();
      feedback.textContent =
        d.help === 1 ? 'Look at the highlighted piece.' : 'Try ' + notation(d.fen, d.solution) + '.';
    };
  }
  function attempt(m) {
    origin = '';
    targets = [];
    d.attempts++;
    if (uci(m) !== d.solution && !m.san.endsWith('#')) {
      const reply = new Chess(m.after).moves({ verbose: true })[0];
      feedback.textContent = d.key
        ? 'Try another move. Look for a stronger continuation.'
        : m.san.includes('+')
          ? 'That’s check, but ' + reply.san + ' gets out of it.'
          : 'That doesn’t give check. Try again.';
      draw();
      return;
    }
    d.solved = uci(m);
    d.help = 0;
    if (d.key) {
      const list = read('learned', []);
      write('learned', [d.key, ...list.filter((x) => x !== d.key)].slice(0, 500));
    }
    sound.play('win');
    earnDay();
    finish();
  }
  function finish() {
    const m = game.move(fromUci(d.solved));
    draw(m);
    feedback.innerHTML = `<b>${icon('circle-check')}${m.san} · Solved</b>${esc(whyMove(d.fen, d.solved))}`;
    controls();
  }
  function select(sq) {
    if (d.solved) return;
    const legal = targets.filter((m) => m.to === sq);
    if (legal.length > 1) {
      openPanel(
        'Promote pawn',
        '<div class="promotion">' +
          legal
            .map(
              (m) =>
                `<button data-up="${m.promotion}" aria-label="${names[m.promotion]}">${piece(m.promotion, color)}</button>`,
            )
            .join('') +
          '</div>',
      );
      $('body')
        .querySelectorAll('[data-up]')
        .forEach(
          (b) =>
            (b.onclick = () => {
              closePanel();
              attempt(legal.find((m) => m.promotion === b.dataset.up));
            }),
        );
      return;
    }
    if (legal.length) {
      attempt(legal[0]);
      return;
    }
    origin = sq === origin || game.get(sq)?.color !== color ? '' : sq;
    targets = origin ? game.moves({ square: origin, verbose: true }) : [];
    draw();
  }
  container.onpointerdown = (e) => {
    if (e.button === 0 && e.target.dataset.puzzle) {
      holding = e.target.dataset.puzzle;
      container.setPointerCapture(e.pointerId);
    }
  };
  container.onpointerup = (e) => {
    if (!holding) return;
    const to = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-puzzle]')?.dataset.puzzle;
    if (to && holding !== to && holding !== origin) select(holding);
    if (to) select(to);
    holding = null;
  };
  container.onpointercancel = () => (holding = null);
  container.onclick = (e) => {
    if (!e.detail && e.target.dataset.puzzle) select(e.target.dataset.puzzle);
  };
  if (d.solved) finish();
  else {
    draw();
    controls();
  }
}
