// Email di conferma senza un'iscrizione a cui appoggiarsi (change email-conferme-iscrizioni, spec iscrizioni-uscite
// "Email di conferma della disdetta", adesione-soci "Email di ricevuta della richiesta di adesione", privacy "Email di
// conferma e promemoria"). La coda email_conferme tiene destinatario e dati solo finché l'email non parte.
// Qui stanno anche il link firmato con cui l'ospite cancella l'iscrizione e l'invio comune delle due code.

import { segnalaInvio, inviaAvvisi } from './avvisi';
import { funzioneAccesa } from './funzioni';
import { PAGAMENTO } from './iscrizione';
import { LIMITE_24H, MAX_TENTATIVI, inviatiUltime24h, margineEstranei } from './inviti';
import { DOMINIO_PRINCIPALE } from './lib/dominio';
import {
  emailAdesione,
  emailConfigurata,
  emailDisdetta,
  emailNovita,
  inviaEmail,
  type DatiAdesione,
  type DatiDisdetta,
  type DatiNovita,
  type Messaggio,
} from './lib/email';
import { chiaveFirma, chiaviVerificaLunghe, firma, verifica } from './lib/firma';

/** Email per ogni invio subito dopo una richiesta, conferme e avvisi insieme (vedi PER_INVIO in avvisi.ts). */
export const PER_INVIO = 15;
const PAUSA_MS = 600;
const GIORNI_CONSERVAZIONE = 30;

/** Interruttori del direttivo (registro comune delle funzioni del sito). */
export const FUNZIONE_CONFERME = 'email_conferme';
export const FUNZIONE_PROMEMORIA = 'email_promemoria';
export const FUNZIONE_CALENDARIO = 'email_calendario';

type Conferma = { tipo: 'disdetta'; dati: DatiDisdetta } | { tipo: 'adesione'; dati: DatiAdesione };

/** Accoda una conferma, se l'interruttore delle conferme è acceso. Restituisce true se è stata accodata. */
export async function accodaConferma(env: Env, destinatario: string, c: Conferma): Promise<boolean> {
  if (!destinatario || !(await funzioneAccesa(env.DB, FUNZIONE_CONFERME))) return false;
  await env.DB.prepare('INSERT INTO email_conferme (tipo, destinatario, dati) VALUES (?, ?, ?)')
    .bind(c.tipo, destinatario, JSON.stringify(c.dati))
    .run();
  segnalaInvio();
  return true;
}

function testoConferma(tipo: string, dati: string | null): Omit<Messaggio, 'a'> | null {
  try {
    const d: unknown = JSON.parse(dati ?? '');
    if (!d || typeof d !== 'object') return null;
    if (tipo === 'disdetta') return emailDisdetta(d as DatiDisdetta, DOMINIO_PRINCIPALE);
    if (tipo === 'adesione') return emailAdesione(d as DatiAdesione, PAGAMENTO);
    // riepilogo "Nuovi eventi" accodato il lunedì da src/worker/novita.ts (change area-soci-nuove-funzioni)
    if (tipo === 'novita' && Array.isArray((d as DatiNovita).eventi) && (d as DatiNovita).eventi.length)
      return emailNovita(d as DatiNovita, DOMINIO_PRINCIPALE);
  } catch {
    // dati rovinati: la riga va in errore
  }
  return null;
}

const pausa = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/** Conferma avviata da chi non ha un account: domanda di adesione o disdetta di un ospite. */
const ESTRANEA_SQL = `(tipo = 'adesione' OR (tipo = 'disdetta' AND json_valid(dati) AND COALESCE(json_extract(dati, '$.ospite'), 0) = 1))`;

/**
 * Le conferme in coda il cui interruttore adesso è spento non partono più: si segnano saltate, senza indirizzo e testo
 * (change limiti-moduli-pubblici).
 */
async function saltaSpente(env: Env, novita: boolean): Promise<void> {
  if (await funzioneAccesa(env.DB, novita ? 'email_novita' : FUNZIONE_CONFERME)) return;
  await env.DB.prepare(
    `UPDATE email_conferme SET stato = 'saltato', destinatario = NULL, dati = NULL
     WHERE stato = 'in_coda' AND (tipo = 'novita') = ?`,
  )
    .bind(novita ? 1 : 0)
    .run();
}

