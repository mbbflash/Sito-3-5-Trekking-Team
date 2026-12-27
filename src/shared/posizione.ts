// "Dove sono?" sul percorso (change uscita-senza-rete, spec pagine-uscite "Dove sono sul percorso"): dalla posizione
// del GPS e dai punti del file GPX a km fatti, km e salita che mancano e disegno della traccia. Tutto nel browser, la
// posizione non lascia il telefono. Funzioni pure, senza DOM, provate nei test.

import { distanzaKm, SOGLIA_M, type PuntoTraccia } from './traccia';

export interface Coordinate {
  lat: number;
  lon: number;
}

/** Km dall'inizio di ogni punto della traccia. */
export function kmCumulati(punti: PuntoTraccia[]): number[] {
  const out: number[] = [];
  let km = 0;
  punti.forEach((p, i) => {
    if (i > 0) km += distanzaKm(punti[i - 1] as PuntoTraccia, p);
    out.push(km);
  });
  return out;
}

const M_LAT = 110_574;
const M_LON = 111_320;

export interface SullaTraccia {
  /** km dall'inizio del punto della traccia più vicino */
  km: number;
  /** metri tra la posizione e la traccia */
  distanza: number;
  /** quota del punto più vicino, se il file ha le quote */
  quota: number | null;
}

/** Quanto può essere più lontano un altro passaggio della traccia per valere lo stesso (il GPS sbaglia di qualche metro). */
const STESSO_POSTO_M = 40;
/** Due punti della traccia più vicini di così lungo il percorso sono lo stesso passaggio. */
const STESSO_PASSAGGIO_KM = 0.3;

/**
 * Passaggi della traccia vicino alla posizione, in ordine di km: di solito uno, due dove andata e ritorno coincidono o alla
 * partenza di un anello (change senza-rete-affidabile). Si cerca su ogni tratto tra due punti, non solo sui punti, così con
 * un GPX a punti radi il km non salta. Il calcolo è in metri su un piano locale attorno alla posizione: per le distanze di
 * un'escursione l'errore è trascurabile.
 */
export function passaggi(punti: PuntoTraccia[], km: number[], pos: Coordinate): SullaTraccia[] {
  if (punti.length < 2 || km.length !== punti.length) return [];
  const kx = M_LON * Math.cos((pos.lat * Math.PI) / 180);
  const xy = (p: Coordinate): [number, number] => [(p.lon - pos.lon) * kx, (p.lat - pos.lat) * M_LAT];
  const tratti = punti.slice(1).map((b, i): SullaTraccia => {
    const a = punti[i] as PuntoTraccia;
    const [ax, ay] = xy(a);
    const [bx, by] = xy(b);
    const dx = bx - ax;
    const dy = by - ay;
    const l2 = dx * dx + dy * dy;
    // la posizione è l'origine del piano: t è la proiezione di (0,0) sul tratto, tenuta dentro il tratto
    const t = l2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0;
    const ka = km[i] as number;
    const kb = km[i + 1] as number;
    return {
      km: ka + t * (kb - ka),
      distanza: Math.hypot(ax + t * dx, ay + t * dy),
      quota: a.ele !== null && b.ele !== null ? a.ele + t * (b.ele - a.ele) : (a.ele ?? b.ele),
    };
  });
  const minima = tratti.reduce((m, x) => Math.min(m, x.distanza), Infinity);
  const fuori: SullaTraccia[] = [];
  let ultimoKm = -Infinity;
  for (const x of tratti) {
    if (x.distanza > minima + STESSO_POSTO_M) continue;
    const prima = fuori.at(-1);
    if (!prima || x.km - ultimoKm > STESSO_PASSAGGIO_KM) fuori.push(x);
    else if (x.distanza < prima.distanza) fuori[fuori.length - 1] = x;
    ultimoKm = x.km;
  }
  return fuori;
}

/**
 * Il passaggio in cui si è: dove la traccia passa due volte, quello più coerente con l'ultimo km letto. Si cammina in avanti,
 * quindi tornare indietro sulla traccia pesa di più. Senza un km precedente è il primo.
 */
export function scegliPassaggio(lista: SullaTraccia[], ultimoKm: number | null): SullaTraccia | null {
  if (ultimoKm === null) return lista[0] ?? null;
  const costo = (x: SullaTraccia) => (x.km >= ultimoKm ? x.km - ultimoKm : (ultimoKm - x.km) * 3);
  return lista.toSorted((a, b) => costo(a) - costo(b))[0] ?? null;
}

export interface Mancano {
  km: number;
  /** metri di salita e discesa da qui alla fine, null senza profilo */
  salita: number | null;
  discesa: number | null;
}

