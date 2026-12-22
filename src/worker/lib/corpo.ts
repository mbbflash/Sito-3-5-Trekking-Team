// Corpo delle richieste letto fino a un limite (change limiti-moduli-pubblici, spec piattaforma-sicurezza "Dimensione
// delle richieste"). Si contano i byte letti e non solo content-length, che chi scrive può non mandare.

const KB = 1024;
/** JSON dei moduli pubblici e dell'area soci. */
export const MAX_JSON = 64 * KB;
/** JSON di chi è già passato dal controllo del direttivo o del quiz: pagine intere e domande. */
export const MAX_JSON_GESTIONE = 2 * KB * KB;
/** Modulo con una ricevuta (al massimo 5 MB) e i suoi campi. */
export const MAX_MODULO = 6 * KB * KB;

/** La rotta non la gestisce: `app.onError` risponde 413. */
export class CorpoTroppoGrande extends Error {
  constructor() {
    super('corpo della richiesta troppo grande');
  }
}

export async function leggiCorpo(req: Request, massimo: number): Promise<Uint8Array<ArrayBuffer>> {
  if (Number(req.headers.get('content-length') ?? 0) > massimo) throw new CorpoTroppoGrande();
  if (!req.body) return new Uint8Array();
  const lettore = (req.body as ReadableStream<Uint8Array>).getReader();
  const pezzi: Uint8Array[] = [];
  let totale = 0;
  for (;;) {
    const { done, value } = await lettore.read();
    if (done) break;
    totale += value.byteLength;
    if (totale > massimo) {
      await lettore.cancel().catch(() => undefined);
      throw new CorpoTroppoGrande();
    }
    pezzi.push(value);
  }
  const dati = new Uint8Array(totale);
  let da = 0;
  for (const p of pezzi) {
    dati.set(p, da);
    da += p.byteLength;
  }
  return dati;
}

/** Corpo JSON; lancia SyntaxError se non lo è. */
export async function leggiJson(req: Request, massimo = MAX_JSON): Promise<unknown> {
  return JSON.parse(new TextDecoder().decode(await leggiCorpo(req, massimo)));
}

/** Modulo con file (multipart/form-data) o senza. */
export async function leggiModulo(req: Request, massimo = MAX_MODULO): Promise<FormData> {
  const dati = await leggiCorpo(req, massimo);
  return new Response(dati, { headers: { 'content-type': req.headers.get('content-type') ?? '' } }).formData();
}
