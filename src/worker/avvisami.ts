// "Avvisami" all'apertura delle iscrizioni (change avvisami-iscrizioni, spec iscrizioni-uscite "Avvisami all'apertura
// delle iscrizioni" e privacy "Richieste di avviso all'apertura"). Il socio chiede l'avviso per un'uscita che apre
// più avanti; il giro orario manda una sola email nell'ora prima dell'apertura, dentro i limiti delle altre email.

import { nonAncoraAperte } from '../shared/apertura';
import { oggiRoma } from '../shared/testo';
import { funzioneAccesa } from './funzioni';
import { DOMINIO_PRINCIPALE } from './lib/dominio';
import { emailAvvisami, emailConfigurata, inviaEmail } from './lib/email';
import { LIMITE_24H, inviatiUltime24h } from './inviti';
import { spedisciCoda } from './lib/coda-email';

export const FUNZIONE_AVVISAMI = 'avvisami';
/** Minuti prima dell'apertura da cui l'email può partire: il giro è orario. */
export const ANTICIPO_MINUTI = 60;

type Esito = { ok: true } | { ok: false; errore: string; stato: number };

/** Uscite per cui il socio ha chiesto l'avviso e che non hanno ancora aperto. */
export async function mieRichieste(db: D1Database, utente: number): Promise<number[]> {
  if (!(await funzioneAccesa(db, FUNZIONE_AVVISAMI))) return [];
  const { results } = await db
    .prepare(
      `SELECT a.evento_id AS id FROM avvisami a JOIN eventi_pubblicati e ON e.id = a.evento_id
       WHERE a.utente_id = ? AND e.data >= ? ORDER BY e.data`,
    )
    .bind(utente, oggiRoma())
    .all<{ id: number }>();
  return results.map((r) => r.id);
}

/** Registra la richiesta: solo per un'uscita pubblicata, futura, in programma e non ancora aperta. */
export async function chiediAvviso(db: D1Database, utente: number, evento: number): Promise<Esito> {
  if (!(await funzioneAccesa(db, FUNZIONE_AVVISAMI)))
    return { ok: false, errore: 'L’avviso all’apertura delle iscrizioni non è attivo.', stato: 403 };
  const e = await db
    .prepare('SELECT data, stato, iscrizioni_dal FROM eventi_pubblicati WHERE id = ?')
    .bind(evento)
    .first<{ data: string; stato: string; iscrizioni_dal: string | null }>();
  if (!e) return { ok: false, errore: 'Uscita non trovata.', stato: 404 };
  if (e.data < oggiRoma() || e.stato) return { ok: false, errore: 'Per questa uscita non si può più.', stato: 400 };
  if (!nonAncoraAperte(e)) return { ok: false, errore: 'Le iscrizioni sono già aperte: puoi iscriverti.', stato: 400 };
  await db
    .prepare('INSERT INTO avvisami (evento_id, utente_id) VALUES (?, ?) ON CONFLICT(evento_id, utente_id) DO NOTHING')
    .bind(evento, utente)
    .run();
  return { ok: true };
}

export async function togliAvviso(db: D1Database, utente: number, evento: number): Promise<void> {
  await db.prepare('DELETE FROM avvisami WHERE evento_id = ? AND utente_id = ?').bind(evento, utente).run();
}

/**
 * Il direttivo ha salvato un'apertura diversa e ancora futura: chi aveva già ricevuto l'email la riceve di nuovo per
 * la nuova ora. Restituisce quante richieste tornano in coda.
 */
export async function aperturaCambiata(db: D1Database, evento: number, apertura: string | null): Promise<number> {
  if (!apertura || !nonAncoraAperte({ iscrizioni_dal: apertura })) return 0;
  const r = await db
    .prepare(
      "UPDATE avvisami SET stato = 'in_coda', inviato = NULL, tentativi = 0, errore = NULL WHERE evento_id = ? AND stato <> 'in_coda'",
    )
    .bind(evento)
    .run();
  return r.meta.changes ?? 0;
}

