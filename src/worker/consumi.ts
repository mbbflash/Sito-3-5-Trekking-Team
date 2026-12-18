// Consumi dell'account Cloudflare rispetto ai limiti gratuiti (change controllo-consumi).
// I numeri arrivano dalla GraphQL Analytics API con un token in sola lettura (Account Analytics Read)
// e restano in cache 15 minuti. Limiti e classi di operazioni verificati sulla documentazione il 9/12/2026.
import type { Consumi, VoceConsumo } from '../shared/tipi';

const API = 'https://api.cloudflare.com/client/v4/graphql';
const CACHE_SECONDI = 15 * 60;
const GB = 1e9;

/** Soglia oltre la quale il Worker smette di salvare file su R2. */
export const SOGLIA_FRENO = 0.9;

// Operazioni R2 di classe A e B (pagina dei prezzi R2); le altre, come DeleteObject, sono gratuite.
const CLASSE_A = new Set([
  'ListBuckets',
  'PutBucket',
  'ListObjects',
  'PutObject',
  'CopyObject',
  'CreateMultipartUpload',
  'CompleteMultipartUpload',
  'UploadPart',
  'UploadPartCopy',
  'ListParts',
  'ListMultipartUploads',
  'LifecycleStorageTierTransition',
  'PutBucketEncryption',
  'PutBucketCors',
  'PutBucketLifecycleConfiguration',
]);
const CLASSE_B = new Set([
  'HeadBucket',
  'HeadObject',
  'GetObject',
  'UsageSummary',
  'GetBucketEncryption',
  'GetBucketLocation',
  'GetBucketCors',
  'GetBucketLifecycleConfiguration',
]);

const QUERY = `query Consumi($account: string!, $giorno: Time!, $oggi: Date!, $ieri: Date!, $mese: Time!, $daIeri: Time!) {
  viewer {
    accounts(filter: { accountTag: $account }) {
      workers: workersInvocationsAdaptive(limit: 10000, filter: { datetime_geq: $giorno }) { sum { requests } }
      d1: d1AnalyticsAdaptiveGroups(limit: 10000, filter: { date_geq: $oggi }) { sum { rowsRead rowsWritten } }
      d1Spazio: d1StorageAdaptiveGroups(limit: 10000, filter: { date_geq: $ieri }) {
        max { databaseSizeBytes }
        dimensions { databaseId }
      }
      r2Spazio: r2StorageAdaptiveGroups(limit: 10000, filter: { datetime_geq: $daIeri }) {
        max { payloadSize metadataSize }
        dimensions { bucketName }
      }
      r2Operazioni: r2OperationsAdaptiveGroups(limit: 10000, filter: { datetime_geq: $mese }) {
        sum { requests }
        dimensions { actionType }
      }
      kv: kvOperationsAdaptiveGroups(limit: 10000, filter: { date_geq: $oggi }) {
        sum { requests }
        dimensions { actionType }
      }
      kvSpazio: kvStorageAdaptiveGroups(limit: 10000, filter: { date_geq: $ieri }) {
        max { byteCount }
        dimensions { namespaceId }
      }
    }
  }
}`;

interface RispostaGraphQL {
  data?: {
    viewer?: {
      accounts?: {
        workers?: { sum?: { requests?: number } }[];
        d1?: { sum?: { rowsRead?: number; rowsWritten?: number } }[];
        d1Spazio?: { max?: { databaseSizeBytes?: number } }[];
        r2Spazio?: { max?: { payloadSize?: number; metadataSize?: number } }[];
        r2Operazioni?: { sum?: { requests?: number }; dimensions?: { actionType?: string } }[];
        kv?: { sum?: { requests?: number }; dimensions?: { actionType?: string } }[];
        kvSpazio?: { max?: { byteCount?: number } }[];
      }[];
    };
  } | null;
  errors?: { message?: string }[] | null;
}

const somma = <T>(righe: T[] | undefined, f: (r: T) => number | undefined): number =>
  (righe ?? []).reduce((t, r) => t + (f(r) ?? 0), 0);

function voce(
  chiave: VoceConsumo['chiave'],
  nome: string,
  uso: number,
  limite: number,
  periodo: VoceConsumo['periodo'],
  unita: VoceConsumo['unita'] = 'numero',
): VoceConsumo {
  return { chiave, nome, uso, limite, unita, periodo, percentuale: Math.round((uso / limite) * 1000) / 10 };
}

