// Copia delle richieste di adesione nel foglio Google delle iscrizioni (change modulo-iscrizione-integrato).
// Il sito scrive solo le colonne F–W (le risposte del modulo); le colonne A–E sono del direttivo.
// Autenticazione con un account di servizio Google: JWT RS256 firmato con WebCrypto, nessuna dipendenza.

export interface ConfigFoglio {
  email: string;
  chiave: string;
  foglioId: string;
  gid: string;
}

export interface RichiestaFoglio {
  creato: string; // "AAAA-MM-GG HH:MM:SS" in UTC (datetime('now') di SQLite)
  email: string;
  tessera: string;
  nome: string;
  cognome: string;
  luogo_nascita: string | null;
  data_nascita: string | null; // AAAA-MM-GG
  indirizzo: string | null;
  cap: string | null;
  comune: string | null;
  provincia: string | null;
  codice_fiscale: string | null;
  telefono: string | null;
  foto_riprese: number | null;
  pubblicazione: number | null;
}

/** Inizio dell'intestazione attesa per le colonne F–W (confronto senza maiuscole). */
export const INTESTAZIONE_ATTESA = [
  'informazioni cronologiche',
  'indirizzo email',
  'quale tipo di tessera',
  'nome',
  'cognome',
  'città di nascita',
  'data di nascita',
  'indirizzo di residenza',
  'cap',
  'comune di residenza',
  'provincia di residenza',
  'codice fiscale',
  'numero di telefono',
  'dichiara',
  'la fotografia',
  'il trattamento e la pubblicazione',
  'fondamentale',
  'sei maggiorenne',
];

export const TESTI = {
  tessera: {
    partecipante: 'Tessera Partecipante (per escursioni)',
    sostenitore: 'Tessera Sostenitore (per sostenerci)',
  } as Record<string, string>,
  condizioni: 'Ho letto e accetto le condizioni.',
  autorizzo: 'Autorizzo',
  nonAutorizzo: 'Non autorizzo',
  bonifico: 'Confermo',
  maggiorenne: 'Dichiaro di essere maggiorenne o di aver seguito la procedura prevista per i minorenni',
};

export function configDaEnv(env: Env): ConfigFoglio | null {
  const { GOOGLE_SA_EMAIL, GOOGLE_SA_KEY, FOGLIO_ISCRIZIONI_ID, FOGLIO_ISCRIZIONI_GID } = env;
  if (!GOOGLE_SA_EMAIL || !GOOGLE_SA_KEY || !FOGLIO_ISCRIZIONI_ID || !FOGLIO_ISCRIZIONI_GID) return null;
  return { email: GOOGLE_SA_EMAIL, chiave: GOOGLE_SA_KEY, foglioId: FOGLIO_ISCRIZIONI_ID, gid: FOGLIO_ISCRIZIONI_GID };
}

