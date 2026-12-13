// Minuti e spesa di GitHub Actions nel mese, per la scheda Consumi (change consumi-github-actions).
// I numeri arrivano dal riepilogo di fatturazione della REST API di GitHub con un fine-grained token che ha il solo
// permesso utente "Plan: Read", e restano in cache 15 minuti come quelli di Cloudflare.
import type { ConsumiGithub } from '../shared/tipi';

const API = 'https://api.github.com';
const CACHE_SECONDI = 15 * 60;

interface RispostaRiepilogo {
  usageItems?: { product?: string; unitType?: string; grossQuantity?: number; netAmount?: number }[];
}

/** Minuti di Actions e spesa del mese dal riepilogo di GitHub (esportata per i test). */
export function datiGithubDa(r: RispostaRiepilogo): { minuti: number; spesa: number } {
  const actions = (r.usageItems ?? []).filter((x) => x.product?.toLowerCase() === 'actions');
  const minuti = actions
    .filter((x) => x.unitType?.toLowerCase() === 'minutes')
    .reduce((t, x) => t + (x.grossQuantity ?? 0), 0);
  const spesa = actions.reduce((t, x) => t + (x.netAmount ?? 0), 0);
  return { minuti: Math.round(minuti), spesa: Math.round(spesa * 100) / 100 };
}

async function chiediAGithub(utente: string, token: string, adesso: Date): Promise<ConsumiGithub> {
  const url = new URL(`${API}/users/${encodeURIComponent(utente)}/settings/billing/usage/summary`);
  url.searchParams.set('year', String(adesso.getUTCFullYear()));
  url.searchParams.set('month', String(adesso.getUTCMonth() + 1));
  let r: Response;
  try {
    r = await fetch(url, {
      headers: {
        authorization: `Bearer ${token}`,
        accept: 'application/vnd.github+json',
        'x-github-api-version': '2022-11-28',
        'user-agent': 'sito-tre-quinti-trekking',
      },
    });
  } catch {
    return { configurato: true, errore: 'GitHub non raggiungibile, riprova tra poco.' };
  }
  if (r.status === 401 || r.status === 403)
    return { configurato: true, errore: 'Token non valido, scaduto o senza il permesso Plan.' };
  if (r.status === 404) return { configurato: true, errore: 'Account non trovato: controlla GH_BILLING_UTENTE.' };
  if (!r.ok) return { configurato: true, errore: `GitHub ha risposto con un errore (HTTP ${r.status}).` };
  let corpo: RispostaRiepilogo;
  try {
    corpo = await r.json<RispostaRiepilogo>();
  } catch {
    return { configurato: true, errore: 'Risposta di GitHub non leggibile.' };
  }
  return { configurato: true, aggiornato: adesso.toISOString(), ...datiGithubDa(corpo) };
}

/** Indirizzo interno con cui la risposta viene salvata nella Cache API. */
export const chiaveCacheGithub = (origine: string): string => new URL('/__interno/consumi-github', origine).toString();

/** Minuti e spesa di GitHub Actions del mese, dalla cache se letti negli ultimi 15 minuti. */
export async function leggiConsumiGithub(env: Env, origine: string): Promise<ConsumiGithub> {
  const utente = env.GH_BILLING_UTENTE?.trim();
  const token = env.GH_BILLING_TOKEN?.trim();
  if (!utente || !token) return { configurato: false };
  const chiave = chiaveCacheGithub(origine);
  const cache = typeof caches === 'undefined' ? null : caches.default;
  const salvata = await cache?.match(chiave).catch(() => undefined);
  if (salvata) return salvata.json<ConsumiGithub>();
  const consumi = await chiediAGithub(utente, token, new Date());
  if ('minuti' in consumi)
    await cache
      ?.put(
        chiave,
        new Response(JSON.stringify(consumi), {
          headers: { 'content-type': 'application/json', 'cache-control': `max-age=${CACHE_SECONDI}` },
        }),
      )
      .catch(() => undefined);
  return consumi;
}
