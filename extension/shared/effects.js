// Catalogo waveform della feature HID++ 0x19B0 (Logitech MX Master 4).
// Nomi dall'enum protobuf di Logi Options+ 2.9; maschera annunciata: 0x08007FFF (ID 0–14 + 27).

export const EFFECTS = [
  { id: 0,  name: 'SharpStateChange', it: 'Scatto netto' },
  { id: 1,  name: 'DampStateChange',   it: 'Scatto smorzato' },
  { id: 2,  name: 'SharpCollision',   it: 'Collisione secca' },
  { id: 3,  name: 'DampCollision',    it: 'Collisione smorzata' },
  { id: 4,  name: 'SubtleCollision',  it: 'Collisione lieve' },
  { id: 5,  name: 'HappyAlert',       it: 'Avviso allegro' },
  { id: 6,  name: 'AngryAlert',       it: 'Avviso deciso' },
  { id: 7,  name: 'Completed',        it: 'Completato' },
  { id: 8,  name: 'Square',           it: 'Quadrata' },
  { id: 9,  name: 'Wave',             it: 'Onda' },
  { id: 10, name: 'Firework',         it: 'Fuoco d\'artificio' },
  { id: 11, name: 'Mad',              it: 'Frenetica' },
  { id: 12, name: 'Knock',            it: 'Bussata' },
  { id: 13, name: 'Jingle',           it: 'Scarica' },
  { id: 14, name: 'Ringing',          it: 'Squillo' },
  { id: 27, name: 'WhisperCollision', it: 'Collisione sussurrata' },
];

export const DEFAULT_SETTINGS = {
  hoverEnabled: true,
  clickEnabled: true,
  hoverEffect: 4,   // Collisione lieve
  clickEffect: 12,  // Bussata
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
