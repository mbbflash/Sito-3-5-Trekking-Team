// Copia dei dati del direttivo sul foglio della vecchia app (change strumenti-direttivo, gruppo 6, spec registro-direttivo).
// D1 resta la base: qui si scrive una copia completa, in una sola direzione, nelle schede Sito_* del file
// "NON TOCCARE - DATABASE APP DI GESTIONE" (secret FOGLIO_DIRETTIVO_ID), con le colonne della vecchia app.
// Le schede della vecchia app non si toccano mai e la copia non viene mai riletta.
// Per l'importazione si leggono invece Tessere, Note, Solleciti e Log della vecchia app (change registro-vecchia-app).

import { giornoRomaDi } from '../shared/testo';
import { dataOraFoglio, tokenGoogle } from './foglio';
import { lettera } from './soci-foglio';
import { MESI_REGISTRO, voceRegistro } from './registro';

const API = 'https://sheets.googleapis.com/v4/spreadsheets';
const CHIAVE_ESITO = 'copia_fogli_esito';
/** Impronta dei dati dell'ultima copia riuscita: se non cambia il giro orario non riscrive niente. */
const CHIAVE_IMPRONTA = 'copia_fogli_impronta';
/** Dopo tante ore si riscrive comunque, così tornano a posto le celle corrette a mano. Meno di un giorno: vedi CopiaFogli. */
const ORE_IMPRONTA = 23;
/** Secondi minimi tra due copie partite da salvataggi del direttivo. */
const INTERVALLO = 60;

export interface EsitoCopia {
  /** UTC "AAAA-MM-GG HH:MM:SS" dell'ultima copia riuscita */
  ultima?: string;
  /** UTC dell'ultimo tentativo */
  tentativo?: string;
  errore?: string;
  /** un salvataggio è arrivato mentre la copia era ferma per l'intervallo: la fa la pulizia oraria */
  sospesa?: boolean;
}

const config = (env: Env) =>
  env.GOOGLE_SA_EMAIL && env.GOOGLE_SA_KEY && env.FOGLIO_DIRETTIVO_ID?.trim()
    ? { email: env.GOOGLE_SA_EMAIL, chiave: env.GOOGLE_SA_KEY, id: env.FOGLIO_DIRETTIVO_ID.trim() }
    : null;

export const copiaConfigurata = (env: Env): boolean => !!config(env);

const si = (b: unknown) => (b ? 'SI' : 'NO');
const quando = (utc: string | null | undefined) => (utc ? dataOraFoglio(utc) : '');
const dataIt = (iso: string) => iso.split('-').reverse().join('/');
const ora = () => new Date().toISOString().slice(0, 19).replace('T', ' ');

/** Schede scritte dal sito: stesse colonne della vecchia app, più partenza e passaggio nelle conferme. */
export const SCHEDE_SITO: Record<string, string[]> = {
  Sito_Tessere: ['chiave', 'tessera', 'socio', 'preparata', 'consegnata', 'aggiornato_il', 'aggiornato_da'],
  Sito_Note: ['chiave', 'tessera', 'socio', 'nota', 'aggiornato_il', 'aggiornato_da'],
  Sito_Solleciti: ['chiave', 'tessera', 'socio', 'canale', 'data_sollecito', 'aggiornato_il', 'aggiornato_da'],
  Sito_Conferme_Escursioni: [
    'chiave',
    'escursione',
    'partecipante',
    'confermato',
    'nota',
    'aggiornato_il',
    'aggiornato_da',
    'disdetto',
    'partenza',
    'passaggio',
  ],
  Sito_Log: ['quando', 'chi', 'tipo', 'chiave', 'valore'],
  Sito_Info: ['voce', 'valore'],
};

const NOME_CANALE: Record<string, string> = {
  whatsapp: 'whatsapp',
  telegram: 'telegram',
  email: 'email',
  voce: 'altro',
  email_gruppo: 'email',
};

type Riga = (string | number)[];

type Letture = Record<string, unknown>[][];

