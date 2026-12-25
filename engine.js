// UCI adapter. Both Stockfish files are packaged in engine-data.js to support local files.
const has960Rights = (fen) => !!fen && /[a-h]/i.test(fen.split(' ')[2] || '');
function Chess(fen) {
  return has960Rights(fen) ? new Variant.Board960(fen) : new chessRules.Chess(fen);
}
const val = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 30 };
const opposite = (c) => (c === 'w' ? 'b' : 'w');
const sideName = (c) => (c === 'w' ? 'White' : 'Black');
const uci = (m) => m.from + m.to + (m.promotion || '');
const fromUci = (m) => ({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] || 'q' });
const blobLink = (b64, type) =>
  URL.createObjectURL(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type }));
let worker,
  active,
  loaded = false,
  failed = false;
const jobs = [],
  cache = new Map();
function startEngine() {
  try {
    const wasm = blobLink(SF_WASM, 'application/wasm');
    const script = blobLink(SF_JS, 'text/javascript');
    worker = new Worker(script + '#' + encodeURIComponent(wasm));
    worker.onmessage = ({ data: line }) => {
      if (line === 'uciok') {
        worker.postMessage('setoption name Hash value 16');
        worker.postMessage('isready');
      }
      if (line === 'readyok') {
        loaded = true;
        pump();
        return;
      }
      if (!active || typeof line !== 'string') return;
      const score = line.match(/score (cp|mate) (-?\d+)/);
      const pv = line.match(/ pv ([a-h][1-8][a-h][1-8][qrbn]?)(?: |$)/);
      if (pv && score && !/bound/.test(line)) {
        const n = Number(score[2]);
        const index = Number(line.match(/multipv (\d+)/)?.[1] || 1) - 1;
        active.lines[index] = {
          move: pv[1],
          value: score[1] === 'cp' ? n : Math.sign(n) * (30000 - Math.abs(n)),
          mate: score[1] === 'mate' ? n : null,
        };
      }
      if (line.startsWith('bestmove')) {
        const j = active;
        active = null;
        const moves = j.lines.filter(Boolean);
        j.resolve(moves.length ? moves : simpleEval(j.fen));
        pump();
      }
    };
    worker.onerror = disableEngine;
    worker.postMessage('uci');
    setTimeout(() => {
      if (!loaded) disableEngine();
    }, 15000);
  } catch {
    disableEngine();
  }
}
function disableEngine() {
  failed = true;
  worker?.terminate();
  if (active) {
    active.resolve(simpleEval(active.fen));
    active = null;
  }
  pump();
}
function pump() {
  if (active || !jobs.length) return;
  if (failed) {
    for (const j of jobs.splice(0)) j.resolve(simpleEval(j.fen));
    return;
  }
  if (!loaded) return;
  active = jobs.shift();
  const job = active;
  worker.postMessage('setoption name MultiPV value ' + (job.depth === 10 ? 3 : 1));
  worker.postMessage('setoption name UCI_Chess960 value ' + has960Rights(job.fen));
  worker.postMessage('position fen ' + job.fen);
  worker.postMessage(
    'go depth ' +
      job.depth +
      ' nodes ' +
      (job.depth === 10 ? 48000 : job.depth === 13 ? 145000 : job.depth === 14 ? 220000 : 320000),
  );
  setTimeout(() => {
    if (active === job) disableEngine();
  }, 25000);
}
function analyse(fen, depth = 10) {
  const key = depth + '|' + fen;
  if (!cache.has(key)) {
    cache.set(
      key,
      new Promise((resolve) => {
        jobs.push({ fen, depth, resolve, lines: [] });
        pump();
      }),
    );
    if (cache.size > 320) cache.delete(cache.keys().next().value);
  }
  return cache.get(key);
}
// Material and reply safety fallback if a browser disallows WebAssembly.
function simpleEval(fen) {
  const g = new Chess(fen),
    side = g.turn();
  const moves = g.moves({ verbose: true });
  return moves
    .map((m) => {
      const h = new Chess(m.after);
      let value = h
        .board()
        .flat()
        .reduce((n, p) => n + (!p ? 0 : val[p.type] * 100 * (p.color === side ? 1 : -1)), 0);
      const replies = h.moves({ verbose: true });
      value -= Math.max(
        0,
        ...replies.map((r) => (r.san.endsWith('#') ? 30000 : val[r.captured] * 90 || 0)),
      );
      if ('cdef'.includes(m.to[0]) && '3456'.includes(m.to[1])) value += 14;
      if (m.san.endsWith('#')) value = 29999;
      if (h.isDraw()) value = 0;
      return { move: uci(m), value, mate: m.san.endsWith('#') ? 1 : null };
    })
    .sort((a, b) => b.value - a.value);
}
function notation(fen, code) {
  try {
    return new Chess(fen).move(fromUci(code)).san;
  } catch {
    return '—';
  }
}
function sacrifice(m) {
  if (!'nbrq'.includes(m.piece)) return false;
  const cost = val[m.piece] - (val[m.captured] || 0);
  if (cost < 2) return false;
  return new Chess(m.after).moves({ verbose: true }).some((r) => {
    if (r.to !== m.to || !r.captured) return false;
    const back = new Chess(r.after).moves({ verbose: true }).some((b) => b.to === r.to && b.captured);
    return cost - (back ? val[r.promotion || r.piece] : 0) >= 2;
  });
}
const grades = [
  [
    'Brilliant',
    '!!',
    '#30c8bc',
    'A top engine choice that offers a significant material sacrifice while keeping a sound position.',
  ],
  ['Great', '!', '#699efb', 'A standout choice with a clear gap to the next move.'],
  ['Best', 'star', '#94d475', 'The engine’s first choice or a checkmating move.'],
  ['Excellent', 'check-check', '#6bc596', 'Very close to the strongest move.'],
  ['Good', 'check', '#a8b7e0', 'A small loss compared with the best line.'],
  ['Inaccuracy', '?!', '#f5c65b', 'Gives away a noticeable part of the advantage.'],
  ['Mistake', '?', '#f09655', 'A substantial drop in the evaluation.'],
  ['Blunder', '??', '#ef646c', 'A major swing or allowing an avoidable forced mate.'],
];
// Tempo's own labels. Engine values are always relative to the side to move.

