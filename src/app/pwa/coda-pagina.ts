// Inneschi dell'invio della coda dalla pagina (change uscita-senza-rete): ritorno della rete, apertura dell'area
// soci, ritorno in primo piano, e Background Sync dove il browser lo offre (il service worker invia anche a pagina
// chiusa). Su iPhone, senza Background Sync, restano gli inneschi della pagina.

import { useSyncExternalStore } from 'react';
import { accoda, azioni, invia, suCoda, TAG_SYNC, type Azione, type Giro } from './coda';

interface RegistrazioneConSync extends ServiceWorkerRegistration {
  sync?: { register(tag: string): Promise<void> };
}

function chiediSync(): void {
  if (!('serviceWorker' in navigator)) return;
  void navigator.serviceWorker.ready
    .then((reg) => (reg as RegistrazioneConSync).sync?.register(TAG_SYNC))
    .catch(() => undefined);
}

/** Prova a inviare adesso, se c'è rete. */
export function provaAInviare(): void {
  if (navigator.onLine) void invia().catch(() => undefined);
}

/** Mette in coda e prova subito; senza rete chiede al browser di avvisare il service worker al ritorno del segnale. */
export async function accodaEInvia(a: Omit<Azione, 'creata' | 'errore' | 'senzaRete'>): Promise<void> {
  await accoda({ ...a, senzaRete: !navigator.onLine });
  chiediSync();
  provaAInviare();
}

/** Inneschi della pagina: da chiamare una volta, nell'area soci. */
export function avviaCoda(): () => void {
  const visibile = () => {
    if (document.visibilityState === 'visible') provaAInviare();
  };
  addEventListener('online', provaAInviare);
  document.addEventListener('visibilitychange', visibile);
  provaAInviare();
  return () => {
    removeEventListener('online', provaAInviare);
    document.removeEventListener('visibilitychange', visibile);
  };
}

// Stato della coda condiviso da tutti i componenti della pagina: un solo canale e una sola lettura per cambiamento.
let lista: Azione[] = [];
let ultimoGiro: Giro | null = null;
const ascoltatori = new Set<() => void>();
let chiudiCanale: (() => void) | null = null;
const notifica = () => ascoltatori.forEach((f) => f());
const rileggi = () =>
  void azioni().then((a) => {
    lista = a;
    notifica();
  });

function iscrivi(f: () => void): () => void {
  ascoltatori.add(f);
  if (!chiudiCanale) {
    chiudiCanale = suCoda((m) => {
      if (m.tipo === 'giro') ultimoGiro = m.giro;
      rileggi();
    });
    rileggi();
  }
  return () => {
    ascoltatori.delete(f);
    if (!ascoltatori.size && chiudiCanale) {
      chiudiCanale();
      chiudiCanale = null;
    }
  };
}

const chiudiGiro = () => {
  ultimoGiro = null;
  notifica();
};

/** Azioni in coda, aggiornate a ogni cambiamento, e l'ultimo giro di invio con qualcosa da dire. */
export function useCoda(): { azioni: Azione[]; giro: Giro | null; chiudiGiro: () => void } {
  const a = useSyncExternalStore(
    iscrivi,
    () => lista,
    () => lista,
  );
  const giro = useSyncExternalStore(
    iscrivi,
    () => ultimoGiro,
    () => ultimoGiro,
  );
  return { azioni: a, giro, chiudiGiro };
}
