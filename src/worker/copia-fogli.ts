// Copia dei dati del direttivo sul foglio della vecchia app (change strumenti-direttivo, gruppo 6, spec registro-direttivo).
// D1 resta la base: qui si scrive una copia completa, in una sola direzione, nelle schede Sito_* del file
// "NON TOCCARE - DATABASE APP DI GESTIONE" (secret FOGLIO_DIRETTIVO_ID), con le colonne della vecchia app.
// Le schede della vecchia app non si toccano mai e la copia non viene mai riletta.

import { salvaImpostazione } from './lib/impostazioni';
import { dataOraFoglio, tokenGoogle } from './foglio';
import { lettera } from './soci-foglio';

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

const salvaEsito = (db: D1Database, e: EsitoCopia) => salvaImpostazione(db, CHIAVE_ESITO, JSON.stringify(e)).run();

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
    await salvaImpostazione(env.DB, CHIAVE_IMPRONTA, nuova).run();
    esito = { ultima: adesso, tentativo: adesso };
  } catch (e) {
    esito = { ...prima, tentativo: adesso, errore: e instanceof Error ? e.message.slice(0, 200) : 'errore' };
  }
  await salvaEsito(env.DB, esito);
  return esito;
}
