// Comunicazioni del direttivo ai partecipanti di un'uscita, inviate dal sito (change comunicazioni-dal-sito, spec
// gestione-direttivo "Invio dal sito delle comunicazioni" e "Storico delle comunicazioni inviate", privacy
// "Comunicazioni del direttivo inviate dal sito").
//
// Oggetto e testo stanno nella tabella `comunicazioni`; le email partono con la coda degli avvisi (`avvisi_email`,
// tipo 'comunicazione'), quindi con lo stesso limite delle 24 ore, gli stessi tentativi e la stessa pulizia. Gli
// indirizzi si leggono al momento dell'invio, come per gli altri avvisi: non vengono mai copiati.

import { MAX_OGGETTO_COMUNICAZIONE, MAX_TESTO_COMUNICAZIONE } from '../shared/schemi';
import type { DestinatarioComunicazione, StatoComunicazioni } from '../shared/tipi';
import { PER_INVIO, segnalaInvio } from './avvisi';
import { funzioneAccesa } from './funzioni';
import { LIMITE_24H, inviatiUltime24h } from './inviti';
import { batchSe } from './lib/batch';
import { emailConfigurata } from './lib/email';
import { voceRegistro } from './registro';

export const FUNZIONE_COMUNICAZIONI = 'comunicazioni_sito';
/** La stessa comunicazione (uscita, oggetto e testo) non riparte entro questi minuti: doppio clic o ripensamento. */
export const MINUTI_DOPPIONE = 10;
const GIORNI_CONSERVAZIONE = 30;

// iscritti con il posto (niente lista d'attesa, disdetti, soci disattivati od ospiti da confermare), una sola
// iscrizione per indirizzo
const DESTINATARI_SQL = `
  SELECT MIN(i.id) AS iscrizione_id
  FROM iscrizioni i LEFT JOIN utenti u ON u.id = i.utente_id
  WHERE i.evento_id = ?1 AND i.in_attesa = 0 AND i.disdetto IS NULL AND i.da_verificare = 0
    AND (i.utente_id IS NULL OR u.attivo = 1) AND COALESCE(u.email, i.email_ospite, '') LIKE '%@%'
  GROUP BY lower(COALESCE(u.email, i.email_ospite))`;

/** Chi riceverebbe la comunicazione adesso: solo nome e se è ospite, per la conferma del direttivo. */
export async function destinatari(db: D1Database, eventoId: number): Promise<DestinatarioComunicazione[]> {
  const { results } = await db
    .prepare(
      `SELECT COALESCE(u.nome || ' ' || u.cognome, i.nome_ospite, '') AS nome, i.utente_id IS NULL AS ospite
       FROM iscrizioni i LEFT JOIN utenti u ON u.id = i.utente_id
       WHERE i.id IN (${DESTINATARI_SQL}) ORDER BY nome COLLATE NOCASE`,
    )
    .bind(eventoId)
    .all<{ nome: string; ospite: number }>();
  return results.map((r) => ({ nome: r.nome, ospite: !!r.ospite }));
}

/** Email che possono ancora partire nelle 24 ore (condivise con inviti, avvisi e conferme). */
export async function margineOggi(env: Env): Promise<number> {
  return Math.max(0, LIMITE_24H - (await inviatiUltime24h(env)));
}

/** Stato per la sezione Comunicazioni: funzione accesa, invio configurato, destinatari, margine e storico. */
export async function statoComunicazioni(env: Env, eventoId: number): Promise<StatoComunicazioni> {
  const [attiva, persone, margine, storico] = await Promise.all([
    funzioneAccesa(env.DB, FUNZIONE_COMUNICAZIONI),
    destinatari(env.DB, eventoId),
    margineOggi(env),
    env.DB.prepare(
      `SELECT c.id, c.creato, c.oggetto, COALESCE(u.nome || ' ' || u.cognome, '') AS autore,
              COALESCE(SUM(a.stato = 'inviato'), 0) AS inviate, COALESCE(SUM(a.stato = 'in_coda'), 0) AS in_coda,
              COALESCE(SUM(a.stato = 'errore'), 0) AS errori, COALESCE(SUM(a.stato = 'saltato'), 0) AS saltate
       FROM comunicazioni c LEFT JOIN utenti u ON u.id = c.autore_id
       LEFT JOIN avvisi_email a ON a.comunicazione_id = c.id
       WHERE c.evento_id = ? GROUP BY c.id ORDER BY c.id DESC LIMIT 20`,
    )
      .bind(eventoId)
      .all<StatoComunicazioni['inviate'][number]>(),
  ]);
  return {
    attiva,
    configurato: emailConfigurata(env),
    margine,
    per_invio: PER_INVIO,
    destinatari: persone,
    inviate: storico.results,
  };
}

export type EsitoComunicazione =
  | { ok: true; id: number; destinatari: number; stato_uscita: 'annullata' | 'rimandata' | null }
  | { ok: false; stato: 400 | 403 | 404 | 409; errore: string };

/**
 * Salva la comunicazione e accoda un'email per destinatario; partono subito dopo la risposta (middleware). Senza
 * Gmail configurato restano in coda come gli altri avvisi: la finestra però non lascia inviare in quel caso.
 * Con `segna` (change annullamento-che-annulla) un'uscita ancora in programma passa ad Annullata o Rimandata nella
 * stessa batch: così promemoria, pagina e calendario lo sanno. L'email automatica di annullamento o rinvio va solo a
 * chi non riceve la comunicazione (lista d'attesa).
 */