// Compress large evaluations. A move from +9 to +5 still leaves a win.
function impact(cp) {
  const n = Math.abs(cp);
  if (n > 29000) return Math.sign(cp) * 530;
  return n <= 160 ? cp : Math.sign(cp) * (160 + 245 * Math.tanh((n - 160) / 245));
}
function assess(m, before, after, end) {
  const played = uci(m);
  const actual = end === 'mate' ? 30000 : end === 'draw' ? 0 : -after[0].value;
  const matched = before.find((a) => a.move === played);
  // Prefer same-search comparisons unless a new forced mate or a terminal position is known.
  const score = end || Math.abs(actual) > 29000 ? actual : (matched?.value ?? actual);
  const lines = before.filter((a) => a.move !== played);
  if (matched || Math.abs(score) > 29000 || end) lines.push({ move: played, value: score });
  lines.sort((a, b) => b.value - a.value || (a.move === before[0].move ? -1 : 1));
  const top = lines[0],
    same = top.move === played;
  const allowsMate = score < -29000 && top.value >= -29000 ? 30000 + score : 0;
  const mateIn = score > 29000 && !end ? 30000 - score + (actual > 29000 ? 1 : 0) : 0;
  const loss = Math.max(0, top.value - score),
    drop = impact(top.value) - impact(score);
  let grade = allowsMate ? 7 : drop <= 30 ? 3 : drop <= 75 ? 4 : drop <= 150 ? 5 : drop <= 300 ? 6 : 7;
  if (end === 'mate') grade = 2;
  else if (same) {
    grade = 2;
    if (lines[1] && impact(top.value) - impact(lines[1].value) >= 100 && top.value >= -200) grade = 1;
    if (!failed && !end && top.value >= -25 && actual >= -65 && sacrifice(m)) grade = 0;
  }
  const sign = m.color === 'w' ? 1 : -1;
  return {
    grade,
    loss,
    allowsMate,
    mateIn,
    stillWinning: score >= 300,
    best: notation(m.before, top.move),
    score: actual * sign,
    prior: top.value * sign,
    reply: after[0]?.move ? notation(m.after, after[0].move) : null,
  };
}
