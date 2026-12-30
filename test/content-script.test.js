import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

// Il content script definisce le funzioni pure PRIMA della guardia chrome:
// in una sandbox senza chrome restano le sole parti testabili.
const src = readFileSync(new URL('../extension/content/content-script.js', import.meta.url), 'utf8');
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(src, sandbox);

const { isInteractive, shouldHover, makeThrottle, INTERACTIVE_SELECTOR, firstInteractiveInPath } = sandbox;

// Elemento finto: closest risponde solo se "interattivo", matches solo se "disabled"
function makeEl({ interactive = true, disabled = false } = {}) {
  const el = {
    nodeType: 1,
    matches(sel) { return disabled && /disabled/.test(sel); },
    closest(sel) { return interactive ? el : null; },
  };
  return el;
}

test('isInteractive: target null o nodo testo → null', () => {
  assert.equal(isInteractive(null), null);
  assert.equal(isInteractive({ nodeType: 3 }), null);
  assert.equal(isInteractive({ nodeType: 1, closest: () => null }), null);
});

test('isInteractive: elemento interattivo → se stesso', () => {
  const el = makeEl();
  assert.equal(isInteractive(el), el);
});

test('isInteractive: button[disabled] / aria-disabled → null', () => {
  assert.equal(isInteractive(makeEl({ disabled: true })), null);
});

test('shouldHover: nuovo target sì, stesso target o niente no', () => {
  const a = makeEl(), b = makeEl();
  assert.equal(shouldHover(null, a), true);
  assert.equal(shouldHover(a, b), true);
  assert.equal(shouldHover(a, a), false);
  assert.equal(shouldHover(a, null), false);
});

test('makeThrottle: prima passa, subito dopo no, dopo l intervallo sì', async () => {
  const ok = makeThrottle(10);
  assert.equal(ok(), true);
  assert.equal(ok(), false);
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(ok(), true);
});

test('firstInteractiveInPath: vede dentro lo shadow DOM (mouseover retargeta sull host)', () => {
  const inner = makeEl();                       // elemento dentro lo shadow root
  const host = makeEl({ interactive: false });  // host non interattivo
  assert.equal(firstInteractiveInPath([inner, host]), inner);
  // host interattivo: si ferma lì
  const hostOk = makeEl();
  assert.equal(firstInteractiveInPath([{ nodeType: 3 }, hostOk]), hostOk);
  // niente di interattivo nel path
  assert.equal(firstInteractiveInPath([makeEl({ interactive: false }), host]), null);
  // path assente/vuoto → null
  assert.equal(firstInteractiveInPath(null), null);
  assert.equal(firstInteractiveInPath([]), null);
});

test('selettore: copre link, bottoni, input (non hidden), summary, contenteditable', () => {
  for (const parte of ['a[href]', 'button', '[role="button"]', '[role="link"]', '[role="tab"]',
    '[role="menuitem"]', 'input:not([type="hidden"])', 'select', 'textarea', 'summary',
    '[onclick]', '[contenteditable="true"]']) {
    assert.ok(INTERACTIVE_SELECTOR.includes(parte), `manca nel selettore: ${parte}`);
  }
});
