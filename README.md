# mx4-haptics-extension

Haptic feedback for the **Logitech MX Master 4**, straight from the browser — no Logi Options+ required.

| Settings | Effects |
|---|---|
| ![Popup with the Settings tab open, showing hover and click toggles and the assigned waveforms](docs/screenshot-settings.png) | ![Popup with the Effects tab open, showing all 16 waveforms assignable to hover or click](docs/screenshot-effects.png) |

MX4 Haptics is a Manifest V3 extension for Brave / Chrome / Edge that drives the mouse's haptic engine directly over **WebHID** (HID++ feature `0x19B0`):

- Hover over links and buttons → light tick
- Click → stronger pulse
- Choose between the **16 haptic waveforms** the MX Master 4 advertises, previewing each one live from the popup
- Everything local: no account, no telemetry, no background services

Works with the mouse connected via USB or Bluetooth.

## How it works

```
content script ──hover/click──▶ service worker ──WebHID──▶ MX Master 4 (HID++ 0x19B0 playWaveform)
```

The service worker is the only owner of the HID connection. At connect time it resolves the
feature index with a HID++ root query and reads the advertised waveform mask; if the device
does not answer, it falls back to a raw byte sequence verified against the real mouse.
Protocol details were cross-checked against
[mx-master-4-webhid](https://github.com/mario-gutierrez/mx-master-4-webhid),
[Solaar](https://github.com/pwr-Solaar/Solaar) and the
[OpenLogi haptics reverse engineering](https://github.com/AprilNEA/OpenLogi/pull/1992).

## Requirements

- A Chromium browser (Brave, Chrome, Edge…)
- Logitech MX Master 4 (or MX Master 4 Business)

## Privacy

This extension collects **no user data**. There is no account, no telemetry, no analytics and no network access of any kind: everything runs locally in the browser. The content script only listens for hover and click events on interactive elements to trigger the vibration — it never reads, stores or transmits page content, URLs or browsing history. Settings (which effects are enabled or assigned) are stored with `chrome.storage.sync` and travel only with the browser's own sync, if the user has it enabled.

## Install (from source)

1. `brave://extensions` → enable **Developer mode** → **Load unpacked** → select the `extension/` folder
2. Click the extension icon → **Connect** → pick your mouse
3. Hover away.

## Known issues

- **Brave clears WebHID device permissions on every browser restart** (Chrome and Edge persist
  them). The extension softens this: on browser start it re-opens a one-click reconnect page,
  so you are back in about five seconds.
- **Power-cycling a Bluetooth-connected mouse invalidates its grant**: Chromium treats the
  re-connected device as a new one and asks for authorization again. The extension opens the
  reconnect page automatically the first time you hover after the mouse comes back. Connecting
  the mouse through its USB receiver (Bolt) avoids this entirely, since the grant stays with
  the receiver.
- One HID++ tool at a time: if OpenLogi or Logi Options+ holds the mouse handle, the popup
  will tell you to close it.
- The UI is in English by default, with Italian translations (Chrome picks the language from the browser).

## Development

Zero runtime dependencies, zero dev dependencies:

```bash
npm test   # node --test
```

Load `extension/` unpacked as above to try it.

## Support

If MX4 Haptics makes your mouse feel alive, consider [sponsoring the project](https://github.com/sponsors/DarisCappelletti) 💚

## License

[MIT](LICENSE)

## Credits

- [mario-gutierrez/mx-master-4-webhid](https://github.com/mario-gutierrez/mx-master-4-webhid) — the WebHID proof of concept
- [pwr-Solaar/Solaar](https://github.com/pwr-Solaar/Solaar) — MX Master 4 haptics work on Linux
- [AprilNEA/OpenLogi](https://github.com/AprilNEA/OpenLogi) — full decode of the 0x19B0 haptic feature
