const bots = [
  {
    name: 'Pawn',
    kind: 'p',
    points: 1,
    level: 'Easy',
    bio: 'A relaxed first game. Take your time, spot loose pieces and try out a new opening.',
  },
  {
    name: 'Knight',
    kind: 'n',
    points: 3,
    level: 'Medium',
    bio: 'A playful opponent with a nose for forks. Keep an eye on your unprotected pieces.',
  },
  {
    name: 'Rook',
    kind: 'r',
    points: 5,
    level: 'Hard',
    bio: 'An accurate opponent who rarely misses a tactic. Check every threat before you move.',
  },
  {
    name: 'Queen',
    kind: 'q',
    points: 9,
    level: 'Grandmaster',
    bio: 'Our strongest opponent. The Queen searches deeper and plays the best line she finds.',
  },
];
const trainers = [
  {
    name: 'Bishop',
    kind: 'b',
    level: 'Guided play',
    id: 'guide',
    bio: 'I’ll highlight a move and explain why it works. You can follow my lead or try your own idea.',
  },
  {
    name: 'King',
    kind: 'k',
    level: 'Try first',
    id: 'practice',
    bio: 'You make the first move. If you slip up, I’ll pause the game so you can try again.',
  },
];
const botIndex = () =>
  Math.max(
    0,
    bots.findIndex((b) => b.level === session.level),
  );
const pick = (array) => array[Math.floor(Math.random() * array.length)];

// Adapt within the chosen level only. Use the last eight rated human moves.
// Recomputing from the game record means Undo also undoes its effect.
function botShift(g = session) {
  if (!prefs.adaptive || g.trainer || g.mode !== 'bot') return 0;
  const recent = g.plies.filter((p) => p.color === g.color && p.report).slice(-8);
  if (recent.length < 4) return 0;
  const score =
    recent.reduce((v, p) => v + [1, 1, 1, 0.9, 0.65, 0.38, 0.12, 0][p.report.grade], 0) / recent.length;
  return score >= 0.8 ? 1 : score <= 0.45 ? -1 : 0;
}
function chooseBot(lines, shift = botShift()) {
  const level = botIndex(),
    roll = Math.random();
  if (level === 3) return lines[0].move;
  if (level === 2) {
    if (roll < 0.78 + 0.09 * shift) return lines[0].move;
    return pick(lines.filter((a) => lines[0].value - a.value <= 55)).move;
  }
  // Easy mostly explores legal moves, even when a quick win is possible.
  // Medium mixes engine choices with short tactical ideas and occasional slips.
  const moves = view.moves({ verbose: true });
  if (roll < (level === 0 ? 0.035 + shift * 0.03 : 0.34 + shift * 0.085)) return lines[0].move;
  if (roll < (level === 0 ? 0.13 + shift * 0.055 : 0.78 + shift * 0.065)) {
    const ideas = moves.filter(
      (m) =>
        m.captured ||
        m.promotion ||
        m.san.includes('+') ||
        (level === 1 && 'nbp'.includes(m.piece) && 'cdef'.includes(m.to[0]) && '3456'.includes(m.to[1])),
    );
    if (ideas.length) return uci(pick(ideas));
  }
  return uci(pick(moves));
}
function retryPending() {
  const m = session.plies.at(-1);
  return !!(
    session.trainer &&
    m &&
    m.color === session.color &&
    !m.accepted &&
    m.report?.grade >= 6 &&
    !session.end
  );
}
async function maybeReply() {
  if (!playing() || session.preview > 0 || session.mode !== 'bot') return;
  if (view.turn() === session.color) {
    if (session.trainer === 'guide') requestTip();
    return;
  }
  if (botBusy || retryPending()) return;
  botBusy = true;
  const token = stamp,
    fen = view.fen(),
    last = session.plies.at(-1),
    start = Date.now();
  const valid = () => token === stamp && playing() && view.fen() === fen;
  // Wait for the player's grade before deciding whether to pause or adapt.
  if (last && !last.report) {
    await Promise.all([analyse(last.before), analyse(last.after)]);
    if (!last.report && valid()) await gradeOne(last, token);
  }
  if (token !== stamp) return;
  if (!valid() || retryPending()) {
    botBusy = false;
    lesson();
    return;
  }
  const shift = botShift();
  const depth = botIndex() === 3 ? 14 + shift : 10;
  const [lines] = await Promise.all([
    analyse(fen, depth),
    new Promise((r) =>
      setTimeout(r, Math.max(0, (session.limit === 60 ? 270 : 720) - (Date.now() - start))),
    ),
  ]);
  if (token !== stamp) return;
  botBusy = false;
  if (valid() && !retryPending() && lines.length) makeMove(chooseBot(lines, shift));
}
let tip = null,
  tipRequest = 0;
