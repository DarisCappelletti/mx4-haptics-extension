// Catalogo waveform della feature HID++ 0x19B0 (Logitech MX Master 4).
// Nomi dall'enum protobuf di Logi Options+ 2.9; maschera annunciata: 0x08007FFF (ID 0–14 + 27).
// Le etichette localizzate per la UI stanno in _locales/*/messages.json (chiavi effectN).

export const EFFECTS = [
  { id: 0,  name: 'SharpStateChange' },
  { id: 1,  name: 'DampStateChange' },
  { id: 2,  name: 'SharpCollision' },
  { id: 3,  name: 'DampCollision' },
  { id: 4,  name: 'SubtleCollision' },
  { id: 5,  name: 'HappyAlert' },
  { id: 6,  name: 'AngryAlert' },
  { id: 7,  name: 'Completed' },
  { id: 8,  name: 'Square' },
  { id: 9,  name: 'Wave' },
  { id: 10, name: 'Firework' },
  { id: 11, name: 'Mad' },
  { id: 12, name: 'Knock' },
  { id: 13, name: 'Jingle' },
  { id: 14, name: 'Ringing' },
  { id: 27, name: 'WhisperCollision' },
];

export const DEFAULT_SETTINGS = {
  hoverEnabled: true,
  clickEnabled: true,
  hoverEffect: 4,   // SubtleCollision
  clickEffect: 12,  // Knock
};

// bit N della maschera = waveform ID N annunciata dal device
export function parseWaveformMask(mask) {
  const ids = [];
  for (let bit = 0; bit < 32; bit++) {
    if ((mask >>> bit) & 1) ids.push(bit);
  }
  return ids;
}

export function effectById(id) {
  return EFFECTS.find(e => e.id === id);
}