/** Dati da copiare, come escono da D1: soci, solleciti, iscritti e registro. */
async function datiDaCopiare(db: D1Database): Promise<Letture> {
  const SOCIO = "TRIM(u.cognome || ' ' || u.nome)";
  const AUTORE = "TRIM(a.nome || ' ' || a.cognome)";
  const letture = await db.batch<Record<string, unknown>>([
    db.prepare(
      `SELECT s.utente_id, u.numero_tessera, ${SOCIO} AS socio, s.tessera_preparata, s.tessera_consegnata, s.nota,
              s.aggiornato, ${AUTORE} AS autore
       FROM schede_soci s JOIN utenti u ON u.id = s.utente_id LEFT JOIN utenti a ON a.id = s.aggiornato_da
       ORDER BY u.cognome, u.nome`,
    ),
    db.prepare(
      `SELECT s.id, s.utente_id, u.numero_tessera, ${SOCIO} AS socio, s.canale, s.creato, ${AUTORE} AS autore
       FROM solleciti s JOIN utenti u ON u.id = s.utente_id LEFT JOIN utenti a ON a.id = s.autore_id
       ORDER BY s.creato, s.id`,
    ),
    db.prepare(
      `SELECT i.id, i.evento_id, e.titolo, e.data, COALESCE(TRIM(u.nome || ' ' || u.cognome), i.nome_ospite) AS chi,
              -- presente nel registro presenze, solo dove il direttivo l'ha messo a posto (change registro-presenze)
              (e.presenze_controllate IS NOT NULL AND i.in_attesa = 0 AND i.assente = 0) AS confermato,
              i.nota_direttivo, i.disdetto, i.partenza,
              (SELECT COALESCE(TRIM(v.nome || ' ' || v.cognome), p.nome_ospite)
                 FROM iscrizioni p LEFT JOIN utenti v ON v.id = p.utente_id WHERE p.id = i.passaggio_id) AS passaggio
       FROM iscrizioni i JOIN eventi e ON e.id = i.evento_id LEFT JOIN utenti u ON u.id = i.utente_id
       WHERE (e.presenze_controllate IS NOT NULL AND i.in_attesa = 0) OR i.disdetto IS NOT NULL OR i.partenza = 1 OR i.passaggio_id IS NOT NULL
          OR COALESCE(i.nota_direttivo, '') <> ''
       ORDER BY e.data, e.id, i.id`,
    ),
    db.prepare(
      `SELECT r.creato, ${AUTORE} AS autore, r.azione, r.oggetto, r.dettaglio
       FROM registro_direttivo r LEFT JOIN utenti a ON a.id = r.autore_id
       -- le richieste sui dati personali restano solo sul sito (spec privacy, change area-socio-arricchita)
       WHERE r.azione <> 'richiesta_dati'
       ORDER BY r.creato, r.id`,
    ),
  ]);
  return letture.map((r) => r.results);
}

