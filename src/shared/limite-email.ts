// Quante email il sito manda al massimo in 24 ore: si cambia da Gestione > Impostazioni (change limite-email-regolabile).

import { migliaia } from './formatta';

/** 400 finché Google non conferma i 2.000 al giorno per il piano no profit; poi si alza dal pannello. */
export const LIMITE_EMAIL_PREDEFINITO = 400;
/** Sopra le 150 di chi non ha un account (LIMITE_ESTRANEI_24H), così resta posto per i soci. */
export const LIMITE_EMAIL_MINIMO = 200;
/** Google Workspace indica 2.000 al giorno per utente. */
export const LIMITE_EMAIL_MASSIMO = 1800;

/** Risposta di GET e PUT /api/admin/impostazioni/email. */
export interface StatoLimiteEmail {
  limite: number;
  inviate_24h: number;
  in_coda: number;
}

/** Accetta anche il punto delle migliaia ("1.000"). */
export function controllaLimiteEmail(v: unknown): { limite: number } | { errore: string } {
  const t = String(v ?? '').trim();
  const n = /^(\d{1,4}|\d\.\d{3})$/.test(t) ? Number(t.replace('.', '')) : NaN;
  if (n >= LIMITE_EMAIL_MINIMO && n <= LIMITE_EMAIL_MASSIMO) return { limite: n };
  return {
    errore: `Scrivi un numero intero da ${migliaia(LIMITE_EMAIL_MINIMO)} a ${migliaia(LIMITE_EMAIL_MASSIMO)}.`,
  };
}
