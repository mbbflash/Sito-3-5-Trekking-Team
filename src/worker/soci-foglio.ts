// Sincronizzazione tra il foglio Google dei soci e il database (change sincronizzazione-soci).
// Comanda il foglio su nome, cognome, email, telefono, tessera, quota, scadenza e numero di tessera; il sito comanda su accesso e ruoli.
// Le modifiche nate sul sito arrivano al foglio solo dopo l'approvazione del direttivo (tabella modifiche_foglio).
// Nei log e nel riepilogo finiscono solo conteggi e numeri di riga, mai dati dei soci.

import { chiudiAccessi } from './lib/accessi';
import { backupFoglioSoci } from './backup-foglio-soci';
import { registraErrore } from './errori';
import { configDaEnv, copiaRichiesta, dataOraFoglio, tokenGoogle } from './foglio';
import { azzeraCacheBeta } from './lib/beta';
import { b64, casuale } from './lib/password';
import { emailPerPersona, emailTolte, mappaEmail } from './persone';

export interface ConfigSoci {
  email: string;
  chiave: string;
  foglioId: string;
  scheda: string;
  /** Scheda dei volontari nello stesso foglio, facoltativa. */
  schedaVolontari?: string;
}

export interface Riepilogo {
  letti: number;
  creati: number;
  aggiornati: number;
  disattivati: number;
  scritti: number;
  volontari: number;
  scartate: { riga: number; motivo: string }[];
  errore?: string;
}

type Campo = 'nome' | 'cognome' | 'email' | 'telefono' | 'tessera' | 'quota' | 'scadenza' | 'numero';

export function configSoci(env: Env): ConfigSoci | null {
  const { GOOGLE_SA_EMAIL, GOOGLE_SA_KEY, FOGLIO_SOCI_ID, FOGLIO_SOCI_SCHEDA, FOGLIO_VOLONTARI_SCHEDA } = env;
  if (!GOOGLE_SA_EMAIL || !GOOGLE_SA_KEY || !FOGLIO_SOCI_ID || !FOGLIO_SOCI_SCHEDA) return null;
  const cfg: ConfigSoci = {
    email: GOOGLE_SA_EMAIL,
    chiave: GOOGLE_SA_KEY,
    foglioId: FOGLIO_SOCI_ID,
    scheda: FOGLIO_SOCI_SCHEDA,
  };
  if (FOGLIO_VOLONTARI_SCHEDA) cfg.schedaVolontari = FOGLIO_VOLONTARI_SCHEDA;
  return cfg;
}

/** Minuscole, senza accenti né spazi doppi: per confrontare i titoli delle colonne. */
export const normalizza = (s: string): string =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

const ALIAS: Record<Campo, string[]> = {
  nome: ['nome'],
  cognome: ['cognome'],
  email: ['email', 'e-mail', 'mail', 'indirizzo email', 'indirizzo e-mail', 'email contatto', 'e-mail contatto'],
  telefono: ['telefono', 'cellulare', 'cell', 'numero di telefono', 'recapito telefonico'],
  tessera: ['tessera', 'tipo tessera', 'tipo di tessera', 'quale tipo di tessera'],
  // nel Libro Soci l'anno della quota si ricava dalla data del tesseramento
  quota: ['quota', 'anno', 'anno quota', 'ultimo anno pagato', 'quota pagata', 'data tesseramento'],
  // change strumenti-direttivo: scadenza e numero della tessera dal Libro Soci
  scadenza: ['data scadenza', 'data di scadenza', 'scadenza', 'scadenza tessera'],
  numero: ['tessera n', 'tessera n°', 'tessera n.', 'n tessera', 'n° tessera', 'n. tessera', 'numero tessera'],
};
/** Colonna del numero di tessera ("Tessera n°", "TESSERA N."): non va confusa con il tipo di tessera. */
const eNumeroTessera = (h: string): boolean =>
  /^tessera (n|nr|num|numero)(°|\.|\s|$)/.test(h) || /^(n|n°|n\.|nr|numero) tessera$/.test(h);
const OBBLIGATORI: Campo[] = ['nome', 'cognome', 'email'];

/** Indice di colonna per ogni campo riconosciuto nell'intestazione. Prima i titoli identici a un alias, poi quelli
 * che iniziano con un alias seguito da altre parole ("E-mail contatto"); a parità vince la colonna più a sinistra. */
export function colonne(intestazione: string[]): Partial<Record<Campo, number>> {
  const h = intestazione.map(normalizza);
  const out: Partial<Record<Campo, number>> = {};
  for (const campo of Object.keys(ALIAS) as Campo[]) {
    const alias = ALIAS[campo];
    if (campo === 'numero') {
      const n = h.findIndex(eNumeroTessera);
      if (n >= 0) out.numero = n;
      continue;
    }
    // il tipo di tessera non è mai la colonna del numero
    const ammessa = (x: string) => campo !== 'tessera' || !eNumeroTessera(x);
    let i = h.findIndex((x) => alias.includes(x) && ammessa(x));
    if (i < 0) i = h.findIndex((x) => ammessa(x) && alias.some((a) => x.startsWith(a + ' ')));
    if (i >= 0) out[campo] = i;
  }
  return out;
}

/** Nomi scritti tutti in maiuscolo nel foglio ("DEL PRETE") diventano "Del Prete"; gli altri restano come sono. */
export const nomeProprio = (s: string): string =>
  s !== s.toUpperCase()
    ? s
    : s.toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (_, p: string, l: string) => p + l.toUpperCase());

