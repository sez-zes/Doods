/* Three small, animated animal companions for Compananas. */
(() => {
const ink = '#1d1633', oval = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const mouth = (x, y) => `<g transform="translate(${x} ${y})">` +
  `<g data-mouth="rest"><path d="M-18 -1Q0 13 18 -1" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round"/></g>` +
  `<g data-mouth="mm" display="none">${oval(0, 1, 10, 6, ink)}</g>` +
  `<g data-mouth="ee" display="none">${oval(0, 1, 17, 12, ink)}<path d="M-12 -8H12V0H-12Z" fill="white"/></g>` +
  `<g data-mouth="eh" display="none">${oval(0, 1, 14, 14, ink)}</g>` +
  `<g data-mouth="ah" display="none">${oval(0, 2, 17, 20, ink)}${oval(0, 14, 10, 6, '#ff7b8a')}</g>` +
  `<g data-mouth="oh" display="none">${oval(0, 1, 10, 16, ink)}</g></g>`;
const eyes = () => `<g data-eye="open">${oval(155, 194, 14, 19, ink)}${oval(245, 194, 14, 19, ink)}${oval(151, 188, 4, 5, '#fff')}${oval(241, 188, 4, 5, '#fff')}</g>` +
  `<g data-eye="shut" display="none"><path d="M137 196q18 16 36 0m54 0q18 16 36 0" fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round"/></g>`;
const base = (name, what, colours, draw, motion = 'bounce') => ({
  name, what, act: 'Bounces and reacts to its caller', pitch: 160, colours,
  draw: () => `<g data-m="body">${draw()}</g>`,
  move: (s) => ({ body: Doods.motions[motion](s) }),
});
Doods.cast.mosquito = base('Skeeter', 'Mosquito', [['#77c9a0', '#4a9877', '#f6d877']], () =>
  `<path d="M173 202Q111 125 77 160Q111 202 174 220M227 202Q289 125 323 160Q289 202 226 220" fill="#c9f3e1" stroke="${ink}" stroke-width="8"/>` +
  `<path d="M184 153Q168 105 142 100M216 153Q232 105 258 100" fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>` +
  oval(200, 238, 80, 108, 'var(--a)', `stroke="${ink}" stroke-width="8"`) +
  `<path d="M191 316L173 376M209 316L227 376M158 266L112 300M242 266L288 300" fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round"/>` +
  oval(200, 241, 65, 74, 'var(--c)') + eyes() + mouth(200, 263));
Doods.cast.pig = base('Oink', 'Pig', [['#f5a7aa', '#e9818c', '#ffd7ad']], () =>
  `<path d="M141 163Q112 94 92 130L112 199M259 163Q288 94 308 130L288 199" fill="var(--b)" stroke="${ink}" stroke-width="8" stroke-linejoin="round"/>` +
  oval(200, 238, 129, 111, 'var(--a)', `stroke="${ink}" stroke-width="8"`) +
  `<g data-eye="open">${oval(154, 195, 13, 17, ink)}${oval(246, 195, 13, 17, ink)}${oval(150, 190, 4, 5, '#fff')}${oval(242, 190, 4, 5, '#fff')}</g>` +
  `<g data-eye="shut" display="none"><path d="M137 196q17 14 34 0m58 0q17 14 34 0" fill="none" stroke="${ink}" stroke-width="8" stroke-linecap="round"/></g>` +
  oval(200, 267, 62, 42, 'var(--c)', `stroke="${ink}" stroke-width="7"`) + oval(180, 267, 8, 12, ink) + oval(220, 267, 8, 12, ink) + mouth(200, 290), 'squash');
})();
