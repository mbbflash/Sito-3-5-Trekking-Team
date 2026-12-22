// Uscita pronta senza rete (change uscita-senza-rete, spec pwa "Uscita pronta senza rete" e "Tracce GPX sul
// dispositivo"). Con la rete, per le uscite dei prossimi giorni a cui il socio ha il posto, si chiedono pagina, tracce
// GPX e prime foto: le salva il service worker (pagina in tq-dati perché il server la marca X-Offline, tracce in
// tq-tracce, foto in tq-statici). Qui solo le richieste e la lettura dello stato dalle cache.

import { daPreparare } from '../../shared/giorno-uscita';
import { fileTraccia } from '../../shared/traccia';
import { oggiRoma } from '../date';
import type { MiaIscrizione } from '../tipi';
import { apiSocio } from './area-offline';
import { PREFISSO_PRONTA as PREFISSO } from './dispositivo';

/** Ogni quanto si rinfresca la copia di un'uscita. */
const OGNI_MS = 6 * 60 * 60 * 1000;
/** Foto della pagina scaricate in anticipo: le prime, quelle che si vedono aprendola. */
const FOTO = 6;
/** Ora dell'ultima preparazione di un'uscita (nessun dato personale: solo l'id dell'evento). */

const paginaDi = (id: number) => `/api/eventi/${id}/pagina`;

/** Solo con un service worker che controlla la pagina: senza, nessuno salverebbe le risposte. */
const conServiceWorker = () =>
  typeof caches !== 'undefined' && 'serviceWorker' in navigator && !!navigator.serviceWorker.controller;

/** File GPX dei blocchi Traccia di una pagina. */
export function tracceDi(blocchi: unknown): string[] {
  if (!Array.isArray(blocchi)) return [];
  const out = blocchi
    .map((b) =>
      b && typeof b === 'object' && (b as { tipo?: unknown }).tipo === 'traccia'
        ? (b as { file?: unknown }).file
        : null,
    )
    .filter(fileTraccia);
  return [...new Set(out)];
}

/** Prime foto di una pagina, nell'ordine in cui compaiono. */
export function fotoDi(blocchi: unknown): string[] {
  const tutte = JSON.stringify(blocchi ?? []).match(/\/foto\/[A-Za-z0-9._-]+/g) ?? [];
  return [...new Set(tutte)].slice(0, FOTO);
}

function leggiOra(id: number): number {
  try {
    return Number(localStorage.getItem(PREFISSO + id)) || 0;
  } catch {
    return 0;
  }
}

function scriviOra(id: number | null, tenere?: number[]): void {
  try {
    if (id !== null) localStorage.setItem(PREFISSO + id, String(Date.now()));
    if (!tenere) return;
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k?.startsWith(PREFISSO) && !tenere.includes(Number(k.slice(PREFISSO.length)))) localStorage.removeItem(k);
    }
  } catch {
    /* spazio del browser non disponibile: si riprepara alla prossima apertura */
  }
}

const scarica = (url: string) =>
  fetch(url, { credentials: 'same-origin' })
    .then((r) => r.arrayBuffer())
    .catch(() => undefined);

async function preparaUna(id: number): Promise<void> {
  const r = await fetch(paginaDi(id), { credentials: 'same-origin' });
  // pagina non pubblicata: niente da salvare, ritrovo e orario restano dalla copia di "I miei eventi"
  if (!r.ok) return;
  const { blocchi } = (await r.json()) as { blocchi?: unknown };
  await Promise.all([...tracceDi(blocchi), ...fotoDi(blocchi)].map(scarica));
  scriviOra(id);
}

let inCorso = false;

/** Prepara le uscite dei prossimi giorni; fa qualcosa solo con rete e service worker, al massimo ogni 6 ore per uscita. */
export async function preparaUscite(mie: MiaIscrizione[]): Promise<void> {
  if (inCorso || !conServiceWorker() || !navigator.onLine) return;
  inCorso = true;
  try {
    const uscite = daPreparare(mie, oggiRoma());
    scriviOra(
      null,
      uscite.map((i) => i.id),
    );
    if (!uscite.length) return;
    // il browser non cancella lo spazio del sito quando il telefono è pieno (dove lo concede)
    void navigator.storage?.persist?.().catch(() => undefined);
    for (const i of uscite) if (Date.now() - leggiOra(i.id) > OGNI_MS) await preparaUna(i.id).catch(() => undefined);
    await apiSocio('/api/zaino').catch(() => undefined);
  } finally {
    inCorso = false;
  }
}

export interface StatoPronta {
  pagina: boolean;
  /** tracce della pagina e quante sono già sul telefono */
  tracce: number;
  tracceSalvate: number;
}

/** Cosa di un'uscita è già sul telefono; null senza service worker (sviluppo, anteprima, browser vecchi). */
export async function statoPronta(id: number): Promise<StatoPronta | null> {
  if (!conServiceWorker()) return null;
  const p = await caches.match(paginaDi(id)).catch(() => undefined);
  if (!p) return { pagina: false, tracce: 0, tracceSalvate: 0 };
  const { blocchi } = (await p.json().catch(() => ({}))) as { blocchi?: unknown };
  const tracce = tracceDi(blocchi);
  const salvate = await Promise.all(
    tracce.map((t) =>
      caches.match(t).then(
        (x) => !!x,
        () => false,
      ),
    ),
  );
  return { pagina: true, tracce: tracce.length, tracceSalvate: salvate.filter(Boolean).length };
}
