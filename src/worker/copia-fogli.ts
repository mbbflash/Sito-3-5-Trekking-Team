// Copia dei dati del direttivo sul foglio della vecchia app (change strumenti-direttivo, gruppo 6, spec registro-direttivo).
// D1 resta la base: qui si scrive una copia completa, in una sola direzione, nelle schede Sito_* del file
// "NON TOCCARE - DATABASE APP DI GESTIONE" (secret FOGLIO_DIRETTIVO_ID), con le colonne della vecchia app.
// Le schede della vecchia app non si toccano mai e la copia non viene mai riletta.
// Per l'importazione una tantum si leggono invece Tessere, Note e Solleciti della vecchia app.

import { dataOraFoglio, tokenGoogle } from './foglio';
import { voceRegistro } from './registro';

const API = 'https://sheets.googleapis.com/v4/spreadsheets';
const CHIAVE_ESITO = 'copia_fogli_esito';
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

/** Righe di tutte le schede Sito_*, intestazione compresa, lette da D1. */
export async function righeDaCopiare(db: D1Database, adesso = ora()): Promise<Record<string, Riga[]>> {
  const SOCIO = "TRIM(u.cognome || ' ' || u.nome)";
  const AUTORE = "TRIM(a.nome || ' ' || a.cognome)";
  const [schede, solleciti, iscritti, registro] = await db.batch([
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
              i.confermato, i.nota_direttivo, i.disdetto, i.partenza,
              (SELECT COALESCE(TRIM(v.nome || ' ' || v.cognome), p.nome_ospite)
                 FROM iscrizioni p LEFT JOIN utenti v ON v.id = p.utente_id WHERE p.id = i.passaggio_id) AS passaggio
       FROM iscrizioni i JOIN eventi e ON e.id = i.evento_id LEFT JOIN utenti u ON u.id = i.utente_id
       WHERE i.confermato = 1 OR i.disdetto IS NOT NULL OR i.partenza = 1 OR i.passaggio_id IS NOT NULL
          OR COALESCE(i.nota_direttivo, '') <> ''
       ORDER BY e.data, e.id, i.id`,
    ),
    db.prepare(
      `SELECT r.creato, ${AUTORE} AS autore, r.azione, r.oggetto, r.dettaglio
       FROM registro_direttivo r LEFT JOIN utenti a ON a.id = r.autore_id ORDER BY r.id`,
    ),
  ]);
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
  const sc = (schede?.results ?? []) as Scheda[];
  const so = (solleciti?.results ?? []) as Sollecito[];
  const is = (iscritti?.results ?? []) as Iscritto[];
  const re = (registro?.results ?? []) as Voce[];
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
export async function scriviCopia(env: Env, f: typeof fetch = fetch, adesso = ora()): Promise<void> {
  const cfg = config(env);
  if (!cfg) throw new Error('Copia sui Fogli non configurata');
  const righe = await righeDaCopiare(env.DB, adesso);
  const token = await tokenGoogle(cfg, f);
  const base = `${API}/${encodeURIComponent(cfg.id)}`;
  const info = (await chiamaGoogle(f, token, `${base}?fields=sheets.properties.title`)) as {
    sheets?: { properties?: { title?: string } }[];
  };
  const esistenti = new Set((info.sheets ?? []).map((s) => s.properties?.title));
  const mancanti = Object.keys(righe).filter((n) => !esistenti.has(n));
  if (mancanti.length)
    await chiamaGoogle(f, token, `${base}:batchUpdate`, {
      requests: mancanti.map((title) => ({ addSheet: { properties: { title } } })),
    });
  const schede = Object.keys(righe);
  await chiamaGoogle(f, token, `${base}/values:batchClear`, { ranges: schede.map((n) => tra(n)) });
  await chiamaGoogle(f, token, `${base}/values:batchUpdate`, {
    // RAW: i testi restano testi, nessuna formula
    valueInputOption: 'RAW',
    data: schede.map((n) => ({ range: `${tra(n)}!A1`, values: righe[n] })),
  });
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

const salvaEsito = (db: D1Database, e: EsitoCopia) =>
  db
    .prepare(
      `INSERT INTO impostazioni (chiave, valore, aggiornato) VALUES (?, ?, datetime('now'))
       ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore, aggiornato = excluded.aggiornato`,
    )
    .bind(CHIAVE_ESITO, JSON.stringify(e))
    .run();

/**
 * Copia con esito salvato in `impostazioni`. `subito`: dal pulsante Copia ora o dalla pulizia oraria;
 * altrimenti (dopo un salvataggio) se l'ultimo tentativo è di meno di un minuto fa segna solo che ne serve un'altra.
 * Non lancia mai: un errore di Google non tocca i dati già salvati in D1.
 */
export async function copiaSuiFogli(env: Env, opz: { subito?: boolean; f?: typeof fetch } = {}): Promise<EsitoCopia> {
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
  await salvaEsito(env.DB, { ...prima, tentativo: adesso, sospesa: false });
  let esito: EsitoCopia;
  try {
    await scriviCopia(env, opz.f ?? fetch, adesso);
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

export interface RigaVecchia {
  tipo: 'tessera' | 'nota' | 'sollecito';
  tessera: string;
  socio: string;
  /** testo mostrato nell'anteprima */
  valore: string;
  utente_id: number | null;
  nome_sito: string | null;
  esito: 'importa' | 'gia_presente' | 'senza_socio' | 'non_valida';
  /** dati da salvare */
  preparata?: boolean;
  consegnata?: boolean;
  nota?: string;
  canale?: string;
  data?: string;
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

/** Legge Tessere, Note e Solleciti della vecchia app e abbina le righe ai soci del sito. */
export async function anteprimaVecchiaApp(env: Env, f: typeof fetch = fetch): Promise<RigaVecchia[]> {
  const cfg = config(env);
  if (!cfg) throw new Error('Manca il secret FOGLIO_DIRETTIVO_ID');
  const token = await tokenGoogle(cfg, f);
  const q = ['Tessere', 'Note', 'Solleciti'].map((n) => `ranges=${encodeURIComponent(`${tra(n)}!A1:G`)}`).join('&');
  const r = (await chiamaGoogle(
    f,
    token,
    `${API}/${encodeURIComponent(cfg.id)}/values:batchGet?${q}&valueRenderOption=FORMATTED_VALUE`,
  )) as { valueRanges?: { values?: unknown[][] }[] };
  const [tessere, note, solleciti] = (r.valueRanges ?? []).map((v) => ultimePerChiave(v.values ?? []));

  const { results: soci } = await env.DB.prepare(
    `SELECT u.id, u.nome, u.cognome, u.numero_tessera, s.tessera_preparata, s.tessera_consegnata, s.nota
     FROM utenti u LEFT JOIN schede_soci s ON s.utente_id = u.id`,
  ).all<{
    id: number;
    nome: string;
    cognome: string;
    numero_tessera: string | null;
    tessera_preparata: number | null;
    tessera_consegnata: number | null;
    nota: string | null;
  }>();
  const { results: giaSollecitati } = await env.DB.prepare(
    'SELECT utente_id, canale, date(creato) AS giorno FROM solleciti',
  ).all<{ utente_id: number; canale: string; giorno: string }>();
  const sollecitati = new Set(giaSollecitati.map((s) => `${s.utente_id}|${s.canale}|${s.giorno}`));

  const perTessera = new Map<string, (typeof soci)[number][]>();
  const perNome = new Map<string, (typeof soci)[number][]>();
  for (const s of soci) {
    const t = tesseraNormale(s.numero_tessera ?? '');
    if (t) perTessera.set(t, [...(perTessera.get(t) ?? []), s]);
    for (const n of [`${s.cognome} ${s.nome}`, `${s.nome} ${s.cognome}`])
      perNome.set(normale(n), [...(perNome.get(normale(n)) ?? []), s]);
  }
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
  return esito;
}

/** Salva le righe con esito "importa", senza sovrascrivere nulla, con una voce nel registro. */
export async function importaVecchiaApp(
  env: Env,
  autore: number,
  f: typeof fetch = fetch,
): Promise<{ tessere: number; note: number; solleciti: number; saltate: number }> {
  const righe = await anteprimaVecchiaApp(env, f);
  const db = env.DB;
  const istruzioni: D1PreparedStatement[] = [];
  const conta = { tessere: 0, note: 0, solleciti: 0, saltate: 0 };
  for (const r of righe) {
    if (r.esito !== 'importa' || !r.utente_id) {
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
               (SELECT 1 FROM solleciti WHERE utente_id = ? AND canale = ? AND date(creato) = ?)`,
          )
          .bind(
            r.utente_id,
            r.canale ?? 'voce',
            `${r.data ?? ''} 12:00:00`,
            r.utente_id,
            r.canale ?? 'voce',
            r.data ?? '',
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
      `${conta.tessere} tessere, ${conta.note} note, ${conta.solleciti} solleciti`,
    ),
  );
  await db.batch(istruzioni);
  return conta;
}
