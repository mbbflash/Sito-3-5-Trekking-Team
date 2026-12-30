// Uscite pubblicate nel Google Calendar del direttivo, con l'invito agli indirizzi scritti nel pannello (change e spec
// calendario-direttivo). Niente coda: a ogni giro si confronta quello che c'è sul sito con quello che risulta già mandato
// e si manda la differenza, così un errore di Google si ritenta da solo. Nell'evento mai dati di soci o iscritti.

import {
  controllaCalendarioDirettivo,
  type CalendarioDirettivo,
  type StatoCalendarioDirettivo,
} from '../shared/calendario-direttivo';
import { intervalloEvento } from '../shared/orari-evento';
import { oggiRoma } from '../shared/testo';
import type { RigaEvento } from '../shared/tipi';
import { corpoGrezzo, type App } from './app';
import { dettaglioGoogle, ErroreChiaveGoogle, ErroreTokenGoogle, tokenGoogle } from './foglio';
import { funzioneAccesa } from './funzioni';
import { DOMINIO_PRINCIPALE } from './lib/dominio';
import { configGmail } from './lib/email';
import { descrizioneEvento } from './lib/ics';
import { leggiImpostazione, salvaImpostazione } from './lib/impostazioni';
import { errore, json } from './lib/risposte';

const API = 'https://www.googleapis.com/calendar/v3/calendars';
export const SCOPE_CALENDARIO = 'https://www.googleapis.com/auth/calendar.events';
const CHIAVE = 'calendario_direttivo';
/**
 * Uscite mandate in una volta: ognuna costa al massimo 4 chiamate a Google, più una per il token, e nella stessa
 * esecuzione (50 nel piano gratuito) partono anche email e fogli.
 */
export const USCITE_PER_VOLTA = 4;
/** Oltre, si considera che Google non risponda: sotto i 60 secondi del blocco anche con 4 chiamate. */
const ATTESA_MS = 10_000;

type Uscita = Pick<
  RigaEvento,
  'id' | 'titolo' | 'data' | 'ora' | 'ritrovo' | 'difficolta' | 'km' | 'dislivello' | 'descrizione' | 'stato'
>;
interface Invitato {
  email?: string;
}
type Momento = { date: string } | { dateTime: string; timeZone: string };
interface Corpo {
  summary: string;
  location: string;
  status: 'confirmed' | 'tentative';
  start: Momento;
  end: Momento;
  description: string;
}
/** Quello che risulta già mandato a Google per un'uscita. */
interface Impronta {
  corpo: Corpo;
  invitati: string[];
}

class ErroreCalendario extends Error {
  constructor(
    readonly stato: number,
    messaggio: string,
  ) {
    super(messaggio);
  }
}

async function leggiImpostazioni(db: D1Database): Promise<CalendarioDirettivo> {
  const v = await leggiImpostazione(db, CHIAVE);
  return v ? (JSON.parse(v) as CalendarioDirettivo) : { calendario: '', invitati: [] };
}

/** ID dell'evento scelto dal sito (lettere a-v e cifre): un secondo tentativo trova quello già creato. */
const idEvento = (id: number) => `trequinti${id}`;

/** "20270105" o "20270105T083000" dei file .ics, come li vuole Google. */
const momento = (t: string): Momento => {
  const giorno = `${t.slice(0, 4)}-${t.slice(4, 6)}-${t.slice(6, 8)}`;
  if (t.length === 8) return { date: giorno };
  return {
    dateTime: `${giorno}T${t.slice(9, 11)}:${t.slice(11, 13)}:${t.slice(13, 15)}`,
    timeZone: 'Europe/Rome',
  };
};

function corpoEvento(e: Uscita): Corpo {
  const t = intervalloEvento(e.data, e.ora);
  const rimandata = e.stato === 'rimandata';
  return {
    summary: `${rimandata ? 'Rimandata: ' : ''}${e.titolo} - 3/5 Trekking`,
    location: e.ritrovo ?? '',
    status: rimandata ? 'tentative' : 'confirmed',
    start: momento(t.inizio),
    end: momento(t.fine),
    description: descrizioneEvento(e, `${DOMINIO_PRINCIPALE}/eventi/${e.id}`),
  };
}