/** SHA-256 dei dati, in esadecimale. */
async function impronta(dati: Letture): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(dati)));
  return Array.from(new Uint8Array(h), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Righe di tutte le schede Sito_*, intestazione compresa. */
function righeDaCopiare([schede, solleciti, iscritti, registro]: Letture, adesso: string): Record<string, Riga[]> {
  type Scheda = {
    utente_id: number;
    numero_tessera: string | null;
    socio: string;
    tessera_preparata: number;
    tessera_consegnata: number;
    nota: string | null;
    aggiornato: string;
    autore: string | null;
  };
  type Sollecito = {
    id: number;
    numero_tessera: string | null;
    socio: string;
    canale: string;
    creato: string;
    autore: string | null;
  };
  type Iscritto = {
    id: number;
    evento_id: number;
    titolo: string;
    data: string;
    chi: string | null;
    confermato: number;
    nota_direttivo: string | null;
    disdetto: string | null;
    partenza: number;
    passaggio: string | null;
  };
  type Voce = { creato: string; autore: string | null; azione: string; oggetto: string; dettaglio: string | null };
  const sc = (schede ?? []) as Scheda[];
  const so = (solleciti ?? []) as Sollecito[];
  const is = (iscritti ?? []) as Iscritto[];
  const re = (registro ?? []) as Voce[];
  const intestazione = (n: string) => [SCHEDE_SITO[n] ?? []];
  return {
    Sito_Tessere: [
      ...intestazione('Sito_Tessere'),
      ...sc
        .filter((s) => s.tessera_preparata || s.tessera_consegnata)
        .map((s) => [
          `sito:${s.utente_id}`,
          s.numero_tessera ?? '',
          s.socio,
          si(s.tessera_preparata || s.tessera_consegnata),
          si(s.tessera_consegnata),
          quando(s.aggiornato),
          s.autore ?? '',
        ]),
    ],
    Sito_Note: [
      ...intestazione('Sito_Note'),
      ...sc
        .filter((s) => (s.nota ?? '').trim())
        .map((s) => [
          `sito:${s.utente_id}`,
          s.numero_tessera ?? '',
          s.socio,
          s.nota ?? '',
          quando(s.aggiornato),
          s.autore ?? '',
        ]),
    ],
    Sito_Solleciti: [
      ...intestazione('Sito_Solleciti'),
      ...so.map((s) => [
        `sito:${s.id}`,
        s.numero_tessera ?? '',
        s.socio,
        NOME_CANALE[s.canale] ?? s.canale,
        dataIt(s.creato.slice(0, 10)),
        quando(s.creato),
        s.autore ?? '',
      ]),
    ],
    Sito_Conferme_Escursioni: [
      ...intestazione('Sito_Conferme_Escursioni'),
      ...is.map((i) => [
        `sito:${i.evento_id}::${i.id}`,
        `${i.titolo} ${dataIt(i.data)}`,
        i.chi ?? '',
        si(i.confermato && !i.disdetto),
        i.nota_direttivo ?? '',
        quando(i.disdetto),
        '',
        si(i.disdetto),
        si(i.partenza),
        i.passaggio ?? '',
      ]),
    ],
    Sito_Log: [
      ...intestazione('Sito_Log'),
      ...re.map((v) => [quando(v.creato), v.autore ?? '', v.azione, v.oggetto, v.dettaglio ?? '']),
    ],
    Sito_Info: [
      ...intestazione('Sito_Info'),
      ['Copia automatica dal sito', 'Le modifiche fatte in queste schede vengono sovrascritte alla copia successiva.'],
      ['Ultima copia', quando(adesso)],
      ['Correzioni', 'Dal pannello del direttivo sul sito; le schede della vecchia app non vengono toccate.'],
    ],
  };
}

async function chiamaGoogle(f: typeof fetch, token: string, url: string, corpo?: unknown): Promise<unknown> {
  const r = await f(url, {
    method: corpo === undefined ? 'GET' : 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      ...(corpo === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  });
  if (!r.ok) throw new Error(`Google Sheets ${r.status}`);
  return r.json();
}

const tra = (s: string) => `'${s.replace(/'/g, "''")}'`;

/** Copia completa nelle schede Sito_*: crea quelle che mancano, svuota e riscrive. Non tocca le altre schede. */
export async function scriviCopia(env: Env, f: typeof fetch = fetch, adesso = ora(), dati?: Letture): Promise<void> {
  const cfg = config(env);
  if (!cfg) throw new Error('Copia sui Fogli non configurata');
  const righe = righeDaCopiare(dati ?? (await datiDaCopiare(env.DB)), adesso);
  const token = await tokenGoogle(cfg, f);
  const base = `${API}/${encodeURIComponent(cfg.id)}`;
  const info = (await chiamaGoogle(
    f,
    token,
    `${base}?fields=sheets.properties(title,gridProperties(rowCount,columnCount))`,
  )) as {
    sheets?: { properties?: { title?: string; gridProperties?: { rowCount?: number; columnCount?: number } } }[];
  };
  const griglia = new Map((info.sheets ?? []).map((s) => [s.properties?.title, s.properties?.gridProperties ?? {}]));
  const esistenti = new Set(griglia.keys());
  const mancanti = Object.keys(righe).filter((n) => !esistenti.has(n));
  if (mancanti.length)
    await chiamaGoogle(f, token, `${base}:batchUpdate`, {
      requests: mancanti.map((title) => ({ addSheet: { properties: { title } } })),
    });
  // prima si scrive e poi si svuota solo quello che avanza (change scritture-fogli-sicure): se Google si ferma a metà
  // la scheda tiene la copia di prima invece di restare vuota fino al giro successivo
  const copie = Object.entries(righe).map(([nome, r]) => ({
    nome,
    righe: r,
    larghezza: Math.max(1, ...r.map((x) => x.length)),
  }));
  await chiamaGoogle(f, token, `${base}/values:batchUpdate`, {
    // RAW: i testi restano testi, nessuna formula
    valueInputOption: 'RAW',
    // righe tutte larghe uguali: una cella vuota adesso cancella quella che c'era prima
    data: copie.map((c) => ({
      range: `${tra(c.nome)}!A1`,
      values: c.righe.map((r) => [...r, ...Array<string>(c.larghezza - r.length).fill('')]),
    })),
  });
  const avanzi = copie.flatMap((c) => {
    const { rowCount: righeGriglia = 0, columnCount: colonneGriglia = 0 } = griglia.get(c.nome) ?? {};
    const usate = c.righe.length;
    const fuori: string[] = [];
    // limiti presi dalla griglia di prima: un intervallo fuori dalla griglia farebbe rispondere errore a Google
    if (colonneGriglia && righeGriglia > usate)
      fuori.push(`${tra(c.nome)}!A${usate + 1}:${lettera(colonneGriglia - 1)}${righeGriglia}`);
    if (usate && colonneGriglia > c.larghezza)
      fuori.push(`${tra(c.nome)}!${lettera(c.larghezza)}1:${lettera(colonneGriglia - 1)}${usate}`);
    return fuori;
  });
  if (avanzi.length) await chiamaGoogle(f, token, `${base}/values:batchClear`, { ranges: avanzi });
}

export async function leggiEsito(db: D1Database): Promise<EsitoCopia> {
  const v = await db
    .prepare('SELECT valore FROM impostazioni WHERE chiave = ?')
    .bind(CHIAVE_ESITO)
    .first<string>('valore');
  try {
    return v ? (JSON.parse(v) as EsitoCopia) : {};
  } catch {
    return {};
  }
}

const salvaImpostazione = (db: D1Database, chiave: string, valore: string) =>
  db
    .prepare(
      `INSERT INTO impostazioni (chiave, valore, aggiornato) VALUES (?, ?, datetime('now'))
       ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore, aggiornato = excluded.aggiornato`,
    )
    .bind(chiave, valore)
    .run();

const salvaEsito = (db: D1Database, e: EsitoCopia) => salvaImpostazione(db, CHIAVE_ESITO, JSON.stringify(e));

/** Impronta dell'ultima copia riuscita, se non è troppo vecchia. */
const improntaRecente = (db: D1Database) =>
  db
    .prepare("SELECT valore FROM impostazioni WHERE chiave = ? AND aggiornato > datetime('now', ?)")
    .bind(CHIAVE_IMPRONTA, `-${ORE_IMPRONTA} hours`)
    .first<string>('valore');

/**
 * Copia con esito salvato in `impostazioni`. `subito`: dal pulsante Copia ora o dalla pulizia oraria;
 * altrimenti (dopo un salvataggio) se l'ultimo tentativo è di meno di un minuto fa segna solo che ne serve un'altra.
 * `seCambiata`: dal giro orario, non scrive se i dati sono quelli dell'ultima copia (change giro-orario-leggero).
 * Non lancia mai: un errore di Google non tocca i dati già salvati in D1.
 */
export async function copiaSuiFogli(
  env: Env,
  opz: { subito?: boolean; seCambiata?: boolean; f?: typeof fetch } = {},
): Promise<EsitoCopia> {
  if (!config(env)) return {};
  const prima = await leggiEsito(env.DB);
  const adesso = ora();
  if (
    !opz.subito &&
    prima.tentativo &&
    Date.parse(adesso.replace(' ', 'T') + 'Z') - Date.parse(prima.tentativo.replace(' ', 'T') + 'Z') < INTERVALLO * 1000
  ) {
    const e = { ...prima, sospesa: true };
    await salvaEsito(env.DB, e);
    return e;
  }
  const dati = await datiDaCopiare(env.DB);
  const nuova = await impronta(dati);
  if (opz.seCambiata && nuova === (await improntaRecente(env.DB))) {
    if (!prima.sospesa) return prima;
    const e = { ...prima, sospesa: false };
    await salvaEsito(env.DB, e);
    return e;
  }
  await salvaEsito(env.DB, { ...prima, tentativo: adesso, sospesa: false });
  // via l'impronta prima di scrivere: se Google si ferma a metà il giro dopo riscrive tutto
  await env.DB.prepare('DELETE FROM impostazioni WHERE chiave = ?').bind(CHIAVE_IMPRONTA).run();
  let esito: EsitoCopia;
  try {
    await scriviCopia(env, opz.f ?? fetch, adesso, dati);
    await salvaImpostazione(env.DB, CHIAVE_IMPRONTA, nuova);
    esito = { ultima: adesso, tentativo: adesso };
  } catch (e) {
    esito = { ...prima, tentativo: adesso, errore: e instanceof Error ? e.message.slice(0, 200) : 'errore' };
  }
  await salvaEsito(env.DB, esito);
  return esito;
}

// ----- importazione una tantum dalla vecchia app -----

const SI = new Set(['SI', 'SÌ', 'TRUE', 'VERO', '1', 'X']);
const vero = (v: unknown) =>
  SI.has(
    String(v ?? '')
      .trim()
      .toUpperCase(),
  );
const normale = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const tesseraNormale = (s: string) => s.replace(/\D/g, '').replace(/^0+/, '');

/** Canale della vecchia app nel canale del sito. */
const CANALE_VECCHIO: Record<string, string> = {
  whatsapp: 'whatsapp',
  telegram: 'telegram',
  email: 'email',
  altro: 'voce',
};

/** Data "gg/mm/aaaa" della vecchia app in "aaaa-mm-gg", o null. */
export function dataVecchia(s: string): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(s.trim());
  if (!m) return null;
  return `${m[3]}-${(m[2] ?? '').padStart(2, '0')}-${(m[1] ?? '').padStart(2, '0')}`;
}

/** Giorno del mese dell'ultima domenica del mese (0 = gennaio). */
const ultimaDomenica = (anno: number, mese: number) => {
  const ultimo = new Date(Date.UTC(anno, mese + 1, 0));
  return ultimo.getUTCDate() - ultimo.getUTCDay();
};

/**
 * Ora di Roma in millisecondi UTC, senza Intl (costa troppa CPU per migliaia di righe): ora legale dall'ultima
 * domenica di marzo all'ultima di ottobre, con il cambio alle 01:00 UTC.
 */
export function romaInUtc(anno: number, mese: number, giorno: number, ore: number, minuti: number, secondi: number) {
  const locale = Date.UTC(anno, mese - 1, giorno, ore, minuti, secondi);
  const estiva = locale - 2 * 3600e3;
  const inizio = Date.UTC(anno, 2, ultimaDomenica(anno, 2), 1);
  const fine = Date.UTC(anno, 9, ultimaDomenica(anno, 9), 1);
  return estiva >= inizio && estiva < fine ? estiva : locale - 3600e3;
}

/** Inizio e fine (esclusa) di un giorno di Roma "AAAA-MM-GG" in UTC "AAAA-MM-GG HH:MM:SS". */
export function giornataRomaUtc(giorno: string): [string, string] {
  const [a = 0, m = 1, g = 1] = giorno.split('-').map(Number);
  const sql = (ms: number) => new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
  return [sql(romaInUtc(a, m, g, 0, 0, 0)), sql(romaInUtc(a, m, g + 1, 0, 0, 0))];
}

const ISTANTE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/;
const ORA_ROMA = '(?:[ ,T]+(\\d{1,2})[:.](\\d{2})(?:[:.](\\d{2}))?)?';
const DATA_IT = new RegExp(`^(\\d{1,2})/(\\d{1,2})/(\\d{4})${ORA_ROMA}$`);
const DATA_ISO = new RegExp(`^(\\d{4})-(\\d{2})-(\\d{2})${ORA_ROMA}$`);

/**
 * "quando" del Log della vecchia app in UTC "AAAA-MM-GG HH:MM:SS", o null se non si legge. Un istante con fuso si
 * prende com'è; "gg/mm/aaaa" o "aaaa-mm-gg", con o senza ora, è ora di Roma (senza ora: mezzogiorno).
 */
export function quandoVecchio(testo: string): string | null {
  const t = testo.trim();
  let ms: number;
  if (ISTANTE.test(t)) ms = Date.parse(t);
  else {
    const it = DATA_IT.exec(t);
    const iso = it ? null : DATA_ISO.exec(t);
    const m = it ?? iso;
    if (!m) return null;
    const [anno, mese, giorno] = it ? [m[3], m[2], m[1]].map(Number) : [m[1], m[2], m[3]].map(Number);
    const [ore, minuti, secondi] = [m[4] ?? '12', m[5] ?? '0', m[6] ?? '0'].map(Number);
    if (!anno || !mese || !giorno || mese > 12 || giorno > 31 || (ore ?? 0) > 23 || (minuti ?? 0) > 59) return null;
    ms = romaInUtc(anno, mese, giorno, ore ?? 12, minuti ?? 0, secondi ?? 0);
  }
  return Number.isFinite(ms) ? new Date(ms).toISOString().slice(0, 19).replace('T', ' ') : null;
}

/**
 * "chi" del Log della vecchia app: "Nome (account@esempio.it)", solo il nome o solo l'email. La vecchia app usava
 * spesso l'account condiviso dell'associazione, quindi quando c'è un nome conta quello.
 */
export function chiVecchio(chi: string): { nome: string; email: string } {
  const m = /^(.*?)\s*\(([^()\s]+@[^()\s]+)\)$/.exec(chi.trim());
  if (m) return { nome: (m[1] ?? '').trim(), email: (m[2] ?? '').trim() };
  return chi.includes('@') ? { nome: '', email: chi.trim() } : { nome: chi.trim(), email: '' };
}

/** Valori del Log più lunghi di così non entrano nel registro: potrebbero essere testo libero, come una nota. */
const MAX_VALORE_LOG = 60;

export interface RigaVecchia {
  tipo: 'tessera' | 'nota' | 'sollecito' | 'registro';
  tessera: string;
  /** socio, o per il registro chi ha fatto la modifica nella vecchia app */
  socio: string;
  /** testo mostrato nell'anteprima */
  valore: string;
  utente_id: number | null;
  nome_sito: string | null;
  esito: 'importa' | 'gia_presente' | 'senza_socio' | 'non_valida' | 'troppo_vecchia';
  /** dati da salvare */
  preparata?: boolean;
  consegnata?: boolean;
  nota?: string;
  canale?: string;
  data?: string;
  /** voce del registro: UTC, oggetto e dettaglio */
  creato?: string;
  oggetto?: string;
  dettaglio?: string;
}

/** Ultima riga per chiave, come faceva la vecchia app. */
function ultimePerChiave(valori: unknown[][]): unknown[][] {
  const per = new Map<string, unknown[]>();
  for (const r of valori.slice(1)) {
    const k = String(r[0] ?? '').trim();
    if (k) per.set(k, r);
  }
  return [...per.values()];
}

/** Legge Tessere, Note, Solleciti e Log della vecchia app e abbina le righe ai soci e al direttivo del sito. */
export async function anteprimaVecchiaApp(env: Env, f: typeof fetch = fetch): Promise<RigaVecchia[]> {
  const cfg = config(env);
  if (!cfg) throw new Error('Manca il secret FOGLIO_DIRETTIVO_ID');
  const token = await tokenGoogle(cfg, f);
  const q = ['Tessere', 'Note', 'Solleciti', 'Log']
    .map((n) => `ranges=${encodeURIComponent(`${tra(n)}!A1:${n === 'Log' ? 'E' : 'G'}`)}`)
    .join('&');
  const r = (await chiamaGoogle(
    f,
    token,
    `${API}/${encodeURIComponent(cfg.id)}/values:batchGet?${q}&valueRenderOption=FORMATTED_VALUE`,
  )) as { valueRanges?: { values?: unknown[][] }[] };
  const vr = r.valueRanges ?? [];
  const [tessere, note, solleciti] = vr.slice(0, 3).map((v) => ultimePerChiave(v.values ?? []));
  // il Log non si riduce per chiave: ogni riga è una modifica
  const log = (vr[3]?.values ?? []).slice(1);

  const { results: soci } = await env.DB.prepare(
    `SELECT u.id, u.nome, u.cognome, u.email, u.numero_tessera, s.tessera_preparata, s.tessera_consegnata, s.nota
     FROM utenti u LEFT JOIN schede_soci s ON s.utente_id = u.id`,
  ).all<{
    id: number;
    email: string | null;
    nome: string;
    cognome: string;
    numero_tessera: string | null;
    tessera_preparata: number | null;
    tessera_consegnata: number | null;
    nota: string | null;
  }>();
  const { results: giaSollecitati } = await env.DB.prepare('SELECT utente_id, canale, creato FROM solleciti').all<{
    utente_id: number;
    canale: string;
    creato: string;
  }>();
  // giorno di Roma, come le date della vecchia app (change date-e-orari)
  const sollecitati = new Set(giaSollecitati.map((s) => `${s.utente_id}|${s.canale}|${giornoRomaDi(s.creato)}`));
  const { results: giaImportate } = await env.DB.prepare(
    "SELECT creato, oggetto, COALESCE(dettaglio, '') AS dettaglio FROM registro_direttivo WHERE azione = 'vecchia_app'",
  ).all<{ creato: string; oggetto: string; dettaglio: string }>();
  const importate = new Set(giaImportate.map((v) => `${v.creato}|${v.oggetto}|${v.dettaglio}`));

  const perTessera = new Map<string, (typeof soci)[number][]>();
  const perNome = new Map<string, (typeof soci)[number][]>();
  for (const s of soci) {
    const t = tesseraNormale(s.numero_tessera ?? '');
    if (t) perTessera.set(t, [...(perTessera.get(t) ?? []), s]);
    for (const n of [`${s.cognome} ${s.nome}`, `${s.nome} ${s.cognome}`])
      perNome.set(normale(n), [...(perNome.get(normale(n)) ?? []), s]);
  }
  const perEmail = new Map<string, (typeof soci)[number][]>();
  for (const s of soci) {
    const e = (s.email ?? '').trim().toLowerCase();
    if (e) perEmail.set(e, [...(perEmail.get(e) ?? []), s]);
  }
  const trovaChi = ({ nome, email }: { nome: string; email: string }) => {
    // con un nome si cerca solo quello: l'email accanto è di solito l'account condiviso
    const trovati = nome ? perNome.get(normale(nome)) : perEmail.get(email.toLowerCase());
    return trovati?.length === 1 ? trovati[0] : undefined;
  };
  /** "tessera_154" della vecchia app nel nome del socio, come nelle voci scritte dal sito. */
  const socioDaChiave = (chiave: string) => {
    const n = /^tessera[_ ]?(\d+)$/i.exec(chiave)?.[1];
    const s = n ? perTessera.get(tesseraNormale(n)) : undefined;
    return s?.length === 1 && s[0] ? `${s[0].nome} ${s[0].cognome}` : null;
  };
  const trova = (tessera: string, socio: string) => {
    const t = perTessera.get(tesseraNormale(tessera));
    if (t?.length === 1) return t[0];
    const n = perNome.get(normale(socio));
    return n?.length === 1 ? n[0] : undefined;
  };

  const esito: RigaVecchia[] = [];
  const base = (tipo: RigaVecchia['tipo'], r: unknown[]) => {
    const tessera = String(r[1] ?? '').trim();
    const socio = String(r[2] ?? '').trim();
    const s = trova(tessera, socio);
    return {
      s,
      riga: { tipo, tessera, socio, utente_id: s?.id ?? null, nome_sito: s ? `${s.nome} ${s.cognome}` : null },
    };
  };
  for (const r of tessere ?? []) {
    const consegnata = vero(r[4]);
    const preparata = vero(r[3]) || consegnata;
    if (!preparata) continue;
    const { s, riga } = base('tessera', r);
    const valore = consegnata ? 'preparata e consegnata' : 'preparata';
    esito.push({
      ...riga,
      valore,
      preparata,
      consegnata,
      esito: !s ? 'senza_socio' : s.tessera_preparata || s.tessera_consegnata ? 'gia_presente' : 'importa',
    });
  }
  for (const r of note ?? []) {
    const nota = String(r[3] ?? '').trim();
    if (!nota) continue;
    const { s, riga } = base('nota', r);
    esito.push({
      ...riga,
      valore: nota.slice(0, 1000),
      nota: nota.slice(0, 1000),
      esito: !s ? 'senza_socio' : (s.nota ?? '').trim() ? 'gia_presente' : 'importa',
    });
  }
  for (const r of solleciti ?? []) {
    const vecchio = String(r[3] ?? '')
      .trim()
      .toLowerCase();
    const data = dataVecchia(String(r[4] ?? ''));
    if (!vecchio && !data) continue;
    const { s, riga } = base('sollecito', r);
    const canale = CANALE_VECCHIO[vecchio] ?? 'voce';
    esito.push({
      ...riga,
      valore: `${vecchio || 'sollecito'} del ${String(r[4] ?? '').trim()}`,
      canale,
      data: data ?? undefined,
      esito: !data
        ? 'non_valida'
        : !s
          ? 'senza_socio'
          : sollecitati.has(`${s.id}|${canale}|${data}`)
            ? 'gia_presente'
            : 'importa',
    });
  }
  const limite = new Date();
  limite.setUTCMonth(limite.getUTCMonth() - MESI_REGISTRO);
  const daQuando = limite.toISOString().slice(0, 19).replace('T', ' ');
  for (const r of log) {
    const testo = (i: number) => String(r[i] ?? '').trim();
    const [quando, chi, tipo, chiave, valore] = [0, 1, 2, 3, 4].map(testo) as [string, string, string, string, string];
    if (!tipo && !chiave && !valore) continue;
    const creato = quandoVecchio(quando);
    const persona = chiVecchio(chi);
    const autore = chi ? trovaChi(persona) : undefined;
    // mai il testo delle note: niente valore per i tipi che parlano di note e per i valori lunghi
    const copiabile = valore && !/not/i.test(tipo) && !/not/i.test(chiave) && valore.length <= MAX_VALORE_LOG;
    const oggetto = (socioDaChiave(chiave) ?? (chiave || tipo || 'vecchia app')).slice(0, 200);
    const chiNonTrovato = !autore && chi ? ` · di ${persona.nome || persona.email}` : '';
    const dettaglio =
      `${tipo || 'modifica'}${copiabile ? `: ${valore}` : ''}`.slice(0, 150) + chiNonTrovato.slice(0, 50);
    const doppione = `${creato}|${oggetto}|${dettaglio}`;
    const e: RigaVecchia['esito'] = !creato
      ? 'non_valida'
      : creato < daQuando
        ? 'troppo_vecchia'
        : importate.has(doppione)
          ? 'gia_presente'
          : 'importa';
    if (e === 'importa') importate.add(doppione);
    esito.push({
      tipo: 'registro',
      tessera: '',
      socio: chi,
      utente_id: autore?.id ?? null,
      nome_sito: autore ? `${autore.nome} ${autore.cognome}` : null,
      valore: `${quando} · ${oggetto} · ${dettaglio}`,
      esito: e,
      creato: creato ?? undefined,
      oggetto,
      dettaglio,
    });
  }
  return esito;
}

/** Salva le righe con esito "importa", senza sovrascrivere nulla, con una voce nel registro. */
export async function importaVecchiaApp(
  env: Env,
  autore: number,
  f: typeof fetch = fetch,
): Promise<{ tessere: number; note: number; solleciti: number; registro: number; saltate: number }> {
  const righe = await anteprimaVecchiaApp(env, f);
  const db = env.DB;
  const istruzioni: D1PreparedStatement[] = [];
  const conta = { tessere: 0, note: 0, solleciti: 0, registro: 0, saltate: 0 };
  for (const r of righe) {
    if (r.tipo === 'registro' && r.esito === 'importa' && r.creato) {
      conta.registro++;
      const [creato, oggetto, dettaglio] = [r.creato, r.oggetto ?? '', r.dettaglio ?? ''];
      istruzioni.push(
        db
          .prepare(
            `INSERT INTO registro_direttivo (autore_id, azione, oggetto, dettaglio, creato)
             SELECT ?, 'vecchia_app', ?, ?, ? WHERE NOT EXISTS
               (SELECT 1 FROM registro_direttivo WHERE azione = 'vecchia_app' AND creato = ? AND oggetto = ?
                  AND COALESCE(dettaglio, '') = ?)`,
          )
          .bind(r.utente_id, oggetto, dettaglio, creato, creato, oggetto, dettaglio),
      );
      continue;
    }
    if (r.esito !== 'importa' || !r.utente_id || r.tipo === 'registro') {
      conta.saltate++;
      continue;
    }
    if (r.tipo === 'tessera') {
      conta.tessere++;
      istruzioni.push(
        db
          .prepare(
            `INSERT INTO schede_soci (utente_id, tessera_preparata, tessera_consegnata, aggiornato_da) VALUES (?, ?, ?, ?)
             ON CONFLICT(utente_id) DO UPDATE SET tessera_preparata = excluded.tessera_preparata,
               tessera_consegnata = excluded.tessera_consegnata, aggiornato = datetime('now'), aggiornato_da = excluded.aggiornato_da
             WHERE schede_soci.tessera_preparata = 0 AND schede_soci.tessera_consegnata = 0`,
          )
          .bind(r.utente_id, r.preparata ? 1 : 0, r.consegnata ? 1 : 0, autore),
      );
    } else if (r.tipo === 'nota') {
      conta.note++;
      istruzioni.push(
        db
          .prepare(
            `INSERT INTO schede_soci (utente_id, nota, aggiornato_da) VALUES (?, ?, ?)
             ON CONFLICT(utente_id) DO UPDATE SET nota = excluded.nota, aggiornato = datetime('now'),
               aggiornato_da = excluded.aggiornato_da
             WHERE COALESCE(TRIM(schede_soci.nota), '') = ''`,
          )
          .bind(r.utente_id, r.nota ?? '', autore),
      );
    } else {
      conta.solleciti++;
      istruzioni.push(
        db
          .prepare(
            `INSERT INTO solleciti (utente_id, canale, autore_id, creato)
             SELECT ?, ?, NULL, ? WHERE NOT EXISTS
               (SELECT 1 FROM solleciti WHERE utente_id = ? AND canale = ? AND creato >= ? AND creato < ?)`,
          )
          .bind(
            r.utente_id,
            r.canale ?? 'voce',
            `${r.data ?? ''} 12:00:00`,
            r.utente_id,
            r.canale ?? 'voce',
            ...giornataRomaUtc(r.data ?? ''),
          ),
      );
    }
  }
  istruzioni.push(
    voceRegistro(
      db,
      autore,
      'importazione',
      'vecchia app direttivo',
      `${conta.tessere} tessere, ${conta.note} note, ${conta.solleciti} solleciti, ${conta.registro} voci del registro`,
    ),
  );
  await db.batch(istruzioni);
  return conta;
}
