// Quante email il sito manda al massimo in 24 ore: si cambia da Gestione > Impostazioni (change limite-email-regolabile).

export const LIMITE_EMAIL_PREDEFINITO = 400;
/** Sopra le 150 di chi non ha un account (LIMITE_ESTRANEI_24H), così resta posto per i soci. */
export const LIMITE_EMAIL_MINIMO = 200;
/** Col Workspace no profit Google si ferma a 500 per utente in 24 ore (change limite-email-massimo-450). */
export const LIMITE_EMAIL_MASSIMO = 450;

/** Risposta di GET e PUT /api/admin/impostazioni/email. */
export interface StatoLimiteEmail {
  limite: number;
  inviate_24h: number;
  in_coda: number;
}

export function controllaLimiteEmail(v: unknown): { limite: number } | { errore: string } {
  const t = String(v ?? '').trim();
  const n = /^\d{3}$/.test(t) ? Number(t) : NaN;
  if (n >= LIMITE_EMAIL_MINIMO && n <= LIMITE_EMAIL_MASSIMO) return { limite: n };
  return { errore: `Scrivi un numero intero da ${LIMITE_EMAIL_MINIMO} a ${LIMITE_EMAIL_MASSIMO}.` };
}
