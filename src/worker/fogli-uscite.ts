// Un foglio Google per ogni uscita con i suoi iscritti (change fogli-iscritti-uscite, spec fogli-iscritti-uscite).
// Il file lo crea l'account di servizio in un Drive condiviso (FOGLI_USCITE_CARTELLA): lì i file appartengono al Drive
// condiviso e non all'account di servizio, che non ha spazio suo. Il sito scrive solo le colonne A–L; dalla M in poi
// il foglio è del direttivo. Le righe si ritrovano per chiave (colonna L), chi non è più iscritto resta barrato.
// Nel foglio non vanno mai contatto di emergenza, note del direttivo, conferme, passaggi, tessere o zona di partenza.

import { oggiRoma } from '../shared/testo';
import { dataOraFoglio, tokenGoogle } from './foglio';

const SHEETS = 'https://sheets.googleapis.com/v4/spreadsheets';
const DRIVE = 'https://www.googleapis.com/drive/v3/files';
const AMBITI = ['https://www.googleapis.com/auth/spreadsheets', 'https://www.googleapis.com/auth/drive.file'];
/** Giorni dopo l'uscita in cui il foglio si aggiorna ancora. */
export const GIORNI_DOPO = 7;
/** Secondi oltre i quali un blocco rimasto (Worker interrotto) non vale più. */
const BLOCCO = 60;

export const INTESTAZIONE = [
  'Iscritto il',
  'Partecipante',
  'Socio/Ospite',
  'Telefono',
  'Email',
  'Ritrovo',
  'Auto',
  'Posti offerti',
  "Lista d'attesa",
  'Note',
  'Stato (sito)',
  'Chiave (sito)',
];
const COLONNE = INTESTAZIONE.length; // A–L
const STATO = COLONNE - 2; // K
const CHIAVE = COLONNE - 1; // L

type Cella = string | number;

export interface IscrittoFoglio {
  id: number;
  creato: string;
  partecipante: string | null;
  ospite: number;
  telefono: string | null;
  email: string | null;
  partenza: number;
  auto: number;
  posti_auto: number;
  in_attesa: number;
  note: string | null;
  disdetto: string | null;
}

export interface UscitaFoglio {
  id: number;
  titolo: string;
  data: string;
  stato: string;
}

export interface Piano {
  /** righe nuove da scrivere a partire da `daRiga` (numerazione del foglio, da 1) */
  nuove: Cella[][];
  daRiga: number;
  /** celle esistenti da riscrivere: tutta la riga (da A) o solo lo stato (da K) */
  aggiorna: { riga: number; da: 'A' | 'K'; valori: Cella[] }[];
  /** righe da barrare (true) o da rimettere normali (false) */
  barrato: { riga: number; si: boolean }[];
}

export const configFogliUscite = (env: Env) =>
  env.GOOGLE_SA_EMAIL && env.GOOGLE_SA_KEY && env.FOGLI_USCITE_CARTELLA?.trim()
    ? { email: env.GOOGLE_SA_EMAIL, chiave: env.GOOGLE_SA_KEY, cartella: env.FOGLI_USCITE_CARTELLA.trim() }
    : null;

export const chiaveIscritto = (id: number) => `sito:${id}`;
export const urlFoglio = (fileId: string) => `https://docs.google.com/spreadsheets/d/${fileId}/edit`;

const STATI_NOME: Record<string, string> = { annullata: ' (ANNULLATA)', rimandata: ' (RIMANDATA)' };
export const nomeFile = (u: UscitaFoglio) => `Iscritti - ${u.data} ${u.titolo}${STATI_NOME[u.stato] ?? ''}`;

const barrata = (stato: string) => stato.startsWith('Disiscritto') || stato.startsWith('Disdetto');

/** Valori A–L di un iscritto, come li scrive il sito. */
export function rigaIscritto(i: IscrittoFoglio): Cella[] {
  return [
    dataOraFoglio(i.creato),
    i.partecipante ?? '',
    i.ospite ? 'Ospite' : 'Socio',
    i.telefono ?? '',
    i.email ?? '',
    i.partenza ? 'Direttamente alla partenza' : 'Punto di ritrovo',
    i.auto ? 'Sì' : 'No',
    i.auto ? i.posti_auto : 0,
    i.in_attesa ? 'Sì' : 'No',
    i.note ?? '',
    i.disdetto ? 'Disdetto' : 'Iscritto',
    chiaveIscritto(i.id),
  ];
}

/**
 * Confronta le righe lette dal foglio (A–L, intestazione compresa) con gli iscritti del sito.
 * `adesso` è l'ora UTC "AAAA-MM-GG HH:MM:SS" usata per lo stato dei disiscritti.
 */
