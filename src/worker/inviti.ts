// Email di primo accesso (change email-primo-accesso, spec autenticazione e gestione-direttivo).
// Il direttivo mette in coda gli inviti; la coda parte subito e poi a ogni cron orario, con al massimo
// LIMITE_24H email in 24 ore e PER_GIRO per ogni esecuzione (limite di sottorichieste del piano gratuito dei
// Workers). Invio con Gmail di Google Workspace (change email-con-gmail).

import { confermeUltime24h } from './conferme';
import type { Condizione } from './lib/batch';
import { b64url } from './lib/firma';
import { emailConfigurata, emailContate24h, emailEstranei24h, emailPrimoAccesso, inviaEmail } from './lib/email';
import { casuale } from './lib/password';
import { hashToken } from './lib/sessione';
import { oggiRoma } from '../shared/testo';
import type { RiepilogoInviti } from '../shared/tipi';
import { avvisiUltime24h } from './avvisi';
import { avvisamiUltime24h } from './avvisami';

/** Workspace consente 2.000 email al giorno per utente (500 in prova): margine per gli invii a mano dalla stessa casella. */
export const LIMITE_24H = 400;
/**
 * Quante di quelle 400 può avviare chi non ha un account, con l'iscrizione da ospite e la domanda di adesione: il resto è
 * sempre libero per inviti e avvisi ai soci (change limiti-moduli-pubblici). Le altre restano in coda e partono dopo.
 */
export const LIMITE_ESTRANEI_24H = 150;
export const PER_GIRO = 30;
/** Sottorichieste esterne (fetch) per esecuzione nel piano gratuito dei Workers. */
export const SOTTORICHIESTE = 50;
/** Riserva per il token di Gmail e un piccolo margine. */
const RISERVA = 3;
export const GIORNI_VALIDITA = 7;
export const MAX_TENTATIVI = 3;
/** Pausa tra due email: l'API Gmail accetta circa 2 invii al secondo per utente. */
const PAUSA_MS = 600;
export const PERCORSO_PRIMO_ACCESSO = '/primo-accesso';
/** Cookie firmato con l'id dell'invito, lasciato dalla pagina /primo-accesso per il flusso Google (15 minuti). */
export const COOKIE_INVITO = 'tq_invito';
export const DURATA_INVITO = 900;

/**
 * Condizione SQL (alias `u` per utenti) per "socio senza un accesso suo": attivo, nessun Google collegato e
 * solo una password temporanea mai cambiata (o nessuna password). È l'etichetta "Mai entrato" del pannello.
 */
export const SENZA_ACCESSO = `u.attivo = 1 AND (u.cambio_password = 1 OR u.ha_password = 0)
  AND NOT EXISTS (SELECT 1 FROM accessi_esterni a WHERE a.utente_id = u.id AND a.provider = 'google')`;

/** Condizione SQL (alias `u`) per "ha già un invito valido": in coda, oppure inviato e non scaduto. */
const INVITO_VALIDO = `EXISTS (SELECT 1 FROM inviti i WHERE i.utente_id = u.id
  AND (i.stato = 'in_coda' OR (i.stato = 'inviato' AND i.scade > datetime('now'))))`;

export async function senzaAccesso(env: Env, utenteId: number): Promise<boolean> {
  const r = await env.DB.prepare(`SELECT 1 AS ok FROM utenti u WHERE u.id = ? AND ${SENZA_ACCESSO}`)
    .bind(utenteId)
    .first();
  return !!r;
}

/** Origine da mettere nel link: solo https, o http su localhost per lo sviluppo. */
export function origineLink(url: string): string {
  const u = new URL(url);
  if (u.protocol === 'https:' || u.hostname === 'localhost' || u.hostname === '127.0.0.1') return u.origin;
  return `https://${u.host}`;
}

/** Mette in coda l'invito per un socio, annullando quelli precedenti non ancora usati. */
export async function accodaInvito(env: Env, utenteId: number, origine: string, da: number): Promise<number> {
  const [, nuovo] = await env.DB.batch<{ id: number }>([
    env.DB.prepare(
      "UPDATE inviti SET stato = 'annullato', token_hash = NULL WHERE utente_id = ? AND stato IN ('in_coda', 'inviato')",
    ).bind(utenteId),
    env.DB.prepare('INSERT INTO inviti (utente_id, origine, richiesto_da) VALUES (?, ?, ?) RETURNING id').bind(
      utenteId,
      origine,
      da,
    ),
  ]);
  return nuovo?.results[0]?.id ?? 0;
}

/** Soci in regola senza un accesso e senza un invito valido. In regola = tessera non scaduta oggi, con la regola di
 * scadenzaTessera(): la scadenza del Libro Soci, altrimenti il 31 dicembre dell'anno di quota (change quota-in-regola).
 * Le date sono AAAA-MM-GG, quindi il confronto tra testi è corretto. */
const DA_INVITARE = `FROM utenti u WHERE ${SENZA_ACCESSO}
  AND COALESCE(u.scadenza, CASE WHEN u.quota_anno IS NOT NULL THEN u.quota_anno || '-12-31' END) >= ?
  AND NOT ${INVITO_VALIDO}`;