const pulito = (v: unknown): string =>
  String(v ?? '')
    .replace(/^'/, '')
    .trim();
const emailOk = (e: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length < 200;

export interface SocioFoglio {
  riga: number;
  email: string;
  nome: string;
  cognome: string;
  telefono?: string | null;
  tessera?: 'partecipante' | 'sostenitore';
  quota?: number | null;
  /** AAAA-MM-GG, null se la cella è vuota o non è una data; assente se il foglio non ha la colonna. */
  scadenza?: string | null;
  numero?: string | null;
}

/** Data di una cella del foglio: "15/03/2027", "15/3/27", "2027-03-15" o numero seriale dei Fogli. */
export function dataFoglio(v: string): string | null {
  const t = v.trim();
  let g: number, m: number, a: number;
  let x = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(t);
  if (x) {
    g = Number(x[1]);
    m = Number(x[2]);
    a = Number(x[3]);
    if (a < 100) a += 2000;
  } else if ((x = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t))) {
    a = Number(x[1]);
    m = Number(x[2]);
    g = Number(x[3]);
  } else if (/^\d{5}$/.test(t)) {
    // giorni dal 30/12/1899, come nei Fogli Google
    return new Date(Date.UTC(1899, 11, 30) + Number(t) * 864e5).toISOString().slice(0, 10);
  } else return null;
  const d = new Date(Date.UTC(a, m - 1, g));
  if (d.getUTCFullYear() !== a || d.getUTCMonth() !== m - 1 || d.getUTCDate() !== g) return null;
  return d.toISOString().slice(0, 10);
}

/** Anno di quota da una data del foglio (gg/mm/aa, gg/mm/aaaa, aaaa-mm-gg, numero data) o dal primo anno a quattro
 * cifre del testo ("2026", "quota 2026"); null se non c'è (change quota-in-regola). */
export function annoQuota(v: string): number | null {
  const data = v ? dataFoglio(v) : null;
  if (data) return Number(data.slice(0, 4));
  const anno = /(20\d\d)/.exec(v);
  return anno?.[1] ? Number(anno[1]) : null;
}

/** Righe valide del foglio e righe scartate con il motivo. Le righe vuote si ignorano. */
export function leggiRighe(valori: string[][]): { soci: SocioFoglio[]; scartate: Riepilogo['scartate'] } {
  const col = colonne(valori[0] ?? []);
  const soci: SocioFoglio[] = [];
  const scartate: Riepilogo['scartate'] = [];
  const viste = new Map<string, number>(); // email -> posizione in soci
  for (let i = 1; i < valori.length; i++) {
    const r = valori[i] ?? [];
    const prendi = (c: Campo) => (col[c] === undefined ? undefined : pulito(r[col[c]]));
    // righe vuote o con le sole formule (anni, giorni alla scadenza): si ignorano
    if (!prendi('email') && !prendi('nome') && !prendi('cognome')) continue;
    const riga = i + 1;
    const email = (prendi('email') ?? '').toLowerCase();
    const nome = prendi('nome') ?? '';
    const cognome = prendi('cognome') ?? '';
    if (!emailOk(email)) {
      scartate.push({ riga, motivo: 'email mancante o non valida' });
      continue;
    }
    if (!nome || !cognome) {
      scartate.push({ riga, motivo: 'manca il nome o il cognome' });
      continue;
    }
    const prima = viste.get(email);
    const precedente = prima === undefined ? undefined : soci[prima];
    if (
      precedente &&
      normalizza(nomeProprio(nome) + ' ' + nomeProprio(cognome)) !==
        normalizza(precedente.nome + ' ' + precedente.cognome)
    ) {
      // stessa email per due persone diverse (per esempio familiari): l'account del sito è uno per email
      scartate.push({ riga, motivo: "email già usata da un'altra persona in una riga precedente" });
      continue;
    }
    const s: SocioFoglio = {
      riga,
      email,
      nome: nomeProprio(nome).slice(0, 80),
      cognome: nomeProprio(cognome).slice(0, 80),
    };
    const tel = prendi('telefono');
    if (tel !== undefined) s.telefono = tel ? tel.slice(0, 30) : null;
    const tes = prendi('tessera');
    if (tes !== undefined) s.tessera = /sosten/i.test(tes) ? 'sostenitore' : 'partecipante';
    const quota = prendi('quota');
    if (quota !== undefined) s.quota = annoQuota(quota);
    const scad = prendi('scadenza');
    if (scad !== undefined) s.scadenza = scad ? dataFoglio(scad) : null;
    const num = prendi('numero');
    if (num !== undefined) s.numero = num ? num.slice(0, 20) : null;
    if (prima !== undefined && precedente) {
      // stessa persona su più righe (rinnovo con un nuovo numero di tessera): vale la riga con la quota più recente
      if ((s.quota ?? 0) >= (precedente.quota ?? 0)) soci[prima] = s;
      continue;
    }
    viste.set(email, soci.length);
    soci.push(s);
  }
  return { soci, scartate };
}

const nomeIntero = (x: { nome: string; cognome: string }): string =>
  normalizza(`${nomeProprio(x.nome)} ${nomeProprio(x.cognome)}`);

/**
 * Tra le righe della stessa persona vale quella con la quota più recente, a parità la prima: la stessa regola per leggere
 * e per scrivere (change foglio-soci-email-tolte).
 */
const piuRecente = (righe: SocioFoglio[]): SocioFoglio | undefined =>
  righe.reduce<SocioFoglio | undefined>((a, s) => (!a || (s.quota ?? 0) > (a.quota ?? 0) ? s : a), undefined);

/** Lettera della colonna (0 = A, 26 = AA). */
export function lettera(i: number): string {
  let s = '';
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

interface Foglio {
  token: string;
  base: string;
  nome: string; // nome della scheda già tra apici, per gli intervalli A1
  scheda: string; // nome della scheda così com'è, per trovarne l'id
}

const traApici = (scheda: string) => "'" + scheda.replace(/'/g, "''") + "'";

async function apri(cfg: ConfigSoci, f: typeof fetch): Promise<Foglio> {
  const token = await tokenGoogle(cfg, f);
  const base = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cfg.foglioId)}`;
  return { token, base, nome: traApici(cfg.scheda), scheda: cfg.scheda };
}

async function leggiValori(fo: Foglio, f: typeof fetch): Promise<string[][]> {
  const r = await f(`${fo.base}/values/${encodeURIComponent(fo.nome + '!A1:ZZ')}`, {
    headers: { authorization: 'Bearer ' + fo.token },
  });
  if (!r.ok) throw new Error('foglio soci non raggiungibile');
  return (await r.json<{ values?: string[][] }>()).values ?? [];
}

const comeTesto = (s: string | null | undefined) => "'" + (s ?? '');

/** Colonne calcolate da formule (per esempio VLOOKUP sulle risposte del modulo): il sito non ci scrive mai.
 * Si guarda la prima riga di dati, che fa da modello per le altre. */
async function colonneFormula(fo: Foglio, f: typeof fetch): Promise<Set<number>> {
  const r = await f(`${fo.base}/values/${encodeURIComponent(fo.nome + '!A2:ZZ2')}?valueRenderOption=FORMULA`, {
    headers: { authorization: 'Bearer ' + fo.token },
  });
  if (!r.ok) throw new Error('foglio soci non raggiungibile');
  const riga = (await r.json<{ values?: unknown[][] }>()).values?.[0] ?? [];
  return new Set(riga.flatMap((v, i) => (typeof v === 'string' && v.startsWith('=') ? [i] : [])));
}

/**
 * Telefono nelle risposte del modulo di iscrizione, quando il Libro Soci lo prende da lì con una formula.
 * La riga si trova con il numero di tessera (colonna A delle risposte, la chiave dei VLOOKUP).
 */
async function telefonoNelleRisposte(env: Env, tessera: string, valore: string | null, f: typeof fetch): Promise<void> {
  const cfg = configDaEnv(env);
  if (!cfg) throw new Error('il telefono arriva dal foglio delle iscrizioni, che non è collegato');
  const token = await tokenGoogle(cfg, f);
  const h = { authorization: 'Bearer ' + token };
  const base = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cfg.foglioId)}`;
  const meta = await f(`${base}?fields=sheets.properties(sheetId,title)`, { headers: h });
  if (!meta.ok) throw new Error('foglio delle iscrizioni non raggiungibile');
  const schede = (await meta.json<{ sheets: { properties: { sheetId: number; title: string } }[] }>()).sheets;
  const scheda = schede.find((x) => String(x.properties.sheetId) === cfg.gid);
  if (!scheda) throw new Error('scheda delle iscrizioni non trovata');
  const nome = traApici(scheda.properties.title);
  const r = await f(`${base}/values/${encodeURIComponent(nome + '!A1:R')}`, { headers: h });
  if (!r.ok) throw new Error('foglio delle iscrizioni non raggiungibile');
  const valori = (await r.json<{ values?: string[][] }>()).values ?? [];
  const col = valori[0]?.findIndex((x) => normalizza(x).startsWith('numero di telefono')) ?? -1;
  if (col < 0) throw new Error('colonna del telefono non trovata nelle iscrizioni');
  const i = valori.findIndex((x, k) => k > 0 && pulito(x[0]) === tessera);
  if (i < 1) throw new Error(`tessera ${tessera} non trovata nelle risposte del modulo`);
  const cella = `${nome}!${lettera(col)}${i + 1}`;
  const w = await f(`${base}/values/${encodeURIComponent(cella)}?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    headers: { ...h, 'content-type': 'application/json' },
    body: JSON.stringify({ values: [[comeTesto(valore)]] }),
  });
  if (!w.ok) throw new Error('scrittura nelle risposte del modulo non riuscita');
}

/** Data di oggi a Roma come gg/mm/aaaa, il formato delle date del Libro Soci. */
const oggiFoglio = (): string =>
  new Intl.DateTimeFormat('it-IT', {
    timeZone: 'Europe/Rome',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date());

// ----- Socio nuovo nel Libro Soci a formule (change libro-soci-dal-sito, spec sincronizzazione-soci) -----

/** Scheda delle risposte del modulo di iscrizione, letta una volta per giro. */
interface Risposte {
  token: string;
  base: string;
  nome: string;
  valori: string[][];
}

interface CtxLibro {
  env: Env;
  fo: Foglio;
  valori: string[][];
  f: typeof fetch;
  primaDiScrivere: () => Promise<void>;
  risposte: () => Promise<Risposte>;
  attesaMs: number;
}

const leggiRisposte = async (ri: Omit<Risposte, 'valori'>, f: typeof fetch): Promise<string[][]> => {
  const r = await f(`${ri.base}/values/${encodeURIComponent(ri.nome + '!A1:W')}`, {
    headers: { authorization: 'Bearer ' + ri.token },
  });
  if (!r.ok) throw new Error('foglio delle iscrizioni non raggiungibile');
  return (await r.json<{ values?: string[][] }>()).values ?? [];
};

async function apriRisposte(env: Env, f: typeof fetch): Promise<Risposte> {
  const cfg = configDaEnv(env);
  if (!cfg) throw new Error('il foglio delle iscrizioni non è collegato: serve per il numero di tessera');
  const token = await tokenGoogle(cfg, f);
  const base = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cfg.foglioId)}`;
  const meta = await f(`${base}?fields=sheets.properties(sheetId,title)`, {
    headers: { authorization: 'Bearer ' + token },
  });
  if (!meta.ok) throw new Error('foglio delle iscrizioni non raggiungibile');
  const schede = (await meta.json<{ sheets: { properties: { sheetId: number; title: string } }[] }>()).sheets;
  const scheda = schede.find((x) => String(x.properties.sheetId) === cfg.gid);
  if (!scheda) throw new Error('scheda delle iscrizioni non trovata');
  const ri = { token, base, nome: traApici(scheda.properties.title) };
  const valori = await leggiRisposte(ri, f);
  // colonne F e G: data e ora dell'invio ed email, come le scrive il sito (change modulo-iscrizione-integrato)
  const h = (valori[0] ?? []).map((x) => normalizza(String(x ?? '')));
  if (!h[5]?.startsWith('informazioni cronologiche') || !h[6]?.startsWith('indirizzo email'))
    throw new Error('intestazione del foglio delle iscrizioni cambiata');
  return { ...ri, valori };
}

/** Numeri di tessera interi di una colonna ("215", anche "215.0" se il foglio lo mostra così). */
const numeriTessera = (celle: unknown[]): number[] =>
  celle.flatMap((v) => {
    const t = pulito(v);
    return /^\d+([.,]0+)?$/.test(t) ? [parseInt(t, 10)] : [];
  });

const vuota = (v: unknown) => v === undefined || v === null || v === '' || v === false;
const eFormula = (v: unknown) => typeof v === 'string' && v.startsWith('=');

/** Gruppi di colonne contigue [inizio, fine) per cui vale `ok`. */
function gruppi(n: number, ok: (c: number) => boolean): [number, number][] {
  const out: [number, number][] = [];
  for (let c = 0; c < n; c++) {
    if (!ok(c)) continue;
    const inizio = c;
    while (c + 1 < n && ok(c + 1)) c++;
    out.push([inizio, c + 1]);
  }
  return out;
}

const attendi = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/**
 * Numero di tessera nelle risposte del modulo e riga nel Libro Soci per un socio nato da una richiesta approvata.
 * Lancia un errore con un messaggio comprensibile se qualcosa non torna: la modifica resta aperta con il motivo.
 */
async function nuovoNelLibro(ctx: CtxLibro, m: Modifica): Promise<void> {
  const { fo, valori, f } = ctx;
  const intest = valori[0] ?? [];
  const col = colonne(intest);
  const cNum = col.numero;
  const cEmail = col.email;
  if (m.r_stato !== 'approvata') throw new Error('la richiesta di adesione non è più approvata');
  if (cNum === undefined || cEmail === undefined)
    throw new Error('nel Libro Soci manca la colonna del numero di tessera');
  const email = (m.r_email ?? m.email).toLowerCase();
  const ri = await ctx.risposte();

  // 1. riga della richiesta nelle risposte: stessa email e stessa data e ora dell'invio. Se il direttivo ha cambiato la
  // data a mano vale l'unica riga senza numero con la stessa email e lo stesso nome che non sia di un'altra richiesta;
  // nel dubbio non si sceglie (change foglio-soci-email-tolte)
  const quando = m.r_creato ? dataOraFoglio(m.r_creato) : '';
  const { results: altre } = await ctx.env.DB.prepare(
    'SELECT creato FROM richieste WHERE lower(email) = ? AND id IS NOT ?',
  )
    .bind(email, m.richiesta_id)
    .all<{ creato: string }>();
  const diAltre = new Set(altre.map((r) => dataOraFoglio(r.creato)));
  const nome = nomeIntero(m);
  const trova = (): number => {
    const sue = ri.valori.flatMap((r, k) => (k > 0 && pulito(r[6]).toLowerCase() === email ? [k] : []));
    const cella = (k: number, c: number) => pulito(ri.valori[k]?.[c]);
    const stessoNome = (k: number) => nomeIntero({ nome: cella(k, 8), cognome: cella(k, 9) }) === nome;
    const esatte = sue.filter((k) => cella(k, 5) === quando);
    // un'altra richiesta nello stesso secondo: si guarda anche il nome
    if (esatte.length === 1 && !diAltre.has(quando)) return esatte[0] ?? -1;
    const possibili = esatte.length
      ? esatte.filter(stessoNome)
      : copiata
        ? sue.filter((k) => !cella(k, 0) && stessoNome(k) && !diAltre.has(cella(k, 5)))
        : [];
    if (possibili.length > 1)
      throw new Error('più righe possibili nelle risposte del modulo: scrivi tu il numero di tessera e la riga');
    return possibili[0] ?? -1;
  };
  let copiata = m.r_foglio === 'ok';
  let i = trova();
  if (i < 1 && !copiata && m.richiesta_id !== null) {
    // la richiesta non era ancora stata copiata nelle risposte: si copia adesso
    await ctx.primaDiScrivere();
    const c = await copiaRichiesta(ctx.env, m.richiesta_id, f);
    if (!c.ok) throw new Error(`richiesta non copiata nelle risposte del modulo (${c.errore ?? 'errore'})`);
    copiata = true;
    ri.valori = await leggiRisposte(ri, f);
    i = trova();
  }
  if (i < 1) throw new Error('richiesta non trovata nelle risposte del modulo');

  // 2. numero di tessera: quello già scritto dal direttivo, altrimenti il più alto + 1
  let numero = pulito(ri.valori[i]?.[0]);
  if (!numero) {
    const piuAlto = Math.max(
      0,
      ...numeriTessera(valori.slice(1).map((r) => r[cNum])),
      ...numeriTessera(ri.valori.slice(1).map((r) => r[0])),
    );
    if (!piuAlto) throw new Error('nessun numero di tessera trovato nel Libro Soci: assegnalo a mano');
    numero = String(piuAlto + 1);
    await ctx.primaDiScrivere();
    const w = await f(`${ri.base}/values/${encodeURIComponent(`${ri.nome}!A${i + 1}`)}?valueInputOption=USER_ENTERED`, {
      method: 'PUT',
      headers: { authorization: 'Bearer ' + ri.token, 'content-type': 'application/json' },
      body: JSON.stringify({ values: [[numero]] }),
    });
    if (!w.ok) throw new Error('scrittura del numero di tessera nelle risposte non riuscita');
    const riga = ri.valori[i] ?? [];
    riga[0] = numero;
    ri.valori[i] = riga;
  }

  // 3. riga nel Libro Soci, se non c'è già una riga con quel numero (giro precedente interrotto dopo la scrittura)
  let dest = valori.findIndex((r, k) => k > 0 && pulito(r[cNum]) === numero);
  if (dest < 0) {
    await ctx.primaDiScrivere();
    dest = await aggiungiRigaLibro(ctx, cNum, numero, m.r_deciso);
  }

  // 4. le formule devono mostrare l'email del socio: IMPORTRANGE può metterci qualche secondo
  for (let t = 0; t < 4; t++) {
    if (t) await attendi(ctx.attesaMs);
    const r = await f(`${fo.base}/values/${encodeURIComponent(`${fo.nome}!A${dest + 1}:ZZ${dest + 1}`)}`, {
      headers: { authorization: 'Bearer ' + fo.token },
    });
    if (!r.ok) continue;
    const riga = (await r.json<{ values?: string[][] }>()).values?.[0] ?? [];
    if (pulito(riga[cEmail]).toLowerCase() === email) {
      valori[dest] = riga;
      return;
    }
  }
  throw new Error(
    `controlla la riga nel Libro Soci: la riga ${dest + 1} (tessera ${numero}) non mostra l'email del socio`,
  );
}

/**
 * Aggiunge la riga sotto l'ultimo socio numerato: formato, convalide (caselle) e formule copiati dalla riga sopra,
 * poi numero di tessera e data di tesseramento. Mai sopra una formula o una cella piena. Restituisce l'indice della riga.
 */
async function aggiungiRigaLibro(ctx: CtxLibro, cNum: number, numero: string, deciso: string | null): Promise<number> {
  const { fo, valori, f } = ctx;
  const intest = valori[0] ?? [];
  const larg = Math.max(intest.length, cNum + 1);
  const h = { authorization: 'Bearer ' + fo.token };
  const ultima = valori.findLastIndex((r, k) => k > 0 && !!pulito(r[cNum]));
  if (ultima < 1) throw new Error('nessun socio con numero di tessera nel Libro Soci');
  const dest = ultima + 1;
  const intervallo = `${fo.nome}!A${ultima + 1}:${lettera(larg - 1)}${dest + 1}`;
  const r = await f(`${fo.base}/values/${encodeURIComponent(intervallo)}?valueRenderOption=FORMULA`, { headers: h });
  if (!r.ok) throw new Error('foglio soci non raggiungibile');
  const [modello = [], destinazione = []] = (await r.json<{ values?: unknown[][] }>()).values ?? [];
  for (let c = 0; c < larg; c++)
    if (!eFormula(modello[c]) && !vuota(destinazione[c]) && !eFormula(destinazione[c]))
      throw new Error(`la riga ${dest + 1} del Libro Soci, sotto l'ultimo socio, non è vuota`);
  const cData = intest.findIndex((x) => normalizza(String(x ?? '')).startsWith('data tesseramento'));

  const meta = await f(`${fo.base}?fields=sheets.properties(sheetId,title,gridProperties.rowCount)`, { headers: h });
  if (!meta.ok) throw new Error('foglio soci non raggiungibile');
  const schede = (
    await meta.json<{
      sheets: { properties: { sheetId: number; title: string; gridProperties?: { rowCount?: number } } }[];
    }>()
  ).sheets;
  const scheda = schede.find((x) => x.properties.title === fo.scheda)?.properties;
  if (!scheda) throw new Error('scheda del foglio soci non trovata');
  const area = (riga: number, c0: number, c1: number) => ({
    sheetId: scheda.sheetId,
    startRowIndex: riga,
    endRowIndex: riga + 1,
    startColumnIndex: c0,
    endColumnIndex: c1,
  });
  const copia = (c0: number, c1: number, pasteType: string) => ({
    copyPaste: { source: area(ultima, c0, c1), destination: area(dest, c0, c1), pasteType },
  });
  const richieste: unknown[] = [];
  const righe = scheda.gridProperties?.rowCount ?? 0;
  if (dest + 1 > righe)
    richieste.push({ appendDimension: { sheetId: scheda.sheetId, dimension: 'ROWS', length: dest + 1 - righe } });
  richieste.push(copia(0, larg, 'PASTE_FORMAT'), copia(0, larg, 'PASTE_DATA_VALIDATION'));
  // formule della riga sopra solo dove mancano: Fogli sposta i riferimenti relativi come un copia e incolla a mano
  for (const [c0, c1] of gruppi(larg, (c) => eFormula(modello[c]) && !eFormula(destinazione[c])))
    richieste.push(copia(c0, c1, 'PASTE_FORMULA'));
  const b = await f(`${fo.base}:batchUpdate`, {
    method: 'POST',
    headers: { ...h, 'content-type': 'application/json' },
    body: JSON.stringify({ requests: richieste }),
  });
  if (!b.ok) throw new Error('copia delle formule nel Libro Soci non riuscita');

  const dati = [{ range: `${fo.nome}!${lettera(cNum)}${dest + 1}`, values: [[numero]] }];
  // data di tesseramento = giorno dell'approvazione a Roma; la scadenza la mette il direttivo da AICS
  if (cData >= 0 && !eFormula(modello[cData]))
    dati.push({
      range: `${fo.nome}!${lettera(cData)}${dest + 1}`,
      values: [[deciso ? (dataOraFoglio(deciso).split(' ')[0] ?? oggiFoglio()) : oggiFoglio()]],
    });
  const w = await f(`${fo.base}/values:batchUpdate`, {
    method: 'POST',
    headers: { ...h, 'content-type': 'application/json' },
    body: JSON.stringify({ valueInputOption: 'USER_ENTERED', data: dati }),
  });
  if (!w.ok) throw new Error('scrittura nel Libro Soci non riuscita');
  const riga = [...(valori[dest] ?? [])];
  riga[cNum] = numero;
  valori[dest] = riga;
  return dest;
}

interface Modifica {
  id: number;
  utente_id: number;
  campo: string;
  valore: string | null;
  email: string;
  nome: string;
  cognome: string;
  telefono: string | null;
  tessera: string;
  quota_anno: number | null;
  /** Richiesta di adesione da cui nasce un socio nuovo (change libro-soci-dal-sito), se c'è. */
  richiesta_id: number | null;
  r_creato: string | null;
  r_deciso: string | null;
  r_email: string | null;
  r_foglio: string | null;
  r_stato: string | null;
}

/** Opzioni della scrittura: attesa tra le riletture del Libro Soci (le formule con IMPORTRANGE ci mettono un po'). */
export interface OpzioniScrittura {
  attesaMs?: number;
  /**
   * Disattiva anche oltre la soglia di sicurezza (change soglia-foglio-soci): solo quando il direttivo lo chiede
   * dopo aver controllato il foglio.
   */
  forzaDisattivazioni?: boolean;
}

/**
 * Soglia di sicurezza: una sincronizzazione che disattiverebbe più di così soci attivi non disattiva nessuno
 * (change soglia-foglio-soci). Un foglio letto a metà, con righe cancellate per sbaglio o una colonna email spostata,
 * non deve buttare fuori mezza associazione.
 */
export const sogliaDisattivazioni = (attivi: number): number => Math.max(5, Math.ceil(attivi * 0.1));

/** Riga di `impostazioni` usata come blocco: due scritture insieme non devono assegnare lo stesso numero di tessera. */
const CHIAVE_BLOCCO = 'libro_soci_blocco';
const DURATA_BLOCCO = 120_000;

async function prendiBlocco(db: D1Database): Promise<string | null> {
  const ora = Date.now();
  const mio = String(ora + DURATA_BLOCCO);
  const r = await db
    .prepare(
      `INSERT INTO impostazioni (chiave, valore, aggiornato) VALUES (?, ?, datetime('now'))
       ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore, aggiornato = excluded.aggiornato
       WHERE CAST(impostazioni.valore AS INTEGER) < ?`,
    )
    .bind(CHIAVE_BLOCCO, mio, ora)
    .run();
  return r.meta.changes ? mio : null;
}

const lasciaBlocco = (db: D1Database, mio: string) =>
  db.prepare('DELETE FROM impostazioni WHERE chiave = ? AND valore = ?').bind(CHIAVE_BLOCCO, mio).run();

/** Scrive nel foglio le modifiche già approvate. Aggiorna `valori` in memoria per la lettura che segue. */
async function scriviApprovate(
  env: Env,
  fo: Foglio,
  valori: string[][],
  f: typeof fetch,
  opz: OpzioniScrittura = {},
): Promise<number> {
  // i soci nuovi in ordine di invio della richiesta: i numeri di tessera seguono quell'ordine
  const { results } = await env.DB.prepare(
    `SELECT m.id, m.utente_id, m.campo, m.valore, u.email, u.nome, u.cognome, u.telefono, u.tessera, u.quota_anno,
            r.id AS richiesta_id, r.creato AS r_creato, r.deciso AS r_deciso, r.email AS r_email, r.foglio_stato AS r_foglio, r.stato AS r_stato
     FROM modifiche_foglio m JOIN utenti u ON u.id = m.utente_id
     LEFT JOIN richieste r ON m.campo = 'nuovo' AND m.valore = 'richiesta:' || r.id
     WHERE m.stato = 'approvata'
       -- un socio nuovo disattivato dal direttivo aspetta di essere riattivato (change disattivazioni-del-direttivo)
       AND NOT (m.campo = 'nuovo' AND u.attivo = 0 AND u.disattivato_da IS 'direttivo')
     ORDER BY COALESCE(r.creato, m.creato), m.id`,
  ).all<Modifica>();
  if (!results.length) return 0;
  const preso = await prendiBlocco(env.DB);
  // un'altra scrittura è in corso: le modifiche restano approvate e le scrive lei o il giro successivo
  if (!preso) return 0;
  const blocco = { valore: preso };
  // il blocco scade dopo DURATA_BLOCCO: prima di ogni modifica si allunga, e se nel frattempo l'ha preso un'altra
  // scrittura ci si ferma invece di scrivere in due (revisione del 16 dicembre)
  const rinnova = async (): Promise<boolean> => {
    const nuovo = String(Date.now() + DURATA_BLOCCO);
    const r = await env.DB.prepare(
      "UPDATE impostazioni SET valore = ?, aggiornato = datetime('now') WHERE chiave = ? AND valore = ?",
    )
      .bind(nuovo, CHIAVE_BLOCCO, blocco.valore)
      .run();
    if (!r.meta.changes) return false;
    blocco.valore = nuovo;
    return true;
  };
  try {
    return await scriviConBlocco(env, fo, valori, f, results, opz, rinnova);
  } finally {
    await lasciaBlocco(env.DB, blocco.valore);
  }
}

async function scriviConBlocco(
  env: Env,
  fo: Foglio,
  valori: string[][],
  f: typeof fetch,
  results: Modifica[],
  opz: OpzioniScrittura,
  rinnova: () => Promise<boolean>,
): Promise<number> {
  // backup una volta per giro, appena prima della prima scrittura: senza backup non si scrive (spec backup-foglio-soci)
  let backup: Promise<unknown> | null = null;
  const primaDiScrivere = async () => {
    backup ??= backupFoglioSoci(env, f);
    await backup;
  };
  let risposte: Promise<Risposte> | null = null;
  const ctx: CtxLibro = {
    env,
    fo,
    valori,
    f,
    primaDiScrivere,
    risposte: () => (risposte ??= apriRisposte(env, f)),
    attesaMs: opz.attesaMs ?? 1500,
  };
  const intest = valori[0] ?? [];
  const col = colonne(intest);
  const h = { authorization: 'Bearer ' + fo.token, 'content-type': 'application/json' };
  const formule = await colonneFormula(fo, f);
  const colTessera = intest.findIndex((x) => normalizza(x).startsWith('tessera n'));
  // la riga di una persona si cerca con tutte le sue email (change persone-email-ruoli)
  const emailDi = emailPerPersona(await mappaEmail(env.DB));
  const tolte = await emailTolte(env.DB);
  let scritti = 0;
  for (const m of results) {
    if (!(await rinnova())) break;
    let errore: string | null = null;
    const sue = new Set(emailDi.get(m.utente_id) ?? [m.email.toLowerCase()]);
    const suoNome = nomeIntero(m);
    // anche un'email tolta dal pannello, se nel foglio la riga è ancora scritta così
    const righeSue = leggiRighe(valori).soci.filter(
      (s) => sue.has(s.email) || (tolte.get(s.email) === m.utente_id && nomeIntero(s) === suoNome),
    );
    try {
      const giaNelFoglio =
        righeSue.length > 0 ||
        (col.email !== undefined && valori.some((r, k) => k > 0 && sue.has(pulito(r[col.email ?? 0]).toLowerCase())));
      if (m.campo === 'nuovo' && col.email !== undefined && formule.has(col.email)) {
        // Il Libro Soci prende i dati dalle risposte del modulo. Per un socio nato da una richiesta di adesione il sito
        // assegna il numero di tessera e aggiunge la riga (change libro-soci-dal-sito); per uno aggiunto a mano, che
        // non ha una riga nelle risposte, la modifica resta aperta e si chiude quando il socio compare nel foglio.
        if (giaNelFoglio) {
          // già presente: niente da scrivere
        } else if (m.richiesta_id !== null) await nuovoNelLibro(ctx, m);
        else
          throw new Error(
            'da completare nel foglio: assegna il numero di tessera nelle risposte del modulo e aggiungilo al Libro Soci',
          );
      } else if (m.campo === 'nuovo') {
        if (giaNelFoglio) {
          // già presente: niente da scrivere
        } else {
          const riga = new Array<string>(Math.max(intest.length, 1)).fill('');
          const metti = (c: Campo, v: string) => {
            if (col[c] !== undefined) riga[col[c]] = v;
          };
          // stesso stile delle righe già presenti: tutto maiuscolo se il foglio è scritto così, tessera con la dicitura
          // già usata nella colonna, data del tesseramento se la colonna della quota è una data
          const esistenti = (c: Campo) => {
            const k = col[c];
            return k === undefined ? [] : valori.slice(1).map((r) => pulito(r[k]));
          };
          const nomi = esistenti('nome').filter(Boolean);
          const maiuscolo = nomi.length > 0 && nomi.filter((x) => x === x.toUpperCase()).length * 2 > nomi.length;
          const stile = (v: string | null) => comeTesto(maiuscolo ? (v ?? '').toUpperCase() : v);
          metti('nome', stile(m.nome));
          metti('cognome', stile(m.cognome));
          metti('email', stile(m.email));
          metti('telefono', comeTesto(m.telefono));
          const sostenitore = m.tessera === 'sostenitore';
          const dicitura = esistenti('tessera').find((x) => (sostenitore ? /sosten/i : /partecip/i).test(x));
          metti('tessera', dicitura ?? (sostenitore ? 'Sostenitore' : 'Partecipante'));
          const colonnaData = col.quota !== undefined && normalizza(intest[col.quota] ?? '').startsWith('data');
          metti('quota', colonnaData ? oggiFoglio() : m.quota_anno ? String(m.quota_anno) : '');
          await primaDiScrivere();
          const r = await f(
            `${fo.base}/values/${encodeURIComponent(fo.nome + '!A1')}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
            { method: 'POST', headers: h, body: JSON.stringify({ majorDimension: 'ROWS', values: [riga] }) },
          );
          if (!r.ok) throw new Error('scrittura nel foglio non riuscita');
          valori.push(riga.map((x) => x.replace(/^'/, '')));
        }
      } else if (m.campo === 'telefono') {
        const ct = col.telefono;
        if (ct === undefined) throw new Error('colonna del telefono non trovata');
        const riga = piuRecente(righeSue);
        if (!riga) throw new Error('socio non trovato nel foglio');
        if (nomeIntero(riga) !== suoNome)
          throw new Error('nel foglio la riga con questa email ha un altro nome: controllala');
        const i = riga.riga - 1;
        await primaDiScrivere();
        if (formule.has(ct)) {
          // la cella è una formula che legge le risposte del modulo: si scrive lì, mai sopra la formula
          const tessera = colTessera >= 0 ? pulito(valori[i]?.[colTessera]) : '';
          if (!tessera) throw new Error('numero di tessera mancante nel Libro Soci');
          await telefonoNelleRisposte(env, tessera, m.valore, f);
        } else {
          const cella = `${fo.nome}!${lettera(ct)}${i + 1}`;
          const r = await f(`${fo.base}/values/${encodeURIComponent(cella)}?valueInputOption=USER_ENTERED`, {
            method: 'PUT',
            headers: h,
            body: JSON.stringify({ values: [[comeTesto(m.valore)]] }),
          });
          if (!r.ok) throw new Error('scrittura nel foglio non riuscita');
        }
        const rigaFoglio = valori[i] ?? [];
        rigaFoglio[ct] = m.valore ?? '';
        valori[i] = rigaFoglio;
      }
    } catch (e) {
      errore = e instanceof Error ? e.message : 'errore sconosciuto';
    }
    await env.DB.prepare('UPDATE modifiche_foglio SET stato = ?, errore = ? WHERE id = ?')
      .bind(errore ? 'approvata' : 'scritta', errore, m.id)
      .run();
    if (!errore) scritti++;
  }
  return scritti;
}

interface UtenteDb {
  id: number;
  email: string;
  nome: string;
  cognome: string;
  telefono: string | null;
  tessera: string;
  quota_anno: number | null;
  scadenza: string | null;
  numero_tessera: string | null;
  attivo: number;
  disattivato_da: string | null;
  ruolo: string;
  socio: number;
}

/** Chiave in `impostazioni` con le colonne utili che mancano nel foglio (change strumenti-direttivo). */
export const CHIAVE_AVVISI_FOGLIO = 'foglio_soci_avvisi';
const COLONNE_CONSIGLIATE: [Campo, string][] = [
  ['scadenza', 'Data scadenza'],
  ['numero', 'Tessera n°'],
];

/** Una sincronizzazione completa: scrive le modifiche approvate, legge il foglio, allinea il database. */
export async function sincronizzaSoci(
  env: Env,
  f: typeof fetch = fetch,
  opz: OpzioniScrittura = {},
): Promise<Riepilogo | null> {
  const cfg = configSoci(env);
  if (!cfg) return null;
  const rie: Riepilogo = { letti: 0, creati: 0, aggiornati: 0, disattivati: 0, scritti: 0, volontari: 0, scartate: [] };
  try {
    const fo = await apri(cfg, f);
    // scheda "Sito" (change beta-avviso-costruzione): un suo errore non ferma la sincronizzazione dei soci
    await allineaSchedaSito(env, fo, f).catch((e: unknown) =>
      console.log('Scheda Sito non letta:', e instanceof Error ? e.message : 'errore sconosciuto'),
    );
    const valori = await leggiValori(fo, f);
    const col = colonne(valori[0] ?? []);
    const mancano = OBBLIGATORI.filter((c) => col[c] === undefined);
    if (mancano.length) throw new Error(`nel foglio mancano le colonne: ${mancano.join(', ')}`);
    // colonne che non bloccano la sincronizzazione ma servono al direttivo: l'elenco soci lo segnala
    const consigliate = COLONNE_CONSIGLIATE.filter(([c]) => col[c] === undefined).map(([, t]) => t);
    await env.DB.prepare(
      `INSERT INTO impostazioni (chiave, valore) VALUES (?, ?)
       ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore, aggiornato = datetime('now')`,
    )
      .bind(CHIAVE_AVVISI_FOGLIO, JSON.stringify({ colonneMancanti: consigliate }))
      .run();
    rie.scritti = await scriviApprovate(env, fo, valori, f, opz);
    const { soci, scartate } = leggiRighe(valori);
    rie.letti = soci.length;
    rie.scartate = scartate;
    // protezione: un foglio vuoto o letto male non deve disattivare tutti
    if (!soci.length) throw new Error('nessun socio valido nel foglio: niente modificato');

    const { results: utenti } = await env.DB.prepare(
      'SELECT id, email, nome, cognome, telefono, tessera, quota_anno, scadenza, numero_tessera, attivo, disattivato_da, ruolo, socio FROM utenti',
    ).all<UtenteDb>();
    // una persona si riconosce da qualunque sua email, principale o secondaria (change persone-email-ruoli)
    const perId = new Map(utenti.map((u) => [u.id, u]));
    const idPerEmail = await mappaEmail(env.DB);
    const tolte = await emailTolte(env.DB);
    // righe che portano alla stessa persona con email diverse: vale quella con la quota più recente
    const righe = new Map<number, SocioFoglio[]>();
    const nuovi: SocioFoglio[] = [];
    // chi nel foglio ha solo un'email tolta e un nome diverso: non si aggiorna e non si disattiva, decide il direttivo
    const daControllare = new Set<number>();
    for (const s of soci) {
      let id = idPerEmail.get(s.email);
      if (id === undefined || !perId.has(id)) {
        // email tolta dal pannello ma ancora nel foglio: mai un account nuovo (change foglio-soci-email-tolte)
        id = tolte.get(s.email);
        const u = id === undefined ? undefined : perId.get(id);
        if (id === undefined || !u) {
          nuovi.push(s);
          continue;
        }
        if (nomeIntero(s) !== nomeIntero(u)) {
          scartate.push({
            riga: s.riga,
            motivo: "email tolta dal pannello e nome diverso: se è un'altra persona aggiungila dal pannello",
          });
          daControllare.add(id);
          continue;
        }
        scartate.push({
          riga: s.riga,
          motivo: 'email tolta dal pannello: correggila anche nel foglio (gli altri dati sono stati letti)',
        });
      }
      righe.set(id, [...(righe.get(id) ?? []), s]);
    }
    const perPersona = new Map(
      [...righe].flatMap(([id, r]) => {
        const s = piuRecente(r);
        return s ? [[id, s] as const] : [];
      }),
    );
    const istr: D1PreparedStatement[] = [];
    for (const s of nuovi) {
      const segreto = b64(casuale(32));
      istr.push(
        env.DB.prepare(
          'INSERT INTO utenti (email, nome, cognome, telefono, hash, salt, tessera, quota_anno, scadenza, numero_tessera, cambio_password) VALUES (?,?,?,?,?,?,?,?,?,?,1)',
        ).bind(
          s.email,
          s.nome,
          s.cognome,
          s.telefono ?? null,
          segreto,
          b64(casuale(16)),
          s.tessera ?? 'partecipante',
          s.quota ?? null,
          s.scadenza ?? null,
          s.numero ?? null,
        ),
      );
      rie.creati++;
    }
    for (const [id, s] of perPersona) {
      const u = perId.get(id);
      if (!u) continue;
      const nuovo = {
        nome: s.nome,
        cognome: s.cognome,
        telefono: s.telefono === undefined ? u.telefono : s.telefono,
        tessera: s.tessera ?? u.tessera,
        quota_anno: s.quota === undefined ? u.quota_anno : s.quota,
        scadenza: s.scadenza === undefined ? u.scadenza : s.scadenza,
        numero_tessera: s.numero === undefined ? u.numero_tessera : s.numero,
        // chi è stato disattivato dal direttivo lo riattiva solo il direttivo (change disattivazioni-del-direttivo)
        attivo: u.attivo === 0 && u.disattivato_da === 'direttivo' ? 0 : 1,
      };
      // chi è nel Libro Soci è socio (spec sincronizzazione-soci, "Socio dal Libro Soci")
      const cambia =
        nuovo.nome !== u.nome ||
        nuovo.cognome !== u.cognome ||
        nuovo.telefono !== u.telefono ||
        nuovo.tessera !== u.tessera ||
        nuovo.quota_anno !== u.quota_anno ||
        nuovo.scadenza !== u.scadenza ||
        nuovo.numero_tessera !== u.numero_tessera ||
        nuovo.attivo !== u.attivo ||
        u.socio !== 1;
      if (cambia) {
        istr.push(
          // telefono approvato e non ancora scritto nel foglio: lì c'è il numero vecchio, vale quello del sito. Il
          // controllo sta nell'istruzione perché l'approvazione può arrivare durante la lettura (change dati-soci-coerenti)
          env.DB.prepare(
            `UPDATE utenti SET nome = ?, cognome = ?, telefono = CASE WHEN EXISTS (SELECT 1 FROM modifiche_foglio m
               WHERE m.utente_id = utenti.id AND m.campo = 'telefono' AND m.stato = 'approvata') THEN telefono ELSE ? END, tessera = ?, quota_anno = ?, scadenza = ?, numero_tessera = ?, socio = 1 WHERE id = ?`,
          ).bind(
            nuovo.nome,
            nuovo.cognome,
            nuovo.telefono,
            nuovo.tessera,
            nuovo.quota_anno,
            nuovo.scadenza,
            nuovo.numero_tessera,
            u.id,
          ),
        );
        // il controllo si ripete nell'istruzione: una disattivazione dal pannello durante la lettura del foglio resta
        if (nuovo.attivo !== u.attivo)
          istr.push(
            env.DB.prepare(
              "UPDATE utenti SET attivo = 1, disattivato = NULL, disattivato_da = NULL WHERE id = ? AND disattivato_da IS NOT 'direttivo'",
            ).bind(u.id),
          );
        rie.aggiornati++;
      }
    }
    // persone con nessuna email nel foglio: disattivate, tranne il direttivo e chi aspetta di essere scritto nel foglio
    const { results: attesa } = await env.DB.prepare(
      "SELECT DISTINCT utente_id FROM modifiche_foglio WHERE campo = 'nuovo' AND stato IN ('in_attesa', 'approvata')",
    ).all<{ utente_id: number }>();
    const inAttesa = new Set(attesa.map((a) => a.utente_id));
    const daDisattivare = utenti.filter(
      (u) =>
        u.ruolo === 'socio' &&
        u.attivo === 1 &&
        !perPersona.has(u.id) &&
        !inAttesa.has(u.id) &&
        !daControllare.has(u.id),
    );
    const attivi = utenti.filter((u) => u.ruolo === 'socio' && u.attivo === 1).length;
    const troppi = daDisattivare.length > sogliaDisattivazioni(attivi) && !opz.forzaDisattivazioni;
    if (!troppi)
      for (const u of daDisattivare) {
        istr.push(
          env.DB.prepare(
            "UPDATE utenti SET attivo = 0, disattivato = datetime('now'), disattivato_da = 'foglio' WHERE id = ? AND attivo = 1",
          ).bind(u.id),
          ...chiudiAccessi(env.DB, u.id, { inviti: true, assistenti: true }),
        );
        rie.disattivati++;
      }
    if (istr.length) await env.DB.batch(istr);
    if (troppi) {
      // creati e aggiornati restano; le disattivazioni aspettano che il direttivo controlli il foglio
      rie.errore =
        `il foglio farebbe disattivare ${daDisattivare.length} soci su ${attivi}: nessuno disattivato. ` +
        'Controlla il foglio; se è giusto, sincronizza con "Disattiva comunque".';
      await registraErrore(env, 'server', `Foglio soci: ${rie.errore}`, '/area/direttivo/foglio-soci');
    }
    if (cfg.schedaVolontari) await allineaVolontari(env, { ...fo, nome: traApici(cfg.schedaVolontari) }, rie, f);
  } catch (e) {
    rie.errore = e instanceof Error ? e.message : 'errore sconosciuto';
  }
  await env.DB.prepare(
    'INSERT INTO sincronizzazioni (letti, creati, aggiornati, disattivati, scritti, volontari, scartate, errore) VALUES (?,?,?,?,?,?,?,?)',
  )
    .bind(
      rie.letti,
      rie.creati,
      rie.aggiornati,
      rie.disattivati,
      rie.scritti,
      rie.volontari,
      JSON.stringify(rie.scartate.slice(0, 200)),
      rie.errore ?? null,
    )
    .run();
  console.log({ messaggio: 'Sincronizzazione soci', ...rie, scartate: rie.scartate.length });
  return rie;
}

/**
 * Scheda dei volontari: segna come volontari le persone con una email nella scheda, toglie gli altri segnati dal foglio.
 * Solo lettura: il sito non scrive mai in questa scheda. Chi non è socio viene segnalato, non creato.
 */
async function allineaVolontari(env: Env, fo: Foglio, rie: Riepilogo, f: typeof fetch): Promise<void> {
  const valori = await leggiValori(fo, f).catch(() => {
    throw new Error('scheda dei volontari non raggiungibile');
  });
  const col = colonne(valori[0] ?? []);
  if (col.email === undefined) throw new Error('nella scheda dei volontari manca la colonna email');
  const perEmail = await mappaEmail(env.DB);
  const ids = new Set<number>();
  for (let i = 1; i < valori.length; i++) {
    const r = valori[i] ?? [];
    const email = pulito(r[col.email]).toLowerCase();
    if (
      !email &&
      (col.nome === undefined || !pulito(r[col.nome])) &&
      (col.cognome === undefined || !pulito(r[col.cognome]))
    )
      continue;
    const id = perEmail.get(email);
    if (!emailOk(email)) rie.scartate.push({ riga: i + 1, motivo: 'volontari: email mancante o non valida' });
    else if (id === undefined) rie.scartate.push({ riga: i + 1, motivo: 'volontari: email non presente tra i soci' });
    else ids.add(id);
  }
  const lista = [...ids];
  // si tolgono solo i volontari segnati dal foglio; quelli spuntati dal sito restano (change persone-email-ruoli)
  await env.DB.batch([
    env.DB.prepare(
      "DELETE FROM volontari WHERE origine = 'foglio' AND utente_id NOT IN (SELECT value FROM json_each(?))",
    ).bind(JSON.stringify(lista)),
    ...lista.map((id) =>
      env.DB.prepare(
        "INSERT INTO volontari (utente_id, origine) VALUES (?, 'foglio') ON CONFLICT(utente_id) DO UPDATE SET origine = 'foglio'",
      ).bind(id),
    ),
  ]);
  rie.volontari = lista.length;
}

/**
 * Riga nuova da scrivere nel foglio per un socio creato sul sito (approvazione già data). Con `richiesta` (id della
 * richiesta di adesione) il sito può assegnargli il numero di tessera nel Libro Soci a formule (change
 * libro-soci-dal-sito); senza, è un socio aggiunto a mano. Va nello stesso batch che crea l'account: senza questa riga
 * la sincronizzazione lo disattiverebbe perché manca nel foglio (change dati-soci-coerenti).
 */
export function accodaNuovoSocio(env: Env, email: string, richiesta?: number): D1PreparedStatement[] {
  if (!configSoci(env)) return [];
  return [
    env.DB.prepare(
      "INSERT INTO modifiche_foglio (utente_id, campo, valore, stato, deciso) SELECT id, 'nuovo', ?, 'approvata', datetime('now') FROM utenti WHERE email = ?",
    ).bind(richiesta === undefined ? null : `richiesta:${richiesta}`, email),
  ];
}

/** Nome della scheda del foglio soci con le impostazioni del sito (change beta-avviso-costruzione). */
export const SCHEDA_SITO = 'Sito';

export interface ImpostazioniSito {
  /** true = avviso "sito in costruzione" acceso; undefined se la riga manca. */
  protezione?: boolean;
}

const SPENTA = new Set(['off', 'no', '0', 'falso', 'false', 'spenta', 'spento', 'disattiva', 'disattivata']);
const INTERRUTTORE = new Set(['avviso', 'avviso beta', 'in costruzione', 'protezione', 'protezione beta', 'password']);

/**
 * Riga "Avviso | ON/OFF" (o la vecchia "Protezione") della scheda Sito, in qualunque posizione.
 * Tutto ciò che non è chiaramente spento (OFF, NO, 0, ...) vale come acceso. La riga "Parola segreta" non si legge più.
 */
export function leggiImpostazioniSito(valori: string[][]): ImpostazioniSito {
  const out: ImpostazioniSito = {};
  for (const riga of valori) {
    const nome = normalizza(String(riga[0] ?? ''));
    if (INTERRUTTORE.has(nome)) out.protezione = !SPENTA.has(normalizza(String(riga[1] ?? '').trim()));
  }
  return out;
}

/** Copia l'interruttore della scheda Sito nella tabella impostazioni e toglie l'impronta della vecchia parola. */
async function allineaSchedaSito(env: Env, fo: Foglio, f: typeof fetch): Promise<void> {
  const r = await f(`${fo.base}/values/${encodeURIComponent(traApici(SCHEDA_SITO) + '!A1:B20')}`, {
    headers: { authorization: 'Bearer ' + fo.token },
  });
  // scheda assente o foglio non raggiungibile: restano i valori letti l'ultima volta
  if (!r.ok) throw new Error(`scheda ${SCHEDA_SITO} non raggiungibile (${r.status})`);
  const imp = leggiImpostazioniSito((await r.json<{ values?: string[][] }>()).values ?? []);
  const istr: D1PreparedStatement[] = [env.DB.prepare("DELETE FROM impostazioni WHERE chiave = 'beta_parola'")];
  if (imp.protezione !== undefined)
    istr.push(
      env.DB.prepare(
        `INSERT INTO impostazioni (chiave, valore, aggiornato) VALUES ('beta_protezione', ?, datetime('now'))
         ON CONFLICT(chiave) DO UPDATE SET valore = excluded.valore, aggiornato = excluded.aggiornato`,
      ).bind(imp.protezione ? '1' : '0'),
    );
  await env.DB.batch(istr);
  azzeraCacheBeta();
}

/** Dati per le ricevute letti dal Libro Soci (change ricevute-direttivo): mai copiati nel database finché non si emette. */
export interface DatiFiscaliSocio {
  trovato: boolean;
  codice_fiscale: string | null;
  indirizzo: string | null;
}

const ALIAS_FISCALI = {
  cf: ['codice fiscale', 'cod. fiscale', 'cod fiscale', 'c.f.', 'cf', 'c.f'],
  indirizzo: ['indirizzo', 'indirizzo di residenza', 'indirizzo residenza', 'residenza', 'via'],
  cap: ['cap', 'c.a.p.'],
  comune: ['comune', 'comune di residenza', 'comune residenza', 'citta', 'citta di residenza', 'localita'],
  provincia: ['provincia', 'prov', 'prov.', 'provincia di residenza', 'pr'],
} as const;

const stessoNumero = (a: string, b: string): boolean =>
  a === b || (/^\d+$/.test(a) && /^\d+$/.test(b) && Number(a) === Number(b));

/** Riga del Libro Soci con quel numero di tessera, dai valori già letti: codice fiscale e indirizzo completo. */
export function datiFiscaliDaRighe(valori: string[][], numeroTessera: string): DatiFiscaliSocio {
  const vuoto = { trovato: false, codice_fiscale: null, indirizzo: null };
  const h = (valori[0] ?? []).map((x) => normalizza(String(x ?? '')));
  const col = (alias: readonly string[]) => h.findIndex((x) => alias.includes(x));
  const cNumero = colonne(valori[0] ?? []).numero;
  if (cNumero === undefined) return vuoto;
  const riga = valori.slice(1).find((r) => stessoNumero(pulito(r[cNumero]), numeroTessera.trim()));
  if (!riga) return vuoto;
  const valore = (alias: readonly string[]) => {
    const i = col(alias);
    return i < 0 ? '' : pulito(riga[i]);
  };
  const cf = valore(ALIAS_FISCALI.cf).replace(/\s+/g, '').toUpperCase();
  const via = nomeProprio(valore(ALIAS_FISCALI.indirizzo));
  const cap = valore(ALIAS_FISCALI.cap);
  const comune = nomeProprio(valore(ALIAS_FISCALI.comune));
  const prov = valore(ALIAS_FISCALI.provincia).toUpperCase();
  const luogo = [cap, comune].filter(Boolean).join(' ') + (prov ? ` (${prov})` : '');
  const indirizzo = [via, luogo.trim()].filter(Boolean).join(', ');
  return { trovato: true, codice_fiscale: cf || null, indirizzo: indirizzo || null };
}

/** Legge dal Libro Soci codice fiscale e indirizzo di una tessera; null se il foglio non è collegato. */
export async function datiFiscaliSocio(
  env: Env,
  numeroTessera: string,
  f: typeof fetch,
): Promise<DatiFiscaliSocio | null> {
  const cfg = configSoci(env);
  if (!cfg) return null;
  return datiFiscaliDaRighe(await leggiValori(await apri(cfg, f), f), numeroTessera);
}