export function piano(righe: string[][], iscritti: IscrittoFoglio[], adesso: string): Piano {
  const p: Piano = { nuove: [], daRiga: Math.max(righe.length, 1) + 1, aggiorna: [], barrato: [] };
  const dove = new Map<string, number>();
  righe.forEach((r, n) => {
    const k = (r[CHIAVE] ?? '').trim();
    if (n > 0 && k.startsWith('sito:') && !dove.has(k)) dove.set(k, n);
  });
  const presenti = new Set<string>();
  for (const i of iscritti) {
    const valori = rigaIscritto(i);
    const k = String(valori[CHIAVE]);
    presenti.add(k);
    const n = dove.get(k);
    if (n === undefined) {
      p.nuove.push(valori);
      if (i.disdetto) p.barrato.push({ riga: p.daRiga + p.nuove.length - 1, si: true });
      continue;
    }
    const prima = righe[n] ?? [];
    if (valori.some((v, c) => String(v) !== (prima[c] ?? ''))) p.aggiorna.push({ riga: n + 1, da: 'A', valori });
    const eraBarrata = barrata(prima[STATO] ?? '');
    if (eraBarrata !== !!i.disdetto) p.barrato.push({ riga: n + 1, si: !!i.disdetto });
  }
  for (const [k, n] of dove) {
    if (presenti.has(k)) continue;
    const prima = righe[n] ?? [];
    if ((prima[STATO] ?? '').startsWith('Disiscritto')) continue;
    p.aggiorna.push({ riga: n + 1, da: 'K', valori: [`Disiscritto (visto il ${dataOraFoglio(adesso)})`] });
    if (!barrata(prima[STATO] ?? '')) p.barrato.push({ riga: n + 1, si: true });
  }
  return p;
}

const ora = () => new Date().toISOString().slice(0, 19).replace('T', ' ');
const piuSecondi = (s: number) => new Date(Date.now() + s * 1000).toISOString().slice(0, 19).replace('T', ' ');

class ErroreGoogle extends Error {
  constructor(
    readonly stato: number,
    messaggio: string,
  ) {
    super(messaggio);
  }
}

