// Schermata di accesso al quiz (change quiz-annuale, spec quiz-serata).
// La password arriva scritta dal socio oppure dal frammento #accesso=... del link nel QR, che non arriva al server.
// Dopo l'accesso la pagina si ricarica e il Worker serve il quiz.

import { passwordDalFrammento } from '../shared/quiz';

/** Chiave in cui il quiz trova la password per metterla nel QR della regia. */
const CHIAVE_PASSWORD = 'tq_quiz_accesso';

function avvia(): void {
  const modulo = document.getElementById('accesso');
  const campo = document.getElementById('password');
  const errore = document.getElementById('errore');
  const pulsante = document.getElementById('entra');
  if (
    !(modulo instanceof HTMLFormElement) ||
    !(campo instanceof HTMLInputElement) ||
    !errore ||
    !(pulsante instanceof HTMLButtonElement)
  ) {
    return;
  }

  const mostraErrore = (testo: string): void => {
    errore.textContent = testo;
    errore.classList.toggle('hidden', !testo);
  };

  const entra = async (password: string): Promise<void> => {
    pulsante.disabled = true;
    mostraErrore('');
    try {
      const r = await fetch('/api/quiz/accesso', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ password }),
        credentials: 'same-origin',
      });
      if (r.ok) {
        try {
          localStorage.setItem(CHIAVE_PASSWORD, password);
        } catch {
          // archiviazione non disponibile (navigazione privata): il QR sarà senza password
        }
        window.location.reload();
        return;
      }
      const dati = (await r.json().catch(() => ({}))) as { errore?: string };
      mostraErrore(dati.errore ?? 'Accesso non riuscito, riprova.');
    } catch {
      mostraErrore('Connessione assente, riprova tra poco.');
    }
    pulsante.disabled = false;
    campo.select();
  };

  modulo.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const password = campo.value.trim();
    if (!password) {
      mostraErrore('Scrivi la password della serata.');
      return;
    }
    void entra(password);
  });

  const dalQr = passwordDalFrammento(window.location.hash);
  if (dalQr) {
    // il frammento sparisce dalla barra degli indirizzi e dalla cronologia
    history.replaceState(null, '', window.location.pathname + window.location.search);
    campo.value = dalQr;
    void entra(dalQr);
  } else {
    campo.focus();
  }
}

avvia();
