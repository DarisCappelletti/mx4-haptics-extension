import test from 'node:test'; import assert from 'node:assert/strict';
import {EFFECTS, parseWaveformMask, DEFAULT_SETTINGS, effectById} from '../extension/shared/effects.js';

test('maschera MX Master 4: 0–14 più 27', () => {
  assert.deepEqual(parseWaveformMask(0x08007fff), [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,27]);
});
test('maschera 0 = nessun effetto', () => {
  assert.deepEqual(parseWaveformMask(0), []);
});
test('default validi e annunciati', () => {
  assert.ok(parseWaveformMask(0x08007fff).includes(DEFAULT_SETTINGS.hoverEffect));
  assert.ok(parseWaveformMask(0x08007fff).includes(DEFAULT_SETTINGS.clickEffect));
});
test('effectById', () => {
  assert.equal(effectById(12).name, 'Knock');
  assert.equal(effectById(99), undefined);
});
test('catalogo: 16 effetti, ordinati per id, con etichetta italiana', () => {
  assert.equal(EFFECTS.length, 16);
  assert.deepEqual(EFFECTS.map(e => e.id), [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,27]);
  for (const e of EFFECTS) {
    assert.equal(typeof e.it, 'string', `effetto ${e.id} senza etichetta italiana`);
    assert.ok(e.it.length > 0);
  }
});
