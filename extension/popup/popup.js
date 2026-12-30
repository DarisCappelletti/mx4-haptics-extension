// Popup: due schede (Impostazioni / Effetti). Il grant WebHID parte da qui:
// requestDevice richiede una gesture, disponibile solo nel contesto popup.

import { EFFECTS, DEFAULT_SETTINGS, effectById } from '../shared/effects.js';

const $ = (id) => document.getElementById(id);

let settings = { ...DEFAULT_SETTINGS };
let availableIds = null; // null = maschera non nota: mostro tutti gli effetti

const ERRORI = {
  'handle-occupato': 'Impossibile aprire il mouse: un altro software (OpenLogi? Logi Options+?) ne tiene l\u2019handle. Chiudilo e riconnetti.',
  'mouse-non-trovato': 'Mouse non trovato tra i dispositivi autorizzati: premi Connetti e selezionalo.',
};

function mostraErrore(testo) { $('errore').textContent = testo; $('errore').hidden = false; }
function mostraErroreCodice(codice) { mostraErrore(ERRORI[codice] ?? String(codice)); }
function nascondiErrore() { $('errore').hidden = true; }

function salva() { chrome.storage.sync.set({ settings }); }

function applicaImpostazioniUI() {
  $('toggle-hover').checked = settings.hoverEnabled;
  $('toggle-click').checked = settings.clickEnabled;
  $('sel-hover').value = settings.hoverEffect;
  $('sel-click').value = settings.clickEffect;
  evidenziaAssegnate();
}

function evidenziaAssegnate() {
  for (const cella of document.querySelectorAll('.cella')) {
    cella.classList.toggle('assegnata-h', Number(cella.dataset.id) === settings.hoverEffect);
    cella.classList.toggle('assegnata-c', Number(cella.dataset.id) === settings.clickEffect);
  }
}

function costruisciSelect(sel) {
  for (const eff of EFFECTS) {
    const opt = document.createElement('option');
    opt.value = eff.id;
    opt.textContent = `${eff.it} (${eff.id})`;
    sel.appendChild(opt);
  }
}

function costruisciGriglia() {
  for (const eff of EFFECTS) {
    const cella = document.createElement('div');
    cella.className = 'cella';
    cella.dataset.id = eff.id;
    cella.title = eff.name;
    cella.innerHTML =
      `<span class="id">${eff.id}</span><span class="nome">${eff.it}</span>` +
      `<span class="assegna"><button type="button" data-a="hover" title="Usa per hover">H</button>` +
      `<button type="button" data-a="click" title="Usa per click">C</button></span>`;

    cella.addEventListener('click', (e) => {
      if (e.target.tagName === 'BUTTON') return;
      chrome.runtime.sendMessage({ type: 'test-effect', id: eff.id }).then((r) => {
        if (!r?.ok) mostraErroreCodice(r?.error ?? 'nessuna-risposta');
      });
    });
    for (const b of cella.querySelectorAll('.assegna button')) {
      b.addEventListener('click', () => {
        if (b.dataset.a === 'hover') settings.hoverEffect = eff.id;
        else settings.clickEffect = eff.id;
        salva();
        applicaImpostazioniUI();
      });
    }
    $('griglia').appendChild(cella);
  }
}

function disponibile(id) {
  return availableIds === null || availableIds.includes(id);
}

// nasconde le celle e le opzioni di effetti che il device non annuncia
function applicaDisponibilita() {
  for (const cella of document.querySelectorAll('.cella')) {
    cella.hidden = !disponibile(Number(cella.dataset.id));
  }
  for (const opt of document.querySelectorAll('#sel-hover option, #sel-click option')) {
    const ok = disponibile(Number(opt.value));
    opt.disabled = !ok;
    opt.hidden = !ok;
  }
}

async function aggiornaStato() {
  try {
    const st = await chrome.runtime.sendMessage({ type: 'get-status' });
    const connesso = !!st?.connected;
    availableIds = Array.isArray(st?.availableIds) ? st.availableIds : null;
    applicaDisponibilita();
    $('stato').classList.toggle('connesso', connesso);
    $('stato-testo').textContent = connesso ? `Connesso (${st.mode})` : 'Non connesso';
    $('connetti').hidden = connesso;
    // il codice d'errore dice PERCHÉ non è connesso (grant perso vs handle occupato)
    if (!connesso && st?.error && st.error !== 'mouse-non-trovato') {
      mostraErroreCodice(st.error);
    }
  } catch {
    $('stato-testo').textContent = 'Service worker non raggiungibile';
  }
}

function attivaTab(quale) {
  const imp = quale === 'imp';
  $('tab-imp').classList.toggle('attiva', imp);
  $('tab-eff').classList.toggle('attiva', !imp);
  $('pannello-imp').hidden = !imp;
  $('pannello-eff').hidden = imp;
}

$('tab-imp').addEventListener('click', () => attivaTab('imp'));
$('tab-eff').addEventListener('click', () => attivaTab('eff'));

// requestDevice nel popup non apre il chooser (si risolve con [] senza UI):
// il grant avviene in una pagina dedicata aperta in tab, come la demo verificata.
$('connetti').addEventListener('click', async () => {
  nascondiErrore();
  await chrome.tabs.create({ url: chrome.runtime.getURL('popup/grant.html') });
});

$('toggle-hover').addEventListener('change', (e) => {
  settings.hoverEnabled = e.target.checked; salva();
});
$('toggle-click').addEventListener('change', (e) => {
  settings.clickEnabled = e.target.checked; salva();
});
$('sel-hover').addEventListener('change', (e) => {
  settings.hoverEffect = Number(e.target.value); salva(); evidenziaAssegnate();
});
$('sel-click').addEventListener('change', (e) => {
  settings.clickEffect = Number(e.target.value); salva(); evidenziaAssegnate();
});

(async () => {
  const saved = (await chrome.storage.sync.get('settings')).settings;
  if (saved) settings = { ...DEFAULT_SETTINGS, ...saved };
  costruisciSelect($('sel-hover'));
  costruisciSelect($('sel-click'));
  costruisciGriglia();
  applicaImpostazioniUI();
  await aggiornaStato();
})();
