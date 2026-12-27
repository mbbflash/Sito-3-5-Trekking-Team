// Un foglio Google per ogni uscita con i suoi iscritti (change fogli-iscritti-uscite, spec fogli-iscritti-uscite).
// Il file lo crea l'account di servizio in un Drive condiviso (FOGLI_USCITE_CARTELLA): lì i file appartengono al Drive
// condiviso e non all'account di servizio, che non ha spazio suo. Il sito scrive solo le colonne A–O: A–J come le
// risposte dei vecchi moduli Google delle escursioni, K–O sue; dalla P in poi il foglio è del direttivo. Le righe si
// ritrovano per chiave (colonna O), chi non è più iscritto resta barrato.
// Nel foglio non vanno mai contatto di emergenza, note del direttivo, conferme, passaggi o numeri di tessera.

import { inRegola, type DatiTessera } from '../shared/tessera';
import { oggiRoma } from '../shared/testo';
import { dataOraFoglio, dettaglioGoogle, tokenGoogle } from './foglio';

const SHEETS = 'https://sheets.googleapis.com/v4/spreadsheets';
const DRIVE = 'https://www.googleapis.com/drive/v3/files';
// drive e non drive.file: con drive.file l'account di servizio non può mettere file nella cartella creata a mano dal
// direttivo. Senza delega di dominio vede comunque solo il Drive condiviso e i file condivisi con lui.
const AMBITI = ['https://www.googleapis.com/auth/spreadsheets', 'https://www.googleapis.com/auth/drive'];
/** Giorni dopo l'uscita in cui il foglio si aggiorna ancora. */
export const GIORNI_DOPO = 7;
/** Secondi oltre i quali un blocco rimasto (Worker interrotto) non vale più. */
const BLOCCO = 60;

/** Colonne A–J: stessi testi del vecchio foglio delle risposte del modulo Google delle escursioni (emoji comprese:
 * sono testo del foglio, come nei vecchi moduli, non icone del sito). K–O: colonne aggiunte dal sito. */
export const INTESTAZIONE = [
  'Informazioni cronologiche',
  'Indirizzo email',
  'Sei un/una tesserato/a della TRE QUINTI TREKKING APS e la tua tessera è ancora attiva?',
  '🆔 Nome e Cognome',
  '🏘 Città da dove parti:',
  '🚗 Sei automunito/a per questo evento? (non ti preoccupare se non lo sei, faremo del nostro meglio per trovare una soluzione)',
  "👥 Se si, saresti disposto/a a mettere il tuo mezzo a disposizione? (dal punto di ritrovo fino al raggiungimento del punto di partenza dell'evento)",
  "🤝 Raggiungerai il punto di ritrovo con un altro partecipante dell'escursione? Se si, scrivici con chi sei in auto e ci aiuterai con l’organizzazione",
  '📱Numero di telefono:',
  "✅ Con la compilazione di questo form garantisci la tua partecipazione all'evento.",
  'Posti offerti',
  "Lista d'attesa",
  'Note',
  'Stato (sito)',
  'Chiave (sito)',
];
const COLONNE = INTESTAZIONE.length; // A–O
const STATO = COLONNE - 2; // N
const CHIAVE = COLONNE - 1; // O
/** Formato precedente (change fogli-iscritti-uscite, prima versione): 12 colonne con la chiave in L. */
const CHIAVE_VECCHIA = 11;
/** Viola dell'intestazione dei vecchi fogli delle risposte (colore del foglio, non del sito). */
const VIOLA = { red: 0x4a / 255, green: 0x2c / 255, blue: 0x82 / 255 };
const BIANCO = { red: 1, green: 1, blue: 1 };
const GRIGIO = { red: 0xf3 / 255, green: 0xf0 / 255, blue: 0xf7 / 255 };

type Cella = string | number;

export interface IscrittoFoglio {
  id: number;
  creato: string;
  partecipante: string | null;
  ospite: number;
  /** 1 = socio con tessera non scaduta */
  tesserato: number;
  /** zona di partenza dal Profilo del socio */
  zona: string | null;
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
  aggiorna: { riga: number; da: 'A' | 'N'; valori: Cella[] }[];
  /** righe da barrare (true) o da rimettere normali (false) */
  barrato: { riga: number; si: boolean }[];
}

export const configFogliUscite = (env: Env) =>
  env.GOOGLE_SA_EMAIL && env.GOOGLE_SA_KEY && env.FOGLI_USCITE_CARTELLA?.trim()
    ? { email: env.GOOGLE_SA_EMAIL, chiave: env.GOOGLE_SA_KEY, cartella: env.FOGLI_USCITE_CARTELLA.trim() }
    : null;

