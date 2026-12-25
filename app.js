const $ = (id) => document.getElementById(id);
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[k],
  );
const names = { k: 'King', q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight', p: 'Pawn' };
const home = new Chess().fen();
const label = (c) => (c === 'w' ? 'White' : 'Black');
const badge = (g) =>
  `<span title="${grades[g][0]}" class="badge ${grades[g][1]}" style="--badge:${grades[g][2]}">${icon(grades[g][1]) || grades[g][1]}</span>`;
const button = (id, k, title, tip = title, cls = '') =>
  `<button class="${cls}" id="${id}" aria-label="${tip}" title="${tip}">${icon(k)}${title}</button>`;
document
  .querySelectorAll('[data-i]')
  .forEach((b) => b.insertAdjacentHTML('afterbegin', icon(b.dataset.i)));
$('logo').innerHTML = logo;
const modal = $('modal');
function openPanel(title, html) {
  $('title').textContent = title;
  $('body').innerHTML = html;
  if (!modal.open) modal.showModal();
  $('body').scrollTop = 0;
}
function closePanel() {
  modal.close();
}
$('close').onclick = closePanel;
modal.onclick = (e) => {
  const r = modal.getBoundingClientRect();
  if (
    e.target === modal &&
    (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
  )
    closePanel();
};
let toastID;
function toast(s) {
  $('toast').textContent = s;
  $('toast').classList.add('show');
  clearTimeout(toastID);
  toastID = setTimeout(() => $('toast').classList.remove('show'), 2600);
}
const transient = new Map();
function read(k, f) {
  if (transient.has(k)) return JSON.parse(transient.get(k)) ?? f;
  try {
    return JSON.parse(localStorage.getItem('tempo.' + k)) ?? f;
  } catch {
    return f;
  }
}
let warned = false;
function write(k, v) {
  try {
    localStorage.setItem('tempo.' + k, JSON.stringify(v));
    transient.delete(k);
  } catch {
    transient.set(k, JSON.stringify(v));
    if (!warned) {
      toast('Storage unavailable. Export PGN to keep your game.');
      warned = true;
    }
  }
}
const defaults = {
  theme: 'iris',
  cinema: true,
  audioOn: true,
  movesVol: 52,
  ticksVol: 30,
  winVol: 44,
  airVol: 10,
  board: 'auto',
  finish: 'flat',
  set: 'classic',
  pawn: 'classic',
  size: 'normal',
  motion: 'slide',
  speed: 'normal',
  transition: 'shatter',
  adaptive: true,
  dots: true,
  coords: true,
  badges: true,
};
let prefs = { ...defaults, ...read('prefs', {}) },
  page = 'home',
  lastPage = 'home';
let archive = read('archive', []),
  session,
  view,
  reviewing = false,
  cursor = 0,
  flip = false,
  selected = null,
  targets = [],
  hint = null,
  botBusy = false,
  stamp = 0;
const board = $('board');
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
function fresh(mode = 'bot', color = 'w', level = 'Easy', trainer = '') {
  return {
    mode,
    trainer,
    color,
    level,
    id: newId(),
    date: Date.now(),
    start: home,
    plies: [],
    end: '',
    reason: '',
    elapsed: { w: 0, b: 0 },
    names:
      mode === 'bot'
        ? { [color]: 'You', [opposite(color)]: bots.find((b) => b.level === level)?.name || 'Pawn' }
        : { w: 'White', b: 'Black' },
  };
}
const atTip = () => cursor === session.plies.length;
const playing = () => page === 'game' && !reviewing && atTip() && !session.end;
const human = () =>
  playing() && !session.preview && (session.mode !== 'bot' || view.turn() === session.color);
function save() {
  if (session.demo) return;
  trackResult(session);
  if (!session.plies.length && !session.end) {
    archive = archive.filter((a) => a.id !== session.id);
  } else if (!session.demo) {
    archive = [session, ...archive.filter((a) => a.id !== session.id)].slice(0, 25);
  }
  write('archive', archive);
  if (session.mode !== 'import' && !reviewing) write('current', session);
}
function loadGame(g, review = false, at = g.plies.length) {
  if (g.level === 'Beginner') g.level = 'Easy';
  if (g.mode === 'bot')
    g.names[opposite(g.color)] = bots.find((b) => b.level === g.level)?.name || 'Pawn';
  clearTip();
  for (const p of g.plies) delete p.pending;
  stamp++;
  botBusy = false;
  session = g;
  clockSample = performance.now();
  reviewing = review;
  flip = g.color === 'b';
  cursor = at;
  selected = null;
  targets = [];
  hint = null;
  $('side').innerHTML = ['w', 'b']
    .map((c) => `<option value="${c}">${g.names[c] === 'You' ? 'You' : label(c)}</option>`)
    .join('');
  $('side').value = g.color;
  syncView();
  render();
  gradeAll(stamp);
  maybeReply();
}
function syncView() {
  view = new Chess(session.start);
  for (let i = 0; i < cursor; i++) view.move(fromUci(session.plies[i].code));
}
function result(g) {
  if (g.isCheckmate()) return [g.turn() === 'w' ? '0-1' : '1-0', 'Checkmate'];
  if (g.isDraw())
    return [
      '1/2-1/2',
      g.isStalemate()
        ? 'Stalemate'
        : g.isInsufficientMaterial()
          ? 'Insufficient material'
          : g.isThreefoldRepetition()
            ? 'Threefold repetition'
            : 'Fifty-move rule',
    ];
  return ['', ''];
}
function entry(m, g) {
  return {
    code: uci(m),
    san: m.san,
    color: m.color,
    before: m.before,
    after: m.after,
    from: m.from,
    to: m.to,
    captured: m.captured,
    piece: m.piece,
    end: g.isCheckmate() ? 'mate' : g.isDraw() ? 'draw' : '',
    report: null,
  };
}
async function gradeOne(m, token) {
  if (!m || m.report || m.pending === token) return;
  m.pending = token;
  const owner = session;
  const [pre, post] = await Promise.all([analyse(m.before), m.end ? [] : analyse(m.after)]);
  if (token !== stamp || !session.plies.includes(m)) {
    // Finish grading a completed game even if Rematch was selected immediately.
    if (
      owner.end &&
      owner !== session &&
      archive.includes(owner) &&
      owner.plies.includes(m) &&
      !m.report
    ) {
      m.report = assess(m, pre, post, m.end);
      delete m.pending;
      trackResult(owner);
      write('archive', archive);
    }
    return;
  }
  m.report = assess(m, pre, post, m.end);
  delete m.pending;
  if (m === session.plies.at(-1) && page === 'game' && atTip() && !reviewing) cinema.grade(m);
  save();
  renderInfo();
  markGrade();
  showEval();
}
async function gradeAll(token) {
  for (const m of session.plies) {
    if (stamp !== token) return;
    if (!m.report) await gradeOne(m, token);
  }
}
function makeMove(code) {
  clockStep();
  if (session.end || session.preview) return;
  let m;
  try {
    m = view.move(fromUci(code));
  } catch {
    return;
  }
  selected = null;
  targets = [];
  hint = null;
  const data = entry(m, view);
  session.plies.push(data);
  cursor++;
  [session.end, session.reason] = result(view);
  if (session.end) creditGame();
  save();
  clearTip();
  render(data);
  cinema.move(data);
  sound.play(data.captured ? 'capture' : 'move');
  if (session.end) sound.finish();
  gradeOne(data, stamp);
  maybeReply();
}
function undo() {
  stamp++;
  botBusy = false;
  const a = session.plies;
  if (session.reason !== 'Resignation') {
    if (!a.length) return;
    if (session.mode === 'bot' && a.at(-1).color !== session.color) a.pop();
    a.pop();
  }
  session.end = '';
  session.reason = '';
  if (!session.limit && !a.length) session.elapsed = { w: 0, b: 0 };
  jump(a.length);
  save();
  gradeAll(stamp);
}
function jump(n) {
  clearTip();
  cursor = Math.max(0, Math.min(n, session.plies.length));
  selected = null;
  targets = [];
  hint = null;
  syncView();
  render();
  maybeReply();
}
function setReview(value) {
  if (!value && session.mode === 'import') {
    loadGame(read('current', fresh()));
    return;
  }
  reviewing = value;
  jump(value ? cursor : session.plies.length);
  if (!value) save();
}
function render(last) {
  $('play').hidden = page !== 'game' || !reviewing;
  $('play').classList.toggle('active', page === 'game' && !reviewing);
  $('review').classList.toggle('active', page === 'game' && reviewing);
  const top = flip ? 'w' : 'b';
  player('north', top);
  player('south', opposite(top));
  renderBoard(last);
  modeNotice();
  renderInfo();
  tools();
  showEval();
}
const msClock = (s) =>
  String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
function player(where, c) {
  const bot = session.mode === 'bot' && c !== session.color;
  const face = bot ? 'bot' : c === session.color ? 'cat' : 'bear';
  const active = !reviewing && !session.end && atTip() && view.turn() === c;
  const caps = session.plies
    .slice(0, cursor)
    .filter((p) => p.color === c && p.captured)
    .sort((a, b) => val[a.captured] - val[b.captured]);
  const taken = caps.map((p) => piece(p.captured, opposite(c))).join('');
  const name = esc(session.mode === 'bot' && !bot ? read('playerName', 'You') : session.names[c]);
  $(where).innerHTML =
    `<div class="portrait">${bot ? portrait(botIndex()) : session.mode === 'bot' ? playerAvatar() : avatars[face]}</div><div><div class="identity"><b>${name}</b>${bot ? '<small>' + esc(session.level) + (session.trainer ? ' · Coach' : botShift() > 0 ? ' ↑' : '') + '</small>' : ''}${active ? '<span class="turn"></span>' : ''}</div><div class="caps">${taken}</div></div><div class="timer ${active ? 'on' : ''}" title="${session.limit ? `Time remaining` : `Time spent thinking`}">${icon('clock-3')}<span id="time-${c}">${session.mode === 'import' ? label(c) : timeText(c)}</span></div>`;
}
window.addEventListener('pagehide', () => {
  if (session && playing()) save();
});
function showEval() {
  const report = session.plies[cursor - 1]?.report;
  let score = report?.score ?? session.plies[cursor - 2]?.report?.score ?? 0;
  if (!cursor) score = session.plies[0]?.report?.prior || 0;
  const pct = Math.max(4, Math.min(96, 50 + 46 * Math.tanh(score / 500)));
  $('meter').classList.toggle('flipped', flip);
  $('lightBar').style.height = pct + '%';
  const text =
    Math.abs(score) === 30000
      ? '#'
      : Math.abs(score) > 29000
        ? 'M' + (30000 - Math.abs(score))
        : Math.min(99, Math.abs(score / 100)).toFixed(1);
  $('score').textContent = text;
  const top = score < 0 ? !flip : flip;
  $('score').style.cssText =
    'color:' + (score < 0 ? '#fff' : '#201e2a') + ';' + (top ? 'top:6px;bottom:auto' : 'bottom:6px');
  $('meter').title =
    score === 0 ? 'Even evaluation' : (score > 0 ? 'White' : 'Black') + ' advantage · ' + text;
}
function position(square) {
  const file = square.charCodeAt(0) - 97,
    rank = 8 - Number(square[1]);
  return flip ? [7 - file, 7 - rank] : [file, rank];
}
function renderBoard(moved) {
  const last = session.plies[cursor - 1];
  let html = '';
  const check = view.inCheck();
  for (let i = 0; i < 64; i++) {
    const j = flip ? 63 - i : i,
      s = 'abcdefgh'[j % 8] + (8 - Math.floor(j / 8)),
      p = view.get(s);
    const dark = ((j % 8) + Math.floor(j / 8)) % 2;
    const cls = [
      'cell',
      dark ? 'dark' : '',
      last && (last.from === s || last.to === s) ? 'last' : '',
      check && p?.type === 'k' && view.turn() === p.color ? 'checked' : '',
    ].join(' ');
    const co = prefs.coords
      ? (i % 8 === 0 ? '<i class="rank">' + s[1] + '</i>' : '') +
        (i > 55 ? '<i class="file">' + s[0] + '</i>' : '')
      : '';
    html += `<button class="${cls}" aria-label="${s}${p ? ' ' + label(p.color) + ' ' + names[p.type] : ''}" id="sq-${s}" data-sq="${s}">${co}${p ? piece(p.type, p.color) : ''}</button>`;
  }
  board.innerHTML = html;
  highlight();
  markGrade();
  if (moved) {
    const castle = session.format === 'random' && moved.san.startsWith('O-O');
    const to = castle ? (moved.san.startsWith('O-O-O') ? 'c' : 'g') + moved.from[1] : moved.to;
    animateMove($('sq-' + to).querySelector('.piece'), { ...moved, to });
  }
}
function markGrade() {
  board.querySelectorAll('.badge').forEach((el) => el.remove());
  const m = session.plies[cursor - 1];
  const destination =
    session.format === 'random' && m?.san.startsWith('O-O')
      ? (m.san.startsWith('O-O-O') ? 'c' : 'g') + m.from[1]
      : m?.to;
  if (m?.report && prefs.badges && !(session.format === 'blind' && playing()))
    $('sq-' + destination).insertAdjacentHTML('beforeend', badge(m.report.grade));
}
function highlight() {
  board.querySelectorAll('.cell').forEach((b) => {
    const s = b.dataset.sq,
      can = targets.some((m) => m.to === s);
    b.classList.toggle('selected', s === selected);
    b.classList.toggle('dest', can && prefs.dots && !(session.format === 'blind' && playing()));
    b.classList.toggle(
      'take',
      prefs.dots && can && !!view.get(s) && !(session.format === 'blind' && playing()),
    );
    b.classList.toggle('hint', !!hint && (hint.slice(0, 2) === s || hint.slice(2, 4) === s));
  });
}
function selectSquare(s) {
  selected = s;
  hint = null;
  targets = s ? view.moves({ square: s, verbose: true }) : [];
  highlight();
}
function chooseSquare(s) {
  if (!human()) return;
  const m = targets.find((m) => m.to === s);
  if (m) {
    if (!m.promotion) {
      makeMove(uci(m));
      return;
    }
    openPanel(
      'Promote pawn',
      '<div class="promotion">' +
        ['q', 'r', 'b', 'n']
          .map(
            (k) => `<button data-promote="${k}" aria-label="${names[k]}">${piece(k, m.color)}</button>`,
          )
          .join('') +
        '</div>',
    );
    $('body')
      .querySelectorAll('[data-promote]')
      .forEach(
        (btn) =>
          (btn.onclick = () => {
            closePanel();
            makeMove(m.from + m.to + btn.dataset.promote);
          }),
      );
  } else selectSquare(selected === s || view.get(s)?.color !== view.turn() ? null : s);
}
let drag;
board.onpointerdown = (e) => {
  if (!human() || e.button !== 0) return;
  if (drag) return;
  const s = e.target.closest('[data-sq]')?.dataset.sq;
  if (!s) return;
  drag = { s, x: e.clientX, y: e.clientY, id: e.pointerId, can: view.get(s)?.color === view.turn() };
  board.setPointerCapture(e.pointerId);
};
function under(e) {
  return document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-sq]');
}
board.onpointermove = (e) => {
  if (session.format === 'blind' || !drag?.can || drag.id !== e.pointerId) return;
  if (!drag.el && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) {
    selectSquare(drag.s);
    const sq = $('sq-' + drag.s);
    sq.classList.add('dragging');
    drag.el = sq.querySelector('svg').cloneNode(true);
    drag.el.classList.add('grab');
    document.body.append(drag.el);
  }
  if (drag.el) {
    drag.el.style.left = e.clientX + 'px';
    drag.el.style.top = e.clientY + 'px';
    board.querySelector('.hovered')?.classList.remove('hovered');
    under(e)?.classList.add('hovered');
  }
};
function release() {
  drag?.el?.remove();
  drag = null;
  board.querySelectorAll('.dragging,.hovered').forEach((b) => b.classList.remove('dragging', 'hovered'));
}
board.onpointercancel = release;
board.onlostpointercapture = release;
board.onpointerup = (e) => {
  if (!drag || drag.id !== e.pointerId) return;
  const target = under(e)?.dataset.sq,
    first = drag.s,
    wasDrag = !!drag.el;
  release();
  if (session.format === 'blind' && target && first !== target) {
    selectSquare(first);
    chooseSquare(target);
    return;
  }
  if (target && ((wasDrag && target !== first) || (!wasDrag && target === first))) chooseSquare(target);
  else selectSquare(null);
};
board.onclick = (e) => {
  if (e.detail === 0 && e.target.dataset.sq) chooseSquare(e.target.dataset.sq);
};

// Coach and move navigation
function coach() {
  let m = session.plies[cursor - 1];
  if (playing() && session.mode === 'bot' && m && m.color !== session.color)
    m = session.plies[cursor - 2];
  let title = 'Move coach',
    heading = '',
    text = '';
  if (session.end && atTip() && !reviewing) {
    title = session.reason;
    heading = session.end === '1/2-1/2' ? 'Draw' : (session.end === '1-0' ? 'White' : 'Black') + ' wins';
    text = 'Open Review to explore the game.';
  } else if (!m) {
    heading =
      reviewing || !atTip()
        ? 'Starting position'
        : session.mode === 'bot'
          ? human()
            ? 'Your move'
            : session.names[opposite(session.color)] + ' is thinking'
          : 'White to move';
    text =
      reviewing || !atTip()
        ? 'Select a move to see its rating.'
        : 'Play a move to get instant feedback.';
  } else {
    const r = m.report;
    title = (session.names[m.color] === 'You' ? 'You' : label(m.color)) + ' played ' + m.san;
    if (!r) {
      heading = 'Analyzing…';
      text = 'Checking the best lines.';
    } else {
      heading = badge(r.grade) + grades[r.grade][0];
      if (m.end === 'mate') text = 'Checkmate. No legal escape.';
      else if (m.end === 'draw') text = 'Draw. ' + esc(session.reason) + '.';
      else if (r.grade === 0)
        text = r.mateIn
          ? 'A sacrifice that forces mate in ' + r.mateIn + '.'
          : 'A sound sacrifice that keeps your position strong.';
      else if (r.allowsMate)
        text = 'This allows mate in ' + r.allowsMate + '. Better was <b>' + r.best + '</b>.';
      else if (r.stillWinning && r.grade >= 3)
        text = 'A winning position. The engine prefers <b>' + r.best + '</b>.';
      else if (r.mateIn) text = 'Mate in ' + r.mateIn + ' with best play.';
      else if (r.grade === 1) text = 'The standout move in this position.';
      else if (m.san === r.best)
        text = 'Top engine choice.' + (r.reply ? ' Best reply is <b>' + r.reply + '</b>.' : '');
      else
        text =
          'Best was <b>' +
          r.best +
          '</b>. ' +
          (r.loss > 5000
            ? 'The mating line changed.'
            : r.loss > 30
              ? 'Cost about ' + (r.loss / 100).toFixed(1) + ' pawns.'
              : 'Very close to the top line.');
    }
  }
  $('coachTitle').innerHTML = icon('sparkles') + esc(title);
  $('verdict').innerHTML = heading;
  $('advice').innerHTML = text;
  const kind = trainers.find((t) => t.id === session.trainer)?.kind || 'b';
  document.querySelector('.coach-art').innerHTML = piece(kind, 'w', 'classic', 'classic');
  if (reviewing && m?.report?.grade >= 5) {
    $('advice').insertAdjacentHTML('beforeend', button('retryHere', 'rotate-ccw', 'Retry position'));
    $('retryHere').onclick = () => openDrill(m, session, true);
  }
}
function renderInfo() {
  coach();
  lesson();
  const all = session.plies,
    group = all.filter((p) => p.color === $('side').value);
  $('gradeTable').innerHTML = grades
    .map(([name], i) => {
      const count = group.filter((m) => m.report?.grade === i).length;
      return `<div class="grade ${count ? 'has' : ''}">${badge(i)}${name}<b>${count}</b></div>`;
    })
    .join('');
  $('nMoves').textContent = all.length;
  const record = $('record');
  const old = record.scrollTop;
  let html = '';
  for (let i = 0; i < all.length; i++) {
    const m = all[i],
      n = m.before.split(' ')[5];
    if (i === 0 || m.color === 'w')
      html +=
        '<div class="notation"><small>' + n + '.</small>' + (m.color === 'b' ? '<span>…</span>' : '');
    html += `<button data-jump="${i + 1}" aria-label="${m.san} ${m.report ? grades[m.report.grade][0] : 'Analyzing'}" class="${cursor === i + 1 ? 'active' : ''}">${m.san} ${m.report ? badge(m.report.grade) : '…'}</button>`;
    if (m.color === 'b' || i === all.length - 1) html += '</div>';
  }
  record.innerHTML = html || '<div class="idle">' + icon('book-open') + 'No moves yet</div>';
  const focus = record.querySelector('.active');
  record.scrollTop = old;
  if (focus && record.dataset.pos != cursor) {
    const a = focus.getBoundingClientRect(),
      b = record.getBoundingClientRect();
    if (a.bottom > b.bottom || a.top < b.top) record.scrollTop += a.top - b.top - b.height / 2 + 16;
  }
  record.dataset.pos = cursor;
  $('back').disabled = $('first').disabled = cursor === 0;
  $('next').disabled = $('last').disabled = atTip();
  $('export').disabled = !all.length;
  $('graph').hidden = !reviewing;
  if (reviewing) {
    const checked = all.filter((p) => p.report);
    const y = (x) => 26 - 23 * Math.tanh(x / 360);
    const xs = (i) => ((i + 1) / Math.max(1, all.length)) * 300;
    $('graph').innerHTML =
      `<div class="summary"><span>Evaluation</span><small>${checked.length} / ${all.length} rated</small></div>
 <svg viewBox="0 0 300 52" preserveAspectRatio="none"><path stroke="#ffffff42" stroke-dasharray="3 3" d="M0 26H300"/><polyline points="0,26 ${all.map((m, i) => (m.report ? xs(i) + ',' + y(m.report.score) : '')).join(' ')}" stroke="var(--accent)" stroke-width="2" fill="none"/><path stroke="#fff" stroke-width="1" d="M${xs(cursor - 1)} 0v52"/></svg>`;
  }
}
$('graph').onclick = (e) => {
  const r = $('graph').getBoundingClientRect();
  jump(Math.round((session.plies.length * (e.clientX - r.left)) / r.width));
};
$('record').onclick = (e) => {
  const b = e.target.closest('[data-jump]');
  if (b) jump(+b.dataset.jump);
};
$('side').onchange = renderInfo;
$('first').onclick = () => jump(0);
$('back').onclick = () => jump(cursor - 1);
$('last').onclick = () => jump(session.plies.length);
$('next').onclick = () => jump(cursor + 1);
document.addEventListener('keydown', (e) => {
  if (page !== 'game' || modal.open || e.target.matches('input,select,textarea')) return;
  if (e.key === 'ArrowLeft') jump(cursor - 1);
  if (e.key === 'ArrowRight') jump(cursor + 1);
  if (e.key === 'Escape') selectSquare(null);
});
function tools() {
  const box = $('tools');
  const replay = reviewing || !atTip();
  if (replay) {
    box.innerHTML =
      button(
        'return',
        'play',
        session.mode === 'import' ? 'Back to play' : session.end ? 'Game result' : 'Resume game',
        'Return to game',
        'primary',
      ) +
      button('flip', 'repeat-2', 'Flip') +
      button('stepBack', 'chevron-left', '', 'Step back', 'mobileStep') +
      button('stepNext', 'chevron-right', '', 'Step forward', 'mobileStep');
    $('stepBack').disabled = !cursor;
    $('stepNext').disabled = atTip();
    $('stepBack').onclick = () => jump(cursor - 1);
    $('stepNext').onclick = () => jump(cursor + 1);
  } else if (session.end)
    box.innerHTML =
      button('report', 'chart-no-axes-combined', 'Review game', 'Review game', 'primary') +
      button('restart', 'refresh-cw', rematchLabel(session));
  else
    box.innerHTML =
      button('hint', 'lightbulb', 'Hint') +
      button('undo', 'undo-2', 'Undo') +
      button('flip', 'repeat-2', 'Flip') +
      button('resign', 'flag', '', 'Resign');
  if ($('hint')) {
    $('hint').disabled = !human() || ['blind', 'survival'].includes(session.format);
    $('undo').disabled =
      session.format === 'survival' ||
      !session.plies.some((m) => session.mode !== 'bot' || m.color === session.color);
    $('hint').onclick = async () => {
      const token = stamp,
        fen = view.fen();
      const lines = await analyse(fen);
      if (token !== stamp || !human() || view.fen() !== fen) return;
      selectSquare(null);
      hint = lines[0].move;
      highlight();
      if (session.trainer) describeTip(fen, hint);
      else toast('Try ' + notation(fen, hint));
    };
    $('undo').onclick = undo;
    $('resign').onclick = () => {
      const loser = session.mode === 'bot' ? session.color : view.turn();
      openPanel(
        'Resign game?',
        '<p>' +
          label(opposite(loser)) +
          ' will win. You can still review all moves.</p><button id="yes" class="primary wide">Resign game</button>',
      );
      $('yes').onclick = () => {
        closePanel();
        session.end = loser === 'w' ? '0-1' : '1-0';
        session.reason = 'Resignation';
        sound.finish();
        creditGame();
        save();
        render();
      };
    };
  }
  if ($('flip'))
    $('flip').onclick = () => {
      flip = !flip;
      render();
    };
  if ($('return')) $('return').onclick = () => setReview(false);
  if ($('report')) $('report').onclick = () => setReview(true);
  if ($('restart')) $('restart').onclick = rematch;
}
$('play').onclick = () => {
  setReview(false);
  go('game');
};
const studyDemo = () =>
  importGame(
    '[White "Paul Morphy"]\n[Black "Duke & Count"]\n\n1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0',
    true,
  );
$('review').onclick = () => {
  if (session.plies.length) {
    setReview(true);
    go('game');
    return;
  }
  openPanel(
    'Game review',
    `<p>Play a move, import a PGN, or study the 1858 Opera Game. Select a move to see the position and the engine’s suggestion.</p>
 <button class="primary wide" id="demo">${icon('book-open')} Study the Opera Game</button>
 <button class="soft wide" id="takePgn">${icon('upload')} Import PGN</button>`,
  );
  $('demo').onclick = studyDemo;
  $('takePgn').onclick = importDialog;
};
$('help').onclick = () => {
  openPanel(
    'Move ratings',
    '<p>' +
      (failed
        ? 'This browser has disabled the engine. Ratings use a simplified material estimate.'
        : 'Tempo compares moves with Stockfish 19 Lite at up to depth 10. Ratings measure changes in the evaluation. Differences matter less in very one-sided positions. Deeper analysis may disagree.') +
      '</p>' +
      grades
        .map(
          ([name, k, c, desc], i) =>
            `<div class="definition">${badge(i)}<p><strong>${name}</strong> ${desc}</p></div>`,
        )
        .join('') +
      '<p>The evaluation bar shows which side is ahead. M means a forced mate. Timed games count down. Other games show time used.</p>',
  );
};
function credits() {
  openPanel(
    'About Tempo',
    `<p>Free local chess and analysis. Tempo uses its own rating rules. Computer levels vary move choice, without a fixed Elo.</p><p>Stockfish.js 19 Lite by Nathan Rugg and contributors, based on Stockfish. Distributed under GPLv3.</p>
 <p><a href="https://github.com/nmrugg/stockfish.js/tree/v19.0.2" target="_blank" rel="noopener">Stockfish.js source v19.0.2</a> · <a href="https://tests.stockfishchess.org/nns?network_name=nn-61e7af4bb97d" target="_blank" rel="noopener">Network</a></p>
 <p>Move legality by chess.js 1.4 and chessops 0.15 for Chess960. Icons by Lucide. Outfit and Manrope typefaces. Animated models use Three.js. Full licenses are included with this file.</p><button id="licenses" class="soft wide">Read licenses</button>`,
  );
  $('licenses').onclick = () => openPanel('Licenses', '<pre>' + esc(THIRD_PARTY) + '</pre>');
}
function library() {
  openPanel(
    'Game history',
    `<p>Your last 25 games on this device. Select a game to review it.</p><button class="soft wide" id="uploadPgn">${icon('upload')} Import PGN</button><button class="soft wide" id="demo">${icon('book-open')} Study the Opera Game</button><div id="savedRows"></div>`,
  );
  $('uploadPgn').onclick = importDialog;
  $('demo').onclick = studyDemo;
  $('savedRows').innerHTML = archive.length
    ? archive
        .map(
          (g, i) =>
            `<div class="saved"><button data-load="${i}"><b>${esc(g.names.w)} vs ${esc(g.names.b)}</b><small>${new Date(g.date).toLocaleDateString()} · ${formatName(g)} · ${g.plies.length} moves · ${g.end || 'In progress'}</small></button><button data-drop="${i}" aria-label="Delete game">${icon('trash-2')}</button></div>`,
        )
        .join('')
    : '<p>Your first game will appear here after you move.</p>';
  $('savedRows').onclick = (e) => {
    const item = e.target.closest('button');
    if (!item) return;
    if (item.dataset.load !== undefined) {
      const g = archive[+item.dataset.load];
      closePanel();
      loadGame(g, true);
      go('game');
      return;
    }
    const i = +item.dataset.drop;
    openPanel(
      'Delete this game?',
      '<p>This removes its saved history from this device.</p><button class="primary wide" id="delete">Delete game</button>',
    );
    $('delete').onclick = () => {
      const [a] = archive.splice(i, 1);
      write('archive', archive);
      if (read('current', null)?.id === a.id) write('current', null);
      if (session.id === a.id) loadGame(fresh());
      library();
    };
  };
}
$('library').onclick = library;
function importGame(text, demo = false) {
  try {
    if (text.length > 200000) throw Error();
    const variant = /\[Variant\s+"(?:Chess960|FischerRandom)"\]/i.test(text);
    const g = variant ? variantImport(text) : new Chess();
    if (!variant) g.loadPgn(text.trim());
    const hist = g.history({ verbose: true });
    if (!hist.length || hist.length > 600) throw Error();
    const h = g.getHeaders(),
      s = fresh('import');
    s.start = hist[0].before;
    if (variant) s.format = 'random';
    s.demo = demo;
    const game = new Chess(s.start);
    s.names = {
      w: h.White && h.White !== '?' ? h.White.slice(0, 36) : 'White',
      b: h.Black && h.Black !== '?' ? h.Black.slice(0, 36) : 'Black',
    };
    for (const m of hist) {
      if (m.san === '--' || game.isGameOver()) throw Error();
      const normal = game.move(fromUci(uci(m)));
      s.plies.push(entry(normal, game));
    }
    [s.end, s.reason] = result(game);
    if (!s.end && ['1-0', '0-1', '1/2-1/2'].includes(h.Result)) {
      s.end = h.Result;
      s.reason = 'PGN result';
    }
    closePanel();
    loadGame(s, true, 1);
    go('game');
    if (!demo) save();
  } catch {
    if ($('pgnError'))
      $('pgnError').textContent = 'Use a single legal game with 1–600 half-moves, in PGN notation.';
    else toast('This game could not be loaded.');
  }
}
function importDialog() {
  openPanel(
    'Import game',
    `<p>Paste a single game or choose a .pgn file to review it move by move.</p>
 <textarea id="pgn" aria-label="PGN moves" placeholder="1. e4 e5 2. Nf3 Nc6 3. Bb5 a6" maxlength="200000"></textarea><input id="pgnFile" type="file" accept=".pgn,.txt"><p id="pgnError" role="alert"></p><button id="readGame" class="primary wide">Analyze game</button>`,
  );
  $('pgnFile').onchange = async (e) => {
    const f = e.target.files[0];
    if (f && f.size < 200000) $('pgn').value = await f.text();
    else $('pgnError').textContent = 'Choose one PGN under 200 KB.';
  };
  $('readGame').onclick = () => importGame($('pgn').value);
}
$('import').onclick = importDialog;
$('export').onclick = () => {
  const g = new Chess(session.start);
  for (const m of session.plies) g.move(fromUci(m.code));
  for (const [key, value] of Object.entries({
    Event: 'Tempo',
    White: session.names.w,
    Black: session.names.b,
    Result: session.end || '*',
    Date: new Date(session.date).toISOString().slice(0, 10).replaceAll('-', '.'),
  }))
    g.setHeader(key, value.replace(/["\\\n\r]/g, ''));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([g.pgn()], { type: 'application/x-chess-pgn' }));
  a.download = 'Tempo-game.pgn';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
