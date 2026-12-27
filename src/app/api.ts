// Chiamate alle API del Worker, stesso comportamento di api() del sito storico.
import { sessioneFinita } from './pwa/dati-soci';
import { pulisciDispositivo } from './pwa/dispositivo';

export const SERVE_RETE = 'Serve la connessione a internet per questa operazione.';

export class ErroreApi extends Error {
  constructor(
    messaggio: string,
    readonly stato: number,
    readonly offline = false,
    /** nome del campo da correggere, quando il server lo dice */
    readonly campo?: string,
  ) {
    super(messaggio);
  }
}

export { messaggioDi } from './messaggio-errore';

type Ascoltatore = (salvato: string | null) => void;
const ascoltatoriOffline = new Set<Ascoltatore>();
/** Avvisa quando una risposta arriva dalla copia salvata dal service worker. */
export const suDatiSalvati = (f: Ascoltatore): (() => void) => {
  ascoltatoriOffline.add(f);
  return () => ascoltatoriOffline.delete(f);
};

/** Avvisa che i dati mostrati vengono da una copia salvata (data del salvataggio, se nota). */
export const segnalaDatiSalvati = (salvato: string | null): void => ascoltatoriOffline.forEach((f) => f(salvato));

export async function api<T>(
  url: string,
  opz: {
    method?: string;
    body?: unknown;
    cache?: RequestCache;
    /** la risposta è un file: T è Blob */ file?: true;
  } = {},
): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, {
      method: opz.method ?? 'GET',
      headers: opz.body !== undefined ? { 'content-type': 'application/json' } : {},
      body: opz.body !== undefined ? JSON.stringify(opz.body) : null,
      credentials: 'same-origin',
      ...(opz.cache ? { cache: opz.cache } : {}),
    });
  } catch {
    throw new ErroreApi(SERVE_RETE, 0, true);
  }
  if (r.headers.get('x-da-cache') === 'si') segnalaDatiSalvati(r.headers.get('x-tq-salvato'));
  // sessione non più valida, se lo conferma anche /api/me: via i dati della persona dal dispositivo (spec pwa)
  if (r.status === 401 && (await sessioneFinita())) await pulisciDispositivo({ bozze: false });
  if (opz.file && r.ok) return (await r.blob()) as T;
  let d: unknown = {};
  try {
    d = await r.json();
  } catch {
    // risposta senza JSON
  }
  if (!r.ok) {
    const corpo = (d ?? {}) as { errore?: string; offline?: boolean; campo?: string };
    throw new ErroreApi(corpo.errore || 'Errore di rete', r.status, !!corpo.offline, corpo.campo);
  }
  return d as T;
}
