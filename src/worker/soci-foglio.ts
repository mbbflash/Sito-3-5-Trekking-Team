// Sincronizzazione tra il foglio Google dei soci e il database (change sincronizzazione-soci).
// Comanda il foglio su nome, cognome, email, telefono, tessera, quota, scadenza e numero di tessera; il sito comanda su accesso e ruoli.
// Le modifiche nate sul sito arrivano al foglio solo dopo l'approvazione del direttivo (tabella modifiche_foglio).
// Nei log e nel riepilogo finiscono solo conteggi e numeri di riga, mai dati dei soci.

import { configDaEnv, tokenGoogle } from './foglio';
import { azzeraCacheBeta } from './lib/beta';
import { b64, casuale } from './lib/password';
import { emailPerPersona, mappaEmail } from './persone';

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
}

const traApici = (scheda: string) => "'" + scheda.replace(/'/g, "''") + "'";

async function apri(cfg: ConfigSoci, f: typeof fetch): Promise<Foglio> {
  const token = await tokenGoogle(cfg, f);
  const base = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(cfg.foglioId)}`;
  return { token, base, nome: traApici(cfg.scheda) };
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
}

/** Scrive nel foglio le modifiche già approvate. Aggiorna `valori` in memoria per la lettura che segue. */
async function scriviApprovate(env: Env, fo: Foglio, valori: string[][], f: typeof fetch): Promise<number> {
  const { results } = await env.DB.prepare(
    `SELECT m.id, m.utente_id, m.campo, m.valore, u.email, u.nome, u.cognome, u.telefono, u.tessera, u.quota_anno
     FROM modifiche_foglio m JOIN utenti u ON u.id = m.utente_id WHERE m.stato = 'approvata' ORDER BY m.id`,
  ).all<Modifica>();
  if (!results.length) return 0;
  const intest = valori[0] ?? [];
  const col = colonne(intest);
  const h = { authorization: 'Bearer ' + fo.token, 'content-type': 'application/json' };
  const formule = await colonneFormula(fo, f);
  const colTessera = intest.findIndex((x) => normalizza(x).startsWith('tessera n'));
  // la riga di una persona si cerca con tutte le sue email (change persone-email-ruoli)
  const emailDi = emailPerPersona(await mappaEmail(env.DB));
  let scritti = 0;
  for (const m of results) {
    let errore: string | null = null;
    const sue = emailDi.get(m.utente_id) ?? new Set([m.email.toLowerCase()]);
    try {
      const giaNelFoglio =
        col.email !== undefined && valori.some((r, k) => k > 0 && sue.has(pulito(r[col.email ?? 0]).toLowerCase()));
      if (m.campo === 'nuovo' && col.email !== undefined && formule.has(col.email)) {
        // Il Libro Soci prende i dati dalle risposte del modulo: la riga la crea il direttivo con il numero di
        // tessera. La modifica resta aperta e si chiude da sola quando il socio compare nel foglio.
        if (!giaNelFoglio)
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
          const r = await f(
            `${fo.base}/values/${encodeURIComponent(fo.nome + '!A1')}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
            { method: 'POST', headers: h, body: JSON.stringify({ majorDimension: 'ROWS', values: [riga] }) },
          );
          if (!r.ok) throw new Error('scrittura nel foglio non riuscita');
          valori.push(riga.map((x) => x.replace(/^'/, '')));
        }
      } else if (m.campo === 'telefono') {
        const c = col.email;
        const ct = col.telefono;
        if (c === undefined || ct === undefined) throw new Error('colonna del telefono non trovata');
        const i = valori.findLastIndex((r, k) => k > 0 && sue.has(pulito(r[c]).toLowerCase()));
        if (i < 1) throw new Error('socio non trovato nel foglio');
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
export async function sincronizzaSoci(env: Env, f: typeof fetch = fetch): Promise<Riepilogo | null> {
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
    rie.scritti = await scriviApprovate(env, fo, valori, f);
    const { soci, scartate } = leggiRighe(valori);
    rie.letti = soci.length;
    rie.scartate = scartate;
    // protezione: un foglio vuoto o letto male non deve disattivare tutti
    if (!soci.length) throw new Error('nessun socio valido nel foglio: niente modificato');

    const { results: utenti } = await env.DB.prepare(
      'SELECT id, email, nome, cognome, telefono, tessera, quota_anno, scadenza, numero_tessera, attivo, ruolo, socio FROM utenti',
    ).all<UtenteDb>();
    // una persona si riconosce da qualunque sua email, principale o secondaria (change persone-email-ruoli)
    const perId = new Map(utenti.map((u) => [u.id, u]));
    const idPerEmail = await mappaEmail(env.DB);
    // righe che portano alla stessa persona con email diverse: vale quella con la quota più recente
    const perPersona = new Map<number, SocioFoglio>();
    const nuovi: SocioFoglio[] = [];
    for (const s of soci) {
      const id = idPerEmail.get(s.email);
      if (id === undefined || !perId.has(id)) {
        nuovi.push(s);
        continue;
      }
      const prima = perPersona.get(id);
      if (!prima || (s.quota ?? 0) > (prima.quota ?? 0)) perPersona.set(id, s);
    }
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
        attivo: 1,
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
        u.attivo !== 1 ||
        u.socio !== 1;
      if (cambia) {
        istr.push(
          env.DB.prepare(
            'UPDATE utenti SET nome = ?, cognome = ?, telefono = ?, tessera = ?, quota_anno = ?, scadenza = ?, numero_tessera = ?, attivo = 1, socio = 1 WHERE id = ?',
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
        rie.aggiornati++;
      }
    }
    // persone con nessuna email nel foglio: disattivate, tranne il direttivo e chi aspetta di essere scritto nel foglio
    const { results: attesa } = await env.DB.prepare(
      "SELECT DISTINCT utente_id FROM modifiche_foglio WHERE campo = 'nuovo' AND stato IN ('in_attesa', 'approvata')",
    ).all<{ utente_id: number }>();
    const inAttesa = new Set(attesa.map((a) => a.utente_id));
    for (const u of utenti) {
      if (u.ruolo !== 'socio' || u.attivo !== 1 || perPersona.has(u.id) || inAttesa.has(u.id)) continue;
      istr.push(env.DB.prepare('UPDATE utenti SET attivo = 0 WHERE id = ?').bind(u.id));
      rie.disattivati++;
    }
    if (istr.length) await env.DB.batch(istr);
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
  console.log('Sincronizzazione soci', JSON.stringify({ ...rie, scartate: rie.scartate.length }));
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
    lista.length
      ? env.DB.prepare(
          `DELETE FROM volontari WHERE origine = 'foglio' AND utente_id NOT IN (${lista.map(() => '?').join(',')})`,
        ).bind(...lista)
      : env.DB.prepare("DELETE FROM volontari WHERE origine = 'foglio'"),
    ...lista.map((id) =>
      env.DB.prepare(
        "INSERT INTO volontari (utente_id, origine) VALUES (?, 'foglio') ON CONFLICT(utente_id) DO UPDATE SET origine = 'foglio'",
      ).bind(id),
    ),
  ]);
  rie.volontari = lista.length;
}

/** Riga nuova da scrivere nel foglio per un socio creato sul sito (approvazione già data). */
export async function accodaNuovoSocio(env: Env, email: string): Promise<void> {
  if (!configSoci(env)) return;
  await env.DB.prepare(
    "INSERT INTO modifiche_foglio (utente_id, campo, stato, deciso) SELECT id, 'nuovo', 'approvata', datetime('now') FROM utenti WHERE email = ?",
  )
    .bind(email)
    .run();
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
