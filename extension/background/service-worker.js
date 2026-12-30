// Service worker: unico proprietario della connessione WebHID al mouse.
// Content script e popup parlano solo via messaggi.

import { HapticController, VENDOR_ID, PRODUCT_IDS } from '../shared/hidpp.js';
import { DEFAULT_SETTINGS, parseWaveformMask } from '../shared/effects.js';

let controller = null;   // HapticController connesso
let connecting = null;  // connessione in corso (evita doppie open)
let dispositivoPerso = false; // un solo tab di riconnessione per "episodio"
let settings = { ...DEFAULT_SETTINGS };

// al risveglio del SW la prima vibrazione può arrivare prima che storage
// sia stato letto: handle() attende questa promise
const settingsReady = chrome.storage.sync.get('settings').then(({ settings: saved }) => {
  if (saved) settings = { ...DEFAULT_SETTINGS, ...saved };
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync' && changes.settings) {
    settings = { ...DEFAULT_SETTINGS, ...changes.settings.newValue };
  }
});

// getDevices() non richiede gesture: il grant permanente è già stato dato dal popup
async function ensureConnected() {
  // handle stantio: il device spento/riacceso torna come NUOVA istanza,
  // quella in memoria resta muta (i report non falliscono, non fanno nulla)
  if (controller && controller.mode) {
    if (controller.device.opened) return controller;
    controller = null;
  }
  if (!connecting) {
    connecting = (async () => {
      const devices = await navigator.hid.getDevices();
      const device = devices.find(d => d.vendorId === VENDOR_ID && PRODUCT_IDS.includes(d.productId));
      if (!device) throw new Error('mouse-non-trovato');
      controller = new HapticController(device);
      await controller.connect();
      dispositivoPerso = false; // tornato: il prossimo "episodio" riaprirà il tab
      // ricorda che l'estensione è stata usata: serve al tab di riconnessione onStartup
      chrome.storage.sync.set({ everConnected: true });
      return controller;
    })().catch((e) => {
      controller = null;
      throw e;
    }).finally(() => { connecting = null; });
  }
  return connecting;
}

// Codici stabili che il popup traduce in messaggi umani
function errorCode(e) {
  const m = String(e?.message ?? e);
  if (/occupato/i.test(m)) return 'handle-occupato';
  if (/non[- ]trovato/i.test(m)) return 'mouse-non-trovato';
  return m;
}

// Il mouse BT ri-acceso è un device NUOVO per Chromium: il grant vecchio non
// vale e solo il chooser può ri-autorizzarlo. Aprimo il tab una volta per
// episodio, così l'utente non resta con hover muti e senza spiegazioni.
function segnalaDispositivoPerso(e) {
  if (dispositivoPerso) return;
  if (!/non[- ]trovato/i.test(String(e?.message ?? e))) return;
  dispositivoPerso = true;
  chrome.tabs.create({ url: chrome.runtime.getURL('popup/grant.html') });
}

async function handle(msg) {
  await settingsReady;
  switch (msg?.type) {
    case 'connect':
      try {
        const c = await ensureConnected();
        return { ok: true, mode: c.mode };
      } catch (e) { return { ok: false, error: errorCode(e) }; }

    case 'haptic': {
      const kind = msg.kind === 'click' ? 'click' : 'hover';
      if (!settings[kind + 'Enabled']) return { ok: true, skipped: true };
      try {
        const c = await ensureConnected();
        await c.play(settings[kind + 'Effect']);
        return { ok: true };
      } catch (e) {
        // handle perso a metà sessione (sleep BT, unplug, altro software):
        // si butta il controller e la prossima vibrazione riconnette
        controller = null;
        segnalaDispositivoPerso(e);
        return { ok: false, error: errorCode(e) };
      }
    }

    case 'test-effect':
      try {
        const c = await ensureConnected();
        await c.play(msg.id);
        return { ok: true };
      } catch (e) {
        controller = null;
        segnalaDispositivoPerso(e);
        return { ok: false, error: errorCode(e) };
      }

    case 'get-status': {
      // il SW MV3 si sospende e perde il controller: lo stato va riconnesso, non solo letto
      try {
        const c = await ensureConnected();
        return {
          connected: true,
          mode: c.mode,
          // null = maschera non nota (demo): il popup mostra tutti gli effetti
          availableIds: c.waveformMask !== null && c.waveformMask !== undefined
            ? parseWaveformMask(c.waveformMask) : null,
          settings,
        };
      } catch (e) {
        return { connected: false, mode: null, error: errorCode(e), availableIds: null, settings };
      }
    }

    default:
      return { ok: false, error: 'messaggio-sconosciuto' };
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  handle(msg).then(sendResponse);
  return true; // risposta asincrona
});

// Il device può sparire a metà sessione (spegnimento, unplug, BT riconnessione):
// Chromium lo segnala qui — si invalida il controller all'istante, senza
// aspettare che un report fallisca (e a volte non fallisce affatto).
if (navigator.hid && navigator.hid.addEventListener) {
  navigator.hid.addEventListener('disconnect', ({ device }) => {
    if (controller && controller.device === device) controller = null;
  });
}

// Brave non conserva i permessi WebHID tra sessioni (verificato: anche i siti
// normali li perdono al riavvio). Alla partenza riapre il tab di riconnessione,
// una sola volta per sessione e solo se il mouse era mai stato collegato.
chrome.runtime.onStartup.addListener(async () => {
  const { everConnected } = await chrome.storage.sync.get('everConnected');
  if (!everConnected) return;
  const s = await chrome.storage.session.get('grantAperto');
  if (s.grantAperto) return;
  await chrome.storage.session.set({ grantAperto: true });
  chrome.tabs.create({ url: chrome.runtime.getURL('popup/grant.html') });
});