// uno solo per tutte le righe: crearlo costa molto più che usarlo, e un foglio ha migliaia di date
const ORA_FOGLIO = new Intl.DateTimeFormat('it-IT', {
  timeZone: 'Europe/Rome',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/** Ora italiana nel formato del modulo Google: "gg/mm/aaaa h.mm.ss". */
export function dataOraFoglio(utc: string): string {
  const p = ORA_FOGLIO.formatToParts(new Date(utc.replace(' ', 'T') + 'Z'));
  const v = (t: string) => p.find((x) => x.type === t)?.value ?? '';
  return `${v('day')}/${v('month')}/${v('year')} ${Number(v('hour'))}.${v('minute')}.${v('second')}`;
}

const dataFoglio = (iso: string | null) =>
  iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('/') : '';

/** Testo scritto così com'è: l'apostrofo iniziale impedisce a Fogli di leggerlo come formula o numero. */
export const comeTesto = (s: string | null) => "'" + (s ?? '');

/** Riga da scrivere nelle colonne F–W, con gli stessi testi del modulo Google. */
export function rigaFoglio(r: RichiestaFoglio): string[] {
  return [
    dataOraFoglio(r.creato),
    comeTesto(r.email),
    TESTI.tessera[r.tessera] ?? 'Tessera Partecipante (per escursioni)',
    comeTesto(r.nome),
    comeTesto(r.cognome),
    comeTesto(r.luogo_nascita),
    dataFoglio(r.data_nascita),
    comeTesto(r.indirizzo),
    comeTesto(r.cap),
    comeTesto(r.comune),
    comeTesto(r.provincia),
    comeTesto(r.codice_fiscale),
    comeTesto(r.telefono),
    TESTI.condizioni,
    r.foto_riprese ? TESTI.autorizzo : TESTI.nonAutorizzo,
    r.pubblicazione ? TESTI.autorizzo : TESTI.nonAutorizzo,
    TESTI.bonifico,
    TESTI.maggiorenne,
  ];
}

const b64url = (b: ArrayBuffer | Uint8Array | string) => {
  const bytes = typeof b === 'string' ? new TextEncoder().encode(b) : new Uint8Array(b);
  let s = '';
  for (const x of bytes) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

/** Errore del token di Google, con lo stato HTTP della risposta (0 se la richiesta non è partita). */
export class ErroreTokenGoogle extends Error {
  /** `error` ed `error_description` della risposta di Google (testo senza segreti), per l'email di prova. */
  constructor(
    readonly stato: number,
    readonly dettaglio = '',
  ) {
    super('accesso a Google non riuscito');
  }
}

/** Chiave dell'account di servizio che il sito non riesce a leggere: `motivo` dice cosa non va, senza la chiave. */
export class ErroreChiaveGoogle extends Error {
  constructor(readonly motivo: string) {
    super('chiave Google non leggibile');
  }
}

/**
 * Chiave PKCS#8 in DER dal secret. Accetta la sola `private_key` (anche tra virgolette o con i `\\n` letterali)
 * oppure l'intero file JSON dell'account di servizio (change email-di-prova).
 */
export function derDaChiave(testo: string): Uint8Array {
  let t = testo.trim();
  if (t.startsWith('{')) {
    let j: { private_key?: unknown };
    try {
      j = JSON.parse(t) as { private_key?: unknown };
    } catch {
      throw new ErroreChiaveGoogle('sembra un file JSON ma non è completo: incollalo di nuovo per intero');
    }
    if (typeof j.private_key !== 'string') throw new ErroreChiaveGoogle('nel JSON manca il campo private_key');
    t = j.private_key.trim();
  }
  t = t.replace(/^["']|["'],?$/g, '').replace(/\\n/g, '\n');
  if (/BEGIN RSA PRIVATE KEY/.test(t))
    throw new ErroreChiaveGoogle('è una chiave RSA in formato PKCS#1: serve quella "BEGIN PRIVATE KEY" del file JSON');
  // senza le due righe si accetta anche il solo base64, come prima; con una sola la chiave è tagliata
  if (/BEGIN PRIVATE KEY/.test(t) !== /END PRIVATE KEY/.test(t))
    throw new ErroreChiaveGoogle('ha solo una delle righe BEGIN PRIVATE KEY ed END PRIVATE KEY: è tagliata');
  const pem = t.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  try {
    return Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  } catch {
    throw new ErroreChiaveGoogle(
      'contiene caratteri non validi tra BEGIN ed END (virgolette, spazi strani o testo in più)',
    );
  }
}

/** Codice e descrizione dell'errore OAuth di Google, se la risposta li ha (change email-di-prova). */
async function dettaglioToken(r: Response): Promise<string> {
  try {
    const j = await r.json<{ error?: unknown; error_description?: unknown }>();
    const parti = [j.error, j.error_description].filter((x): x is string => typeof x === 'string' && !!x);
    return parti.join(': ').slice(0, 300);
  } catch {
    return '';
  }
}

// Token dei fogli in memoria, per l'isolate: Google li dà per un'ora, qui valgono 50 minuti. La firma della richiesta è la
// parte che costa di più (change giro-orario-leggero). Divisi per `fetch`, così ogni test ha i suoi. Quelli di Gmail li
// tiene lib/email.ts.
const DURATA_TOKEN = 50 * 60_000;
const tokenInMemoria = new WeakMap<typeof fetch, Map<string, { token: string; scade: number }>>();

/** Token dell'account di servizio, dalla memoria se c'è ancora: vedi `chiediToken`. */
export async function tokenGoogle(
  cfg: Pick<ConfigFoglio, 'email' | 'chiave'>,
  f: typeof fetch,
  opz: { scope?: string | string[]; sub?: string } = {},
): Promise<string> {
  if (opz.sub) return chiediToken(cfg, f, opz);
  const chiave = JSON.stringify([cfg.email, cfg.chiave, opz.scope]);
  const miei = tokenInMemoria.get(f) ?? new Map<string, { token: string; scade: number }>();
  tokenInMemoria.set(f, miei);
  const pronto = miei.get(chiave);
  if (pronto && pronto.scade > Date.now()) return pronto.token;
  const token = await chiediToken(cfg, f, opz);
  miei.set(chiave, { token, scade: Date.now() + DURATA_TOKEN });
  return token;
}

/**
 * Token OAuth dell'account di servizio (JWT firmato RS256 con Web Crypto). Di base per i fogli; `sub` impersona
 * un utente Workspace con la delega a livello di dominio (email con Gmail, change email-con-gmail). `scope` può essere
 * un elenco: per i fogli delle uscite anche Drive limitato ai file creati dal sito (change fogli-iscritti-uscite).
 */
async function chiediToken(
  cfg: Pick<ConfigFoglio, 'email' | 'chiave'>,
  f: typeof fetch,
  opz: { scope?: string | string[]; sub?: string },
): Promise<string> {
  const scope = opz.scope ?? 'https://www.googleapis.com/auth/spreadsheets';
  const der = derDaChiave(cfg.chiave);
  let chiave: CryptoKey;
  try {
    chiave = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, [
      'sign',
    ]);
  } catch {
    throw new ErroreChiaveGoogle(
      'la chiave non è una chiave privata RSA valida: copia di nuovo private_key dal file JSON',
    );
  }
  const ora = Math.floor(Date.now() / 1000);
  const corpo =
    b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) +
    '.' +
    b64url(
      JSON.stringify({
        iss: cfg.email,
        ...(opz.sub ? { sub: opz.sub } : {}),
        scope: Array.isArray(scope) ? scope.join(' ') : scope,
        aud: 'https://oauth2.googleapis.com/token',
        iat: ora,
        exp: ora + 3600,
      }),
    );
  const firma = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', chiave, new TextEncoder().encode(corpo));
  const r = await f('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: corpo + '.' + b64url(firma),
    }),
  });
  if (!r.ok) throw new ErroreTokenGoogle(r.status, await dettaglioToken(r));
  return (await r.json<{ access_token: string }>()).access_token;
}

