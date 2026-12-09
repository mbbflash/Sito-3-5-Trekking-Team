// Chiamate alle API del Worker, stesso comportamento di api() in src/pagina.html.

export const SERVE_RETE = 'Serve la connessione a internet per questa operazione.';

export class ErroreApi extends Error {
  constructor(
    messaggio: string,
    readonly stato: number,
    readonly offline = false,
  ) {
    super(messaggio);
  }
}

type Ascoltatore = (salvato: string | null) => void;
const ascoltatoriOffline = new Set<Ascoltatore>();
/** Avvisa quando una risposta arriva dalla copia salvata dal service worker. */
export const suDatiSalvati = (f: Ascoltatore): (() => void) => {
  ascoltatoriOffline.add(f);
  return () => ascoltatoriOffline.delete(f);
};

export async function api<T>(url: string, opz: { method?: string; body?: unknown } = {}): Promise<T> {
  let r: Response;
  try {
    r = await fetch(url, {
      method: opz.method ?? 'GET',
      headers: opz.body !== undefined ? { 'content-type': 'application/json' } : {},
      body: opz.body !== undefined ? JSON.stringify(opz.body) : null,
      credentials: 'same-origin',
    });
  } catch {
    throw new ErroreApi(SERVE_RETE, 0, true);
  }
  if (r.headers.get('x-da-cache') === 'si') ascoltatoriOffline.forEach((f) => f(r.headers.get('x-tq-salvato')));
  let d: unknown = {};
  try {
    d = await r.json();
  } catch {
    // risposta senza JSON
  }
  if (!r.ok) {
    const corpo = (d ?? {}) as { errore?: string; offline?: boolean };
    throw new ErroreApi(corpo.errore || 'Errore di rete', r.status, !!corpo.offline);
  }
  return d as T;
}