export const chiaveIscritto = (id: number) => `sito:${id}`;

const STATI_NOME: Record<string, string> = { annullata: ' (ANNULLATA)', rimandata: ' (RIMANDATA)' };
/** Come i vecchi fogli delle risposte: "Iscrizioni 2026.11.21 - Il Monte Fiocca (Risposte)". */
export const nomeFile = (u: UscitaFoglio) =>
  `Iscrizioni ${u.data.replace(/-/g, '.')} - ${u.titolo}${STATI_NOME[u.stato] ?? ''} (Risposte)`;

const barrata = (stato: string) => stato.startsWith('Disiscritto') || stato.startsWith('Disdetto');

/** Valori A–O di un iscritto, come li scrive il sito: A–J come le risposte del vecchio modulo. */
export function rigaIscritto(i: IscrittoFoglio): Cella[] {
  return [
    dataOraFoglio(i.creato),
    i.email ?? '',
    i.tesserato ? 'SI' : 'NO',
    i.partecipante ?? '',
    i.zona ?? '',
    i.auto ? 'SI' : 'NO',
    i.auto ? (i.posti_auto > 0 ? 'SI' : 'NO') : '',
    i.partenza ? 'Vado direttamente alla partenza' : '',
    i.telefono ?? '',
    'Confermo',
    i.auto ? i.posti_auto : 0,
    i.in_attesa ? 'SI' : 'NO',
    i.note ?? '',
    i.disdetto ? 'Disdetto' : 'Iscritto',
    chiaveIscritto(i.id),
  ];
}

/**
 * Confronta le righe lette dal foglio (A–O, intestazione compresa) con gli iscritti del sito.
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
    p.aggiorna.push({ riga: n + 1, da: 'N', valori: [`Disiscritto (visto il ${dataOraFoglio(adesso)})`] });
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
    throw new ErroreGoogle(r.status, `${cosa}: ${motivo}${await dettaglioGoogle(r)}`);
  }
  return r.status === 204 ? {} : r.json();
}

/**
 * Uscite allineate in un giro: ognuna costa da 2 a 5 chiamate a Google (una in più per quelle di controllo), e nello stesso giro (50 sottorichieste nel
 * piano gratuito) devono restare chiamate per foglio soci, copia sui Fogli e Wrapped (change coda-email-ordinata).
 */
export const USCITE_PER_GIRO = 6;
/**
 * Uscite ricontrollate a turno nel giro orario anche senza cambiamenti in coda: ritrovano un file cestinato o una tessera
 * scaduta nel frattempo (change giro-orario-leggero).
 */
export const USCITE_DI_CONTROLLO = 3;

/**
 * Uscite della finestra: pubblicate, da GIORNI_DOPO giorni fa in poi (fuso Europe/Rome). Con `max`, le prime `max`
 * a turno: prima quelle mai allineate, poi quelle aggiornate da più tempo (o finite in errore).
 */
export async function usciteDaAllineare(db: D1Database, oggi = oggiRoma(), max = -1): Promise<number[]> {
  const { results } = await db
    .prepare(
      `SELECT e.id FROM eventi_pubblicati e LEFT JOIN fogli_uscite f ON f.evento_id = e.id
       WHERE e.data >= date(?, ?) ORDER BY f.aggiornato IS NOT NULL, f.aggiornato, e.data, e.id LIMIT ?`,
    )
    .bind(oggi, `-${GIORNI_DOPO} days`, max)
    .all<{ id: number }>();
  return results.map((r) => r.id);
}

