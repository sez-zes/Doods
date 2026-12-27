/* The settings window. Uses act(), el() and $() from control.js. Changes apply and save straight away. */
const themeColour = el('input', { type: 'color' });
const themeSwatches = Object.entries(Theme.colours).map(([name, colour]) => {
  const b = el('button', { type: 'button', className: 'swatch', ariaLabel: name, title: name });
  b.style.background = colour; b.dataset.colour = colour;
  b.onclick = () => setTheme({ colour });
  return b;
});
$('theme-colours').replaceChildren(...themeSwatches, el('label', { className: 'any' }, themeColour, 'Any colour'));

/** Tick what is in use now. */
function drawSettings() {
  const { mode, colour } = document.documentElement.dataset;
  document.querySelector(`input[name=mode][value="${mode}"]`).checked = true;
  for (const b of themeSwatches) b.setAttribute('aria-pressed', b.dataset.colour === colour);
  themeColour.value = colour;
}
function setTheme(theme) { Theme.apply(theme); drawSettings(); act('theme', theme); }

document.querySelectorAll('input[name=mode]').forEach((r) => (r.onchange = () => setTheme({ mode: r.value })));
themeColour.oninput = () => Theme.apply({ colour: themeColour.value });
themeColour.onchange = () => setTheme({ colour: themeColour.value });
$('settings-open').onclick = () => { drawSettings(); $('settings').showModal(); };
$('settings-close').onclick = () => $('settings').close();
