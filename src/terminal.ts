import { answerQuestion, type Reply } from './profile-answers';
import { canAsk, focusTerminal, lockTerminal, updateQuota } from './terminal-access';

const home = document.querySelector<HTMLElement>('#terminal')!;
const panel = home.querySelector<HTMLElement>('.terminal-panel')!;
const dialog = document.querySelector<HTMLDialogElement>('#terminal-dialog')!;
const expand = panel.querySelector<HTMLButtonElement>('#terminal-expand')!;
const restore = home.querySelector<HTMLButtonElement>('#terminal-restore')!;
const form = panel.querySelector<HTMLFormElement>('.terminal-input')!;
const input = form.querySelector('textarea')!;
const submit = form.querySelector('button')!;
const log = panel.querySelector<HTMLElement>('.terminal-log')!;
const prompts = panel.querySelectorAll<HTMLButtonElement>('.terminal-prompts button');
const history: string[] = [];
const replies: string[] = [];
let historyIndex = 0;
let draft = '';
let context: Reply['topics'] = [];
let activeRequest: AbortController | undefined;

function resizeInput() {
  input.style.height = 'auto';
  input.style.height = input.scrollHeight + 'px';
}
input.addEventListener('input', resizeInput);

function setExpanded(open: boolean) {
  const label = open ? 'Return to landing page' : 'Expand terminal';
  expand.title = label;
  expand.setAttribute('aria-label', label);
  expand.querySelector('i')!.className = open ? 'ph ph-arrows-in-simple' : 'ph ph-arrows-out-simple';
  const atEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 8;
  const scrollTop = log.scrollTop;
  if (open) {
    home.style.height = home.offsetHeight + 'px';
    dialog.append(panel);
    dialog.showModal();
  } else {
    home.append(panel);
    home.style.removeProperty('height');
  }
  resizeInput();
  log.scrollTop = atEnd ? log.scrollHeight : scrollTop;
  if (!panel.hidden) {
    if (open) focusTerminal();
    else expand.focus({preventScroll:true});
  }
}
function zoom() {
  if (dialog.open) dialog.close();
  else setExpanded(true);
}
expand.addEventListener('click', zoom);
panel.querySelector('#terminal-zoom')!.addEventListener('click', zoom);
dialog.addEventListener('close', () => setExpanded(false));
dialog.addEventListener('click', event => {
  if (event.target === dialog || (event.target instanceof Element && event.target.closest('a[href^="#"]'))) dialog.close();
});

function minimize(reset: boolean) {
  if (reset) clearChat();
  panel.hidden = true;
  if (dialog.open) dialog.close();
  restore.hidden = false;
  restore.querySelector('span')!.textContent = reset ? 'Open terminal' : 'Resume chat';
  restore.focus({preventScroll:true});
}
panel.querySelector('#terminal-close')!.addEventListener('click', () => minimize(true));
panel.querySelector('#terminal-minimize')!.addEventListener('click', () => minimize(false));
restore.addEventListener('click', () => {
  restore.hidden = true;
  panel.hidden = false;
  resizeInput();
  focusTerminal();
});

function setBusy(busy: boolean) {
  submit.title = busy ? 'Stop response' : 'Send message';
  submit.setAttribute('aria-label', submit.title);
  submit.querySelector('i')!.className = busy ? 'stop-icon' : 'ph ph-arrow-up';
  log.setAttribute('aria-busy', String(busy));
}
function clearChat() {
  activeRequest?.abort();
  activeRequest = undefined;
  setBusy(false);
  history.length = replies.length = historyIndex = 0;
  draft = '';
  context = [];
  input.value = '';
  resizeInput();
  log.querySelectorAll('.chat-turn').forEach(turn => turn.remove());
  if (canAsk()) input.focus({preventScroll:true});
}
panel.addEventListener('terminal-lock', clearChat);
panel.addEventListener('terminal-ready', resizeInput);
panel.querySelector('#terminal-clear')!.addEventListener('click', clearChat);
input.addEventListener('keydown', event => {
  if (event.isComposing || event.shiftKey) return;
  if (event.key === 'Enter') {
    event.preventDefault();
    if (!activeRequest) form.requestSubmit();
    return;
  }
  if (!history.length || !['ArrowUp','ArrowDown'].includes(event.key)) return;
  if (input.value.includes('\n') && input.value !== history[historyIndex]) return;
  event.preventDefault();
  if (historyIndex === history.length) draft = input.value;
  const step = event.key === 'ArrowUp' ? -1 : 1;
  historyIndex = Math.max(0, Math.min(history.length, historyIndex + step));
  input.value = history[historyIndex] ?? draft;
  input.setSelectionRange(input.value.length, input.value.length);
  resizeInput();
});

