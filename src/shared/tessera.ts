// Stato della tessera e soci da sollecitare (change strumenti-direttivo, spec solleciti-rinnovo).
// Funzioni pure: le usano il pannello del direttivo, gli avvisi delle uscite e i test.

import { giornoRomaDi } from './testo';

export type StatoTessera = 'attiva' | 'in_scadenza' | 'scaduta';

export interface DatiTessera {
  /** Data di scadenza dal Libro Soci (AAAA-MM-GG), se c'è. */
  scadenza: string | null;
  /** Ultimo anno di quota pagata. */
  quota_anno: number | null;
}

export interface EsitoTessera {
  stato: StatoTessera;
  /** Scadenza usata (AAAA-MM-GG), null se non si può calcolare. */
  scadenza: string | null;
  /** true se la scadenza è il 31 dicembre dell'anno di quota perché manca quella del Libro Soci. */
  provvisoria: boolean;
  /** Giorni di calendario alla scadenza (negativi se passata), null senza scadenza. */
  giorni: number | null;
}

/** Giorni in più per cui un socio risulta "in scadenza". */
export const GIORNI_IN_SCADENZA = 30;
/** Giorni dopo l'ultimo sollecito in cui un socio torna "da sollecitare". */
export const GIORNI_TRA_SOLLECITI = 14;

const DATA = /^\d{4}-\d{2}-\d{2}$/;

/** Giorni di calendario da `da` ad `a` (date AAAA-MM-GG, eventualmente seguite dall'ora). */
export function giorniTra(da: string, a: string): number {
  const g = (s: string) => Date.UTC(Number(s.slice(0, 4)), Number(s.slice(5, 7)) - 1, Number(s.slice(8, 10)));
  return Math.round((g(a) - g(da)) / 864e5);
}

/** Scadenza da usare: quella del Libro Soci, altrimenti (provvisoria) il 31 dicembre dell'anno di quota. */
export function scadenzaTessera(s: DatiTessera): { scadenza: string | null; provvisoria: boolean } {
  if (s.scadenza && DATA.test(s.scadenza)) return { scadenza: s.scadenza, provvisoria: false };
  if (s.quota_anno) return { scadenza: `${s.quota_anno}-12-31`, provvisoria: true };
  return { scadenza: null, provvisoria: false };
}

/** Stato della tessera alla data `oggi` (AAAA-MM-GG, giorno di calendario a Roma). Senza scadenza è scaduta. */
export function statoTessera(s: DatiTessera, oggi: string): EsitoTessera {
  const { scadenza, provvisoria } = scadenzaTessera(s);
  if (!scadenza) return { stato: 'scaduta', scadenza: null, provvisoria: false, giorni: null };
  const giorni = giorniTra(oggi, scadenza);
  const stato: StatoTessera = giorni < 0 ? 'scaduta' : giorni <= GIORNI_IN_SCADENZA ? 'in_scadenza' : 'attiva';
  return { stato, scadenza, provvisoria, giorni };
}

/**
 * Socio in regola: tessera non scaduta alla data `oggi` (attiva o in scadenza). Criterio unico per bollino dell'area
 * soci, conteggio del direttivo e inviti di primo accesso (change quota-in-regola).
 */
export const inRegola = (s: DatiTessera, oggi: string): boolean => statoTessera(s, oggi).stato !== 'scaduta';

/**
 * Un socio è da sollecitare se la tessera è in scadenza o scaduta e non è stato sollecitato negli ultimi 14 giorni.
 * `ultimoSollecito` è la data (o data e ora UTC di SQLite) dell'ultimo sollecito, null se non ce ne sono.
 */
export function daSollecitare(s: DatiTessera, ultimoSollecito: string | null, oggi: string): boolean {
  if (statoTessera(s, oggi).stato === 'attiva') return false;
  // il sollecito è salvato in UTC: il suo giorno si conta a Roma, come `oggi` (change date-e-orari)
  return !ultimoSollecito || giorniTra(giornoRomaDi(ultimoSollecito), oggi) >= GIORNI_TRA_SOLLECITI;
}
