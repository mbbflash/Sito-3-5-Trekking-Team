// Chiamate dell'area soci che senza rete usano l'ultima copia salvata sul dispositivo (dati-soci.ts).
import type { Utente } from '../../shared/tipi';
import { api, ErroreApi, segnalaDatiSalvati } from '../api';
import { cancellaDatiSoci, leggiCopia, salvaCopia } from './dati-soci';

const ME = '/api/me';
let socio: number | null = null;

const senzaRete = (e: unknown) => e instanceof ErroreApi && e.offline;

/** Chi è collegato. Con la rete aggiorna la copia (o la cancella se la sessione non c'è più), senza usa la copia. */
export async function apiMe<R extends { utente: Utente | null } = { utente: Utente | null }>(): Promise<R> {
  try {
    const r = await api<R>(ME);
    if (r.utente) {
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

/** Logout: oltre alla sessione, via i dati offline. */
export async function dimenticaSocio(): Promise<void> {
  socio = null;
  await cancellaDatiSoci();
}