function appendTurn(question: string) {
  const turn = document.createElement('div');
  turn.className = 'chat-turn';
  const user = document.createElement('p');
  user.className = 'terminal-question';
  user.textContent = question;
  const answer = document.createElement('div');
  answer.className = 'terminal-answer pending';
  const body = document.createElement('p');
  body.textContent = 'Thinking…';
  answer.append(body);
  turn.append(user, answer);
  log.append(turn);
  log.scrollTop = log.scrollHeight;
  return {turn, answer, body};
}

function finish(line: ReturnType<typeof appendTurn>, text: string, links: Reply['links'], fallback = false) {
  const {turn, answer, body} = line;
  const following = log.scrollHeight - log.scrollTop - log.clientHeight < 36;
  answer.classList.remove('pending');
  body.textContent = text;
  const actions = document.createElement('div');
  actions.className = 'answer-links';
  if (fallback) {
    const hint = document.createElement('span');
    hint.textContent = 'From profile';
    actions.append(hint);
  }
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
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.setAttribute('aria-label', 'Copy answer');
  copy.title = 'Copy answer';
  const icon = document.createElement('i');
  icon.className = 'ph ph-copy';
  copy.append(icon);
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(text);
      icon.className = 'ph ph-check';
      copy.title = 'Copied';
    } catch {
      window.getSelection()?.selectAllChildren(body);
      copy.title = 'Select Copy to copy this answer';
    }
    setTimeout(() => { icon.className = 'ph ph-copy'; copy.title = 'Copy answer'; }, 1800);
  });
  actions.append(copy);
  answer.append(actions);
  if (following) {
    // In the compact window, keep the beginning of long replies readable.
    log.scrollTop += (turn.offsetHeight > log.clientHeight ? body : turn).getBoundingClientRect().top - log.getBoundingClientRect().top - 8;
  }
}

async function ask(question: string) {
  if (!canAsk() || !question || activeRequest) return;
  if (/^\/?(clear|cls)$/i.test(question)) return clearChat();
  const local = answerQuestion(question, context);
  const previous = context;
  if (local.topics.length) context = local.topics;
  if (history.length >= 40) history.shift();
  history.push(question);
  historyIndex = history.length;
  draft = '';
  input.value = '';
  resizeInput();
  const line = appendTurn(question);
  if (/^(\/?(help|commands|man)|\?)$/i.test(question)) return finish(line, local.text, {});
  const request = new AbortController();
  activeRequest = request;
  setBusy(true);
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(28000)]);
  let text = '';
  let left: number | undefined;
  try {
    const response = await fetch('/api/ask', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify(local.localOnly ? {profileOnly:true, question:'Profile request'}
        : {question, previous, topics:local.topics, replies, stream:true}), signal
    });
    if (activeRequest !== request) return;
    if (response.status === 401) return lockTerminal('Your session ended. Please verify again.');
    const count = response.headers.get('X-Questions-Remaining');
    if (count && /^[0-5]$/.test(count)) left = Number(count);
    if (response.status === 429) {
      line.turn.remove();
      left = 0;
      return;
    }
    if (left === undefined) throw new Error('Could not verify quota');
    if (!response.ok || !response.body) throw new Error('Model unavailable');
    if (response.headers.get('content-type')?.includes('text/plain')) {
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      while (true) {
        const {value, done} = await reader.read();
        if (done) break;
        const following = log.scrollHeight - log.scrollTop - log.clientHeight < 36;
        text += value;
        line.answer.classList.remove('pending');
        line.body.textContent = text;
        if (following && (dialog.open || line.body.offsetHeight < log.clientHeight)) log.scrollTop = log.scrollHeight;
      }
    } else {
      const data = await response.json();
      if (data.profile) {
        if (local.topics.length) replies.length = 0;
        return finish(line, local.text, local.links);
      }
      text = data.answer;
    }
    if (typeof text !== 'string' || !text.trim()) throw new Error('Missing answer');
    if (activeRequest !== request) return;
    replies.push(text);
    if (replies.length > 3) replies.shift();
    finish(line, text.trim(), local.links);
  } catch {
    if (activeRequest !== request) return;
    if (request.signal.aborted) finish(line, text || 'Response stopped.', {});
    else if (left !== undefined) finish(line, local.text, local.links, true);
    else finish(line, 'Couldn’t verify today’s limit. Please try again.', {});
  } finally {
    if (activeRequest === request) {
      activeRequest = undefined;
      setBusy(false);
      if (left !== undefined) updateQuota(left);
      else {
        // A stopped request may already have used a slot on the server.
        try {
          const status = await (await fetch('/api/terminal',{cache:'no-store'})).json();
          if (!activeRequest && canAsk() && status.authenticated) updateQuota(status.remaining);
        } catch { /* The server checks the limit again before the next answer. */ }
      }
    }
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  if (activeRequest) activeRequest.abort();
  else void ask(input.value.trim());
});
prompts.forEach(button => button.addEventListener('click', () => void ask(button.dataset.question!)));
panel.querySelector('#terminal-help')!.addEventListener('click', () => void ask('/help'));
