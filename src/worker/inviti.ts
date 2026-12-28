// Email di primo accesso (change email-primo-accesso, spec autenticazione e gestione-direttivo).
// Il direttivo mette in coda gli inviti; la coda parte subito e poi a ogni cron orario, con al massimo
// limite24h() email in 24 ore e PER_GIRO per ogni esecuzione (limite di sottorichieste del piano gratuito dei
// Workers). Invio con Gmail di Google Workspace (change email-con-gmail).

import { confermeUltime24h } from './conferme';
import type { Condizione } from './lib/batch';
import { spedisciCoda } from './lib/coda-email';
import { b64url } from './lib/firma';
import { emailConfigurata, emailContate24h, emailEstranei24h, emailPrimoAccesso, inviaEmail } from './lib/email';
import { leggiImpostazione, salvaImpostazione } from './lib/impostazioni';
import { casuale } from './lib/password';
import { errore, json } from './lib/risposte';
import { hashToken } from './lib/sessione';
import { oggiRoma } from '../shared/testo';
import { controllaLimiteEmail, LIMITE_EMAIL_PREDEFINITO, type StatoLimiteEmail } from '../shared/limite-email';
import type { RiepilogoInviti } from '../shared/tipi';
import { corpoGrezzo, type App } from './app';
import { avvisiUltime24h } from './avvisi';
import { avvisamiUltime24h } from './avvisami';

/** Riga di `impostazioni` con il limite scelto dal direttivo (change limite-email-regolabile). */
const CHIAVE_LIMITE = 'email_limite_24h';
/**
 * Quante email in 24 ore può avviare chi non ha un account, con l'iscrizione da ospite e la domanda di adesione: il resto è
 * sempre libero per inviti e avvisi ai soci (change limiti-moduli-pubblici). Le altre restano in coda e partono dopo.
 */
export const LIMITE_ESTRANEI_24H = 150;
export const PER_GIRO = 30;
/** Sottorichieste esterne (fetch) per esecuzione nel piano gratuito dei Workers. */
export const SOTTORICHIESTE = 50;
/** Riserva per il token di Gmail e un piccolo margine. */
const RISERVA = 3;
export const GIORNI_VALIDITA = 7;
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

/** Email al massimo in 24 ore, tutte insieme. */
async function limite24h(db: D1Database): Promise<number> {
  const r = controllaLimiteEmail(await leggiImpostazione(db, CHIAVE_LIMITE));
  return 'limite' in r ? r.limite : LIMITE_EMAIL_PREDEFINITO;
}

/** Email che possono ancora partire nelle 24 ore. */
export async function margine24h(env: Env): Promise<number> {
  const [limite, inviate] = await Promise.all([limite24h(env.DB), inviatiUltime24h(env)]);
  return Math.max(0, limite - inviate);
}

async function statoLimite(env: Env): Promise<StatoLimiteEmail> {
  const [limite, inviate_24h, coda] = await Promise.all([
    limite24h(env.DB),
    inviatiUltime24h(env),
    env.DB.prepare(
      `SELECT (SELECT COUNT(*) FROM inviti WHERE stato = 'in_coda') + (SELECT COUNT(*) FROM avvisi_email WHERE stato = 'in_coda')
            + (SELECT COUNT(*) FROM email_conferme WHERE stato = 'in_coda') AS n`,
    ).first<{ n: number }>(),
  ]);
  return { limite, inviate_24h, in_coda: coda?.n ?? 0 };
}

/** Limite delle email nel pannello, dopo il controllo del ruolo direttivo su /api/admin/*. */
export function rotteLimiteEmail(app: App): void {
  app.get('/api/admin/impostazioni/email', async (c) => json(await statoLimite(c.env)));

  app.put('/api/admin/impostazioni/email', async (c) => {
    const r = controllaLimiteEmail((await corpoGrezzo(c)).limite);
    if ('errore' in r) return errore(r.errore);
    await salvaImpostazione(c.env.DB, CHIAVE_LIMITE, String(r.limite)).run();
    return json(await statoLimite(c.env));
  });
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
    limite: await limite24h(env.DB),
    da_invitare: await contaDaInvitare(env),
  };
}

/**
 * Spedisce gli inviti in coda, i più vecchi prima, finché restano margine nelle 24 ore e nel giro.
 * Ogni riga passa a 'inviato' con il token prima della chiamata a Gmail (vedi spedisciCoda).
 */
export async function inviaCoda(
  env: Env,
  opz: { pausaMs?: number; max?: number } = {},
): Promise<{ inviati: number; errori: number }> {
  const nulla = { inviati: 0, errori: 0 };
  if (!emailConfigurata(env)) return nulla;
  const max = opz.max ?? PER_GIRO;
  if (max <= 0) return nulla;
  const margine = Math.min(max, await margine24h(env));
  if (margine <= 0) return nulla;
  const { results } = await env.DB.prepare(
    `SELECT i.id, i.utente_id, i.origine, i.tentativi, u.email, u.nome FROM inviti i JOIN utenti u ON u.id = i.utente_id
     WHERE i.stato = 'in_coda' ORDER BY i.tentativi, i.id LIMIT ?`,
  )
    .bind(margine)
    .all<{ id: number; utente_id: number; origine: string; tentativi: number; email: string; nome: string }>();
  const esito = await spedisciCoda(results, {
    pausaMs: opz.pausaMs,
    async prendi(inv) {
      // il socio nel frattempo è entrato (per esempio con Google) o è stato disattivato: l'invito non serve più
      if (!(await senzaAccesso(env, inv.utente_id))) {
        await env.DB.prepare("UPDATE inviti SET stato = 'annullato' WHERE id = ? AND stato = 'in_coda'")
          .bind(inv.id)
          .run();
        return null;
      }
      const token = b64url(casuale(32));
      const preso = await env.DB.prepare(
        `UPDATE inviti SET stato = 'inviato', token_hash = ?, inviato = datetime('now'),
         scade = datetime('now', ?), errore = NULL WHERE id = ? AND stato = 'in_coda'`,
      )
        .bind(await hashToken(token), `+${GIORNI_VALIDITA} days`, inv.id)
        .run();
      return preso.meta.changes === 1 ? token : null;
    },
    invia: (inv, token) =>
      inviaEmail(env, {
        a: inv.email,
        ...emailPrimoAccesso(inv.nome, `${inv.origine}${PERCORSO_PRIMO_ACCESSO}?t=${token}`, GIORNI_VALIDITA),
      }),
    fallita: (inv, stato, codice) =>
      env.DB.prepare(
        `UPDATE inviti SET stato = ?, token_hash = NULL, inviato = NULL, scade = NULL, tentativi = tentativi + 1, errore = ?
         WHERE id = ?`,
      )
        .bind(stato, codice, inv.id)
        .run(),
  });
  if (esito.inviati || esito.errori) console.log('Inviti di primo accesso', JSON.stringify(esito));
  return esito;
}

/**
 * Email che il giro orario può ancora spedire: al massimo PER_GIRO e comunque dentro le SOTTORICHIESTE
 * dell'esecuzione, dopo quelle già usate (avviso degli errori e riepilogo settimanale). I fogli Google hanno un giro loro.
 */
export function emailNelGiro(usate: number): number {
  return Math.max(0, Math.min(PER_GIRO, SOTTORICHIESTE - RISERVA - usate));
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
