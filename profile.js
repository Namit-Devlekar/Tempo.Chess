// Retain compact results separately from the 25 replayable games.
function opening(g) {
  if (g.format === 'random') return '';
  const san = g.plies.map((m) => m.san).join(' ');
  const book = [
    ['e4 e5 Nf3 Nc6 Bb5', 'Ruy Lopez'],
    ['e4 e5 Nf3 Nc6 Bc4', 'Italian Game'],
    ['e4 e5 Nf3 Nc6 d4', 'Scotch Game'],
    ['e4 e5 Nf3 Nf6', 'Petrov Defense'],
    ['e4 e5 f4', 'King’s Gambit'],
    ['d4 d5 c4', 'Queen’s Gambit'],
    ['d4 Nf6 c4 g6', 'King’s Indian setup'],
    ['e4 c5', 'Sicilian Defense'],
    ['e4 e6', 'French Defense'],
    ['e4 c6', 'Caro-Kann Defense'],
    ['e4 d5', 'Scandinavian Defense'],
    ['e4 e5', 'Open Game'],
    ['d4 d5', 'Closed Game'],
    ['d4 Nf6', 'Indian Game'],
    ['e4', 'King’s Pawn'],
    ['d4', 'Queen’s Pawn'],
    ['c4', 'English Opening'],
    ['Nf3', 'Réti Opening'],
    ['f4', 'Bird Opening'],
    ['b3', 'Larsen Opening'],
  ];
  return book.find(([line]) => san === line || san.startsWith(line + ' '))?.[1] || g.plies[0]?.san || '';
}
const results = read('results', {});
function trackResult(g) {
  if (!g || g.mode !== 'bot' || g.trainer || !g.end || g.demo) return;
  const mine = g.plies.filter((m) => m.color === g.color && m.report);
  const pieces = {};
  let sum = 0,
    brilliant = 0;
  for (const m of mine) {
    const score = [100, 100, 100, 93, 80, 57, 28, 0][m.report.grade];
    sum += score;
    if (!m.report.grade) brilliant++;
    const stats = (pieces[m.piece] ??= [0, 0]);
    stats[0] += score;
    stats[1]++;
  }
  const entry = {
    date: g.date,
    score: playerScore(g),
    level: Math.max(
      0,
      bots.findIndex((b) => b.level === g.level),
    ),
    count: mine.length,
    accuracy: mine.length ? Math.round(sum / mine.length) : null,
    brilliant,
    pieces,
    opening: opening(g),
    mode: g.format,
    round: g.round,
    reason: g.reason,
  };
  if (JSON.stringify(entry) !== JSON.stringify(results[g.id])) {
    results[g.id] = entry;
    write('results', results);
    if (page === 'profile') showProfile();
  }
}
for (const g of archive) trackResult(g);
function profileStats() {
  const games = Object.values(results).sort((a, b) => a.date - b.date);
  let rating = 1000,
    brilliant = 0,
    wins = 0,
    draws = 0;
  const byPiece = {},
    starts = {};
  for (const game of games) {
    const expected = 1 / (1 + 10 ** (([600, 1050, 1600, 2100][game.level] - rating) / 400));
    rating += Math.round(36 * (game.score - expected));
    if (game.score === 1) wins++;
    if (game.score === 0.5) draws++;
    brilliant += game.brilliant;
    if (game.opening) starts[game.opening] = (starts[game.opening] || 0) + 1;
    for (const [type, [score, n]] of Object.entries(game.pieces)) {
      const p = (byPiece[type] ??= [0, 0]);
      p[0] += score;
      p[1] += n;
    }
  }
  const order = Object.entries(byPiece)
    .filter(([, p]) => p[1] >= 3)
    .map(([type, [s, n]]) => ({ type, n, avg: Math.round(s / n) }))
    .sort((a, b) => b.avg - a.avg);
  const best = streakStats().best;
  const badges = [
    ['First victory', 'Win a bot game', 'trophy', wins > 0],
    ['Spark', 'Play a Brilliant move', 'sparkles', brilliant > 0],
    ['On fire', 'Keep a 3-day streak', 'flame', best >= 3],
    ['Speedster', 'Win at Bullet', 'zap', games.some((g) => g.mode === 'bullet' && g.score === 1)],
    ['Mind’s eye', 'Win at Blindfold', 'eye', games.some((g) => g.mode === 'blind' && g.score === 1)],
    [
      'Survivor',
      'Win the final round',
      'shield',
      games.some((g) => g.mode === 'survival' && g.round === 3 && g.score === 1),
    ],
    ['Shapeshifter', 'Win Chess960', 'shuffle', games.some((g) => g.mode === 'random' && g.score === 1)],
    [
      'Finisher',
      'Win with checkmate',
      'target',
      games.some((g) => g.reason === 'Checkmate' && g.score === 1),
    ],
  ];
  return {
    games,
    rating,
    brilliant,
    wins,
    draws,
    best,
    order,
    badges,
    favorite: Object.keys(starts).sort((a, b) => starts[b] - starts[a])[0],
  };
}
const playerAvatar = () => piece(read('avatar', 'n'), 'w', 'classic', 'classic');
function chartFor(games) {
  const recent = games.filter((g) => g.accuracy !== null).slice(-12);
  if (!recent.length)
    return '<p class="emptyTrend">Finish a bot game to see your move accuracy here.</p>';
  const points = recent.map(({ accuracy }, i) => [
    recent.length === 1 ? 210 : 14 + (392 * i) / (recent.length - 1),
    119 - accuracy,
  ]);
  return `<svg viewBox="0 0 420 145" role="img" aria-label="Recent accuracy, ${recent.map((g) => g.accuracy + '%').join(', ')}">
 <defs><linearGradient id="glowPlot" x2="0" y2="1"><stop stop-color="var(--accent)" stop-opacity=".32"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>
 <path d="M10 19H410M10 69H410M10 119H410" stroke="var(--line)" stroke-dasharray="4 4"/>
 <polygon points="${points[0][0]},120 ${points.join(' ')} ${points.at(-1)[0]},120" fill="url(#glowPlot)"/>
 <polyline points="${points.join(' ')}" fill="none" stroke="var(--accent)" stroke-width="2.7"/>
 ${points.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4" fill="var(--accent)"/><text fill="var(--text)" text-anchor="middle" x="${x}" y="${y - 8}" font-size="11">${recent[i].accuracy}%</text>`).join('')}</svg>`;
}
function editPlayer() {
  let avatar = read('avatar', 'n');
  openPanel(
    'Edit profile',
    `<label>Display name<input type="text" maxlength="18" id="displayName" value="${esc(read('playerName', 'You'))}"></label><div class="choices avatarList">${[...'pnbrqk'].map((k) => `<button data-avatar="${k}" aria-label="${names[k]}" aria-pressed="${k === avatar}">${piece(k, 'w', 'classic', 'classic')}</button>`).join('')}</div>${button('saveName', 'check', 'Save profile', undefined, 'primary wide')}`,
  );
  const list = $('body').querySelectorAll('[data-avatar]');
  list.forEach(
    (b) =>
      (b.onclick = () => {
        avatar = b.dataset.avatar;
        list.forEach((x) => x.setAttribute('aria-pressed', x === b));
      }),
  );
  $('saveName').onclick = () => {
    write('avatar', avatar);
    write('playerName', $('displayName').value.trim() || 'You');
    closePanel();
    showProfile();
  };
}
function showProfile() {
  const { games, rating, brilliant, wins, draws, best, order, badges, favorite } = profileStats(),
    n = games.length;
  const skill = (p) => (p ? names[p.type] + ' · ' + p.avg + '%' : '—');
  const metric = (text, value) => `<div><small>${text}</small><strong>${value}</strong></div>`;
  $('profilePage').innerHTML =
    `<div class="playerHead"><div class="userMedal">${playerAvatar()}</div><div><div class="kicker">Player profile</div><h1>${esc(read('playerName', 'You'))}</h1></div>${button('editPlayer', 'pencil', 'Edit', undefined, 'soft')}</div>
 <div class="profileMetrics">${metric('Tempo rating', rating) + metric('Win rate', n ? Math.round((100 * wins) / n) + '%' : '—') + metric('Brilliant moves', brilliant) + metric('Best streak', best + (best === 1 ? ' day' : ' days'))}</div>
 <div class="profileGrid"><article><h2>Move accuracy</h2><p>Up to 12 recent bot games</p>${chartFor(games)}</article>
 <article><h2>Playing style</h2><p>${wins} wins · ${draws} draws · ${n - wins - draws} losses</p>
 ${metric('Favorite opening', esc(favorite || '—')) + metric('Strongest piece', skill(order[0])) + metric('Weakest piece', skill(order.length > 1 ? order.at(-1) : null))}</article></div>
 <div class="head"><h2>Achievements · ${badges.filter((a) => a[3]).length}/${badges.length}</h2>${button('method', 'info', 'How stats work')}</div>
 <div class="medals">${badges.map(([title, desc, i, won]) => `<div class="${won ? 'unlocked' : ''}">${icon(i)}<div><b>${title}</b><small>${won ? 'Unlocked · ' : ''}${desc}</small></div></div>`).join('')}</div>`;
  $('editPlayer').onclick = editPlayer;
  $('method').onclick = () =>
    openPanel(
      'Your stats',
      '<p>Completed solo games against bots count, including timed and special modes. Practice, coaches, imports and shared games are excluded. Progress stays in this browser.</p><p>Your Tempo rating starts at 1,000. Results against stronger opponents are worth more. It is a local estimate and has no official Elo equivalent.</p><p>Accuracy averages move grades from 100 for Best, Great or Brilliant to 0 for a Blunder. Each piece needs three graded moves. The opening shown is your most frequent recognized starting line, excluding Chess960.</p><p>Results and achievements remain when you delete a replay. The streak includes puzzle days.</p>',
    );
}
$('profile').onclick = () => go(page === 'profile' ? 'home' : 'profile');
