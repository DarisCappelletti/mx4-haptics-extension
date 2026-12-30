// Content script: rileva hover/click su elementi interattivi e lo dice al SW.
// Le funzioni pure stanno PRIMA della guardia chrome così si possono testare
// con node:vm in una sandbox senza browser.

var INTERACTIVE_SELECTOR = 'a[href], button, [role="button"], [role="link"], [role="tab"], '
  + '[role="menuitem"], input:not([type="hidden"]), select, textarea, summary, '
  + '[onclick], [contenteditable="true"]';

// Elemento interattivo sotto il cursore, o null (nodi testo, aree vuote,
// controlli disabilitati: niente vibrazione su ciò che non risponde al click).
function isInteractive(target) {
  if (!target || target.nodeType !== 1) return null;
  const el = target.closest(INTERACTIVE_SELECTOR);
  if (!el) return null;
  if (el.matches('button[disabled], [aria-disabled="true"]')) return null;
  return el;
}

// Nuovo target rispetto all'ultimo hover: il tick va solo sul CAMBIAMENTO,
// muoversi tra figli dello stesso elemento non ritrigghera.
function shouldHover(prevEl, nextEl) {
  return nextEl !== null && nextEl !== prevEl;
}

// Leading edge + cooldown: la prima passa, le successive no finché non scade.
function makeThrottle(intervalMs) {
  let last = 0;
  return function () {
    const now = Date.now();
    if (now - last >= intervalMs) {
      last = now;
      return true;
    }
    return false;
  };
}

// mouseover retargeta sull'host per gli elementi dentro shadow DOM:
// serve il primo elemento interattivo lungo il composedPath, non il target.
function firstInteractiveInPath(path) {
  if (!path || !path.length) return null;
  for (const node of path) {
    const el = isInteractive(node);
    if (el) return el;
  }
  return null;
}

if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.id) {
  let lastHoverEl = null;
  const hoverOk = makeThrottle(80);
  const clickOk = makeThrottle(150);

  function send(kind) {
    // SW sospeso/assente (estensione appena ricaricata): rifiuta, si ignora
    chrome.runtime.sendMessage({ type: 'haptic', kind }).catch(() => {});
  }

  function targetInterattivo(e) {
    return e.composedPath ? firstInteractiveInPath(e.composedPath()) : isInteractive(e.target);
  }

  document.addEventListener('mouseover', (e) => {
    const el = targetInterattivo(e);
    if (!shouldHover(lastHoverEl, el)) return;
    lastHoverEl = el;
    if (hoverOk()) send('hover');
  }, { capture: true, passive: true });

  document.addEventListener('click', (e) => {
    if (!targetInterattivo(e)) return;
    if (clickOk()) send('click');
  }, { capture: true, passive: true });
}
