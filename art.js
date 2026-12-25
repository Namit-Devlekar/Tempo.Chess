// Original portraits and knight logotype for Tempo.
const logo =
  '<svg viewBox="0 0 44 44"><path fill="currentColor" d="M4 34 15 21l-4 1-5-3 9-10 2-7 6 4C35 6 40 19 38 34H23c6-7 7-13 4-19 0 6-5 11-15 19Zm0 3h35v5H4z"/><path fill="var(--bg)" d="m15 14 5-3-1 4-4 1z"/></svg>';
const avatars = {
  bot: '<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#b8abf6"/><g stroke="#29213c" stroke-width="2.2"><path d="M30 17v-7" /><circle cx="30" cy="10" r="3.4" fill="#ffb55a"/><rect x="6" y="27" width="48" height="12" rx="5" fill="#9b8ce5"/><path d="M14 60Q15 45 30 45T46 60" fill="#ded6ff"/><rect x="10" y="17" width="40" height="31" rx="12" fill="#f5f3ff"/><rect x="15" y="24" width="30" height="17" rx="8" fill="#2b2746"/></g><path d="M22 30v5m16-5v5" stroke="#92f4ff" stroke-width="3.6" stroke-linecap="round"/><path d="M27 34q3 3 6 0" fill="none" stroke="#fff" stroke-width="1.3" /></svg>',
  cat: '<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#f7c781"/><path fill="#e98748" d="M4 60q4-14 12-18L9 21l22 1 19-2-4 25q7 2 10 15Z"/><path d="M9 33 10 9q2-3 13 8 7-2 14 0Q50 6 51 9v23Q55 50 30 52T9 33" stroke="#502d2a" stroke-width="2" fill="#ff9b4c"/><path d="M13 22v-9l7 7m20 0 8-7v9" fill="#aa4e36"/><path d="M14 37Q20 31 30 36 39 31 46 37 49 49 30 51T14 37" fill="#ffe5bb"/><path d="M21 29v4m18-4v4M30 39v2m-5-1q2 4 5 1 3 3 5-1" fill="none" stroke="#36222b" stroke-width="2.6" stroke-linecap="round"/><path d="M26 36h8l-4 4z" fill="#463036"/><path d="M27 17l3 8 3-8" fill="#c65e30"/></svg>',
  bear: '<svg viewBox="0 0 60 60"><rect width="60" height="60" fill="#9dcfc5"/><g fill="#885b50" stroke="#38272b" stroke-width="2.3"><circle cx="13" cy="17" r="8"/><circle cx="47" cy="17" r="8"/><rect x="9" y="14" width="42" height="39" rx="17"/></g><ellipse cx="30" cy="39" rx="12" ry="9" fill="#e1b793"/><path stroke="#302129" stroke-width="4" stroke-linecap="round" d="M20 29v2m20-2v2m-12 5h4"/></svg>',
};