/** Descrizione e numeri del percorso cambiano spesso: non valgono un'email a tutti. */
const daAvvisare = (prima: Impronta, ora: Impronta): boolean =>
  JSON.stringify([{ ...prima.corpo, description: '' }, prima.invitati]) !==
  JSON.stringify([{ ...ora.corpo, description: '' }, ora.invitati]);

function motivo(e: unknown): string {
  if (e instanceof ErroreCalendario) return e.message;
  if (e instanceof ErroreChiaveGoogle) return `La chiave dell'account di Google non si legge: ${e.motivo}`;
  if (e instanceof ErroreTokenGoogle)
    return e.dettaglio.includes('unauthorized_client')
      ? `Google non dà il permesso per il calendario: nella delega a livello di dominio manca ${SCOPE_CALENDARIO}`
      : `Google non dà l'accesso (${e.dettaglio || e.stato})`;
  return 'Google Calendar non risponde';
}

type Chiama = (metodo: string, calendario: string, resto: string, corpo?: unknown) => Promise<Response>;

/** Le chiamate a Google di un giro: il token si chiede solo se serve, `quante` conta tutto. */
function calendarioGoogle(cfg: NonNullable<ReturnType<typeof configGmail>>, f: typeof fetch) {
  let quante = 0;
  let token = '';
  const conta: typeof fetch = (url, init) => {
    quante++;
    return f(url, { ...init, signal: AbortSignal.timeout(ATTESA_MS) });
  };
  const chiama: Chiama = async (metodo, calendario, resto, corpo) => {
    token ||= await tokenGoogle(cfg, conta, { scope: SCOPE_CALENDARIO, sub: cfg.utente });
    return conta(`${API}/${encodeURIComponent(calendario)}/events${resto}`, {
      method: metodo,
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: corpo === undefined ? null : JSON.stringify(corpo),
    });
  };
  return { chiama, quante: () => quante };
}

async function rifiuto(r: Response): Promise<ErroreCalendario> {
  const dettaglio = await dettaglioGoogle(r);
  const testo =
    r.status === 404
      ? "calendario non trovato, controlla l'ID e che sia condiviso con l'account del sito"
      : r.status === 403 && /accessNotConfigured|SERVICE_DISABLED/.test(dettaglio)
        ? "l'API Google Calendar non è attiva nel progetto Google Cloud"
        : r.status === 403
          ? "permesso negato, l'account del sito deve poter modificare gli eventi del calendario"
          : `errore ${r.status}`;
  return new ErroreCalendario(r.status, `Google Calendar: ${testo}${dettaglio}`);
}

/** Toglie l'evento e avvisa gli invitati. Se non c'è più va bene lo stesso. */
async function togli(chiama: Chiama, calendario: string, id: number): Promise<void> {
  const r = await chiama('DELETE', calendario, `/${idEvento(id)}?sendUpdates=all`);
  if (!r.ok && r.status !== 404 && r.status !== 410) throw await rifiuto(r);
}

/** Crea l'evento, o aggiorna quello che c'è conservando risposte degli invitati e persone aggiunte a mano. */
async function metti(chiama: Chiama, calendario: string, id: number, ora: Impronta, prima: Impronta | null) {
  const crea = () =>
    chiama('POST', calendario, '?sendUpdates=all', {
      id: idEvento(id),
      ...ora.corpo,
      attendees: ora.invitati.map((email) => ({ email })),
    });
  if (!prima) {
    const r = await crea();
    if (r.ok) return;
    // 409: creato da un tentativo di cui si è persa la risposta, oppure tolto e da rimettere
    if (r.status !== 409) throw await rifiuto(r);
  }
  const letto = await chiama('GET', calendario, `/${idEvento(id)}`);
  if (letto.status === 404 || letto.status === 410) {
    const r = await crea();
    if (!r.ok) throw await rifiuto(r);
    return;
  }
  if (!letto.ok) throw await rifiuto(letto);
  const evento = await letto.json<{ status?: string; attendees?: Invitato[] }>();
  const chi = (a: Invitato) => (a.email ?? '').toLowerCase();
  const tolti = new Set(prima?.invitati.filter((e) => !ora.invitati.includes(e)));
  const restano = (evento.attendees ?? []).filter((a) => !tolti.has(chi(a)));
  const presenti = new Set(restano.map(chi));
  const avvisa = !prima || evento.status === 'cancelled' || daAvvisare(prima, ora);
  const r = await chiama('PUT', calendario, `/${idEvento(id)}?sendUpdates=${avvisa ? 'all' : 'none'}`, {
    ...evento,
    ...ora.corpo,
    attendees: [...restano, ...ora.invitati.filter((e) => !presenti.has(e)).map((email) => ({ email }))],
  });
  if (!r.ok) throw await rifiuto(r);
}

