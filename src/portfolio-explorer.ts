import facts from './data/profile.json';

type AppPreview = { name: string; screens: [string, string][] };
const apps: Record<string, AppPreview> = {
  muro: {name:'Muro', screens:[
    ['muro','Daily feed and local weather widget'], ['muro-nexus','Nexus · discover another fact'], ['muro-profile','Profile sign-in']
  ]},
  cipher: {name:'Cipher', screens:[
    ['cipher','Home · scan and generate'], ['cipher-scanner','Camera scanner'], ['cipher-generator','Generate a QR code'],
    ['cipher-history','Scan history'], ['cipher-events','Create an event'], ['cipher-profile','Settings']
  ]},
  hivekey: {name:'HiveKey', screens:[['hivekey','User dashboard'], ['hivekey-admin','Admin dashboard']]}
};

const dialog = document.querySelector<HTMLDialogElement>('#phone-viewer')!;
const phoneImage = dialog.querySelector<HTMLImageElement>('#phone-image')!;
let activeApp = apps.muro;
let screenIndex = 0;
function showScreen(step = 0) {
  screenIndex = (screenIndex + step + activeApp.screens.length) % activeApp.screens.length;
  const [file, caption] = activeApp.screens[screenIndex];
  phoneImage.src = '/projects/' + file + '.webp';
  phoneImage.alt = activeApp.name + ' — ' + caption;
  dialog.querySelector('#screen-caption')!.textContent = caption;
  dialog.querySelector('#screen-count')!.textContent = (screenIndex + 1) + ' / ' + activeApp.screens.length;
}
document.querySelectorAll<HTMLElement>('[data-app]').forEach(button => {
  button.addEventListener('click', event => {
    event.preventDefault();
    activeApp = apps[button.dataset.app!];
    screenIndex = 0;
    dialog.querySelector('#phone-title')!.textContent = activeApp.name;
    showScreen();
    dialog.showModal();
  });
});
dialog.querySelectorAll<HTMLElement>('[data-step]').forEach(button => {
  button.addEventListener('click', () => showScreen(Number(button.dataset.step)));
});
dialog.querySelector('.phone-close')!.addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) {
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  }
});
dialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    showScreen(event.key === 'ArrowRight' ? 1 : -1);
  }
});

const form = document.querySelector<HTMLFormElement>('.terminal-input')!;
const input = form.querySelector('input')!;
const mode = document.querySelector<HTMLSelectElement>('#answer-mode')!;
const log = document.querySelector<HTMLElement>('.terminal-log')!;
const prompts = document.querySelectorAll<HTMLButtonElement>('.terminal-prompts button');
function profileAnswer(question: string) {
  const tokens = new Set(question.toLowerCase().match(/[a-z0-9]+/g) ?? []);
  if (/^(?:who (?:are you|is prateek(?: das)?)|tell me about (?:yourself|prateek(?: das)?)|introduce yourself)[?.!\s]*$/i.test(question)) return facts[0][1];
  const ignored = new Set(['about','you','are','who','what','how','is','and','at','did','can','i']);
  let best = 0;
  let answer = 'That detail is outside the published portfolio. Try asking about a project, experience, tools, awards or recommendations.';
  for (const [keywords, text] of facts) {
    const score = keywords.split(' ').reduce((n, word) => n + Number(!ignored.has(word) && tokens.has(word)), 0);
    if (score > best) {best = score; answer = text;}
  }
  return answer;
}
function appendLine(text: string, className: string) {
  const line = document.createElement('p');
  line.className = className;
  line.textContent = text;
  log.append(line);
  log.scrollTop = log.scrollHeight;
  return line;
}
fetch('/api/ask').then(async response => {
  if (response.ok && response.headers.get('content-type')?.includes('application/json') && (await response.json()).enabled) {
    mode.add(new Option('NVIDIA', 'nvidia', true, true));
  }
}).catch(() => {});
let sending = false;
form.addEventListener('submit', async event => {
  event.preventDefault();
  const question = input.value.trim();
  if (!question || sending) return;
  sending = true;
  form.querySelector('button')!.disabled = true;
  prompts.forEach(button => button.disabled = true);
  appendLine('❯ ' + question, 'terminal-question');
  input.value = '';
  const reply = appendLine('…', 'terminal-answer');
  const fallback = profileAnswer(question);
  try {
    if (mode.value === 'nvidia') {
      const response = await fetch('/api/ask', {
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question}),signal:AbortSignal.timeout(19000)
      });
      if (!response.ok) throw new Error('unavailable');
      const {answer} = await response.json();
      if (typeof answer !== 'string' || !answer.trim()) throw new Error('Missing answer');
      reply.textContent = answer;
    } else reply.textContent = fallback;
  } catch {
    reply.textContent = 'NVIDIA is unavailable. From the portfolio: ' + fallback;
  } finally {
    sending = false;
    form.querySelector('button')!.disabled = false;
    prompts.forEach(button => button.disabled = false);
    log.scrollTop += reply.getBoundingClientRect().top - log.getBoundingClientRect().top;
  }
});
prompts.forEach(button => button.addEventListener('click', () => {
  if (sending) return;
  input.value = button.textContent.trim();
  form.requestSubmit();
}));
