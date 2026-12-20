import type { PuntoTraccia } from '../shared/traccia';
import { htmlFidato } from './fidato';

// Lettura di un file GPX nel browser del direttivo (change traccia-gpx): punti della traccia (trkpt), oppure del
// percorso pianificato (rtept). I calcoli sono in src/shared/traccia.ts.

export function leggiGpx(testo: string): PuntoTraccia[] {
  // un documento letto con DOMParser non esegue script: il GPX passa come testo da leggere
  const doc = new DOMParser().parseFromString(htmlFidato(testo) as string, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length || doc.documentElement.localName !== 'gpx')
    throw new Error('Il file non è un GPX valido.');
  const leggi = (tag: string) =>
    Array.from(doc.getElementsByTagNameNS('*', tag))
      .map((n) => {
        const ele = n.getElementsByTagNameNS('*', 'ele')[0]?.textContent;
        return {
          lat: Number(n.getAttribute('lat')),
          lon: Number(n.getAttribute('lon')),
          ele: ele != null && ele.trim() !== '' && Number.isFinite(Number(ele)) ? Number(ele) : null,
        };
      })
      .filter(
        (p) => Number.isFinite(p.lat) && Number.isFinite(p.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180,
      );
  const traccia = leggi('trkpt');
  const punti = traccia.length >= 2 ? traccia : leggi('rtept');
  if (punti.length < 2) throw new Error('Nel file non c’è una traccia: servono almeno due punti.');
  return punti;
}
