# MX4 Haptics

Estensione per Brave/Chrome (Manifest V3) che pilota il feedback aptico del
mouse **Logitech MX Master 4** direttamente via **WebHID** (feature HID++
`0x19B0`), senza Logitech Options+ e senza software esterni.

- Passi sopra un link o un bottone → tick aptico leggero
- Clicchi → impulso più marcato
- Scelta tra i 15 effetti del mouse, con test dal popup
- Tutto locale: nessun account, nessun server, nessun dato inviato

## Requisiti

- Browser Chromium (Brave, Chrome, Edge…)
- MX Master 4 collegato via USB o Bluetooth

## Installazione (sviluppo)

1. `brave://extensions` → attiva **Modalità sviluppatore**
2. **Carica decompressa** → seleziona la cartella `extension/`
3. Clicca l'icona → **Connetti** → seleziona il mouse

## Licenza

MIT
