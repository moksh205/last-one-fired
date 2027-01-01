import { setUi } from './store.js';

let promptEvent = null, registration = null;
const standalone = matchMedia('(display-mode: standalone)');
export const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

export function initInstall() {
  const syncConnection = () => setUi({ online: navigator.onLine });
  const syncDisplay = () => setUi({ installed: standalone.matches || navigator.standalone === true });
  syncConnection();
  syncDisplay();
  addEventListener('online', syncConnection);
  addEventListener('offline', syncConnection);
  standalone.addEventListener?.('change', syncDisplay);

  if (!import.meta.env.PROD || !isSecureContext || !('serviceWorker' in navigator)) return;
  addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    promptEvent = event;
    setUi({ installPrompt: true });
  });
  addEventListener('appinstalled', () => {
    promptEvent = null;
    setUi({ installPrompt: false, installed: true });
  });

  const workers = navigator.serviceWorker;
  const base = new URL(import.meta.env.BASE_URL, document.baseURI);
  workers.register(new URL('sw.js', base), { updateViaCache: 'none' }).then(reg => {
    registration = reg;
    const report = () => {
      const active = reg.active?.state === 'activated';
      setUi({ ...(active ? { offlineStatus: 'ready' } : {}), updateReady: active && !!reg.waiting });
    };
    const observe = () => {
      const worker = reg.installing;
      if (!worker) return;
      worker.addEventListener('statechange', () => {
        if (worker.state === 'redundant' && !reg.active) setUi({ offlineStatus: 'unavailable' });
        report();
      });
    };
    reg.addEventListener('updatefound', observe);
    workers.addEventListener('controllerchange', report);
    addEventListener('online', () => reg.update().catch(() => {}));
    observe();
    report();
  }).catch(() => setUi({ offlineStatus: 'unavailable' }));
  setUi({ offlineStatus: 'loading' });
}

export async function promptInstall() {
  const event = promptEvent;
  if (!event) return;
  promptEvent = null;
  setUi({ installPrompt: false });
  try {
    await event.prompt();
    const { outcome } = await event.userChoice;
    if (outcome === 'accepted') setUi({ installed: true });
  } catch { /* The browser may offer installation again later. */ }
}

export function updateGame() {
  const next = registration?.waiting;
  if (!next) return location.reload();
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
  next.postMessage('activate-update');
}
