// Coda delle azioni fatte senza rete (change uscita-senza-rete, spec pwa "Azioni senza rete inviate da sole" e
// "Stato delle modifiche in attesa"). Sta nel database dei soci (dati-soci.ts), quindi si cancella al logout e a sessione finita.
//
// - Una voce per cosa toccata: la chiave ("diario:12", "presenza:345") è la chiave primaria, l'ultima azione vince.
// - L'invio è ripetibile: le rotte usate (PUT del diario, presenza del direttivo) sono idempotenti.
// - Un solo invio alla volta tra schede e service worker, con il lucchetto "tq-coda" (Web Locks) dove esiste.
// - Lo usa anche il service worker (evento "sync"): niente DOM qui.

import { cancellaDatiSoci, CODA, COPIA_ME, leggiCopia, operazioneSu, sessioneFinita } from './dati-soci';
import { esito } from './esito-coda';

export interface Azione {
  chiave: string;
  /** socio che l'ha fatta: le voci di un altro socio non partono mai */
  utente: number;
  metodo: 'POST' | 'PUT';
  url: string;
  corpo: unknown;
  /** come la legge il socio, per esempio "Nota del diario: Pania della Croce" */
  descrizione: string;
  /** ISO, per l'ordine di invio */
  creata: string;
  /** motivo del rifiuto del server: la voce resta finché il socio non chiude l'avviso */
  errore?: string;
  /** fatta mentre il telefono era senza rete (change presenze-in-diretta: solo di queste e di quelle rimaste in
   * attesa si avvisa "salvata la modifica fatta senza rete") */
  senzaRete?: boolean;
}

/** Risultato di un giro di invio, annunciato a tutte le pagine aperte. */
export interface Giro {
  inviate: string[];
  /** quelle tra le inviate che hanno aspettato la rete: solo di queste si avvisa (change presenze-in-diretta, una
   * spunta fatta con la rete non è "fatta senza rete") */
  attese: string[];
  rifiutate: { descrizione: string; errore: string }[];
  /** azioni ancora da inviare */
  restano: number;
  sessione: boolean;
}

export const CANALE = 'tq-coda';
/** Un'azione partita entro questo tempo da quando è stata fatta non ha aspettato la rete. */
const ATTESA_AVVISO_MS = 5000;
export const TAG_SYNC = 'tq-coda';

type Messaggio = { tipo: 'cambiata' } | { tipo: 'giro'; giro: Giro };

function annuncia(m: Messaggio): void {
  if (typeof BroadcastChannel === 'undefined') return;
  const c = new BroadcastChannel(CANALE);
  c.postMessage(m);
  c.close();
}

/** Tutte le azioni in coda, dalla più vecchia. */
export async function azioni(): Promise<Azione[]> {
  const tutte = (await operazioneSu<Azione[]>(CODA, 'readonly', (s) => s.getAll()).catch(() => undefined)) ?? [];
  return tutte.sort((a, b) => a.creata.localeCompare(b.creata));
}

/** Mette in coda un'azione (sostituisce quella con la stessa chiave). */
export async function accoda(a: Omit<Azione, 'creata' | 'errore'>): Promise<void> {
  const voce: Azione = { ...a, creata: new Date().toISOString() };
  await operazioneSu(CODA, 'readwrite', (s) => s.put(voce));
  annuncia({ tipo: 'cambiata' });
}

/** Toglie un'azione: inviata, oppure rifiutata e già letta dal socio. */
export async function togli(chiave: string): Promise<void> {
  await operazioneSu(CODA, 'readwrite', (s) => s.delete(chiave)).catch(() => undefined);
  annuncia({ tipo: 'cambiata' });
}

/**
 * Chiude un'azione dopo la risposta del server: la toglie, o la tiene con il motivo del rifiuto. Solo se in coda c'è ancora
 * proprio quella: una versione più nuova, messa mentre questa era in viaggio, resta e parte al giro dopo (change
 * senza-rete-affidabile). Lettura e scrittura stanno nella stessa transazione.
 */
async function concludi(a: Azione, errore?: string): Promise<void> {
  await operazioneSu(CODA, 'readwrite', (s) => {
    const r = s.get(a.chiave);
    r.addEventListener('success', () => {
      if ((r.result as Azione | undefined)?.creata !== a.creata) return;
      if (errore) s.put({ ...a, errore });
      else s.delete(a.chiave);
    });
    return r;
  });
}

/** Socio collegato secondo la copia di /api/me (null se nessuno). */
async function socioCollegato(): Promise<number | null> {
  return (await leggiCopia<unknown>(COPIA_ME))?.utente ?? null;
}

async function giro(): Promise<Giro> {
  const g: Giro = { inviate: [], attese: [], rifiutate: [], restano: 0, sessione: false };
  const io = await socioCollegato();
  for (const a of await azioni()) {
    if (a.errore) continue;
    // di un altro socio (non dovrebbe succedere: al cambio di socio si cancella tutto) o senza socio: non parte
    if (a.utente !== io) {
      await togli(a.chiave);
      continue;
    }
    let r: Response;
    try {
      r = await fetch(a.url, {
        method: a.metodo,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(a.corpo),
        credentials: 'same-origin',
      });
    } catch {
      break; // ancora senza rete: si riprova al prossimo giro, nello stesso ordine
    }
    const e = esito(r.status);
    if (e === 'riprova') break;
    if (e === 'sessione') {
      // come per ogni 401: se il sito conferma che la sessione è finita, via tutti i dati del socio (spec pwa)
      if (!(await sessioneFinita())) break;
      await cancellaDatiSoci();
      g.sessione = true;
      break;
    }
    if (e === 'inviata') {
      await concludi(a);
      g.inviate.push(a.descrizione);
      if (a.senzaRete || Date.now() - Date.parse(a.creata) > ATTESA_AVVISO_MS) g.attese.push(a.descrizione);
      continue;
    }
    const corpo = (await r.json().catch(() => ({}))) as { errore?: unknown };
    const errore = typeof corpo.errore === 'string' && corpo.errore ? corpo.errore : `Errore ${r.status}`;
    await concludi(a, errore);
    g.rifiutate.push({ descrizione: a.descrizione, errore });
  }
  g.restano = g.sessione ? 0 : (await azioni()).filter((a) => !a.errore).length;
  return g;
}

/** Manda le azioni in coda, una volta sola anche con più schede e il service worker. */
export async function invia(): Promise<Giro> {
  const locks = (globalThis as { navigator?: { locks?: LockManager } }).navigator?.locks;
  const g = locks ? await locks.request(CANALE, () => giro()) : await giro();
  if (g.inviate.length || g.rifiutate.length || g.sessione) annuncia({ tipo: 'giro', giro: g });
  return g;
}

/** Ascolta i cambiamenti della coda (da questa pagina, dalle altre schede e dal service worker). */
export function suCoda(f: (m: Messaggio) => void): () => void {
  if (typeof BroadcastChannel === 'undefined') return () => undefined;
  const c = new BroadcastChannel(CANALE);
  c.onmessage = (ev: MessageEvent<Messaggio>) => f(ev.data);
  return () => c.close();
}
