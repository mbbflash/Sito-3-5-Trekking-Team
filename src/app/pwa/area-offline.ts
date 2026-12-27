// Chiamate dell'area soci che senza rete usano l'ultima copia salvata sul dispositivo (dati-soci.ts).
import type { Utente } from '../../shared/tipi';
import { api, ErroreApi, segnalaDatiSalvati, SERVE_RETE } from '../api';
import { oggiRoma } from '../date';
import { COPIA_ME as ME, leggiCopia, salvaCopia, togliCopia } from './dati-soci';
import { copiaScaduta } from './durata';
import { chiudiSessione, pulisciDispositivo, togliTestiAltrui, uscitaInSospeso } from './dispositivo';

let socio: number | null = null;

/** Chi è collegato in questa scheda, null se nessuno. */
export const socioQui = (): number | null => socio;

// Le altre schede (change dispositivo-pulito, spec pwa "Uscita e cambio di persona nelle altre schede"): chi esce o entra lo
// annuncia, e una scheda con una persona diversa si ricarica, così spariscono anche i dati già sullo schermo. Il canale si apre
// solo dove qualcuno è entrato: per i visitatori resta il ritorno immediato alla pagina di prima.
let canale: BroadcastChannel | null = null;

function apriCanale(): BroadcastChannel | null {
  if (canale || typeof BroadcastChannel === 'undefined') return canale;
  canale = new BroadcastChannel('tq-socio');
  canale.onmessage = (ev: MessageEvent<unknown>) => {
    const altro = (ev.data as { utente?: unknown } | null)?.utente;
    if ((altro !== null && typeof altro !== 'number') || socio === null || altro === socio) return;
    socio = null;
    // dall'area soci si torna al suo ingresso: l'indirizzo aperto era della persona di prima
    if (location.pathname.startsWith('/area')) location.replace('/area');
    else location.reload();
  };
  return canale;
}

const annuncia = (): void => apriCanale()?.postMessage({ utente: socio });

/** Con un segnale debole, dopo questo tempo si usa la copia salvata (come il service worker). */
const ATTESA_RETE_MS = 4000;

/**
 * Risposta della rete; se tarda e sul telefono c'è una copia vale come "senza rete" (change senza-rete-affidabile). La
 * richiesta continua e quando arriva aggiorna la copia.
 */
async function entroPoco<T>(daRete: Promise<T>, copia: Promise<unknown>): Promise<T> {
  daRete.catch(() => undefined);
  if (!(await copia)) return daRete;
  const lenta = new Promise<never>((_, ko) => setTimeout(() => ko(new ErroreApi(SERVE_RETE, 0, true)), ATTESA_RETE_MS));
  return Promise.race([daRete, lenta]);
}

const senzaRete = (e: unknown) => e instanceof ErroreApi && e.offline;

/** Chi è collegato. Con la rete aggiorna la copia (o la cancella se la sessione non c'è più), senza usa la copia. */
export async function apiMe<R extends { utente: Utente | null } = { utente: Utente | null }>(): Promise<R> {
  // "Esci" premuto e non ancora arrivato al sito: prima si chiude quell'accesso, poi si chiede chi è collegato
  if (uscitaInSospeso() && !(await chiudiSessione()))
    throw navigator.onLine
      ? new ErroreApi('Non riusciamo ancora a chiudere l’accesso di prima. Controlla la connessione e riprova.', 503)
      : new ErroreApi(SERVE_RETE, 0, true);
  try {
    const r = await entroPoco(api<R>(ME), leggiCopia(ME));
    if (r.utente) {
      // un altro socio su questo dispositivo: via copie e coda di quello di prima, prima di salvare le nuove
      const prima = await leggiCopia<R>(ME);
      if (prima && prima.utente !== r.utente.id) await pulisciDispositivo({ bozze: true });
      togliTestiAltrui(r.utente.id);
      await salvaCopia(ME, r.utente.id, r);
      if (socio !== r.utente.id) {
        socio = r.utente.id;
        annuncia();
      }
    } else {
      // sessione scaduta o mai aperta: nessun dato di un socio precedente resta sul dispositivo
      socio = null;
      await pulisciDispositivo({ bozze: false });
    }
    return r;
  } catch (e) {
    if (!senzaRete(e)) throw e;
    const c = await leggiCopia<R>(ME);
    if (!c?.dati.utente) throw e;
    // vecchia quanto una sessione scaduta: non si mostra più
    if (copiaScaduta(c.salvato, c.dati.utente.ruolo)) {
      socio = null;
      await pulisciDispositivo({ bozze: false });
      throw e;
    }
    socio = c.utente;
    segnalaDatiSalvati(c.salvato);
    return c.dati;
  }
}

