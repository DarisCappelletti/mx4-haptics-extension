// Fake di un HIDDevice WebHID: risposte scriptate una per sendReport.
export class FakeHIDDevice {
  constructor({ responses = [], failOpen = false } = {}) {
    this.opened = false;
    this.failOpen = failOpen;
    this.responses = [...responses];
    this.sent = [];
    this.listeners = new Map();
  }

  open() {
    if (this.failOpen) return Promise.reject(new Error('device busy'));
    this.opened = true;
    return Promise.resolve();
  }

  addEventListener(type, cb) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(cb);
  }

  sendReport(reportId, data) {
    this.sent.push({ reportId, data: Uint8Array.from(data) });
    const reply = this.responses.shift();
    if (reply) {
      setTimeout(() => {
        for (const cb of this.listeners.get('inputreport') ?? []) {
          cb({ reportId: reply.reportId, data: Uint8Array.from(reply.data), device: this });
        }
      }, 0);
    }
    return Promise.resolve();
  }
}
