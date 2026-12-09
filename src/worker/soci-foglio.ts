// Sincronizzazione tra il foglio Google dei soci e il database (change sincronizzazione-soci).
// Comanda il foglio su nome, cognome, email, telefono, tessera e quota; il sito comanda su accesso e ruoli.
// Le modifiche nate sul sito arrivano al foglio solo dopo l'approvazione del direttivo (tabella modifiche_foglio).
// Nei log e nel riepilogo finiscono solo conteggi e numeri di riga, mai dati dei soci.

import { tokenGoogle } from './foglio';
import { b64, casuale } from './lib/password';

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

type Campo = 'nome' | 'cognome' | 'email' | 'telefono' | 'tessera' | 'quota';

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
  email: ['email', 'e-mail', 'mail', 'indirizzo email', 'indirizzo e-mail'],
  telefono: ['telefono', 'cellulare', 'cell', 'numero di telefono', 'recapito telefonico'],
  tessera: ['tessera', 'tipo tessera', 'tipo di tessera', 'quale tipo di tessera'],
  quota: ['quota', 'anno', 'anno quota', 'ultimo anno pagato', 'quota pagata'],
};
const OBBLIGATORI: Campo[] = ['nome', 'cognome', 'email'];

/** Indice di colonna per ogni campo riconosciuto nell'intestazione. */
export function colonne(intestazione: string[]): Partial<Record<Campo, number>> {
  const h = intestazione.map(normalizza);
  const out: Partial<Record<Campo, number>> = {};
  for (const campo of Object.keys(ALIAS) as Campo[]) {
    const i = h.findIndex((x) => ALIAS[campo].some((a) => x === a || (a.length > 8 && x.startsWith(a))));
    if (i >= 0) out[campo] = i;
  }
  return out;
}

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
}