/**
 * Scrive la riga nel foglio. Lancia un errore con un messaggio comprensibile se qualcosa non va. Con `ritenta`
 * (un tentativo precedente è finito male) prima controlla che la riga non ci sia già: Google può averla scritta e
 * la risposta essersi persa (change scritture-fogli-sicure).
 */
export async function scriviNelFoglio(
  cfg: ConfigFoglio,
  r: RichiestaFoglio,
  f: typeof fetch = fetch,
  ritenta = false,
): Promise<void> {
  const token = await tokenGoogle(cfg, f);
  const h = { authorization: 'Bearer ' + token };
  const base = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cfg.foglioId)}`;

  const meta = await f(`${base}?fields=sheets.properties(sheetId,title)`, { headers: h });
  if (!meta.ok) throw new Error('foglio non raggiungibile');
  const schede = (await meta.json<{ sheets: { properties: { sheetId: number; title: string } }[] }>()).sheets;
  const scheda = schede.find((s) => String(s.properties.sheetId) === cfg.gid);
  if (!scheda) throw new Error('scheda del foglio non trovata');
  const nome = "'" + scheda.properties.title.replace(/'/g, "''") + "'";

  const int = await f(`${base}/values/${encodeURIComponent(nome + '!F1:W1')}`, { headers: h });
  if (!int.ok) throw new Error('foglio non raggiungibile');
  const trovata = ((await int.json<{ values?: string[][] }>()).values?.[0] ?? []).map((x) => x.trim().toLowerCase());
  const uguale =
    trovata.length === INTESTAZIONE_ATTESA.length && INTESTAZIONE_ATTESA.every((a, i) => trovata[i]?.startsWith(a));
  if (!uguale) throw new Error('intestazione del foglio cambiata');

  if (ritenta) {
    const g = await f(`${base}/values/${encodeURIComponent(nome + '!F:G')}`, { headers: h });
    if (!g.ok) throw new Error('foglio non raggiungibile');
    const quando = dataOraFoglio(r.creato);
    const email = r.email.trim().toLowerCase();
    const gia = ((await g.json<{ values?: string[][] }>()).values ?? []).some(
      (x) =>
        String(x[0] ?? '').trim() === quando &&
        String(x[1] ?? '')
          .replace(/^'/, '')
          .trim()
          .toLowerCase() === email,
    );
    if (gia) return;
  }

  const app = await f(
    `${base}/values/${encodeURIComponent(nome + '!F:W')}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      headers: { ...h, 'content-type': 'application/json' },
      body: JSON.stringify({ majorDimension: 'ROWS', values: [rigaFoglio(r)] }),
    },
  );
  if (!app.ok) throw new Error('scrittura nel foglio non riuscita');
}

