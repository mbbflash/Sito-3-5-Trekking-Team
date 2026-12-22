// Traccia GPX di un'uscita (change traccia-gpx): dai punti del file ai numeri e al profilo altimetrico che il blocco
// "Traccia GPX" salva nella pagina. Il file lo legge il browser del direttivo (src/app/gpx.ts); qui solo i calcoli,
// senza DOM, così si provano nei test.

export type PuntoTraccia = { lat: number; lon: number; ele: number | null };

export interface Riassunto {
  /** km totali, due decimali */
  km: number;
  /** metri di salita e discesa, null se il file non ha le quote */
  salita: number | null;
  discesa: number | null;
  quota_max: number | null;
  quota_min: number | null;
  /** [km, quota] per il grafico, al massimo PUNTI_PROFILO; vuoto se il file non ha le quote */
  profilo: [number, number][];
}

export const PUNTI_PROFILO = 300;
/** dislivello minimo per contare una salita: toglie il rumore del GPS e dei barometri */
export const SOGLIA_M = 3;

/** Distanza in km tra due punti (formula dell'emisenoverso). */
export function distanzaKm(a: PuntoTraccia, b: PuntoTraccia): number {
  const r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r;
  const dLon = (b.lon - a.lon) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

const tondo = (n: number, dec = 0) => Math.round(n * 10 ** dec) / 10 ** dec;

export function riassumi(punti: PuntoTraccia[]): Riassunto {
  let km = 0;
  const conQuota: [number, number][] = [];
  for (let i = 0; i < punti.length; i++) {
    const p = punti[i] as PuntoTraccia;
    if (i > 0) km += distanzaKm(punti[i - 1] as PuntoTraccia, p);
    if (p.ele !== null && Number.isFinite(p.ele)) conQuota.push([km, p.ele]);
  }
  if (conQuota.length < 2)
    return { km: tondo(km, 2), salita: null, discesa: null, quota_max: null, quota_min: null, profilo: [] };
  // salita e discesa con isteresi: si conta un tratto solo quando supera la soglia rispetto all'ultimo riferimento
  let salita = 0;
  let discesa = 0;
  let rif = (conQuota[0] as [number, number])[1];
  let max = -Infinity;
  let min = Infinity;
  for (const [, q] of conQuota) {
    max = Math.max(max, q);
    min = Math.min(min, q);
    if (q - rif >= SOGLIA_M) {
      salita += q - rif;
      rif = q;
    } else if (rif - q >= SOGLIA_M) {
      discesa += rif - q;
      rif = q;
    }
  }
  return {
    km: tondo(km, 2),
    salita: tondo(salita),
    discesa: tondo(discesa),
    quota_max: tondo(max),
    quota_min: tondo(min),
    profilo: campiona(conQuota, PUNTI_PROFILO).map(([k, q]) => [tondo(k, 2), tondo(q)]),
  };
}

/**
 * GPX da pubblicare, ricostruito dai soli punti (change iscrizioni-e-presenze-ferme): niente orari, dispositivo, autore o
 * note del file scelto. Sei decimali sono circa 10 cm.
 */
export function gpxPubblico(punti: PuntoTraccia[]): string {
  const righe = punti.map((p) => {
    const dove = `<trkpt lat="${tondo(p.lat, 6)}" lon="${tondo(p.lon, 6)}">`;
    return p.ele === null ? `${dove}</trkpt>` : `${dove}<ele>${tondo(p.ele, 1)}</ele></trkpt>`;
  });
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<gpx version="1.1" creator="3/5 Trekking Team" xmlns="http://www.topografix.com/GPX/1/1">\n' +
    `<trk><name>Traccia del percorso</name><trkseg>\n${righe.join('\n')}\n</trkseg></trk>\n</gpx>\n`
  );
}

/** Qualcosa di diverso da percorso e quote: altri elementi, commenti o istruzioni. */
const ALTRO_NEL_GPX = /<(?!\/?(?:gpx|trk|trkseg|trkpt|ele|name)[\s>/]|\?xml\s)/;
export const soloPercorso = (gpx: string): boolean => !ALTRO_NEL_GPX.test(gpx);

/** Al massimo `n` punti distribuiti sulla distanza, con primo e ultimo. */
function campiona(punti: [number, number][], n: number): [number, number][] {
  if (punti.length <= n) return punti;
  const fine = (punti[punti.length - 1] as [number, number])[0];
  const out: [number, number][] = [];
  let j = 0;
  for (let i = 0; i < n; i++) {
    const obiettivo = (fine * i) / (n - 1);
    while (j < punti.length - 1 && (punti[j] as [number, number])[0] < obiettivo) j++;
    out.push(punti[j] as [number, number]);
  }
  return out;
}

/** Profilo salvato in una pagina: solo coppie di numeri sensati, in ordine di distanza. */
export function pulisciProfilo(v: unknown): [number, number][] {
  if (!Array.isArray(v)) return [];
  const out: [number, number][] = [];
  let ultimo = -1;
  for (const x of v.slice(0, PUNTI_PROFILO)) {
    if (!Array.isArray(x) || x.length !== 2) continue;
    const [k, q] = x as unknown[];
    if (typeof k !== 'number' || typeof q !== 'number' || !Number.isFinite(k) || !Number.isFinite(q)) continue;
    if (k < ultimo || k < 0 || k > 2000 || q < -500 || q > 9000) continue;
    ultimo = k;
    out.push([tondo(k, 2), tondo(q)]);
  }
  return out;
}

/** File di una traccia caricata dal direttivo. */
export const fileTraccia = (u: unknown): u is string => typeof u === 'string' && /^\/tracce\/[a-z0-9-]+\.gpx$/.test(u);