/** Righe valide del foglio e righe scartate con il motivo. Le righe vuote si ignorano. */
export function leggiRighe(valori: string[][]): { soci: SocioFoglio[]; scartate: Riepilogo['scartate'] } {
  const col = colonne(valori[0] ?? []);
  const soci: SocioFoglio[] = [];
  const scartate: Riepilogo['scartate'] = [];
  const viste = new Set<string>();
  for (let i = 1; i < valori.length; i++) {
    const r = valori[i] ?? [];
    if (r.every((x) => !pulito(x))) continue;
    const prendi = (c: Campo) => (col[c] === undefined ? undefined : pulito(r[col[c]]));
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
    if (viste.has(email)) {
      scartate.push({ riga, motivo: 'email già presente in una riga precedente' });
      continue;
    }
    viste.add(email);
    const s: SocioFoglio = { riga, email, nome: nome.slice(0, 80), cognome: cognome.slice(0, 80) };
    const tel = prendi('telefono');
    if (tel !== undefined) s.telefono = tel ? tel.slice(0, 30) : null;
    const tes = prendi('tessera');
    if (tes !== undefined) s.tessera = /sosten/i.test(tes) ? 'sostenitore' : 'partecipante';
    const quota = prendi('quota');
    if (quota !== undefined) {
      const anno = /(20\d\d)/.exec(quota);
      s.quota = anno?.[1] ? Number(anno[1]) : null;
    }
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

interface Modifica {
  id: number;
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
    `SELECT m.id, m.campo, m.valore, u.email, u.nome, u.cognome, u.telefono, u.tessera, u.quota_anno
     FROM modifiche_foglio m JOIN utenti u ON u.id = m.utente_id WHERE m.stato = 'approvata' ORDER BY m.id`,
  ).all<Modifica>();
  if (!results.length) return 0;
  const intest = valori[0] ?? [];
  const col = colonne(intest);
  const h = { authorization: 'Bearer ' + fo.token, 'content-type': 'application/json' };
  let scritti = 0;
  for (const m of results) {
    let errore: string | null = null;
    try {
      if (m.campo === 'nuovo') {
        const riga = new Array<string>(Math.max(intest.length, 1)).fill('');
        const metti = (c: Campo, v: string) => {
          if (col[c] !== undefined) riga[col[c]] = v;
        };
        metti('nome', comeTesto(m.nome));
        metti('cognome', comeTesto(m.cognome));
        metti('email', comeTesto(m.email));
        metti('telefono', comeTesto(m.telefono));
        metti('tessera', m.tessera === 'sostenitore' ? 'Sostenitore' : 'Partecipante');
        metti('quota', m.quota_anno ? String(m.quota_anno) : '');
        const r = await f(
          `${fo.base}/values/${encodeURIComponent(fo.nome + '!A1')}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
          { method: 'POST', headers: h, body: JSON.stringify({ majorDimension: 'ROWS', values: [riga] }) },
        );
        if (!r.ok) throw new Error('scrittura nel foglio non riuscita');
        valori.push(riga.map((x) => x.replace(/^'/, '')));
      } else if (m.campo === 'telefono') {
        const c = col.email;
        const ct = col.telefono;
        if (c === undefined || ct === undefined) throw new Error('colonna del telefono non trovata');
        const i = valori.findIndex((r, k) => k > 0 && pulito(r[c]).toLowerCase() === m.email.toLowerCase());
        if (i < 1) throw new Error('socio non trovato nel foglio');
        const cella = `${fo.nome}!${lettera(ct)}${i + 1}`;
        const r = await f(`${fo.base}/values/${encodeURIComponent(cella)}?valueInputOption=USER_ENTERED`, {
          method: 'PUT',
          headers: h,
          body: JSON.stringify({ values: [[comeTesto(m.valore)]] }),
        });
        if (!r.ok) throw new Error('scrittura nel foglio non riuscita');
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
  attivo: number;
  ruolo: string;
}

/** Una sincronizzazione completa: scrive le modifiche approvate, legge il foglio, allinea il database. */
export async function sincronizzaSoci(env: Env, f: typeof fetch = fetch): Promise<Riepilogo | null> {
  const cfg = configSoci(env);
  if (!cfg) return null;
  const rie: Riepilogo = { letti: 0, creati: 0, aggiornati: 0, disattivati: 0, scritti: 0, volontari: 0, scartate: [] };
  try {
    const fo = await apri(cfg, f);
    const valori = await leggiValori(fo, f);
    const col = colonne(valori[0] ?? []);
    const mancano = OBBLIGATORI.filter((c) => col[c] === undefined);
    if (mancano.length) throw new Error(`nel foglio mancano le colonne: ${mancano.join(', ')}`);
    rie.scritti = await scriviApprovate(env, fo, valori, f);
    const { soci, scartate } = leggiRighe(valori);
    rie.letti = soci.length;
    rie.scartate = scartate;
    // protezione: un foglio vuoto o letto male non deve disattivare tutti
    if (!soci.length) throw new Error('nessun socio valido nel foglio: niente modificato');

    const { results: utenti } = await env.DB.prepare(
      'SELECT id, email, nome, cognome, telefono, tessera, quota_anno, attivo, ruolo FROM utenti',
    ).all<UtenteDb>();
    const perEmail = new Map(utenti.map((u) => [u.email.toLowerCase(), u]));
    const istr: D1PreparedStatement[] = [];
    for (const s of soci) {
      const u = perEmail.get(s.email);
      if (!u) {
        const segreto = b64(casuale(32));
        istr.push(
          env.DB.prepare(
            'INSERT INTO utenti (email, nome, cognome, telefono, hash, salt, tessera, quota_anno, cambio_password) VALUES (?,?,?,?,?,?,?,?,1)',
          ).bind(
            s.email,
            s.nome,
            s.cognome,
            s.telefono ?? null,
            segreto,
            b64(casuale(16)),
            s.tessera ?? 'partecipante',
            s.quota ?? null,
          ),
        );
        rie.creati++;
        continue;
      }
      const nuovo = {
        nome: s.nome,
        cognome: s.cognome,
        telefono: s.telefono === undefined ? u.telefono : s.telefono,
        tessera: s.tessera ?? u.tessera,
        quota_anno: s.quota === undefined ? u.quota_anno : s.quota,
        attivo: 1,
      };
      const cambia =
        nuovo.nome !== u.nome ||
        nuovo.cognome !== u.cognome ||
        nuovo.telefono !== u.telefono ||
        nuovo.tessera !== u.tessera ||
        nuovo.quota_anno !== u.quota_anno ||
        u.attivo !== 1;
      if (cambia) {
        istr.push(
          env.DB.prepare(
            'UPDATE utenti SET nome = ?, cognome = ?, telefono = ?, tessera = ?, quota_anno = ?, attivo = 1 WHERE id = ?',
          ).bind(nuovo.nome, nuovo.cognome, nuovo.telefono, nuovo.tessera, nuovo.quota_anno, u.id),
        );
        rie.aggiornati++;
      }
    }
    // soci non più nel foglio: disattivati, tranne il direttivo e chi aspetta di essere scritto nel foglio
    const nelFoglio = new Set(soci.map((s) => s.email));
    const { results: attesa } = await env.DB.prepare(
      "SELECT DISTINCT utente_id FROM modifiche_foglio WHERE campo = 'nuovo' AND stato IN ('in_attesa', 'approvata')",
    ).all<{ utente_id: number }>();
    const inAttesa = new Set(attesa.map((a) => a.utente_id));
    for (const u of utenti) {
      if (u.ruolo !== 'socio' || u.attivo !== 1 || nelFoglio.has(u.email.toLowerCase()) || inAttesa.has(u.id)) continue;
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
 * Scheda dei volontari: segna come volontari i soci la cui email compare nella scheda, toglie gli altri.
 * Solo lettura: il sito non scrive mai in questa scheda. Chi non è socio viene segnalato, non creato.
 */
async function allineaVolontari(env: Env, fo: Foglio, rie: Riepilogo, f: typeof fetch): Promise<void> {
  const valori = await leggiValori(fo, f).catch(() => {
    throw new Error('scheda dei volontari non raggiungibile');
  });
  const col = colonne(valori[0] ?? []);
  if (col.email === undefined) throw new Error('nella scheda dei volontari manca la colonna email');
  const { results } = await env.DB.prepare('SELECT id, email FROM utenti').all<{ id: number; email: string }>();
  const perEmail = new Map(results.map((u) => [u.email.toLowerCase(), u.id]));
  const ids = new Set<number>();
  for (let i = 1; i < valori.length; i++) {
    const r = valori[i] ?? [];
    if (r.every((x) => !pulito(x))) continue;
    const email = pulito(r[col.email]).toLowerCase();
    const id = perEmail.get(email);
    if (!emailOk(email)) rie.scartate.push({ riga: i + 1, motivo: 'volontari: email mancante o non valida' });
    else if (id === undefined) rie.scartate.push({ riga: i + 1, motivo: 'volontari: email non presente tra i soci' });
    else ids.add(id);
  }
  const lista = [...ids];
  await env.DB.batch([
    lista.length
      ? env.DB.prepare(`DELETE FROM volontari WHERE utente_id NOT IN (${lista.map(() => '?').join(',')})`).bind(
          ...lista,
        )
      : env.DB.prepare('DELETE FROM volontari'),
    ...lista.map((id) => env.DB.prepare('INSERT OR IGNORE INTO volontari (utente_id) VALUES (?)').bind(id)),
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