export async function contaDaInvitare(env: Env): Promise<number> {
  const r = await env.DB.prepare(`SELECT COUNT(*) AS n ${DA_INVITARE}`).bind(oggiRoma()).first<{ n: number }>();
  return r?.n ?? 0;
}

/** Mette in coda l'invito per tutti i soci in regola mai entrati; un secondo clic non trova più nessuno. */
export async function accodaTutti(env: Env, origine: string, da: number): Promise<number> {
  const r = await env.DB.prepare(
    `INSERT INTO inviti (utente_id, origine, richiesto_da) SELECT u.id, ?, ? ${DA_INVITARE} ORDER BY u.cognome, u.nome`,
  )
    .bind(origine, da, oggiRoma())
    .run();
  return r.meta.changes ?? 0;
}

/**
 * Email spedite nelle ultime 24 ore dalla casella del sito. Vale il contatore di tutte le email partite (change
 * coda-email-ordinata); la somma delle code (inviti, avvisi, conferme, avvisi di apertura) resta come minimo, così
 * nel primo giorno dopo la pubblicazione, con il contatore ancora vuoto, il limite non si supera.
 */
export async function inviatiUltime24h(env: Env): Promise<number> {
  const r = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM inviti WHERE inviato IS NOT NULL AND inviato > datetime('now', '-1 day')",
  ).first<{ n: number }>();
  const code =
    (r?.n ?? 0) +
    (await avvisiUltime24h(env.DB)) +
    (await confermeUltime24h(env.DB)) +
    // avvisi all'apertura delle iscrizioni (change avvisami-iscrizioni)
    (await avvisamiUltime24h(env.DB));
  return Math.max(code, await emailContate24h(env.DB));
}

/** Email ancora disponibili nelle 24 ore per chi non ha un account. */
export const margineEstranei = async (env: Env): Promise<number> =>
  Math.max(0, LIMITE_ESTRANEI_24H - (await emailEstranei24h(env.DB)));

export async function riepilogoInviti(env: Env): Promise<RiepilogoInviti> {
  const r = await env.DB.prepare(
    `SELECT SUM(stato = 'in_coda') AS in_coda, SUM(stato = 'errore') AS errori FROM inviti`,
  ).first<{ in_coda: number | null; errori: number | null }>();
  return {
    configurato: emailConfigurata(env),
    in_coda: r?.in_coda ?? 0,
    inviati_24h: await inviatiUltime24h(env),
    errori: r?.errori ?? 0,
    limite: LIMITE_24H,
    da_invitare: await contaDaInvitare(env),
  };
}

const pausa = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/**
 * Spedisce gli inviti in coda, i più vecchi prima, finché restano margine nelle 24 ore e nel giro.
 * Ogni riga passa a 'inviato' con il token prima della chiamata a Gmail (così due esecuzioni insieme non
 * spediscono la stessa email); se la chiamata fallisce torna in coda, o in errore dopo MAX_TENTATIVI.
 */
export async function inviaCoda(
  env: Env,
  opz: { pausaMs?: number; max?: number } = {},
): Promise<{ inviati: number; errori: number }> {
  const esito = { inviati: 0, errori: 0 };
  if (!emailConfigurata(env)) return esito;
  const max = opz.max ?? PER_GIRO;
  if (max <= 0) return esito;
  const margine = Math.min(max, LIMITE_24H - (await inviatiUltime24h(env)));
  if (margine <= 0) return esito;
  const { results } = await env.DB.prepare(
    `SELECT i.id, i.utente_id, i.origine, i.tentativi, u.email, u.nome FROM inviti i JOIN utenti u ON u.id = i.utente_id
     WHERE i.stato = 'in_coda' ORDER BY i.id LIMIT ?`,
  )
    .bind(margine)
    .all<{ id: number; utente_id: number; origine: string; tentativi: number; email: string; nome: string }>();
  let primo = true;
  for (const inv of results) {
    // il socio nel frattempo è entrato (per esempio con Google) o è stato disattivato: l'invito non serve più
    if (!(await senzaAccesso(env, inv.utente_id))) {
      await env.DB.prepare("UPDATE inviti SET stato = 'annullato' WHERE id = ? AND stato = 'in_coda'")
        .bind(inv.id)
        .run();
      continue;
    }
    const token = b64url(casuale(32));
    const preso = await env.DB.prepare(
      `UPDATE inviti SET stato = 'inviato', token_hash = ?, inviato = datetime('now'),
       scade = datetime('now', ?), errore = NULL WHERE id = ? AND stato = 'in_coda'`,
    )
      .bind(await hashToken(token), `+${GIORNI_VALIDITA} days`, inv.id)
      .run();
    if ((preso.meta.changes ?? 0) !== 1) continue;
    if (!primo) await pausa(opz.pausaMs ?? PAUSA_MS);
    primo = false;
    const link = `${inv.origine}${PERCORSO_PRIMO_ACCESSO}?t=${token}`;
    const r = await inviaEmail(env, {
      a: inv.email,
      ...emailPrimoAccesso(inv.nome, link, GIORNI_VALIDITA),
    });
    if (r.ok) {
      esito.inviati++;
      continue;
    }
    esito.errori++;
    const finito = inv.tentativi + 1 >= MAX_TENTATIVI;
    await env.DB.prepare(
      `UPDATE inviti SET stato = ?, token_hash = NULL, inviato = NULL, scade = NULL, tentativi = tentativi + 1, errore = ?
       WHERE id = ?`,
    )
      .bind(finito ? 'errore' : 'in_coda', r.codice, inv.id)
      .run();
    // limite di frequenza o servizio giù: il resto della coda aspetta il prossimo giro
    if (r.riprova) break;
  }
  if (esito.inviati || esito.errori) console.log('Inviti di primo accesso', JSON.stringify(esito));
  return esito;
}