/** Trasforma la risposta GraphQL nelle voci della scheda (esportata per i test). */
export function vociDa(r: RispostaGraphQL): VoceConsumo[] | null {
  const a = r.data?.viewer?.accounts?.[0];
  if (!a) return null;
  const op = a.r2Operazioni ?? [];
  const classe = (insieme: Set<string>) =>
    somma(
      op.filter((x) => insieme.has(x.dimensions?.actionType ?? '')),
      (x) => x.sum?.requests,
    );
  // operazioni KV del giorno per tipo (read, write, delete, list), change connettore-mcp-direttivo
  const kv = (tipo: string) =>
    somma(
      (a.kv ?? []).filter((x) => x.dimensions?.actionType === tipo),
      (x) => x.sum?.requests,
    );
  return [
    voce(
      'workers',
      'Richieste al sito (Workers)',
      somma(a.workers, (x) => x.sum?.requests),
      100_000,
      'oggi',
    ),
    voce(
      'd1_lette',
      'Righe lette dal database (D1)',
      somma(a.d1, (x) => x.sum?.rowsRead),
      5_000_000,
      'oggi',
    ),
    voce(
      'd1_scritte',
      'Righe scritte nel database (D1)',
      somma(a.d1, (x) => x.sum?.rowsWritten),
      100_000,
      'oggi',
    ),
    voce(
      'd1_spazio',
      'Spazio del database (D1)',
      somma(a.d1Spazio, (x) => x.max?.databaseSizeBytes),
      5 * GB,
      'totale',
      'byte',
    ),
    voce(
      'r2_spazio',
      'Spazio foto e ricevute (R2)',
      somma(a.r2Spazio, (x) => (x.max?.payloadSize ?? 0) + (x.max?.metadataSize ?? 0)),
      10 * GB,
      'totale',
      'byte',
    ),
    voce('r2_classe_a', 'Caricamenti ed elenchi R2 (classe A)', classe(CLASSE_A), 1_000_000, 'mese'),
    voce('r2_classe_b', 'Letture R2 (classe B)', classe(CLASSE_B), 10_000_000, 'mese'),
    voce('kv_lette', 'Letture KV (collegamenti degli assistenti)', kv('read'), 100_000, 'oggi'),
    voce('kv_scritte', 'Scritture KV', kv('write'), 1_000, 'oggi'),
    voce('kv_cancellate', 'Cancellazioni KV', kv('delete'), 1_000, 'oggi'),
    voce('kv_elenchi', 'Elenchi KV', kv('list'), 1_000, 'oggi'),
    voce(
      'kv_spazio',
      'Spazio KV',
      somma(a.kvSpazio, (x) => x.max?.byteCount),
      GB,
      'totale',
      'byte',
    ),
  ];
}

const data = (d: Date) => d.toISOString().slice(0, 10);

async function chiediACloudflare(account: string, token: string, adesso: Date): Promise<Consumi> {
  const giorno = new Date(Date.UTC(adesso.getUTCFullYear(), adesso.getUTCMonth(), adesso.getUTCDate()));
  const ieri = new Date(giorno.getTime() - 86_400_000);
  const mese = new Date(Date.UTC(adesso.getUTCFullYear(), adesso.getUTCMonth(), 1));
  let r: Response;
  try {
    r = await fetch(API, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        query: QUERY,
        variables: {
          account,
          giorno: giorno.toISOString(),
          oggi: data(giorno),
          ieri: data(ieri),
          mese: mese.toISOString(),
          daIeri: ieri.toISOString(),
        },
      }),
    });
  } catch {
    return { configurato: true, errore: 'Cloudflare non raggiungibile, riprova tra poco.' };
  }
  if (r.status === 401 || r.status === 403)
    return { configurato: true, errore: 'Token non valido o senza il permesso Account Analytics Read.' };
  let corpo: RispostaGraphQL;
  try {
    corpo = await r.json<RispostaGraphQL>();
  } catch {
    return { configurato: true, errore: `Risposta di Cloudflare non leggibile (HTTP ${r.status}).` };
  }
  if (corpo.errors?.length)
    return { configurato: true, errore: `Cloudflare: ${corpo.errors[0]?.message ?? 'errore sconosciuto'}` };
  const voci = vociDa(corpo);
  if (!voci) return { configurato: true, errore: 'Account non trovato: controlla CF_ACCOUNT_ID.' };
  return { configurato: true, aggiornato: adesso.toISOString(), voci };
}

/** Indirizzo interno con cui la risposta viene salvata nella Cache API. */
export const chiaveCache = (origine: string): string => new URL('/__interno/consumi', origine).toString();

/** Consumi dell'account, dalla cache se letti negli ultimi 15 minuti. */
export async function leggiConsumi(env: Env, origine: string): Promise<Consumi> {
  const account = env.CF_ACCOUNT_ID?.trim();
  const token = env.CF_ANALYTICS_TOKEN?.trim();
  if (!account || !token) return { configurato: false };
  const chiave = chiaveCache(origine);
  const cache = typeof caches === 'undefined' ? null : caches.default;
  const salvata = await cache?.match(chiave).catch(() => undefined);
  if (salvata) return salvata.json<Consumi>();
  const consumi = await chiediACloudflare(account, token, new Date());
  if ('voci' in consumi)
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

/**
 * true se le scritture KV di oggi superano il 90% del limite gratuito: il connettore per assistenti AI non accetta
 * nuove registrazioni di app (change connettore-mcp-direttivo). Senza consumi disponibili si procede.
 */
export async function frenoKV(env: Env, origine: string): Promise<boolean> {
  const c = await leggiConsumi(env, origine).catch(() => null);
  if (!c || !('voci' in c)) return false;
  return c.voci.some((v) => v.chiave === 'kv_scritte' && v.uso >= v.limite * SOGLIA_FRENO);
}

/** true se spazio R2 o operazioni di classe A del mese superano il 90%: il Worker non salva nuovi file. */
export async function frenoR2(env: Env, origine: string): Promise<boolean> {
  const c = await leggiConsumi(env, origine).catch(() => null);
  if (!c || !('voci' in c)) return false; // consumi non disponibili: si procede
  return c.voci.some(
    (v) => (v.chiave === 'r2_spazio' || v.chiave === 'r2_classe_a') && v.uso >= v.limite * SOGLIA_FRENO,
  );
}