async function chiama(f: typeof fetch, token: string, url: string, metodo = 'GET', corpo?: unknown): Promise<unknown> {
  const r = await f(url, {
    method: metodo,
    headers: {
      authorization: `Bearer ${token}`,
      ...(corpo === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  if (!r.ok) {
    const cosa = url.startsWith(DRIVE) ? 'Google Drive' : 'Google Fogli';
    const motivo =
      r.status === 404
        ? 'file o cartella non trovati'
        : r.status === 403
          ? 'permesso negato (l’account di servizio è nel Drive condiviso?)'
          : `errore ${r.status}`;
    throw new ErroreGoogle(r.status, `${cosa}: ${motivo}`);
  }
  return r.status === 204 ? {} : r.json();
}

/** Uscite della finestra: pubblicate, da GIORNI_DOPO giorni fa in poi (fuso Europe/Rome). */
export async function usciteDaAllineare(db: D1Database, oggi = oggiRoma()): Promise<number[]> {
  const { results } = await db
    .prepare('SELECT id FROM eventi_pubblicati WHERE data >= date(?, ?) ORDER BY data, id')
    .bind(oggi, `-${GIORNI_DOPO} days`)
    .all<{ id: number }>();
  return results.map((r) => r.id);
}

/** Iscritti dell'uscita con le sole colonne che vanno nel foglio. */
export async function iscrittiFoglio(db: D1Database, eventoId: number): Promise<IscrittoFoglio[]> {
  const { results } = await db
    .prepare(
      `SELECT i.id, i.creato, COALESCE(TRIM(u.cognome || ' ' || u.nome), i.nome_ospite) AS partecipante,
              i.utente_id IS NULL AS ospite, COALESCE(u.telefono, i.telefono_ospite) AS telefono,
              COALESCE(u.email, i.email_ospite) AS email, i.partenza, i.auto, i.posti_auto, i.in_attesa, i.note,
              i.disdetto
       FROM iscrizioni i LEFT JOIN utenti u ON u.id = i.utente_id
       WHERE i.evento_id = ? ORDER BY i.creato, i.id`,
    )
    .bind(eventoId)
    .all<IscrittoFoglio>();
  return results;
}

async function prendiBlocco(db: D1Database, id: number): Promise<boolean> {
  await db.prepare('INSERT OR IGNORE INTO fogli_uscite (evento_id) VALUES (?)').bind(id).run();
  const r = await db
    .prepare(
      `UPDATE fogli_uscite SET occupato_fino = ?, da_rifare = 0
       WHERE evento_id = ? AND (occupato_fino IS NULL OR occupato_fino < ?)`,
    )
    .bind(piuSecondi(BLOCCO), id, ora())
    .run();
  if (r.meta.changes) return true;
  await db.prepare('UPDATE fogli_uscite SET da_rifare = 1 WHERE evento_id = ?').bind(id).run();
  return false;
}

type Config = NonNullable<ReturnType<typeof configFogliUscite>>;

async function creaFile(f: typeof fetch, token: string, cfg: Config, nome: string): Promise<string> {
  const file = (await chiama(f, token, `${DRIVE}?supportsAllDrives=true&fields=id`, 'POST', {
    name: nome,
    mimeType: 'application/vnd.google-apps.spreadsheet',
    parents: [cfg.cartella],
  })) as { id: string };
  return file.id;
}

/** Scheda in cui scrive il sito: la prima del file (quella creata insieme al file). */
async function primaScheda(f: typeof fetch, token: string, fileId: string): Promise<{ id: number; titolo: string }> {
  const info = (await chiama(
    f,
    token,
    `${SHEETS}/${encodeURIComponent(fileId)}?fields=sheets.properties(sheetId,title,index)`,
  )) as { sheets?: { properties: { sheetId: number; title: string; index: number } }[] };
  const p = (info.sheets ?? []).map((s) => s.properties).sort((a, b) => a.index - b.index)[0];
  if (!p) throw new Error('Google Fogli: il file non ha schede');
  return { id: p.sheetId, titolo: p.title };
}

const intervallo = (titolo: string, da: string) => `'${titolo.replace(/'/g, "''")}'!${da}`;

/** Un giro su un'uscita: crea il file se manca, lo rinomina se serve, allinea le righe. */
async function giro(env: Env, cfg: Config, f: typeof fetch, token: string, id: number): Promise<void> {
  const db = env.DB;
  const u = await db.prepare('SELECT id, titolo, data, stato FROM eventi WHERE id = ?').bind(id).first<UscitaFoglio>();
  if (!u) return;
  const stato = await db
    .prepare('SELECT file_id, nome FROM fogli_uscite WHERE evento_id = ?')
    .bind(id)
    .first<{ file_id: string | null; nome: string | null }>();
  const nome = nomeFile(u);
  let fileId = stato?.file_id ?? null;
  let nuovo = false;
  if (!fileId) {
    fileId = await creaFile(f, token, cfg, nome);
    nuovo = true;
    await db.prepare('UPDATE fogli_uscite SET file_id = ?, nome = ? WHERE evento_id = ?').bind(fileId, nome, id).run();
  }
  let scheda: { id: number; titolo: string };
  try {
    scheda = await primaScheda(f, token, fileId);
  } catch (e) {
    // file cestinato a mano: se ne crea uno nuovo
    if (!(e instanceof ErroreGoogle && e.stato === 404) || nuovo) throw e;
    fileId = await creaFile(f, token, cfg, nome);
    nuovo = true;
    await db.prepare('UPDATE fogli_uscite SET file_id = ?, nome = ? WHERE evento_id = ?').bind(fileId, nome, id).run();
    scheda = await primaScheda(f, token, fileId);
  }
  const base = `${SHEETS}/${encodeURIComponent(fileId)}`;
  if (!nuovo && stato?.nome !== nome) {
    await chiama(f, token, `${DRIVE}/${encodeURIComponent(fileId)}?supportsAllDrives=true&fields=id`, 'PATCH', {
      name: nome,
    });
    await db.prepare('UPDATE fogli_uscite SET nome = ? WHERE evento_id = ?').bind(nome, id).run();
  }
  const letto = nuovo
    ? {}
    : ((await chiama(f, token, `${base}/values/${encodeURIComponent(intervallo(scheda.titolo, 'A1:L'))}`)) as {
        values?: string[][];
      });
  const righe = letto.values ?? [];
  const p = piano(righe, await iscrittiFoglio(db, id), ora());
  const dati: { range: string; values: Cella[][] }[] = [];
  const intestazioneGiusta = INTESTAZIONE.every((h, c) => (righe[0]?.[c] ?? '') === h);
  if (!intestazioneGiusta) dati.push({ range: intervallo(scheda.titolo, 'A1'), values: [INTESTAZIONE] });
  for (const a of p.aggiorna) dati.push({ range: intervallo(scheda.titolo, `${a.da}${a.riga}`), values: [a.valori] });
  if (p.nuove.length) dati.push({ range: intervallo(scheda.titolo, `A${p.daRiga}`), values: p.nuove });
  if (dati.length)
    // RAW: i testi restano testi (telefoni, note che iniziano con "="), nessuna formula
    await chiama(f, token, `${base}/values:batchUpdate`, 'POST', { valueInputOption: 'RAW', data: dati });
  const richieste: unknown[] = p.barrato.map((b) => ({
    repeatCell: {
      range: {
        sheetId: scheda.id,
        startRowIndex: b.riga - 1,
        endRowIndex: b.riga,
        startColumnIndex: 0,
        endColumnIndex: COLONNE,
      },
      cell: { userEnteredFormat: { textFormat: { strikethrough: b.si } } },
      fields: 'userEnteredFormat.textFormat.strikethrough',
    },
  }));
  if (nuovo)
    richieste.push(
      {
        repeatCell: {
          range: { sheetId: scheda.id, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: COLONNE },
          cell: { userEnteredFormat: { textFormat: { bold: true } } },
          fields: 'userEnteredFormat.textFormat.bold',
        },
      },
      {
        updateSheetProperties: {
          properties: { sheetId: scheda.id, title: 'Iscritti', gridProperties: { frozenRowCount: 1 } },
          fields: 'title,gridProperties.frozenRowCount',
        },
      },
    );
  if (richieste.length) await chiama(f, token, `${base}:batchUpdate`, 'POST', { requests: richieste });
}

/**
 * Aggiorna il foglio di un'uscita. Non lancia mai: l'esito resta in `fogli_uscite` (errore o aggiornato).
 * Se un altro aggiornamento della stessa uscita è in corso, segna solo che va rifatto e ci pensa quello.
 */
export async function allineaUscita(
  env: Env,
  id: number,
  opz: { f?: typeof fetch; token?: string } = {},
): Promise<{ ok: boolean; errore?: string }> {
  const cfg = configFogliUscite(env);
  if (!cfg) return { ok: false, errore: 'Fogli delle uscite non configurati' };
  if (!(await prendiBlocco(env.DB, id))) return { ok: true };
  const f = opz.f ?? fetch;
  let esito: { ok: boolean; errore?: string } = { ok: true };
  for (let volta = 0; volta < 2; volta++) {
    try {
      const token = opz.token ?? (await tokenGoogle(cfg, f, { scope: AMBITI }));
      await giro(env, cfg, f, token, id);
      esito = { ok: true };
      await env.DB.prepare('UPDATE fogli_uscite SET errore = NULL, aggiornato = ? WHERE evento_id = ?')
        .bind(ora(), id)
        .run();
    } catch (e) {
      esito = { ok: false, errore: (e instanceof Error ? e.message : 'errore').slice(0, 200) };
      await env.DB.prepare('UPDATE fogli_uscite SET errore = ? WHERE evento_id = ?').bind(esito.errore, id).run();
      break;
    }
    // un cambiamento arrivato durante il giro: un altro giro, uno solo
    const ancora = await env.DB.prepare(
      'UPDATE fogli_uscite SET da_rifare = 0, occupato_fino = ? WHERE evento_id = ? AND da_rifare = 1 RETURNING evento_id',
    )
      .bind(piuSecondi(BLOCCO), id)
      .first();
    if (!ancora) break;
  }
  await env.DB.prepare('UPDATE fogli_uscite SET occupato_fino = NULL WHERE evento_id = ?').bind(id).run();
  return esito;
}

/** Aggiorna i fogli di tutte le uscite della finestra (giro orario, modifiche del direttivo). Non lancia mai. */
export async function allineaTutte(env: Env, f: typeof fetch = fetch): Promise<void> {
  const cfg = configFogliUscite(env);
  if (!cfg) return;
  let token: string;
  try {
    token = await tokenGoogle(cfg, f, { scope: AMBITI });
  } catch (e) {
    const errore = (e instanceof Error ? e.message : 'errore').slice(0, 200);
    for (const id of await usciteDaAllineare(env.DB)) {
      await env.DB.prepare('INSERT OR IGNORE INTO fogli_uscite (evento_id) VALUES (?)').bind(id).run();
      await env.DB.prepare('UPDATE fogli_uscite SET errore = ? WHERE evento_id = ?').bind(errore, id).run();
    }
    return;
  }
  for (const id of await usciteDaAllineare(env.DB)) await allineaUscita(env, id, { f, token });
}

/** Uscite toccate da una richiesta riuscita: un'uscita sola, tutte, o nessuna. */
export function usciteToccate(metodo: string, percorso: string): number | 'tutte' | null {
  if (metodo === 'GET' || metodo === 'HEAD') return null;
  const socio = /^\/api\/eventi\/(\d+)\/(iscrivi|ospite|conferma)$/.exec(percorso);
  if (socio) return Number(socio[1]);
  // il riprova del pannello aggiorna da solo; pagine, bozze e foto non cambiano nulla del foglio
  if (/^\/api\/admin\/eventi\/\d+\/(foglio|pagina)(\/|$)/.test(percorso)) return null;
  if (/^\/api\/admin\/(eventi|iscrizioni|soci)(\/|$)/.test(percorso)) return 'tutte';
  // telefono cambiato dal socio
  if (percorso === '/api/profilo') return 'tutte';
  return null;
}