function clearTip() {
  tip = null;
  tipRequest++;
}
async function requestTip() {
  if (!human() || !session.trainer) return;
  const request = ++tipRequest,
    fen = view.fen();
  const lines = await analyse(fen);
  if (request !== tipRequest || !human() || view.fen() !== fen || !lines.length) return;
  describeTip(fen, lines[0].move);
}
function whyMove(fen, code) {
  const game = new Chess(fen),
    inCheck = game.inCheck(),
    m = game.move(fromUci(code));
  const to = m.to;
  if (m.san.endsWith('#')) return 'This is checkmate. The king has no escape.';
  if (m.promotion) return 'Promote the pawn to a ' + names[m.promotion].toLowerCase() + '.';
  if (m.isKingsideCastle() || m.isQueensideCastle())
    return 'Castling tucks your king away and brings your rook into play.';
  if (inCheck)
    return (
      'This gets your king out of check.' +
      (m.captured ? ' It also takes a ' + names[m.captured].toLowerCase() + '.' : '')
    );
  if (m.captured)
    return (
      'Capture the ' +
      names[m.captured].toLowerCase() +
      ' on ' +
      (m.isEnPassant() ? to[0] + m.from[1] : to) +
      (m.san.endsWith('+') ? ' with check.' : '.')
    );
  if (m.san.endsWith('+')) return 'Give check so your opponent has to answer the threat.';
  if ('d4 e4 d5 e5'.split(' ').includes(to)) return 'Occupy the center to give your pieces more room.';
  if ('nb'.includes(m.piece) && m.from[1] === (m.color === 'w' ? '1' : '8'))
    return 'Develop your ' + names[m.piece].toLowerCase() + ' from its starting square.';
  const attacks = game
    .board()
    .flat()
    .filter((p) => p && game.attackers(p.square, m.color).includes(m.to));
  const threat = attacks.find((p) => p.color !== m.color && val[p.type] >= 3);
  if (threat) return 'Attack the ' + names[threat.type].toLowerCase() + ' on ' + threat.square + '.';
  const center = ['e4', 'e5', 'd4', 'd5'].find((s) => game.attackers(s, m.color).includes(to));
  if (center)
    return 'Your ' + names[m.piece].toLowerCase() + ' will control ' + center + ' in the center.';
  const friend = attacks.find((p) => p.color === m.color);
  if (friend)
    return (
      'Your ' +
      names[m.piece].toLowerCase() +
      ' will guard the ' +
      names[friend.type].toLowerCase() +
      ' on ' +
      friend.square +
      '.'
    );
  return (
    'Move the ' +
    names[m.piece].toLowerCase() +
    ' to ' +
    m.to +
    '. Look for your opponent’s next check or capture.'
  );
}
function describeTip(fen, code) {
  tip = { fen, code, explanation: whyMove(fen, code) };
  if (!selected) {
    hint = code;
    highlight();
  }
  lesson();
}
function lesson() {
  const box = $('lesson'),
    trainer = trainers.find((t) => t.id === session.trainer);
  box.hidden = !trainer || !playing();
  if (box.hidden) {
    box.innerHTML = '';
    return;
  }
  let text = '',
    actions = '',
    title = trainer.name;
  const last = session.plies.at(-1);
  if (retryPending()) {
    title += ' · Try again?';
    const g = new Chess(last.before),
      better = g.move(last.report.best);
    text = last.report.allowsMate
      ? 'That allows a forced mate. '
      : last.report.reply
        ? 'Watch for ' + last.report.reply + '. '
        : '';
    text += 'Try ' + better.san + '. ' + whyMove(last.before, uci(better));
    actions = button('retry', 'undo-2', 'Retry') + button('keep', 'play', 'Keep move');
  } else if (!human()) text = last?.report ? 'Pawn is thinking…' : 'Checking the position…';
  else if (tip?.fen === view.fen()) {
    title += ' · ' + tip.code.slice(0, 2) + ' → ' + tip.code.slice(2, 4);
    text = tip.explanation;
  } else if (view.inCheck())
    text = 'You’re in check. Can you capture the attacker, block the check or move the king?';
  else
    text =
      session.trainer === 'guide'
        ? 'Looking for a good move…'
        : 'Look for checks, captures and threats. Tap Hint for a suggestion.';
  box.innerHTML = `<div><b>${esc(title)}</b><p>${esc(text)}</p></div>${actions ? '<div class="retries">' + actions + '</div>' : ''}`;
  if (actions) {
    $('retry').onclick = () => {
      const best = uci(new Chess(last.before).move(last.report.best));
      undo();
      describeTip(view.fen(), best);
    };
    $('keep').onclick = () => {
      last.accepted = true;
      save();
      lesson();
      maybeReply();
    };
  }
}