/** Dati del socio collegato (mai del direttivo): salvati a ogni risposta, letti dalla copia senza rete. */
export async function apiSocio<T>(url: string): Promise<T> {
  // chi l'ha chiesta: una risposta in ritardo non diventa la copia di chi è entrato nel frattempo
  const io = socio;
  try {
    const daRete = api<T>(url).then(async (d) => {
      if (socio !== null && (io === null || io === socio)) await salvaCopia(url, socio, d);
      return d;
    });
    return await entroPoco(daRete, socio === null ? Promise.resolve(null) : leggiCopia(url, socio));
  } catch (e) {
    if (!senzaRete(e) || socio === null) throw e;
    const c = await leggiCopia<T>(url, socio);
    if (!c) throw e;
    segnalaDatiSalvati(c.salvato);
    return c.dati;
  }
}

/** Cambia la copia offline di un indirizzo del socio collegato, per esempio dopo una modifica fatta senza rete. */
export async function cambiaCopia<T>(url: string, f: (d: T) => T): Promise<void> {
  if (socio === null) return;
  const c = await leggiCopia<T>(url, socio);
  if (c) await salvaCopia(url, socio, f(c.dati));
}

/** Copia valida solo per il giorno in cui è stata salvata (ora italiana). */
interface DelGiorno<T> {
  giorno: string;
  dati: T;
}

/**
 * Dati del direttivo che servono senza rete solo il giorno dell'uscita, come i nomi delle presenze al ritrovo
 * (change uscita-senza-rete, spec gestione-direttivo "Nomi delle presenze sul dispositivo"): la copia si usa solo
 * nello stesso giorno, poi si cancella. Come le altre copie sparisce al logout e su 401.
 */
export async function apiDelGiorno<T>(url: string): Promise<T> {
  const io = socio;
  try {
    const daRete = api<T>(url).then(async (d) => {
      if (io !== null && io !== socio) return d;
      // niente da conservare (nessuna uscita oggi): nessuna copia sul dispositivo
      if (Array.isArray(d) && !d.length) await togliCopia(url);
      else await aggiornaCopiaDelGiorno(url, d);
      return d;
    });
    const diOggi = leggiCopia<DelGiorno<T>>(url).then((c) => c?.dati.giorno === oggiRoma());
    return await entroPoco(daRete, diOggi);
  } catch (e) {
    if (!senzaRete(e) || socio === null) throw e;
    const c = await leggiCopia<DelGiorno<T>>(url, socio);
    if (!c) throw e;
    if (c.dati.giorno !== oggiRoma()) {
      await togliCopia(url);
      throw e;
    }
    segnalaDatiSalvati(c.salvato);
    return c.dati.dati;
  }
}

/** Aggiorna la copia del giorno dopo una modifica fatta sul telefono (per esempio una presenza segnata offline). */
export async function aggiornaCopiaDelGiorno<T>(url: string, dati: T): Promise<void> {
  if (socio === null) return;
  const copia: DelGiorno<T> = { giorno: oggiRoma(), dati };
  await salvaCopia(url, socio, copia);
}

/** Via la copia del giorno se è di un giorno passato. */
export async function pulisciCopiaDelGiorno(url: string): Promise<void> {
  const c = await leggiCopia<DelGiorno<unknown>>(url);
  if (c && c.dati.giorno !== oggiRoma()) await togliCopia(url);
}

/** Logout: via dal dispositivo tutti i dati della persona, anche nelle altre schede. */
export async function dimenticaSocio(): Promise<void> {
  socio = null;
  await pulisciDispositivo({ bozze: true });
  try {
    sessionStorage.clear();
  } catch {
    // niente da cancellare
  }
  annuncia();
}
