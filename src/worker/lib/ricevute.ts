// Controllo e salvataggio delle ricevute di pagamento (change rinnovo-con-ricevuta, spec piattaforma-sicurezza
// "Contenuto delle ricevute controllato"): adesione e rinnovo passano da qui.
import { MAX_RICEVUTA, TIPI_RICEVUTA } from '../../shared/ricevute';

const inizia = (b: Uint8Array, firma: number[], da = 0) => firma.every((x, i) => b[da + i] === x);

/** true se i primi byte corrispondono al tipo dichiarato (PDF, JPEG, PNG, WebP). */
export function contenutoCoerente(tipo: string, b: Uint8Array): boolean {
  switch (tipo) {
    case 'application/pdf':
      return inizia(b, [0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
    case 'image/jpeg':
      return inizia(b, [0xff, 0xd8, 0xff]);
    case 'image/png':
      return inizia(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case 'image/webp':
      return inizia(b, [0x52, 0x49, 0x46, 0x46]) && inizia(b, [0x57, 0x45, 0x42, 0x50], 8); // RIFF....WEBP
    default:
      return false;
  }
}

/** Contenuto della ricevuta se tipo, dimensione e primi byte sono validi, altrimenti null. */
export async function leggiRicevuta(file: File): Promise<ArrayBuffer | null> {
  if (!TIPI_RICEVUTA[file.type] || file.size === 0 || file.size > MAX_RICEVUTA) return null;
  const dati = await file.arrayBuffer();
  return contenutoCoerente(file.type, new Uint8Array(dati, 0, Math.min(16, dati.byteLength))) ? dati : null;
}

/** Salva la ricevuta nel bucket privato sotto `prefisso` e ne restituisce la chiave. */
export async function salvaRicevuta(
  bucket: R2Bucket,
  prefisso: string,
  tipo: string,
  dati: ArrayBuffer,
): Promise<string> {
  const chiave = `${prefisso}${crypto.randomUUID()}.${TIPI_RICEVUTA[tipo] ?? 'bin'}`;
  await bucket.put(chiave, dati, { httpMetadata: { contentType: tipo } });
  return chiave;
}

/** Risposta con il file della ricevuta, solo per chi ha già passato il controllo del ruolo. */
export async function rispostaRicevuta(bucket: R2Bucket, chiave: string): Promise<Response | null> {
  const o = await bucket.get(chiave);
  if (!o) return null;
  return new Response(o.body, {
    headers: {
      'content-type': o.httpMetadata?.contentType ?? 'application/octet-stream',
      'cache-control': 'private, no-store',
      'content-disposition': 'inline',
    },
  });
}