/** Iscritti dell'uscita con le sole colonne che vanno nel foglio. */
export async function iscrittiFoglio(db: D1Database, eventoId: number, oggi = oggiRoma()): Promise<IscrittoFoglio[]> {
  const { results } = await db
    .prepare(
      `SELECT i.id, i.creato, COALESCE(TRIM(u.nome || ' ' || u.cognome), i.nome_ospite) AS partecipante,
              i.utente_id IS NULL AS ospite, u.scadenza, u.quota_anno, u.zona_partenza AS zona,
              COALESCE(u.telefono, i.telefono_ospite) AS telefono, COALESCE(u.email, i.email_ospite) AS email,
              i.partenza, i.auto, i.posti_auto, i.in_attesa, i.note, i.disdetto
       FROM iscrizioni i LEFT JOIN utenti u ON u.id = i.utente_id
       WHERE i.evento_id = ? ORDER BY i.creato, i.id`,
    )
    .bind(eventoId)
    .all<Omit<IscrittoFoglio, 'tesserato'> & DatiTessera>();
  return results.map(({ scadenza, quota_anno, ...i }) => ({
    ...i,
    tesserato: !i.ospite && inRegola({ scadenza, quota_anno }, oggi) ? 1 : 0,
  }));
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

/** Un giro su un'uscita: crea il file se manca, lo rinomina se serve, allinea le righe. Con `controlla` guarda anche il cestino. */
async function giro(
  env: Env,
  cfg: Config,
  f: typeof fetch,
  token: string,
  id: number,
  controlla = false,
): Promise<void> {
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
    // Google Fogli apre anche un file nel cestino: lo dice solo Drive
    const file =
      nuovo || !controlla
        ? {}
        : ((await chiama(f, token, `${DRIVE}/${encodeURIComponent(fileId)}?supportsAllDrives=true&fields=trashed`)) as {
            trashed?: boolean;
          });
    if (file.trashed) throw new ErroreGoogle(404, 'Google Drive: file nel cestino');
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
  const leggi = async () =>
    (
      (await chiama(f, token, `${base}/values/${encodeURIComponent(intervallo(scheda.titolo, 'A1:O'))}`)) as {
        values?: string[][];
      }
    ).values ?? [];
  let righe = nuovo ? [] : await leggi();
  if (righe[0]?.[CHIAVE_VECCHIA] === 'Chiave (sito)' && righe[0]?.[CHIAVE] !== 'Chiave (sito)') {
    // foglio nel formato precedente: resta com'è, con "(vecchio formato)" nel nome, e se ne fa uno nuovo
    await chiama(f, token, `${DRIVE}/${encodeURIComponent(fileId)}?supportsAllDrives=true&fields=id`, 'PATCH', {
      name: `${stato?.nome ?? nome} (vecchio formato)`,
    });
    fileId = await creaFile(f, token, cfg, nome);
    nuovo = true;
    await db.prepare('UPDATE fogli_uscite SET file_id = ?, nome = ? WHERE evento_id = ?').bind(fileId, nome, id).run();
    scheda = await primaScheda(f, token, fileId);
    righe = [];
  }
  const indirizzo = `${SHEETS}/${encodeURIComponent(fileId)}`;
  const p = piano(righe, await iscrittiFoglio(db, id), ora());
  const dati: { range: string; values: Cella[][] }[] = [];
  const intestazioneGiusta = INTESTAZIONE.every((h, c) => (righe[0]?.[c] ?? '') === h);
  if (!intestazioneGiusta) dati.push({ range: intervallo(scheda.titolo, 'A1'), values: [INTESTAZIONE] });
  for (const a of p.aggiorna) dati.push({ range: intervallo(scheda.titolo, `${a.da}${a.riga}`), values: [a.valori] });
  if (p.nuove.length) dati.push({ range: intervallo(scheda.titolo, `A${p.daRiga}`), values: p.nuove });
  if (dati.length)
    // RAW: i testi restano testi (telefoni, note che iniziano con "="), nessuna formula
    await chiama(f, token, `${indirizzo}/values:batchUpdate`, 'POST', { valueInputOption: 'RAW', data: dati });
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
  if (nuovo) {
    const colonne = { sheetId: scheda.id, startColumnIndex: 0, endColumnIndex: COLONNE };
    richieste.push(
      {
        // intestazione come i vecchi fogli delle risposte: grassetto bianco su viola
        repeatCell: {
          range: { ...colonne, startRowIndex: 0, endRowIndex: 1 },
          cell: { userEnteredFormat: { textFormat: { bold: true, foregroundColor: BIANCO } } },
          fields: 'userEnteredFormat.textFormat.bold,userEnteredFormat.textFormat.foregroundColor',
        },
      },
      {
        addBanding: {
          bandedRange: {
            range: colonne,
            rowProperties: { headerColor: VIOLA, firstBandColor: BIANCO, secondBandColor: GRIGIO },
          },
        },
      },
      { setBasicFilter: { filter: { range: colonne } } },
      {
        updateDimensionProperties: {
          range: { sheetId: scheda.id, dimension: 'COLUMNS', startIndex: 0, endIndex: COLONNE },
          properties: { pixelSize: 180 },
          fields: 'pixelSize',
        },
      },
      {
        updateSheetProperties: {
          properties: { sheetId: scheda.id, title: 'Risposte', gridProperties: { frozenRowCount: 1 } },
          fields: 'title,gridProperties.frozenRowCount',
        },
      },
    );
  }
  if (richieste.length) await chiama(f, token, `${indirizzo}:batchUpdate`, 'POST', { requests: richieste });
}

/**
 * Aggiorna il foglio di un'uscita. Non lancia mai: l'esito resta in `fogli_uscite` (errore o aggiornato).
 * Se un altro aggiornamento della stessa uscita è in corso, segna solo che va rifatto e ci pensa quello.
 */
export async function allineaUscita(
  env: Env,
  id: number,
  opz: { f?: typeof fetch; token?: string; controlla?: boolean } = {},
): Promise<{ ok: boolean; errore?: string }> {
  const cfg = configFogliUscite(env);
  if (!cfg) return { ok: false, errore: 'Fogli delle uscite non configurati' };
  if (!(await prendiBlocco(env.DB, id))) return { ok: true };
  const f = opz.f ?? fetch;
  let esito: { ok: boolean; errore?: string } = { ok: true };
  for (let volta = 0; volta < 2; volta++) {
    try {
      const token = opz.token ?? (await tokenGoogle(cfg, f, { scope: AMBITI }));
      await giro(env, cfg, f, token, id, opz.controlla);
      esito = { ok: true };
      await env.DB.prepare('UPDATE fogli_uscite SET errore = NULL, aggiornato = ? WHERE evento_id = ?')
        .bind(ora(), id)
        .run();
    } catch (e) {
      // sul permesso negato si dice anche quale account di servizio va messo nel Drive condiviso
      const chi = e instanceof ErroreGoogle && e.stato === 403 ? ` (account di servizio ${cfg.email})` : '';
      esito = { ok: false, errore: `${(e instanceof Error ? e.message : 'errore').slice(0, 300)}${chi}` };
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

/**
 * Aggiorna i fogli delle uscite della finestra (giro orario, modifiche del direttivo), al massimo `max` per volta:
 * le altre al giro dopo, a turno. Non lancia mai.
 */
export async function allineaTutte(env: Env, f: typeof fetch = fetch, max = USCITE_PER_GIRO): Promise<void> {
  const cfg = configFogliUscite(env);
  if (!cfg || max === 0) return;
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
  for (const id of await usciteDaAllineare(env.DB, oggiRoma(), max))
    await allineaUscita(env, id, { f, token, controlla: true });
}

/**
 * Prende dalla coda `fogli_da_allineare` le prime `max` uscite (le riempiono i trigger del database quando cambia un
 * dato che finisce nel foglio, change fogli-da-allineare) e le toglie in un colpo solo, così due richieste insieme non
 * prendono la stessa. Restano le pubblicate della finestra (da GIORNI_DOPO giorni fa in poi) e quelle più vecchie che
 * hanno già un foglio, così un cambiamento dal pannello arriva anche lì.
 */
export async function prendiDaAllineare(db: D1Database, max = USCITE_PER_GIRO, oggi = oggiRoma()): Promise<number[]> {
  if (max <= 0) return [];
  const { results } = await db
    .prepare(
      `DELETE FROM fogli_da_allineare WHERE evento_id IN
         (SELECT evento_id FROM fogli_da_allineare ORDER BY dal, evento_id LIMIT ?)
       RETURNING evento_id`,
    )
    .bind(max)
    .all<{ evento_id: number }>();
  if (!results.length) return [];
  const { results: valide } = await db
    .prepare(
      `SELECT e.id FROM eventi_pubblicati e LEFT JOIN fogli_uscite f ON f.evento_id = e.id
       WHERE (e.data >= date(?, ?) OR f.file_id IS NOT NULL) AND e.id IN (SELECT value FROM json_each(?))
       ORDER BY e.data, e.id`,
    )
    .bind(oggi, `-${GIORNI_DOPO} days`, JSON.stringify(results.map((r) => r.evento_id)))
    .all<{ id: number }>();
  return valide.map((r) => r.id);
}

/**
 * Allinea le uscite in coda (dopo ogni richiesta che scrive e al giro orario) e dice quante ne ha prese. Senza
 * FOGLI_USCITE_CARTELLA svuota la coda e basta.
 */
export async function allineaCoda(env: Env, f: typeof fetch = fetch, max = USCITE_PER_GIRO): Promise<number> {
  if (!configFogliUscite(env)) {
    await env.DB.prepare('DELETE FROM fogli_da_allineare').run();
    return 0;
  }
  const ids = await prendiDaAllineare(env.DB, max);
  for (const id of ids) await allineaUscita(env, id, { f });
  return ids.length;
}
