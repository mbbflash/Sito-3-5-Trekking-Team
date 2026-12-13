// Lettura e scrittura dei fogli del direttivo per statistiche e assistente (change strumenti-direttivo, gruppo 4).
// Foglio "Tre Quinti Wrapped" (FOGLIO_STATISTICHE_ID, in modifica) e schede tecniche (FOGLIO_SCHEDE_ID, in sola
// lettura), con l'account di servizio già usato per il Libro Soci. Letture in cache 15 minuti, come consumi.ts.

import { numeroLibero, type FoglioStatistiche, type Presenza } from '../shared/statistiche';
import { tokenGoogle } from './foglio';
import { dataFoglio } from './soci-foglio';

const CACHE_SECONDI = 15 * 60;
const API = 'https://sheets.googleapis.com/v4/spreadsheets';
export const PREFISSO_SCHEDA = 'DatiEscursioni';

export interface SchedeTecniche {
  configurato: boolean;
  messaggio?: string;
  titolo?: string;
  righe: Record<string, string>[];
}

const config = (env: Env, id: string | undefined) =>
  env.GOOGLE_SA_EMAIL && env.GOOGLE_SA_KEY && id?.trim()
    ? { email: env.GOOGLE_SA_EMAIL, chiave: env.GOOGLE_SA_KEY, id: id.trim() }
    : null;

/** Risposta dalla Cache API se letta da meno di 15 minuti, altrimenti `leggi()` salvata in cache. */
async function inCache<T>(chiave: string, forza: boolean, leggi: () => Promise<T>, salva: (v: T) => boolean) {
  const cache = typeof caches === 'undefined' ? null : caches.default;
  const url = new URL(`/__interno/${chiave}`, 'https://cache.interno').toString();
  if (!forza) {
    const salvata = await cache?.match(url).catch(() => undefined);
    if (salvata) return salvata.json<T>();
  }
  const v = await leggi();
  if (salva(v))
    await cache
      ?.put(
        url,
        new Response(JSON.stringify(v), {
          headers: { 'content-type': 'application/json', 'cache-control': `max-age=${CACHE_SECONDI}` },
        }),
      )
      .catch(() => undefined);
  return v;
}

export const svuotaCacheStatistiche = async (): Promise<void> => {
  const cache = typeof caches === 'undefined' ? null : caches.default;
  await cache?.delete(new URL('/__interno/statistiche', 'https://cache.interno').toString()).catch(() => undefined);
};

const tra = (s: string) => `'${s.replace(/'/g, "''")}'`;

/** Righe del foglio Wrapped: una scheda DatiEscursioniAAAA per anno, colonne A-G. */
export function leggiPresenze(schede: { anno: number; valori: unknown[][] }[]): Presenza[] {
  const righe: Presenza[] = [];
  for (const s of schede)
    for (const v of s.valori.slice(1)) {
      const socio = String(v[0] ?? '').trim();
      if (!socio) continue;
      const data = String(v[2] ?? '').trim();
      righe.push({
        anno: s.anno,
        socio,
        data: dataFoglio(typeof v[2] === 'number' ? String(Math.floor(v[2])) : data) ?? '',
        nome: String(v[3] ?? '').trim(),
        ore: numeroLibero(v[4]),
        km: numeroLibero(v[5]),
        disl: numeroLibero(v[6]),
      });
    }
  return righe;
}

/** Foglio Wrapped, dalla cache se letto negli ultimi 15 minuti. */
export async function leggiStatistiche(env: Env, forza = false, f: typeof fetch = fetch): Promise<FoglioStatistiche> {
  const cfg = config(env, env.FOGLIO_STATISTICHE_ID);
  if (!cfg)
    return {
      configurato: false,
      messaggio:
        'Imposta il secret FOGLIO_STATISTICHE_ID con l’ID del foglio "Tre Quinti Wrapped" e condividi il foglio in modifica con l’account di servizio.',
      righe: [],
      anni: [],
    };
  return inCache(
    'statistiche',
    forza,
    async (): Promise<FoglioStatistiche> => {
      try {
        const token = await tokenGoogle(cfg, f);
        const h = { authorization: `Bearer ${token}` };
        const meta = await f(`${API}/${cfg.id}?fields=sheets.properties.title`, { headers: h });
        if (!meta.ok) throw new Error(`foglio non raggiungibile (${meta.status})`);
        const titoli = (await meta.json<{ sheets?: { properties: { title: string } }[] }>()).sheets ?? [];
        const re = new RegExp(`^${PREFISSO_SCHEDA}(\\d{4})$`);
        const schede = titoli
          .map((s) => re.exec(s.properties.title))
          .filter((m): m is RegExpExecArray => !!m)
          .map((m) => ({ titolo: m[0], anno: Number(m[1]) }))
          .sort((a, b) => a.anno - b.anno);
        if (!schede.length) return { configurato: true, righe: [], anni: [] };
        const q = new URLSearchParams({
          valueRenderOption: 'UNFORMATTED_VALUE',
          dateTimeRenderOption: 'FORMATTED_STRING',
        });
        for (const s of schede) q.append('ranges', `${tra(s.titolo)}!A1:G`);
        const r = await f(`${API}/${cfg.id}/values:batchGet?${q}`, { headers: h });
        if (!r.ok) throw new Error(`lettura non riuscita (${r.status})`);
        const vr = (await r.json<{ valueRanges?: { values?: unknown[][] }[] }>()).valueRanges ?? [];
        return {
          configurato: true,
          righe: leggiPresenze(schede.map((s, i) => ({ anno: s.anno, valori: vr[i]?.values ?? [] }))),
          anni: schede.map((s) => s.anno),
        };
      } catch (e) {
        return {
          configurato: true,
          messaggio: `Foglio statistiche non leggibile: ${e instanceof Error ? e.message : 'errore'}.`,
          righe: [],
          anni: [],
        };
      }
    },
    (v) => !v.messaggio,
  );
}

