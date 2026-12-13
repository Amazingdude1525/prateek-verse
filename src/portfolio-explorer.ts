import './terminal';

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