/**
 * Porta nel calendario le uscite pubblicate da oggi in poi che non risultano già uguali, e toglie quelle annullate,
 * eliminate o tornate bozza; al massimo `max` per volta. Un errore resta scritto nella riga e si ritenta al giro dopo.
 * Dice quante chiamate esterne ha fatto.
 */
export async function allineaCalendario(env: Env, f: typeof fetch = fetch, max = USCITE_PER_VOLTA): Promise<number> {
  const cfg = configGmail(env);
  if (!cfg || !(await funzioneAccesa(env.DB, 'calendario_direttivo'))) return 0;
  const db = env.DB;
  const { calendario, invitati } = await leggiImpostazioni(db);
  if (!calendario) return 0;
  const oggi = oggiRoma();
  const [daTogliere, daMettere] = await Promise.all([
    db
      .prepare(
        `SELECT evento_id AS id, calendario, impronta FROM calendario_direttivo c WHERE data >= ? AND NOT EXISTS
           (SELECT 1 FROM eventi_pubblicati e WHERE e.id = c.evento_id AND e.stato <> 'annullata')
         ORDER BY errore IS NOT NULL, data`,
      )
      .bind(oggi)
      .all<{ id: number; calendario: string; impronta: string | null }>(),
    db
      .prepare(
        `SELECT e.id, e.titolo, e.data, e.ora, e.ritrovo, e.difficolta, e.km, e.dislivello, e.descrizione, e.stato,
                c.calendario, c.impronta
         FROM eventi_pubblicati e LEFT JOIN calendario_direttivo c ON c.evento_id = e.id
         WHERE e.stato <> 'annullata' AND (e.data >= ?1 OR c.data >= ?1)
         ORDER BY c.errore IS NOT NULL, e.data, e.id`,
      )
      .bind(oggi)
      .all<Uscita & { calendario: string | null; impronta: string | null }>(),
  ]);

  const google = calendarioGoogle(cfg, f);
  /** Una richiesta alla volta per uscita, e solo se nel frattempo un'altra non l'ha già allineata. */
  const prendi = (id: number, impronta: string | null) =>
    db
      .prepare(
        `UPDATE calendario_direttivo SET occupato_fino = datetime('now', '+60 seconds')
         WHERE evento_id = ? AND impronta IS ? AND (occupato_fino IS NULL OR occupato_fino < datetime('now'))
         RETURNING evento_id`,
      )
      .bind(id, impronta)
      .first();
  let fatte = 0;
  /** Falso se conviene fermarsi: un errore che non dipende da questa uscita si ripeterebbe per le altre. */
  const prova = async (id: number, fai: () => Promise<unknown>): Promise<boolean> => {
    fatte++;
    try {
      await fai();
      return true;
    } catch (e) {
      const testo = motivo(e).slice(0, 400);
      console.error('Calendario del direttivo:', testo);
      await db
        .prepare('UPDATE calendario_direttivo SET errore = ?, occupato_fino = NULL WHERE evento_id = ?')
        .bind(testo, id)
        .run();
      return e instanceof ErroreCalendario && e.stato === 400;
    }
  };

  for (const r of daTogliere.results) {
    if (fatte >= max) return google.quante();
    if (!(await prendi(r.id, r.impronta))) continue;
    const avanti = await prova(r.id, async () => {
      await togli(google.chiama, r.calendario, r.id);
      await db.prepare('DELETE FROM calendario_direttivo WHERE evento_id = ?').bind(r.id).run();
    });
    if (!avanti) return google.quante();
  }
  const elenco = [...invitati].sort();
  for (const { calendario: dove, impronta, ...e } of daMettere.results) {
    const ora: Impronta = { corpo: corpoEvento(e), invitati: elenco };
    const nuova = JSON.stringify(ora);
    if (dove === calendario && impronta === nuova) continue;
    if (fatte >= max) break;
    if (dove === null)
      await db
        .prepare('INSERT OR IGNORE INTO calendario_direttivo (evento_id, calendario, data) VALUES (?, ?, ?)')
        .bind(e.id, calendario, e.data)
        .run();
    if (!(await prendi(e.id, impronta))) continue;
    const avanti = await prova(e.id, async () => {
      let prima = impronta ? (JSON.parse(impronta) as Impronta) : null;
      if (dove !== null && dove !== calendario) {
        // calendario cambiato dal pannello: via dal vecchio, se il sito ci arriva ancora
        await togli(google.chiama, dove, e.id).catch((err: unknown) => {
          if (!(err instanceof ErroreCalendario && err.stato === 403)) throw err;
        });
        await db
          .prepare('UPDATE calendario_direttivo SET calendario = ?, impronta = NULL WHERE evento_id = ?')
          .bind(calendario, e.id)
          .run();
        prima = null;
      }
      await metti(google.chiama, calendario, e.id, ora, prima);
      await db
        .prepare(
          `UPDATE calendario_direttivo SET data = ?, impronta = ?, errore = NULL, occupato_fino = NULL,
             aggiornato = datetime('now') WHERE evento_id = ?`,
        )
        .bind(e.data, nuova, e.id)
        .run();
    });
    if (!avanti) break;
  }
  return google.quante();
}

