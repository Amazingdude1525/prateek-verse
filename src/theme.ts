const themeButton = document.querySelector<HTMLButtonElement>('.theme-switch')!;
function updateThemeLabel() {
  const dark = document.documentElement.dataset.theme === 'dark';
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode';
  themeButton.querySelector('i')!.className = dark ? 'ph ph-sun' : 'ph ph-moon';
  themeButton.setAttribute('aria-label', label);
  themeButton.title = label;
}
updateThemeLabel();
themeButton.addEventListener('click', () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem('portfolio-theme', theme); } catch { /* Storage is optional. */ }
  updateThemeLabel();
});
