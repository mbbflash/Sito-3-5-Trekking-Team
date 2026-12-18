// Chiamate dell'area soci che senza rete usano l'ultima copia salvata sul dispositivo (dati-soci.ts).
import type { Utente } from '../../shared/tipi';
import { api, ErroreApi, segnalaDatiSalvati } from '../api';
import { oggiRoma } from '../date';
import { cancellaDatiSoci, leggiCopia, salvaCopia, togliCopia } from './dati-soci';

const ME = '/api/me';
let socio: number | null = null;

const senzaRete = (e: unknown) => e instanceof ErroreApi && e.offline;

/** Chi è collegato. Con la rete aggiorna la copia (o la cancella se la sessione non c'è più), senza usa la copia. */
export async function apiMe<R extends { utente: Utente | null } = { utente: Utente | null }>(): Promise<R> {
  try {
    const r = await api<R>(ME);
    if (r.utente) {
      // un altro socio su questo dispositivo: via copie e coda di quello di prima, prima di salvare le nuove
      const prima = await leggiCopia<R>(ME);
      if (prima && prima.utente !== r.utente.id) await cancellaDatiSoci();
      socio = r.utente.id;
      await salvaCopia(ME, r.utente.id, r);
    } else {
      // sessione scaduta o mai aperta: nessun dato di un socio precedente resta sul dispositivo
      socio = null;
      await cancellaDatiSoci();
    }
    return r;
  } catch (e) {
    if (!senzaRete(e)) throw e;
    const c = await leggiCopia<R>(ME);
    if (!c?.dati.utente) throw e;
    socio = c.utente;
    segnalaDatiSalvati(c.salvato);
    return c.dati;
  }
}

/** Dati del socio collegato (mai del direttivo): salvati a ogni risposta, letti dalla copia senza rete. */
export async function apiSocio<T>(url: string): Promise<T> {
  try {
    const d = await api<T>(url);
    if (socio !== null) await salvaCopia(url, socio, d);
    return d;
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
  try {
    const d = await api<T>(url);
    // niente da conservare (nessuna uscita oggi): nessuna copia sul dispositivo
    if (Array.isArray(d) && !d.length) await togliCopia(url);
    else await aggiornaCopiaDelGiorno(url, d);
    return d;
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

/** Logout: oltre alla sessione, via i dati offline. */
export async function dimenticaSocio(): Promise<void> {
  socio = null;
  await cancellaDatiSoci();
}