export async function inviaComunicazione(
  env: Env,
  eventoId: number,
  autoreId: number,
  oggetto: string,
  testo: string,
  segna?: 'annullata' | 'rimandata',
): Promise<EsitoComunicazione> {
  if (!(await funzioneAccesa(env.DB, FUNZIONE_COMUNICAZIONI)))
    return { ok: false, stato: 403, errore: "L'invio dal sito delle comunicazioni è spento." };
  if (!oggetto) return { ok: false, stato: 400, errore: "Manca l'oggetto." };
  if (!testo) return { ok: false, stato: 400, errore: 'Manca il testo.' };
  if (oggetto.length > MAX_OGGETTO_COMUNICAZIONE)
    return { ok: false, stato: 400, errore: `L'oggetto può avere al massimo ${MAX_OGGETTO_COMUNICAZIONE} caratteri.` };
  if (testo.length > MAX_TESTO_COMUNICAZIONE)
    return { ok: false, stato: 400, errore: `Il testo può avere al massimo ${MAX_TESTO_COMUNICAZIONE} caratteri.` };
  const ev = await env.DB.prepare('SELECT id, titolo, data, stato FROM eventi WHERE id = ?')
    .bind(eventoId)
    .first<{ id: number; titolo: string; data: string; stato: string }>();
  if (!ev) return { ok: false, stato: 404, errore: 'Uscita non trovata.' };
  const quanti = (
    await env.DB.prepare(`SELECT COUNT(*) AS n FROM (${DESTINATARI_SQL})`).bind(eventoId).first<{ n: number }>()
  )?.n;
  if (!quanti) return { ok: false, stato: 400, errore: "Nessun partecipante con un'email a cui scrivere." };
  const db = env.DB;
  // testo e destinatari insieme, e solo se la stessa comunicazione non è appena partita: due clic nello stesso istante
  // non la mandano due volte, e un errore a metà non lascia una comunicazione senza email (change dati-soci-coerenti)
  const nonAppenaPartita = {
    sql: `NOT EXISTS (SELECT 1 FROM comunicazioni WHERE evento_id = ? AND oggetto = ? AND testo = ?
            AND creato > datetime('now', ?))`,
    valori: [eventoId, oggetto, testo, `-${MINUTI_DOPPIONE} minutes`],
  };
  const salva = db
    .prepare('INSERT INTO comunicazioni (evento_id, oggetto, testo, autore_id) VALUES (?, ?, ?, ?)')
    .bind(eventoId, oggetto, testo, autoreId);
  const accoda = db
    .prepare(
      `INSERT INTO avvisi_email (iscrizione_id, evento_id, tipo, comunicazione_id)
       SELECT iscrizione_id, ?1, 'comunicazione', (SELECT MAX(id) FROM comunicazioni) FROM (${DESTINATARI_SQL})`,
    )
    .bind(eventoId);
  const nuovoStato = segna && ev.stato === '' ? segna : null;
  const esiti = await batchSe(
    db,
    nonAppenaPartita,
    nuovoStato
      ? [
          salva,
          accoda,
          db.prepare('UPDATE eventi SET stato = ? WHERE id = ?').bind(nuovoStato, eventoId),
          voceRegistro(db, autoreId, 'stato_uscita', nomeUscita(ev), nuovoStato),
          // come un cambio di stato dal menu: via gli avvisi di stato ancora in coda
          db
            .prepare(
              `DELETE FROM avvisi_email WHERE evento_id = ? AND stato = 'in_coda'
               AND tipo IN ('annullata', 'rimandata', 'in_programma')`,
            )
            .bind(eventoId),
          // l'avviso automatico solo a chi non riceve la comunicazione: lista d'attesa (e indirizzi ripetuti esclusi)
          db
            .prepare(
              `INSERT INTO avvisi_email (iscrizione_id, evento_id, tipo)
               SELECT i.id, i.evento_id, ?2 FROM iscrizioni i
               WHERE i.evento_id = ?1 AND i.disdetto IS NULL AND i.in_attesa = 1 AND i.da_verificare = 0`,
            )
            .bind(eventoId, nuovoStato),
        ]
      : [salva, accoda],
  );
  if (!esiti)
    return {
      ok: false,
      stato: 409,
      errore: `Questa comunicazione è appena partita: per non mandarla due volte aspetta ${MINUTI_DOPPIONE} minuti o cambia il testo.`,
    };
  segnalaInvio();
  return {
    ok: true,
    id: esiti[0]?.meta.last_row_id ?? 0,
    destinatari: esiti[1]?.meta.changes ?? quanti,
    stato_uscita: nuovoStato,
  };
}

const nomeUscita = (e: { titolo: string; data: string }) => `${e.titolo} ${e.data.slice(8, 10)}/${e.data.slice(5, 7)}`;

/** Email ancora in coda per le comunicazioni dell'uscita: la finestra aperta chiede un altro giro finché ce ne sono. */
export async function inCodaComunicazioni(db: D1Database, eventoId: number): Promise<number> {
  const r = await db
    .prepare(
      "SELECT COUNT(*) AS n FROM avvisi_email WHERE evento_id = ? AND tipo = 'comunicazione' AND stato = 'in_coda'",
    )
    .bind(eventoId)
    .first<{ n: number }>();
  return r?.n ?? 0;
}

/** Pulizia giornaliera (spec privacy): via le comunicazioni con più di 30 giorni e le loro righe nella coda. */
export async function pulisciComunicazioni(env: Env): Promise<number> {
  const r = await env.DB.prepare('DELETE FROM comunicazioni WHERE creato < datetime(?, ?) RETURNING id')
    .bind('now', `-${GIORNI_CONSERVAZIONE} days`)
    .all();
  return r.results.length;
}
