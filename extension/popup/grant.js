// Pagina di grant: aperta in TAB dal popup perché requestDevice nel contesto
// popup non mostra il chooser (promise che si risolve subito con array vuoto).

import { VENDOR_ID, PRODUCT_IDS } from '../shared/hidpp.js';

const t = (key) => chrome.i18n.getMessage(key) ?? key;
for (const el of document.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
document.documentElement.lang = chrome.i18n.getUILanguage();
document.title = t('grantWindowTitle');

const msg = document.getElementById('grant-msg');
const btn = document.getElementById('grant-btn');

const CODICI = { 'handle-occupato': 'grantErrHandleOccupato', 'mouse-non-trovato': 'grantErrMouseNotFound' };

btn.addEventListener('click', async () => {
  btn.disabled = true;
  msg.textContent = t('grantWaiting');
  const filters = PRODUCT_IDS.map((productId) => ({ vendorId: VENDOR_ID, productId }));
  try {
    const devices = await navigator.hid.requestDevice({ filters });
    if (!devices.length) {
      msg.textContent = t('grantNoneSelected');
      btn.disabled = false;
      return;
    }
  } catch (e) {
    msg.textContent = chrome.i18n.getMessage('grantPermissionDenied', [e.message]);
    btn.disabled = false;
    return;
  }
  const r = await chrome.runtime.sendMessage({ type: 'connect' });
  if (r?.ok) {
    msg.textContent = t('grantSuccess');
    setTimeout(() => window.close(), 2500);
  } else {
    const motivo = CODICI[r?.error] ? t(CODICI[r?.error])
      : r?.error === 'nessuna-risposta' ? t('grantErrNoReply') : r?.error;
    msg.textContent = chrome.i18n.getMessage('grantConnectError', [motivo]);
    btn.disabled = false;
  }
});
