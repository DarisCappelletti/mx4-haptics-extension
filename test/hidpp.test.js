import test from 'node:test'; import assert from 'node:assert/strict';
import { FakeHIDDevice } from './helpers/fake-hid.js';
import {
  VENDOR_ID, PRODUCT_IDS, LONG_REPORT_ID, SOFTWARE_ID,
  buildRootQuery, parseRootReply, buildPlayReport, buildDemoCompatReport,
  parseCapabilitiesReply, HapticController,
} from '../extension/shared/hidpp.js';

test('costanti device e report', () => {
  assert.equal(VENDOR_ID, 0x046d);
  assert.deepEqual(PRODUCT_IDS, [0xb042, 0xb048]);
  assert.equal(LONG_REPORT_ID, 0x11);
  assert.equal(SOFTWARE_ID, 0x0e);
});

test('buildRootQuery', () => {
  assert.deepEqual([...buildRootQuery()], [0x00, 0x0e, 0x19, 0xb0, ...Array(15).fill(0)]);
});

test('buildPlayReport fn4', () => {
  const r = buildPlayReport(7, 3);
  assert.equal(r.reportId, 0x11);
  assert.deepEqual([...r.data].slice(0, 5), [0x07, 0x4e, 0x03, 0x00, 0x00]);
  assert.equal(r.data.length, 19);
});

test('buildDemoCompatReport', () => {
  const r = buildDemoCompatReport(9);
  assert.equal(r.reportId, 0x11);
  assert.deepEqual([...r.data].slice(0, 4), [0x02, 0x0b, 0x4e, 0x09]);
});

test('parseRootReply', () => {
  assert.equal(parseRootReply(new Uint8Array([0x00, 0x0e, 0x03, 0x00])).featureIndex, 3);
  assert.equal(parseRootReply(new Uint8Array([0x00, 0x0e, 0x00, 0x00])), null);   // non supportata
  assert.equal(parseRootReply(new Uint8Array([0x00, 0x0f, 0x03, 0x00])), null);   // swId sbagliato
});

test('parseCapabilitiesReply', () => {
  const r = parseCapabilitiesReply(new Uint8Array([0x03, 0x0e, 0x01, 0x01, 0x50, 0x08, 0x00, 0x7f, 0xff]), 3);
  assert.deepEqual([r.flags, r.levels, r.defaultIntensity, r.waveformMask], [0x01, 0x01, 0x50, 0x08007fff]);
  assert.equal(parseCapabilitiesReply(new Uint8Array([0x03, 0x0f, 0x01, 0x01, 0x50, 0x08, 0x00, 0x7f, 0xff]), 3), null);
  assert.equal(parseCapabilitiesReply(new Uint8Array([0x04, 0x0e, 0x01, 0x01, 0x50, 0x08, 0x00, 0x7f, 0xff]), 3), null);
});

test('parseCapabilitiesReply: risposta corta → null, mai maschera NaN', () => {
  assert.equal(parseCapabilitiesReply(new Uint8Array([0x03, 0x0e, 0x01]), 3), null);
});

test('connect: percorso hidpp', async () => {
  const fake = new FakeHIDDevice({ responses: [
    { reportId: 0x11, data: [0x00, 0x0e, 0x03, 0x00] },
    { reportId: 0x11, data: [0x03, 0x0e, 0x01, 0x01, 0x50, 0x08, 0x00, 0x7f, 0xff] },
  ]});
  const c = new HapticController(fake);
  const info = await c.connect();
  assert.equal(info.mode, 'hidpp');
  assert.equal(info.featureIndex, 3);
  assert.equal(info.waveformMask, 0x08007fff);
  assert.equal(fake.sent[0].reportId, 0x11);
});

test('connect: timeout root → demo mode', async () => {
  const c = new HapticController(new FakeHIDDevice(), { timeoutMs: 20 });
  assert.equal((await c.connect()).mode, 'demo');
});

test('play in demo mode usa i byte demo', async () => {
  const fake = new FakeHIDDevice();
  const c = new HapticController(fake, { timeoutMs: 20 });
  await c.connect();
  await c.play(9);
  const play = fake.sent[1];
  assert.equal(play.reportId, 0x11);
  assert.deepEqual([...play.data].slice(0, 4), [0x02, 0x0b, 0x4e, 0x09]);
});

test('play rifiuta ID non annunciato', async () => {
  const fake = new FakeHIDDevice({ responses: [
    { reportId: 0x11, data: [0x00, 0x0e, 0x03, 0x00] },
    { reportId: 0x11, data: [0x03, 0x0e, 0x01, 0x01, 0x50, 0x00, 0x00, 0x7f, 0xff] }, // maschera 0x7fff: niente ID 27
  ]});
  const c = new HapticController(fake);
  await c.connect();
  const before = fake.sent.length;
  const warn = console.warn; console.warn = () => {};
  try { await c.play(27); } finally { console.warn = warn; }
  assert.equal(fake.sent.length, before);
});

test('play senza connect → errore', async () => {
  const c = new HapticController(new FakeHIDDevice());
  await assert.rejects(() => c.play(4), /connect/i);
});

test('open() fallita → errore propagato leggibile', async () => {
  const c = new HapticController(new FakeHIDDevice({ failOpen: true }));
  await assert.rejects(() => c.connect(), /occupato/i);
});
