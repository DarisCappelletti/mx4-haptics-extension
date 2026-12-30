import test from 'node:test'; import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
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
test('catalogo: 16 effetti, ordinati per id, con nome tecnico', () => {
  assert.equal(EFFECTS.length, 16);
  assert.deepEqual(EFFECTS.map(e => e.id), [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,27]);
  for (const e of EFFECTS) {
    assert.equal(typeof e.name, 'string', `effetto ${e.id} senza nome tecnico`);
    assert.ok(e.name.length > 0);
  }
});
test('ogni effetto ha etichetta effectN in tutti i locale', () => {
  for (const locale of ['en', 'it']) {
    const msgs = JSON.parse(readFileSync(new URL(`../extension/_locales/${locale}/messages.json`, import.meta.url)));
    for (const e of EFFECTS) {
      assert.ok(msgs[`effect${e.id}`]?.message, `${locale}: manca effect${e.id}`);
    }
  }
});