/** Email partite nelle ultime 24 ore, per il limite comune. */
export async function avvisamiUltime24h(db: D1Database): Promise<number> {
  const r = await db
    .prepare("SELECT COUNT(*) AS n FROM avvisami WHERE inviato IS NOT NULL AND inviato > datetime('now', '-1 day')")
    .first<{ n: number }>()
    .catch(() => null);
  return r?.n ?? 0;
}

interface Riga {
  evento_id: number;
  utente_id: number;
  tentativi: number;
  email: string;
  nome: string;
  titolo: string;
  data: string;
  ora: string | null;
  ritrovo: string | null;
  iscrizioni_dal: string;
}

/**
 * Giro orario: email per le richieste in coda delle uscite che aprono entro ANTICIPO_MINUTI (o hanno già aperto),
 * entro `max` e il margine delle 24 ore. Per gli invii falliti vedi spedisciCoda.
 */
export async function inviaAvvisami(
  env: Env,
  opz: { max: number; adesso?: Date; pausaMs?: number },
): Promise<{ inviati: number; errori: number }> {
  const nulla = { inviati: 0, errori: 0 };
  if (opz.max <= 0 || !emailConfigurata(env)) return nulla;
  if (!(await funzioneAccesa(env.DB, FUNZIONE_AVVISAMI))) return nulla;
  const margine = Math.min(opz.max, LIMITE_24H - (await inviatiUltime24h(env)));
  if (margine <= 0) return nulla;
  const adesso = opz.adesso ?? new Date();
  const entro = new Date(adesso.getTime() + ANTICIPO_MINUTI * 60_000).toISOString().slice(0, 19).replace('T', ' ');
  const { results } = await env.DB.prepare(
    `SELECT a.evento_id, a.utente_id, a.tentativi, u.email, u.nome, e.titolo, e.data, e.ora, e.ritrovo, e.iscrizioni_dal
     FROM avvisami a JOIN eventi_pubblicati e ON e.id = a.evento_id JOIN utenti u ON u.id = a.utente_id
     WHERE a.stato = 'in_coda' AND e.iscrizioni_dal IS NOT NULL AND e.iscrizioni_dal <= ? AND e.data >= ?
       AND e.stato = '' AND u.attivo = 1
     ORDER BY a.tentativi, e.iscrizioni_dal, a.creato LIMIT ?`,
  )
    .bind(entro, adesso.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }), margine)
    .all<Riga>();
  const esito = await spedisciCoda(results, {
    pausaMs: opz.pausaMs,
    async prendi(r) {
      const preso = await env.DB.prepare(
        "UPDATE avvisami SET stato = 'inviato', inviato = datetime('now'), errore = NULL WHERE evento_id = ? AND utente_id = ? AND stato = 'in_coda'",
      )
        .bind(r.evento_id, r.utente_id)
        .run();
      return preso.meta.changes === 1 ? true : null;
    },
    invia: (r) =>
      inviaEmail(env, {
        a: r.email,
        ...emailAvvisami({
          nome: r.nome,
          titolo: r.titolo,
          data: r.data,
          ora: r.ora,
          ritrovo: r.ritrovo,
          apertura: r.iscrizioni_dal,
          aperte: !nonAncoraAperte(r, adesso),
          link: `${DOMINIO_PRINCIPALE}/area/uscite?iscrivi=${r.evento_id}`,
          sito: DOMINIO_PRINCIPALE,
        }),
      }),
    fallita: (r, stato, codice) =>
      env.DB.prepare(
        'UPDATE avvisami SET stato = ?, inviato = NULL, tentativi = tentativi + 1, errore = ? WHERE evento_id = ? AND utente_id = ?',
      )
        .bind(stato, codice, r.evento_id, r.utente_id)
        .run(),
  });
  if (esito.inviati || esito.errori) console.log('Avvisi di apertura', JSON.stringify(esito));
  return esito;
}

/** Pulizia giornaliera: via le richieste delle uscite passate. */
export async function pulisciAvvisami(env: Env): Promise<number> {
  const r = await env.DB.prepare('DELETE FROM avvisami WHERE evento_id IN (SELECT id FROM eventi WHERE data < ?)')
    .bind(oggiRoma())
    .run();
  return r.meta.changes ?? 0;
}
