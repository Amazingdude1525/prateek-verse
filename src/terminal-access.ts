type Status = {authenticated?: boolean; remaining?: number; resetAt?: number; error?: string};
const panel = document.querySelector<HTMLElement>('.terminal-panel')!;
const emailForm = panel.querySelector<HTMLFormElement>('#gmail-form')!;
const codeForm = panel.querySelector<HTMLFormElement>('#code-form')!;
const email = emailForm.querySelector('input')!;
const code = codeForm.querySelector('input')!;
const message = panel.querySelector<HTMLElement>('#access-message')!;
const resend = panel.querySelector<HTMLButtonElement>('#resend-code')!;
const review = panel.querySelector<HTMLButtonElement>('#review-chat')!;
const output = panel.querySelector<HTMLOutputElement>('#quota-left')!;
let expires = 0;
let resetTimer = 0;
let cooldown = 0;
let verifying = false;
let remaining = 0;

function showContact() {
  review.hidden = !panel.querySelector('.chat-turn');
  panel.dataset.view = 'contact';
}
export function updateQuota(left: number) {
  remaining = left;
  output.textContent = left + '/5 left today';
  if (!left) showContact();
  else panel.dataset.view = 'chat';
}
review.addEventListener('click', () => { panel.dataset.view = 'review'; });
panel.querySelector('#show-contact')!.addEventListener('click', showContact);

export function canAsk() {
  return panel.dataset.view === 'chat' && remaining > 0 && Date.now() < expires;
}
export function focusTerminal() {
  const target = panel.dataset.view === 'locked' ? (codeForm.hidden ? email : code)
    : canAsk() ? panel.querySelector('textarea') : panel.querySelector<HTMLElement>('#sign-out');
  target?.focus({preventScroll:true});
}
function emailStep() {
  window.clearInterval(cooldown);
  message.textContent = '';
  codeForm.hidden = true;
  emailForm.hidden = false;
  code.value = '';
  panel.querySelector('#code-to')!.textContent = '';
}

async function access(payload?: Record<string,string>): Promise<Status> {
  const response = await fetch('/api/terminal', {
    method:payload ? 'POST' : 'GET', cache:'no-store',
    headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload),
    signal:AbortSignal.timeout(20000)
  });
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error();
  const status = await response.json();
  if (!response.ok) return {error: status.error || 'Please try again.'};
  return status;
}

export function lockTerminal(reason: string) {
  window.clearTimeout(resetTimer);
  expires = remaining = 0;
  panel.dataset.view = 'locked';
  panel.dispatchEvent(new Event('terminal-lock'));
  emailStep();
  email.value = '';
  message.textContent = reason;
}

function unlock(status: Status) {
  if (!status.authenticated || !status.resetAt || typeof status.remaining !== 'number') return;
  expires = status.resetAt;
  emailStep();
  email.value = '';
  updateQuota(status.remaining);
  window.clearTimeout(resetTimer);
  resetTimer = window.setTimeout(() => lockTerminal('A new day has started. Verify your Gmail again.'), Math.max(0, expires - Date.now()));
  panel.dispatchEvent(new Event('terminal-ready'));
}

function resendCountdown() {
  const until = Date.now() + 60000;
  window.clearInterval(cooldown);
  function tick() {
    const left = Math.ceil((until - Date.now()) / 1000);
    resend.disabled = left > 0 || verifying;
    resend.textContent = left > 0 ? 'Resend in ' + left + 's' : 'Resend';
    if (left <= 0) window.clearInterval(cooldown);
  }
  cooldown = window.setInterval(tick,1000);
  tick();
}

async function submit(action: 'send' | 'verify') {
  if (verifying) return;
  if (!/^[^@\s]+@gmail\.com$/i.test(email.value.trim())) {
    message.textContent = 'Please use an @gmail.com address.';
    return;
  }
  verifying = true;
  const controls = panel.querySelectorAll<HTMLInputElement | HTMLButtonElement>('.terminal-gate input,.terminal-gate button');
  controls.forEach(el => { el.disabled = true; });
  message.textContent = action === 'send' ? 'Sending code…' : 'Checking code…';
  try {
    const status = await access({action,email:email.value.trim(),code:code.value});
    if (status.error) {
      message.textContent = status.error;
      if (action === 'verify') code.value = '';
      return;
    }
    if (action === 'send') {
      panel.querySelector('#code-to')!.textContent = email.value.trim();
      emailForm.hidden = true;
      codeForm.hidden = false;
      code.value = '';
      message.textContent = '';
      resendCountdown();
    } else {
      unlock(status);
    }
  } catch {
    message.textContent = 'Couldn’t reach verification. Please try again.';
  } finally {
    verifying = false;
    controls.forEach(el => { if (el !== resend || el.textContent === 'Resend') el.disabled = false; });
    focusTerminal();
  }
}
emailForm.addEventListener('submit', event => {event.preventDefault(); void submit('send');});
codeForm.addEventListener('submit', event => {event.preventDefault(); void submit('verify');});
resend.addEventListener('click', () => void submit('send'));
panel.querySelector('#change-gmail')!.addEventListener('click', () => { emailStep(); email.focus(); });

const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('portfolio-signout') : null;
channel?.addEventListener('message', () => lockTerminal('Signed out.'));
panel.querySelector('#sign-out')!.addEventListener('click', async () => {
  lockTerminal('Signing out…');
  channel?.postMessage('logout');
  try {
    const status = await access({action:'logout'});
    if (status.error) throw new Error();
    message.textContent = 'Signed out.';
  } catch {
    message.textContent = 'Couldn’t confirm sign-out. Clear site cookies on shared devices.';
  }
});

async function restoreSession() {
  try {
    const status = await access();
    if (verifying || !codeForm.hidden) return;
    if (status.authenticated) unlock(status);
    else if (panel.dataset.view !== 'locked') lockTerminal('Please verify again.');
  } catch {
    if (!verifying && panel.dataset.view !== 'locked') lockTerminal('Please verify again.');
  }
}
window.addEventListener('pageshow', event => { if (event.persisted) void restoreSession(); });
void restoreSession();