/**
 * Email che il giro orario può ancora spedire: al massimo PER_GIRO e comunque dentro le SOTTORICHIESTE
 * dell'esecuzione, dopo quelle già usate dai fogli Google (soci, uscite, vecchia app) nello stesso giro.
 */
export function emailNelGiro(usate: number): number {
  return Math.max(0, Math.min(PER_GIRO, SOTTORICHIESTE - RISERVA - usate));
}

/** `fetch` che conta le chiamate, per sapere quante sottorichieste ha usato una parte del giro. */
export function contaChiamate(f: typeof fetch = fetch): { f: typeof fetch; usate: () => number } {
  let n = 0;
  const contato = ((...a: Parameters<typeof fetch>) => {
    n++;
    return f(...a);
  }) as typeof fetch;
  return { f: contato, usate: () => n };
}

export type EsitoToken =
  | { ok: true; invito: number; utente: number; nome: string; email: string }
  | { ok: false; codice: 'non-valido' | 'scaduto' | 'usato' | 'ha-gia-accesso' };

/** Controlla il token di un link d'invito senza consumarlo. */
export async function leggiToken(env: Env, token: unknown): Promise<EsitoToken> {
  if (typeof token !== 'string' || !/^[\w-]{20,100}$/.test(token)) return { ok: false, codice: 'non-valido' };
  const r = await env.DB.prepare(
    `SELECT i.id, i.utente_id, i.stato, i.scade > datetime('now') AS valido, u.nome, u.email, u.attivo
     FROM inviti i JOIN utenti u ON u.id = i.utente_id WHERE i.token_hash = ?`,
  )
    .bind(await hashToken(token))
    .first<{
      id: number;
      utente_id: number;
      stato: string;
      valido: number;
      nome: string;
      email: string;
      attivo: number;
    }>();
  if (!r || !r.attivo) return { ok: false, codice: 'non-valido' };
  if (r.stato === 'usato') return { ok: false, codice: 'usato' };
  if (r.stato !== 'inviato') return { ok: false, codice: 'non-valido' };
  if (!r.valido) return { ok: false, codice: 'scaduto' };
  if (!(await senzaAccesso(env, r.utente_id))) return { ok: false, codice: 'ha-gia-accesso' };
  return { ok: true, invito: r.id, utente: r.utente_id, nome: r.nome, email: r.email };
}

/** Invito ancora usabile, dato il suo id (flusso Google): stesso controllo di leggiToken. */
export async function invitoUsabile(env: Env, id: number): Promise<{ utente: number } | null> {
  const r = await env.DB.prepare(
    "SELECT utente_id FROM inviti WHERE id = ? AND stato = 'inviato' AND scade > datetime('now')",
  )
    .bind(id)
    .first<{ utente_id: number }>();
  if (!r || !(await senzaAccesso(env, r.utente_id))) return null;
  return { utente: r.utente_id };
}

/** L'invito vale ancora e il socio è attivo: da ricontrollare nella transazione che lo usa (uso singolo). */
export const invitoValido = (id: number, utente: number): Condizione => ({
  sql: `EXISTS (SELECT 1 FROM inviti i JOIN utenti u ON u.id = i.utente_id
        WHERE i.id = ? AND u.id = ? AND i.stato = 'inviato' AND i.scade > datetime('now') AND u.attivo = 1)`,
  valori: [id, utente],
});

/** Segna l'invito come usato (l'impronta resta, per dire "link già usato"). */
export const usaInvito = (db: D1Database, id: number): D1PreparedStatement =>
  db.prepare("UPDATE inviti SET stato = 'usato', usato = datetime('now') WHERE id = ?").bind(id);

/** Pulizia giornaliera (spec privacy): via gli inviti chiusi creati da più di 12 mesi. */
export async function pulisciInviti(env: Env): Promise<number> {
  const r = await env.DB.prepare(
    `DELETE FROM inviti WHERE creato < datetime('now', '-12 months')
     AND (stato IN ('usato', 'annullato', 'errore') OR (stato = 'inviato' AND scade < datetime('now')))`,
  ).run();
  return r.meta.changes ?? 0;
}