/** Quanto manca dal km indicato alla fine, con la stessa soglia anti-rumore dei numeri del blocco. */
export function mancano(profilo: [number, number][], kmFine: number, kmQui: number): Mancano {
  const km = Math.max(0, kmFine - kmQui);
  if (profilo.length < 2) return { km, salita: null, discesa: null };
  const dopo = profilo.filter(([k]) => k > kmQui);
  const prima = [...profilo].reverse().find(([k]) => k <= kmQui);
  // quota del punto in cui si è, interpolata tra i due punti del profilo attorno
  const q0 =
    prima && dopo[0]
      ? prima[1] + ((kmQui - prima[0]) / (dopo[0][0] - prima[0] || 1)) * (dopo[0][1] - prima[1])
      : (prima?.[1] ?? dopo[0]?.[1] ?? 0);
  let salita = 0;
  let discesa = 0;
  let rif = q0;
  for (const [, q] of dopo) {
    if (q - rif >= SOGLIA_M) {
      salita += q - rif;
      rif = q;
    } else if (rif - q >= SOGLIA_M) {
      discesa += rif - q;
      rif = q;
    }
  }
  return { km, salita: Math.round(salita), discesa: Math.round(discesa) };
}

export interface Riquadro {
  larghezza: number;
  altezza: number;
  margine: number;
}

/**
 * Proiezione dei punti nel riquadro del disegno, nord in alto, stessa scala in orizzontale e in verticale (i gradi di
 * longitudine si accorciano con la latitudine). Restituisce anche i metri per unità del disegno, per la scala.
 */
export function proiezione(
  punti: Coordinate[],
  r: Riquadro,
): { xy: (p: Coordinate) => [number, number]; metriPerUnita: number } {
  const lat = punti.map((p) => p.lat);
  const lon = punti.map((p) => p.lon);
  const latMin = Math.min(...lat);
  const latMax = Math.max(...lat);
  const lonMin = Math.min(...lon);
  const lonMax = Math.max(...lon);
  const kx = M_LON * Math.cos((((latMin + latMax) / 2) * Math.PI) / 180);
  const larghezzaM = Math.max(1, (lonMax - lonMin) * kx);
  const altezzaM = Math.max(1, (latMax - latMin) * M_LAT);
  const utileX = r.larghezza - 2 * r.margine;
  const utileY = r.altezza - 2 * r.margine;
  const s = Math.min(utileX / larghezzaM, utileY / altezzaM);
  // traccia centrata nel riquadro
  const ox = r.margine + (utileX - larghezzaM * s) / 2;
  const oy = r.margine + (utileY - altezzaM * s) / 2;
  return {
    xy: (p) => [ox + (p.lon - lonMin) * kx * s, oy + (latMax - p.lat) * M_LAT * s],
    metriPerUnita: 1 / s,
  };
}

/** Barra della scala con una lunghezza "tonda" (100 m, 200 m, 500 m, 1 km...) non più lunga di `max` unità. */
export function scala(metriPerUnita: number, max: number): { unita: number; testo: string } {
  const tetto = metriPerUnita * max;
  const pot = 10 ** Math.floor(Math.log10(tetto));
  const metri = [5, 2, 1].map((x) => x * pot).find((x) => x <= tetto) ?? pot;
  return {
    unita: metri / metriPerUnita,
    testo: metri >= 1000 ? `${(metri / 1000).toLocaleString('it-IT')} km` : `${metri} m`,
  };
}

/** Al massimo `n` punti per il disegno, con primo e ultimo. */
export function diradare<T>(punti: T[], n: number): T[] {
  if (punti.length <= n) return punti;
  const passo = (punti.length - 1) / (n - 1);
  return Array.from({ length: n }, (_, i) => punti[Math.round(i * passo)] as T);
}

/** Coordinate per un messaggio: 5 decimali (circa un metro). */
export const coordinateTesto = (p: Coordinate) => `${p.lat.toFixed(5)}, ${p.lon.toFixed(5)}`;

/** Testo dell'SMS di "Manda la mia posizione". */
export function testoPosizione(p: Coordinate, precisione?: number | null): string {
  const c = `${p.lat.toFixed(5)},${p.lon.toFixed(5)}`;
  const circa = precisione ? ` (precisione circa ${Math.round(precisione)} m)` : '';
  return `Sono qui: ${coordinateTesto(p)}${circa}. https://maps.google.com/?q=${c}`;
}

/** Link sms: con il testo, nella forma che aprono sia Android sia iPhone; senza numero, senza destinatario. */
export const linkSms = (numero: string | null, testo: string) =>
  `sms:${numero ?? ''}?&body=${encodeURIComponent(testo)}`;
