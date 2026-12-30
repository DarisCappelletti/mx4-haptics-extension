// Pagina di grant: aperta in TAB dal popup perché requestDevice nel contesto
// popup non mostra il chooser (promise che si risolve subito con array vuoto).

import { VENDOR_ID, PRODUCT_IDS } from '../shared/hidpp.js';

const msg = document.getElementById('grant-msg');
const btn = document.getElementById('grant-btn');

const ERRORI = {
  'handle-occupato': 'un altro software (OpenLogi? Logi Options+?) tiene l\u2019handle del mouse. Chiudilo e riprova.',
  'mouse-non-trovato': 'il mouse non risulta tra i dispositivi autorizzati.',
};

btn.addEventListener('click', async () => {
  btn.disabled = true;
  msg.textContent = 'In attesa della selezione…';
  const filters = PRODUCT_IDS.map((productId) => ({ vendorId: VENDOR_ID, productId }));
  try {
    const devices = await navigator.hid.requestDevice({ filters });
    if (!devices.length) {
      msg.textContent = 'Nessun dispositivo selezionato. Riprova.';
      btn.disabled = false;
      return;
    }
  } catch (e) {
    msg.textContent = `Permesso negato: ${e.message}`;
    btn.disabled = false;
    return;
  }
  const r = await chrome.runtime.sendMessage({ type: 'connect' });
  if (r?.ok) {
    msg.textContent = 'Connesso! Puoi chiudere questa scheda e riaprire il popup.';
    setTimeout(() => window.close(), 2500);
  } else {
    msg.textContent = `Errore di connessione: ${ERRORI[r?.error] ?? r?.error ?? 'nessuna-risposta'}`;
    btn.disabled = false;
  }
});
