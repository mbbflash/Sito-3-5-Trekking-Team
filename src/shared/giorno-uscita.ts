// Quando compare la scheda "Il giorno dell'uscita" in Bacheca (change giorno-uscita-zaino, spec area-soci "Il giorno
// dell'uscita in Bacheca"): dalle 14 del giorno prima a fine giornata, in ora italiana.

import { oggiRoma } from './testo';

/** Ora italiana da cui la scheda compare il giorno prima. */
export const ORA_GIORNO_PRIMA = 14;

/** Data (AAAA-MM-GG) e ora (0-23) di un istante a Roma. */
export function oraRoma(adesso: Date): { giorno: string; ora: number } {
  const giorno = oggiRoma(adesso);
  const ora = Number(adesso.toLocaleString('en-GB', { timeZone: 'Europe/Rome', hour: '2-digit', hour12: false }));
  return { giorno, ora: ora % 24 };
}

function giornoDopo(data: string): string {
  const d = new Date(`${data}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** 'oggi', 'domani' se la scheda va mostrata, altrimenti null. */
export function quandoScheda(dataUscita: string, adesso: Date = new Date()): 'oggi' | 'domani' | null {
  const { giorno, ora } = oraRoma(adesso);
  if (dataUscita === giorno) return 'oggi';
  if (dataUscita === giornoDopo(giorno) && ora >= ORA_GIORNO_PRIMA) return 'domani';
  return null;
}

/** Iscrizione che dà diritto alla scheda: posto preso, non disdetta, uscita in programma. */
export function conIlPosto(i: { in_attesa?: number; disdetto?: number | string | null; stato?: string | null }) {
  return !i.in_attesa && !i.disdetto && !i.stato;
}

/** Numero di telefono dentro il contatto ("Marco 333 123 4567"), pronto per un link tel:, oppure null. */
export function telefonoIn(testo: string): string | null {
  const m = /(\+?\d[\d\s./-]{6,}\d)/.exec(testo);
  if (!m?.[1]) return null;
  let numero = m[1].replace(/[^\d+]/g, '');
  // più cifre di un numero solo ("333 1234567 / 338 7654321"): ci si ferma al primo
  if (numero.length > 14) {
    const basta = /^(\+|00)/.test(numero) ? 12 : 9;
    numero = '';
    for (const pezzo of m[1].split(/[\s./-]+/)) if (numero.length < basta) numero += pezzo;
  }
  return numero.replace(/\+/g, '').length >= 8 ? numero : null;
}

/** Giorni avanti per cui il telefono prepara le uscite da consultare senza rete (change uscita-senza-rete). */
export const GIORNI_PRONTA = 7;

/** Uscite da preparare per l'uso senza rete: con il posto, da oggi a GIORNI_PRONTA giorni (date AAAA-MM-GG, Roma). */
export function daPreparare<
  T extends { data: string; in_attesa?: number; disdetto?: number | string | null; stato?: string | null },
>(iscrizioni: T[], oggi: string): T[] {
  const fine = new Date(`${oggi}T12:00:00Z`);
  fine.setUTCDate(fine.getUTCDate() + GIORNI_PRONTA);
  const limite = fine.toISOString().slice(0, 10);
  return iscrizioni.filter((i) => conIlPosto(i) && i.data >= oggi && i.data <= limite);
}
