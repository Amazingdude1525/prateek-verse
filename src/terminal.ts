import { answerQuestion, type Reply } from './profile-answers';

const home = document.querySelector<HTMLElement>('#terminal')!;
const panel = home.querySelector<HTMLElement>('.terminal-panel')!;
const dialog = document.querySelector<HTMLDialogElement>('#terminal-dialog')!;
const expand = panel.querySelector<HTMLButtonElement>('#terminal-expand')!;
const form = panel.querySelector<HTMLFormElement>('form')!;
const input = form.querySelector('input')!;
const submit = form.querySelector('button')!;
const mode = panel.querySelector<HTMLSelectElement>('#answer-mode')!;
const log = panel.querySelector<HTMLElement>('.terminal-log')!;
const intro = log.firstElementChild!.cloneNode(true);
const prompts = panel.querySelectorAll<HTMLButtonElement>('.terminal-prompts button');
const history: string[] = [];
let historyIndex = 0;
let draft = '';
let context: Reply['topics'] = [];
let activeRequest: AbortController | undefined;

function setExpanded(open: boolean) {
  const label = open ? 'Minimize terminal' : 'Expand terminal';
  expand.title = label;
  expand.setAttribute('aria-label', label);
  expand.querySelector('i')!.className = open ? 'ph ph-arrows-in-simple' : 'ph ph-arrows-out-simple';
  const scrollTop = log.scrollTop;
  if (open) {
    home.style.height = home.offsetHeight + 'px';
    dialog.append(panel);
    dialog.showModal();
  } else {
    home.append(panel);
    home.style.removeProperty('height');
  }
  log.scrollTop = scrollTop;
  (open ? input : expand).focus({preventScroll:true});
}
expand.addEventListener('click', () => dialog.open ? dialog.close() : setExpanded(true));
dialog.addEventListener('close', () => setExpanded(false));
dialog.addEventListener('click', event => {
  if (event.target instanceof Element && event.target.closest('a[href^="#"]')) dialog.close();
});

function setBusy(busy: boolean) {
  submit.disabled = busy;
  mode.disabled = busy;
  prompts.forEach(button => button.disabled = busy);
  log.setAttribute('aria-busy', String(busy));
}
function clearChat() {
  activeRequest?.abort();
  activeRequest = undefined;
  setBusy(false);
  history.length = 0;
  historyIndex = 0;
  draft = '';
  context = [];
  input.value = '';
  log.replaceChildren(intro.cloneNode(true));
  input.focus({preventScroll:true});
}
panel.querySelector('#terminal-clear')!.addEventListener('click', clearChat);
input.addEventListener('keydown', event => {
  if (event.isComposing || !history.length || !['ArrowUp','ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  if (historyIndex === history.length) draft = input.value;
  const step = event.key === 'ArrowUp' ? -1 : 1;
  historyIndex = Math.max(0, Math.min(history.length, historyIndex + step));
  input.value = history[historyIndex] ?? draft;
  input.setSelectionRange(input.value.length, input.value.length);
});

function appendLine(text: string, className: string) {
  const line = document.createElement('p');
  line.className = className;
  line.textContent = text;
  log.append(line);
  log.scrollTop = log.scrollHeight;
  return line;
}
function showResponse(line: HTMLElement, text: string, links: Reply['links']) {
  line.textContent = text;
  if (Object.keys(links).length) {
    const actions = document.createElement('span');
    actions.className = 'answer-links';
    for (const [label, href] of Object.entries(links)) {
      const link = document.createElement('a');
      link.textContent = label;
      link.href = href;
      if (href.startsWith('https://')) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
      actions.append(link);
    }
    line.append(actions);
  }
  log.scrollTop += line.getBoundingClientRect().top - log.getBoundingClientRect().top;
}

async function detectModel() {
  try {
    const response = await fetch('/api/ask', {signal:AbortSignal.timeout(6000)});
    if (response.ok && response.headers.get('content-type')?.includes('application/json') && (await response.json()).enabled) {
      mode.add(new Option('NVIDIA', 'nvidia', true, true));
    }
  } catch {
    // The bundled answers work without an API connection.
  }
}
void detectModel();

form.addEventListener('submit', async event => {
  event.preventDefault();
  const question = input.value.trim();
  if (!question || activeRequest) return;
  if (/^\/?(clear|cls)$/i.test(question)) return clearChat();
  const local = answerQuestion(question, context);
  const previous = context;
  if (local.topics.length) context = local.topics;
  if (history.length >= 40) history.shift();
  history.push(question);
  historyIndex = history.length;
  draft = '';
  input.value = '';
  appendLine('❯ ' + question, 'terminal-question');
  const line = appendLine('Looking up the profile…', 'terminal-answer');
  if (mode.value !== 'nvidia' || local.localOnly) {
    showResponse(line, local.text, local.links);
    return;
  }
  const request = new AbortController();
  activeRequest = request;
  setBusy(true);
  const timeout = window.setTimeout(() => request.abort(), 23000);
  try {
    const response = await fetch('/api/ask', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({question, previous, topics:local.topics}), signal:request.signal
    });
    if (!response.ok) throw new Error('Model unavailable');
    const {answer} = await response.json();
    if (typeof answer !== 'string' || !answer.trim()) throw new Error('Missing answer');
    if (activeRequest === request) showResponse(line, answer, local.links);
  } catch {
    if (activeRequest === request) showResponse(line, 'Profile fallback · ' + local.text, local.links);
  } finally {
    window.clearTimeout(timeout);
    if (activeRequest === request) {
      activeRequest = undefined;
      setBusy(false);
    }
  }
});
prompts.forEach(button => button.addEventListener('click', () => {
  input.value = button.textContent.trim();
  form.requestSubmit();
}));