function piece(type, color, pawn = prefs.pawn, design = prefs.set) {
  const white = color === 'w',
    face =
      design === 'ebony'
        ? white
          ? '#ffe6b2'
          : '#48271b'
        : design === 'frost'
          ? white
            ? '#e5ffff'
            : '#183553'
          : white
            ? '#fffcf2'
            : '#282535',
    rim = white ? '#282337' : '#13111d',
    mark = white ? '#322e40' : '#ece5ff',
    shade =
      design === 'ebony'
        ? white
          ? '#cf9762'
          : '#8f5632'
        : design === 'frost'
          ? white
            ? '#8ad8ee'
            : '#4382a7'
          : white
            ? '#c3bbcf'
            : '#514960';
  const fill = (d) => `<path d="${d}"/>`;
  const line = (d, sw = 2.4, stroke = mark) =>
    `<path d="${d}" stroke="${stroke}" stroke-width="${sw}" fill="none"/>`;
  const tint = (d) => `<path d="${d}" fill="${shade}" stroke="none"/>`;
  const dot = (x, y, r = 3.6) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
  const base =
    fill('M13 54Q11 54 12 51L16 45Q32 42 48 45L52 51Q53 54 51 54Z') + tint('M15 52l2-3q15 2 30 0l2 3Z');
  let form = '';
  if (type === 'p')
    form =
      fill(
        'M18 47C25 40 26 34 26 30Q20 26 22 19C25 9 39 9 42 19Q44 26 38 30C38 35 40 41 46 47L49 52Q50 55 47 55H17Q14 55 15 52Z',
      ) +
      tint('M35 14Q47 20 35 29Q39 22 35 14M35 33L37 39 41 45H30Q36 41 35 33M18 53H46L44 50H20Z') +
      line('M26 30Q32 32 38 30M20 47Q32 45 44 47', 2);
  if (type === 'r')
    form =
      fill('M13 10h9v8h6v-8h8v8h6v-8h9v15l-6 5 1 15H18l1-15-6-5Z') +
      tint('M37 30h6v13h-7zM15 24h34l-5 4H20Z') +
      line('M15 25h34M20 30h24', 2) +
      base;
  if (type === 'n')
    form =
      fill('M17 46Q18 40 29 34L33 27 22 32l-5 6-9-5 4-9L23 13l1-8 8 6c16 1 24 18 18 36Z') +
      tint('M34 14Q50 16 49 42H38Q46 28 34 14') +
      line('M28 34Q34 30 34 23M22 21l4-2m-12 11 1-1M35 15Q47 21 46 35', 2.3) +
      base;
  if (type === 'b')
    form =
      dot(32, 9, 4) +
      fill('M19 44Q27 39 25 34C13 26 25 16 32 11 41 17 50 28 39 34Q37 39 45 44Z') +
      tint('M37 19Q40 28 33 33L38 32Q45 26 37 19M36 38l4 5-11-1Z') +
      line('M25 19l8 9M25 35h14M25 39h14') +
      base;
  if (type === 'q')
    form =
      fill('M18 45 9 19l13 10-2-16 12 15 12-15-2 16 13-10-9 26Z') +
      tint('M25 31l-2-9 6 8ZM37 31l5-9-2 10ZM37 34l12-7-6 14-8-1Z') +
      line('M17 36Q32 31 47 36M18 41Q32 36 46 41', 2) +
      base +
      dot(9, 18, 3.2) +
      dot(20, 12, 3.2) +
      dot(44, 12, 3.2) +
      dot(55, 18, 3.2);
  if (type === 'k')
    form =
      line('M32 5V19M26 10h12', 4.2, rim) +
      fill('M20 45C19 37 9 32 12 23Q15 14 28 23L32 17 36 23Q49 14 52 23C55 32 45 37 44 45Z') +
      tint('M38 25Q47 18 49 25T42 37L36 35Q45 27 38 25') +
      line('M28 23l4 10 4-10M19 37Q32 32 45 37M20 41Q32 37 44 41', 2) +
      base;
  if (type === 'p' && pawn === 'spire')
    form =
      fill('M17 46L27 32 20 24 32 8 44 24 37 32 47 46Z') +
      tint('M32 12L41 23 33 30ZM33 34L42 44H33Z') +
      line('M26 32H38') +
      base;
  if (type === 'p' && pawn === 'royal')
    form =
      fill('M18 46Q27 39 26 30L20 28 17 16 26 22 32 11 38 22 47 16 44 28 38 30Q37 39 46 46Z') +
      line('M22 28H42 M26 33H38') +
      tint('M35 34L40 43H34Z') +
      base;
  if (type === 'p' && pawn === 'orb')
    form =
      fill('M19 45L25 34H39L45 45Z') +
      dot(32, 23, 13) +
      tint('M36 13Q49 26 31 34Q39 26 36 13') +
      line('M22 36H42', 3) +
      base;
  if (design === 'ink') form = form.replaceAll('fill="' + shade + '"', 'fill="none"');
  return `<svg viewBox="0 0 64 64" class="piece" aria-hidden="true"><g transform="translate(0 1)" stroke="${rim}" stroke-width="${design === 'ink' ? 3.5 : 2.5}" stroke-linejoin="round" fill="${face}" stroke-linecap="round">${form}</g></svg>`;
}
