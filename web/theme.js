/* Light or dark, and one theme colour that the rest of the control page's colours are mixed from.
   Loaded before the page draws. The server fills in data-mode and data-colour, so nothing flashes. */
const Theme = {
  colours: { Yellow: '#ffc83d', Orange: '#ff9d5c', Pink: '#ff93c0', Purple: '#ab92ff', Blue: '#6cb6ff', Teal: '#4fd0b6', Green: '#9bd662', Grey: '#c3c6d1' },
  system: matchMedia('(prefers-color-scheme: dark)'),
  apply({ mode, colour } = {}) {
    const page = document.documentElement, set = page.dataset;
    if (mode) set.mode = mode;
    if (colour) set.colour = colour;
    const dark = set.mode === 'dark' || (set.mode === 'system' && Theme.system.matches);
    page.classList.toggle('dark', dark);
    page.style.setProperty('--pick', set.colour);
    // Dark or white text on the theme colour, whichever is easier to read.
    const [r, g, b] = [1, 3, 5].map((i) => (parseInt(set.colour.slice(i, i + 2), 16) / 255) ** 2.2);
    page.style.setProperty('--on-pick', 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? '#1d1633' : '#ffffff');
  },
};
Theme.system.addEventListener('change', () => Theme.apply());
Theme.apply();