/** Quanto vale la prenotazione di una copia: oltre, una copia rimasta a metà si può ritentare. */
const DURATA_COPIA_MS = 120_000;

/**
 * Copia la richiesta `id` nel foglio e ne aggiorna lo stato. Non la scrive due volte: dopo la copia riuscita
 * (`foglio_stato = 'ok'`) e mentre un'altra copia è in corso (`in_corso:<scadenza in ms>`, change
 * scritture-fogli-sicure), per esempio un "Riprova" premuto due volte o insieme alla sincronizzazione.
 */
export async function copiaRichiesta(
  env: Env,
  id: number,
  f: typeof fetch = fetch,
): Promise<{ ok: boolean; errore?: string }> {
  const r = await env.DB.prepare('SELECT * FROM richieste WHERE id = ?')
    .bind(id)
    .first<RichiestaFoglio & { foglio_stato: string }>();
  if (!r) return { ok: false, errore: 'richiesta non trovata' };
  if (r.foglio_stato === 'ok') return { ok: true };
  const cfg = configDaEnv(env);
  let errore: string | undefined;
  if (cfg) {
    const ora = Date.now();
    const presa = await env.DB.prepare(
      `UPDATE richieste SET foglio_stato = ? WHERE id = ? AND foglio_stato <> 'ok'
         AND (foglio_stato NOT LIKE 'in_corso:%' OR CAST(substr(foglio_stato, 10) AS INTEGER) < ?)`,
    )
      .bind(`in_corso:${ora + DURATA_COPIA_MS}`, id, ora)
      .run();
    if (!presa.meta.changes) return { ok: false, errore: 'copia nel foglio già in corso' };
  }
  if (!cfg) errore = 'foglio non configurato';
  else {
    try {
      await scriviNelFoglio(cfg, r, f, r.foglio_stato !== 'in_attesa');
    } catch (e) {
      errore = e instanceof Error ? e.message : 'errore sconosciuto';
    }
  }
  await env.DB.prepare('UPDATE richieste SET foglio_stato = ?, foglio_errore = ? WHERE id = ?')
    .bind(errore ? 'errore' : 'ok', errore ?? null, id)
    .run();
  return errore ? { ok: false, errore } : { ok: true };
}

/** Motivo dato da Google (per esempio "insufficientFilePermissions"), per capire subito cosa sistemare. */
export async function dettaglioGoogle(r: Response): Promise<string> {
  try {
    const j = (await r.json()) as { error?: { message?: string; errors?: { reason?: string }[] } };
    const motivo = j.error?.errors?.[0]?.reason;
    const testo = j.error?.message?.replace(/\s+/g, ' ').slice(0, 140);
    const parti = [motivo, testo].filter(Boolean);
    return parti.length ? ` [Google: ${parti.join(' - ')}]` : '';
  } catch {
    return '';
  }
}
