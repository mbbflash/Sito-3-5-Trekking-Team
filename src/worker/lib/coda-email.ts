// Invio comune delle code di email: inviti, avvisi, conferme e avvisi di apertura (change code-email-affidabili).

import type { EsitoInvio } from './email';

/** Pausa tra due email: l'API Gmail accetta circa 2 invii al secondo per utente. */
export const PAUSA_MS = 600;
export const MAX_TENTATIVI = 3;

export const pausa = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/**
 * Spedisce le righe una alla volta. `prendi` segna la riga come inviata prima della chiamata a Gmail, così due
 * esecuzioni insieme non spediscono la stessa email, e restituisce il messaggio pronto (null = riga da saltare).
 * Un'email rifiutata va in errore dopo MAX_TENTATIVI. Con Gmail fermo o la configurazione sbagliata (`riprova`) resta
 * invece in coda, e il giro si ferma lì: le code leggono prima le righe con meno tentativi, quindi una riga che
 * fallisce sempre non blocca le altre.
 */
export async function spedisciCoda<R extends { tentativi: number }, P>(
  righe: R[],
  opz: {
    pausaMs?: number;
    prendi: (r: R) => Promise<P | null>;
    invia: (r: R, preso: P) => Promise<EsitoInvio>;
    riuscita?: (r: R) => Promise<unknown>;
    fallita: (r: R, stato: 'errore' | 'in_coda', codice: string) => Promise<unknown>;
  },
): Promise<{ inviati: number; errori: number }> {
  const esito = { inviati: 0, errori: 0 };
  let primo = true;
  for (const r of righe) {
    const preso = await opz.prendi(r);
    if (preso === null) continue;
    if (!primo) await pausa(opz.pausaMs ?? PAUSA_MS);
    primo = false;
    const invio = await opz.invia(r, preso);
    if (invio.ok) {
      esito.inviati++;
      await opz.riuscita?.(r);
      continue;
    }
    esito.errori++;
    const finita = !invio.riprova && r.tentativi + 1 >= MAX_TENTATIVI;
    await opz.fallita(r, finita ? 'errore' : 'in_coda', invio.codice);
    if (invio.riprova) break;
  }
  return esito;
}