/** Schede tecniche (prima scheda del foglio, intestazione nella prima riga), dalla cache se lette da poco. */
export async function leggiSchedeTecniche(env: Env, forza = false, f: typeof fetch = fetch): Promise<SchedeTecniche> {
  const cfg = config(env, env.FOGLIO_SCHEDE_ID);
  if (!cfg)
    return {
      configurato: false,
      messaggio:
        'Imposta il secret FOGLIO_SCHEDE_ID con l’ID del foglio "Schede Tecniche Escursioni" e condividilo in sola lettura con l’account di servizio.',
      righe: [],
    };
  return inCache(
    'schede-tecniche',
    forza,
    async (): Promise<SchedeTecniche> => {
      try {
        const token = await tokenGoogle(cfg, f);
        const h = { authorization: `Bearer ${token}` };
        const r = await f(`${API}/${cfg.id}?fields=properties.title`, { headers: h });
        if (!r.ok) throw new Error(`foglio non raggiungibile (${r.status})`);
        const titolo = (await r.json<{ properties?: { title?: string } }>()).properties?.title ?? '';
        const v = await f(`${API}/${cfg.id}/values/A1:K`, { headers: h });
        if (!v.ok) throw new Error(`lettura non riuscita (${v.status})`);
        const valori = (await v.json<{ values?: string[][] }>()).values ?? [];
        const intestazione = (valori[0] ?? []).map((x) => String(x).trim());
        const righe = valori
          .slice(1)
          .filter((x) => x.some((c) => String(c).trim()))
          .map((x) => Object.fromEntries(intestazione.map((k, i) => [k, String(x[i] ?? '')])));
        return { configurato: true, titolo, righe };
      } catch (e) {
        return {
          configurato: true,
          messaggio: `Schede tecniche non leggibili: ${e instanceof Error ? e.message : 'errore'}.`,
          righe: [],
        };
      }
    },
    (v) => !v.messaggio,
  );
}

export interface RigaNuova {
  socio: string;
  ore: number;
  km: number;
  disl: number;
}

/**
 * Scrive le presenze di un'uscita in fondo alla scheda dell'anno, nello stesso formato delle righe a mano:
 * Socio | =UPPER(A) | Data | NomeEscursione | Ore | Km | Dislivello. Se la scheda non c'è non la crea.
 */
export async function aggiungiPresenze(
  env: Env,
  uscita: { data: string; nome: string },
  righe: RigaNuova[],
  f: typeof fetch = fetch,
): Promise<{ ok: true; scritte: number } | { ok: false; errore: string }> {
  const cfg = config(env, env.FOGLIO_STATISTICHE_ID);
  if (!cfg) return { ok: false, errore: 'Foglio statistiche non configurato.' };
  const scheda = `${PREFISSO_SCHEDA}${uscita.data.slice(0, 4)}`;
  const token = await tokenGoogle(cfg, f);
  const h = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
  const meta = await f(`${API}/${cfg.id}?fields=sheets.properties.title`, { headers: h });
  if (!meta.ok) return { ok: false, errore: 'Foglio statistiche non raggiungibile.' };
  const titoli = ((await meta.json<{ sheets?: { properties: { title: string } }[] }>()).sheets ?? []).map(
    (s) => s.properties.title,
  );
  if (!titoli.includes(scheda)) return { ok: false, errore: `Nel foglio manca la scheda ${scheda}: creala e riprova.` };
  const col = await f(`${API}/${cfg.id}/values/${encodeURIComponent(`${tra(scheda)}!A1:A`)}`, { headers: h });
  if (!col.ok) return { ok: false, errore: 'Lettura del foglio non riuscita.' };
  const inizio = Math.max(2, ((await col.json<{ values?: unknown[][] }>()).values ?? []).length + 1);
  const data = `${uscita.data.slice(8, 10)}/${uscita.data.slice(5, 7)}/${uscita.data.slice(0, 4)}`;
  const valori = righe.map((r, i) => [r.socio, `=UPPER(A${inizio + i})`, data, uscita.nome, r.ore, r.km, r.disl]);
  const intervallo = `${tra(scheda)}!A${inizio}:G${inizio + righe.length - 1}`;
  const w = await f(`${API}/${cfg.id}/values/${encodeURIComponent(intervallo)}?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    headers: h,
    body: JSON.stringify({ range: intervallo, values: valori }),
  });
  if (!w.ok)
    return { ok: false, errore: 'Scrittura nel foglio non riuscita: controlla che sia condiviso in modifica.' };
  await svuotaCacheStatistiche();
  return { ok: true, scritte: righe.length };
}
