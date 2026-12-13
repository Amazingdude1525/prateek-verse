type MotionWindow = Window & {
  ScrollSmoother?: { get(): { scrollTo(target: Element, smooth: boolean, position: string): void } | undefined };
  ScrollTrigger?: { refresh(): void };
};

const motion = window as MotionWindow;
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

const menu = document.querySelector<HTMLElement>('.tw-offcanvas-2-area')!;
const menuButton = document.querySelector<HTMLButtonElement>('.tw-offcanvas-open-btn')!;
const closeButton = menu.querySelector<HTMLButtonElement>('.tw-offcanvas-2-close-btn')!;
function syncMenu() {
  const open = menu.classList.contains('opened');
  menu.inert = !open;
  menuButton.setAttribute('aria-expanded', String(open));
  if (open) menu.querySelector<HTMLElement>('a')?.focus({preventScroll:true});
}
new MutationObserver(syncMenu).observe(menu, {attributes:true, attributeFilter:['class']});
syncMenu();
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('opened')) {
    closeButton.click();
    menuButton.focus();
  }
});

function visitSection(hash: string, smooth: boolean) {
  const target = document.getElementById(hash.slice(1));
  if (!target) return;
  const smoother = motion.ScrollSmoother?.get();
  if (smoother) smoother.scrollTo(target, smooth, 'top 70px');
  else target.scrollIntoView({behavior:smooth ? 'smooth' : 'instant'});
}
document.addEventListener('click', event => {
  if (!(event.target instanceof Element)) return;
  const anchor = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
  if (!anchor?.hash || !document.getElementById(anchor.hash.slice(1))) return;
  event.preventDefault();
  if (menu.classList.contains('opened')) closeButton.click();
  if (location.hash !== anchor.hash) history.pushState(null, '', anchor.hash);
  visitSection(anchor.hash, !matchMedia('(prefers-reduced-motion: reduce)').matches);
});
window.addEventListener('popstate', () => visitSection(location.hash || '#hero', false));
window.addEventListener('load', () => { if (location.hash) visitSection(location.hash, false); });

document.querySelectorAll('.role-more').forEach(details => {
  details.addEventListener('toggle', () => motion.ScrollTrigger?.refresh());
});

const keys = document.querySelectorAll<HTMLButtonElement>('.tool-key');
const toolUse = document.getElementById('tool-use')!;
keys.forEach(key => key.addEventListener('click', () => {
  keys.forEach(other => other.setAttribute('aria-pressed', String(other === key)));
  const name = document.createElement('strong');
  name.textContent = key.textContent?.trim() ?? '';
  toolUse.replaceChildren(name, ' — ' + key.dataset.use);
}));

// Reflect only the pixels inside the preview, keeping one accessible project link.
document.querySelectorAll<HTMLElement>('.portfolio-thumb').forEach(thumb => {
  const link = thumb.querySelector('a');
  if (!link) return;
  const mirror = document.createElement('div');
  mirror.className = 'project-reflection';
  mirror.setAttribute('aria-hidden', 'true');
  mirror.inert = true;
  const content = document.createElement('div');
  content.className = link.classList.contains('mobile-pair') ? 'mirror-media mobile-pair' : 'mirror-media';
  content.append(...Array.from(link.children, child => child.cloneNode(true)));
  mirror.append(content);
  thumb.append(mirror);
});

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const cards = document.querySelectorAll<HTMLElement>('.project-grid .portfolio-three-item');
const reveal = new IntersectionObserver(entries => {
  for (const {target, isIntersecting} of entries) {
    if (!isIntersecting) continue;
    reveal.unobserve(target);
    if (!reducedMotion.matches) {
      const delay = Number((target as HTMLElement).dataset.revealDelay ?? 0);
      target.animate([
        { opacity: 0, transform: 'translateY(34px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 620, delay, fill: 'backwards', easing: 'cubic-bezier(.18,.7,.25,1)' });
    }
  }
}, {threshold: 0.07});
cards.forEach(card => reveal.observe(card));
document.querySelectorAll('[data-reveal]').forEach(section => reveal.observe(section));

document.querySelector<HTMLSelectElement>('#work-filter')?.addEventListener('change', event => {
  const category = (event.target as HTMLSelectElement).value;
  cards.forEach(card => {
    card.hidden = category !== 'all' && card.dataset.category !== category;
    reveal.unobserve(card);
    if (!card.hidden) reveal.observe(card);
  });
  motion.ScrollTrigger?.refresh();
});

document.querySelector<HTMLFormElement>('.footer-three-form form')?.addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(event.currentTarget as HTMLFormElement);
  const subject = encodeURIComponent('Portfolio enquiry from ' + fields.get('Name'));
  const body = encodeURIComponent(fields.get('Message') + '\n\n' + fields.get('Name') + '\n' + fields.get('Email'));
  location.href = 'mailto:prateekdas5255@gmail.com?subject=' + subject + '&body=' + body;
});
