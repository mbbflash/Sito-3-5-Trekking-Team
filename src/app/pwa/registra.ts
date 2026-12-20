// Registrazione del service worker /sw.js (change migrazione-stack, fase 3).
// Stesso comportamento del sito storico: la versione nuova resta in attesa, la pagina mostra
// "Nuova versione disponibile" e al clic su Aggiorna la attiva e ricarica. Le altre schede aperte non si ricaricano da
// sole: tengono l'avviso e il loro Aggiorna ricarica la pagina (change interfaccia-affidabile).

import { scriptFidato } from '../fidato';

type Ascoltatore = (pronta: boolean) => void;
const ascoltatori = new Set<Ascoltatore>();
let inAttesa: ServiceWorker | null = null;
let aggiornando = false;
// la versione nuova ha preso il controllo da un'altra scheda: questa ha ancora il codice vecchio
let attivataAltrove = false;

const avvisa = () => ascoltatori.forEach((f) => f(inAttesa !== null));

/** Avvisa quando c'è una versione nuova pronta da attivare. */
export function suNuovaVersione(f: Ascoltatore): () => void {
  ascoltatori.add(f);
  f(inAttesa !== null);
  return () => ascoltatori.delete(f);
}

/** Attiva la versione in attesa; la pagina si ricarica quando il nuovo service worker prende il controllo. */
export function aggiorna(): void {
  if (attivataAltrove) {
    location.reload();
    return;
  }
  if (!inAttesa) return;
  aggiornando = true;
  inAttesa.postMessage({ type: 'SKIP_WAITING' });
}

export function registraServiceWorker(): void {
  // niente service worker nell'anteprima con dati di esempio (spec anteprima) e in sviluppo
  if (import.meta.env.MODE === 'anteprima' || import.meta.env.DEV) return;
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol !== 'https:' && location.hostname !== 'localhost') return;
  const sw = navigator.serviceWorker;
  // senza controllo all'avvio è la prima installazione, non un aggiornamento
  let avevaControllo = !!sw.controller;
  sw.addEventListener('controllerchange', () => {
    if (aggiornando) location.reload();
    else if (avevaControllo) {
      // "Aggiorna" premuto in un'altra scheda: qui resta l'avviso, e il pulsante ricarica la pagina
      attivataAltrove = true;
      inAttesa = sw.controller;
      avvisa();
    }
    avevaControllo = true;
  });
  sw.register(scriptFidato('/sw.js'), { scope: '/' })
    .then((reg) => {
      const proponi = () => {
        // alla prima installazione non c'è niente da aggiornare
        if (!reg.waiting || !sw.controller) return;
        inAttesa = reg.waiting;
        avvisa();
      };
      proponi();
      reg.addEventListener('updatefound', () => {
        const n = reg.installing;
        n?.addEventListener('statechange', () => {
          if (n.state === 'installed') proponi();
        });
      });
      setInterval(() => void reg.update().catch(() => undefined), 60 * 60 * 1000);
    })
    .catch(() => undefined);
}