/** Pulizia notturna: le righe contengono gli indirizzi invitati e dopo l'uscita non servono più. */
export async function pulisciCalendario(db: D1Database): Promise<number> {
  const r = await db.prepare("DELETE FROM calendario_direttivo WHERE data < date('now', '-30 days')").run();
  return r.meta.changes;
}

async function stato(env: Env): Promise<StatoCalendarioDirettivo> {
  const dati = await leggiImpostazioni(env.DB);
  const r = await env.DB.prepare(
    `SELECT (SELECT COUNT(*) FROM eventi_pubblicati WHERE data >= ?1 AND stato <> 'annullata') AS uscite,
            (SELECT COUNT(*) FROM calendario_direttivo c JOIN eventi_pubblicati e ON e.id = c.evento_id
              WHERE e.data >= ?1 AND e.stato <> 'annullata' AND c.impronta IS NOT NULL AND c.calendario = ?2) AS in_calendario,
            (SELECT errore FROM calendario_direttivo WHERE data >= ?1 AND errore IS NOT NULL LIMIT 1) AS errore`,
  )
    .bind(oggiRoma(), dati.calendario)
    .first<Pick<StatoCalendarioDirettivo, 'uscite' | 'in_calendario' | 'errore'>>();
  return { ...dati, configurato: configGmail(env) !== null, uscite: 0, in_calendario: 0, errore: null, ...r };
}

/** Dopo il controllo del ruolo direttivo su /api/admin/*. */
export function rotteCalendarioDirettivo(app: App): void {
  app.get('/api/admin/calendario-direttivo', async (c) => json(await stato(c.env)));

  // si aspetta Google, così chi salva vede subito se ID e permessi vanno bene
  app.put('/api/admin/calendario-direttivo', async (c) => {
    const r = controllaCalendarioDirettivo(await corpoGrezzo(c));
    if ('errore' in r) return errore(r.errore);
    await salvaImpostazione(c.env.DB, CHIAVE, JSON.stringify(r.dati)).run();
    await allineaCalendario(c.env);
    return json(await stato(c.env));
  });
}
