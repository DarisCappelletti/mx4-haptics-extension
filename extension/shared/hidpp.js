// Driver HID++ per gli aptici del Logitech MX Master 4 (feature 0x19B0) via WebHID.
// Long report: reportId 0x11, payload 19 byte: [indiceFeature, (fn<<4)|swId, params…].
// swId 0x0E scelto per distinguere le nostre richieste; 0x4E = fn4 (playWaveform) | swId 0x0E.

export const VENDOR_ID = 0x046d;
export const PRODUCT_IDS = [0xb042, 0xb048]; // MX Master 4 e MX Master 4 Business
export const LONG_REPORT_ID = 0x11;
export const LONG_PAYLOAD_LEN = 19;
export const SOFTWARE_ID = 0x0e;
export const HAPTIC_FEATURE_ID = 0x19b0;

function report(bytes) {
  const data = new Uint8Array(LONG_PAYLOAD_LEN);
  data.set(bytes);
  return { reportId: LONG_REPORT_ID, data };
}

// Root fn0 = GetFeature: chiede l'indice a cui il device monta la feature 0x19B0
export function buildRootQuery() {
  const data = new Uint8Array(LONG_PAYLOAD_LEN);
  data.set([0x00, SOFTWARE_ID, 0x19, 0xb0]);
  return data;
}

// 0x19B0 fn4 = playWaveform: [waveformId, 0, 0]
export function buildPlayReport(featureIndex, effectId) {
  return report([featureIndex, 0x40 | SOFTWARE_ID, effectId, 0x00, 0x00]);
}

// Modalità "demo": byte dell'implementazione mx-master-4-webhid, provati sul
// device reale. Solo fallback se la root query non risponde.
export function buildDemoCompatReport(effectId) {
  return report([0x02, 0x0b, 0x4e, effectId]);
}

function buildCapabilitiesQuery(featureIndex) {
  return report([featureIndex, SOFTWARE_ID]);
}

export function parseRootReply(data) {
  if (data[0] !== 0x00 || data[1] !== SOFTWARE_ID) return null;
  const featureIndex = data[2];
  return featureIndex === 0 ? null : { featureIndex };
}

export function parseCapabilitiesReply(data, featureIndex) {
  // serve l'intero header + 4 byte di maschera: corto → null (mai NaN)
  if (data.length < 9) return null;
  if (data[0] !== featureIndex || data[1] !== SOFTWARE_ID) return null;
  return {
    flags: data[2],
    levels: data[3],
    defaultIntensity: data[4],
    waveformMask: (data[5] << 24) | (data[6] << 16) | (data[7] << 8) | data[8],
  };
}

function toBytes(dv) {
  return dv instanceof Uint8Array ? dv : new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
}

export class HapticController {
  constructor(device, { timeoutMs = 300 } = {}) {
    this.device = device;
    this.timeoutMs = timeoutMs;
    this.mode = null;        // 'hidpp' | 'demo' | null (non connesso)
    this.featureIndex = null;
    this.waveformMask = null;
    this._waiters = [];
    this._listening = false;
  }

  async connect() {
    if (!this.device.opened) {
      try {
        await this.device.open();
      } catch (e) {
        throw new Error(`Impossibile aprire il dispositivo (handle occupato?): ${e.message}`);
      }
    }
    this._listen();

    await this.device.sendReport(LONG_REPORT_ID, buildRootQuery());
    const root = await this._waitFor(parseRootReply, this.timeoutMs);

    if (root && root.featureIndex > 0) {
      await this.device.sendReport(LONG_REPORT_ID, buildCapabilitiesQuery(root.featureIndex));
      const caps = await this._waitFor(
        (bytes) => parseCapabilitiesReply(bytes, root.featureIndex), this.timeoutMs
      );
      this.mode = 'hidpp';
      this.featureIndex = root.featureIndex;
      // maschera assente → nessun filtro sugli ID (capabilities opzionale)
      this.waveformMask = caps ? caps.waveformMask : null;
      return { mode: this.mode, featureIndex: this.featureIndex, waveformMask: this.waveformMask };
    }

    // root query senza risposta: si fa senza indice dinamico
    this.mode = 'demo';
    return { mode: this.mode };
  }

  async play(effectId) {
    if (!this.mode) throw new Error('Non connesso: chiamare connect() prima di play()');
    if (this.mode === 'hidpp' && this.waveformMask !== null
        && !((this.waveformMask >>> effectId) & 1)) {
      console.warn(`play: effetto ${effectId} non annunciato dal device, ignoro`);
      return;
    }
    const r = this.mode === 'hidpp'
      ? buildPlayReport(this.featureIndex, effectId)
      : buildDemoCompatReport(effectId);
    await this.device.sendReport(r.reportId, r.data);
  }

  close() {
    this.mode = null;
    this._waiters = [];
  }

  _listen() {
    if (this._listening) return;
    this._listening = true;
    this.device.addEventListener('inputreport', (ev) => {
      const bytes = toBytes(ev.data);
      for (const w of [...this._waiters]) w(bytes);
    });
  }

  // Attende una risposta che matchi parseFn (che valida anche lo swId);
  // null allo scadere del timeout.
  _waitFor(parseFn, timeoutMs) {
    return new Promise((resolve) => {
      const waiter = (bytes) => {
        const parsed = parseFn(bytes);
        if (parsed !== null && parsed !== undefined) {
          this._waiters.splice(this._waiters.indexOf(waiter), 1);
          clearTimeout(timer);
          resolve(parsed);
        }
      };
      const timer = setTimeout(() => {
        this._waiters.splice(this._waiters.indexOf(waiter), 1);
        resolve(null);
      }, timeoutMs);
      this._waiters.push(waiter);
    });
  }
}