/** Spedisce le conferme in coda, con le stesse regole degli avvisi contro i doppi invii. */
export async function inviaConferme(
  env: Env,
  opz: { max?: number; pausaMs?: number; novita?: boolean } = {},
): Promise<{ inviati: number; errori: number; riprova: boolean }> {
  const esito = { inviati: 0, errori: 0, riprova: false };
  if (!emailConfigurata(env)) return esito;
  await saltaSpente(env, !!opz.novita);
  const margine = Math.min(opz.max ?? PER_INVIO, LIMITE_24H - (await inviatiUltime24h(env)));
  if (margine <= 0) return esito;
  const { results } = await env.DB.prepare(
    // il riepilogo "Nuovi eventi" va per conto suo, dopo le email che servono subito (change coda-email-ordinata)
    // quelle avviate da chi non ha un account solo finché c'è posto nel loro tetto (change limiti-moduli-pubblici)
    `SELECT id, tipo, destinatario, dati, tentativi, ${ESTRANEA_SQL} AS estranea FROM email_conferme
     WHERE stato = 'in_coda' AND (tipo = 'novita') = ?1
       AND (NOT ${ESTRANEA_SQL} OR id IN (SELECT id FROM email_conferme WHERE stato = 'in_coda' AND ${ESTRANEA_SQL}
                                          ORDER BY id LIMIT ?3))
     ORDER BY id LIMIT ?2`,
  )
    .bind(opz.novita ? 1 : 0, margine, await margineEstranei(env))
    .all<{
      id: number;
      tipo: string;
      destinatario: string | null;
      dati: string | null;
      tentativi: number;
      estranea: number;
    }>();
  let primo = true;
  for (const r of results) {
    const m = testoConferma(r.tipo, r.dati);
    if (!m || !r.destinatario) {
      await env.DB.prepare(
        "UPDATE email_conferme SET stato = 'errore', errore = 'dati', destinatario = NULL, dati = NULL WHERE id = ?",
      )
        .bind(r.id)
        .run();
      esito.errori++;
      continue;
    }
    const preso = await env.DB.prepare(
      "UPDATE email_conferme SET stato = 'inviato', inviato = datetime('now'), errore = NULL WHERE id = ? AND stato = 'in_coda'",
    )
      .bind(r.id)
      .run();
    if ((preso.meta.changes ?? 0) !== 1) continue;
    if (!primo) await pausa(opz.pausaMs ?? PAUSA_MS);
    primo = false;
    const invio = await inviaEmail(env, { a: r.destinatario, daEstraneo: !!r.estranea, ...m });
    if (invio.ok) {
      // partita: indirizzo e testo non servono più
      await env.DB.prepare('UPDATE email_conferme SET destinatario = NULL, dati = NULL WHERE id = ?').bind(r.id).run();
      esito.inviati++;
      continue;
    }
    esito.errori++;
    const finito = r.tentativi + 1 >= MAX_TENTATIVI;
    await env.DB.prepare(
      `UPDATE email_conferme SET stato = ?, inviato = NULL, tentativi = tentativi + 1, errore = ?,
         destinatario = CASE WHEN ? THEN NULL ELSE destinatario END, dati = CASE WHEN ? THEN NULL ELSE dati END
       WHERE id = ?`,
    )
      .bind(finito ? 'errore' : 'in_coda', invio.codice, finito ? 1 : 0, finito ? 1 : 0, r.id)
      .run();
    if (invio.riprova) {
      esito.riprova = true;
      break;
    }
  }
  if (esito.inviati || esito.errori) console.log('Conferme email', JSON.stringify(esito));
  return esito;
}

/**
 * Spedisce prima le conferme, poi gli avvisi agli iscritti (subentri, cambi, promemoria) e per ultimo il riepilogo
 * "Nuovi eventi" del lunedì, nello stesso budget: un riepilogo a tutti i soci non deve far slittare di ore un subentro
 * (change coda-email-ordinata). Dopo una richiesta (middleware) e al giro orario con il margine rimasto.
 */
export async function inviaEmailInCoda(env: Env, opz: { max?: number; pausaMs?: number } = {}): Promise<void> {
  const max = opz.max ?? PER_INVIO;
  if (max <= 0) return;
  const c = await inviaConferme(env, { ...opz, max });
  if (c.riprova) return;
  let resto = max - c.inviati - c.errori;
  if (resto <= 0) return;
  const a = await inviaAvvisi(env, { ...opz, max: resto });
  resto -= a.inviati + a.errori;
  if (resto > 0) await inviaConferme(env, { ...opz, max: resto, novita: true });
}

/** Pulizia giornaliera: via le righe con più di 30 giorni (e i dati rimasti di quelle mai partite). */
export async function pulisciConferme(env: Env): Promise<number> {
  const r = await env.DB.prepare('DELETE FROM email_conferme WHERE creato < datetime(?, ?)')
    .bind('now', `-${GIORNI_CONSERVAZIONE} days`)
    .run();
  return r.meta.changes ?? 0;
}

/** Conferme spedite nelle ultime 24 ore, per il limite comune con inviti e avvisi. */
export async function confermeUltime24h(db: D1Database): Promise<number> {
  const r = await db
    .prepare(
      "SELECT COUNT(*) AS n FROM email_conferme WHERE inviato IS NOT NULL AND inviato > datetime('now', '-1 day')",
    )
    .first<{ n: number }>();
  return r?.n ?? 0;
}

// --- Link con cui l'ospite cancella l'iscrizione (spec iscrizioni-uscite "Disdetta dell'ospite con il link") ---

interface ContenutoLink extends Record<string, unknown> {
  i: number;
  e: string;
}

/** Il link scade alla fine del giorno dopo l'uscita (UTC, con margine per il fuso). */
function secondiValidita(dataUscita: string, adesso = Date.now()): number {
  const fine = new Date(`${dataUscita}T00:00:00Z`);
  if (Number.isNaN(fine.getTime())) return 0;
  fine.setUTCDate(fine.getUTCDate() + 2);
  return Math.floor((fine.getTime() - adesso) / 1000);
}

/** Link personale per cancellare l'iscrizione dell'ospite; null senza chiave di firma o a uscita passata. */
export async function linkCancella(
  env: Env,
  iscrizioneId: number,
  email: string,
  dataUscita: string,
): Promise<string | null> {
  const chiave = chiaveFirma(env);
  const secondi = secondiValidita(dataUscita);
  if (!chiave || secondi <= 0) return null;
  const t = await firma(chiave, 'disdici', { i: iscrizioneId, e: email.toLowerCase() }, secondi);
  return `${DOMINIO_PRINCIPALE}/disdici?t=${encodeURIComponent(t)}`;
}

/** Iscrizione e email del link, se la firma torna e non è scaduto. */
export async function leggiLinkCancella(env: Env, t: string | undefined): Promise<ContenutoLink | null> {
  const chiavi = chiaviVerificaLunghe(env);
  if (!chiavi.length || !t) return null;
  const d = await verifica<ContenutoLink>(chiavi, 'disdici', t, { senzaScopo: true });
  return d && typeof d.i === 'number' && typeof d.e === 'string' ? d : null;
}
