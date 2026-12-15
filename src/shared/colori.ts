// Palette unica (change palette-bordeaux-bosco, spec colori): gli stessi valori di src/app/colori.css, per chi non
// può leggere le variabili CSS (email, pagine del Worker, disegni su canvas, segnalibro AICS, avatar del quiz).
// Il test tests/unit/colori.test.ts controlla che i due file coincidano: si cambiano sempre insieme.

/** Tema chiaro: chiave = nome della variabile CSS senza "--", in camelCase. */
export const COLORI = {
  marchio: '#730b2d',
  primario: '#730b2d',
  primario2: '#8f1a3f',
  tenue: '#f8edf1',
  tenueForte: '#f1dce4',
  profondo: '#3d0618',
  suMarchio: '#f3dde4',
  bianco: '#ffffff',
  bosco: '#2f6b45',
  boscoTenue: '#e6f0e9',
  sfondo: '#ffffff',
  superficie: '#ffffff',
  pietra: '#f3efed',
  riflesso: '#f8f6f5',
  bordo: '#e3dcdc',
  segnaposto: '#a99ca1',
  grigio: '#6b5f63',
  testo: '#33292c',
  inchiostro: '#2b1d22',
  suInchiostro: '#cdbfc4',
  ok: '#2f6b45',
  okBg: '#e6f0e9',
  attenzione: '#8a5a00',
  attenzioneBg: '#fbf0d9',
  errore: '#b42318',
  erroreBg: '#fdeceb',
  pericolo: '#b42318',
  pericoloHover: '#8f1c13',
  info: '#1f5f7a',
  infoBg: '#e4f0f5',
  evidenzia: '#fbe7a6',
  sole: '#f2b632',
  rosaFesta: '#f6a9c0',
  verdeFesta: '#8fc4a0',
  lillaFesta: '#b79ad6',
  cremaFesta: '#f6ecd9',
  rossoSegnavia: '#d8323c',
  illBordeaux: '#730b2d',
  illBosco: '#2f6b45',
  illLago: '#1f5f7a',
  illOcra: '#c98a1b',
  illRuggine: '#b5472a',
  illGenziana: '#6e5a8a',
  illPietra: '#4a4245',
  illNeve: '#e9e4e2',
  illAbete: '#1f4d31',
  illTerra: '#5a4632',
  cielo: '#9fd0ee',
  cieloChiaro: '#e8f4fb',
  tramonto: '#f9d9a8',
  tramontoPesca: '#f3b9a0',
  tramontoRosa: '#b4476a',
  googleTesto: '#1f1f1f',
  googleBordo: '#747775',
  googleHover: '#f8f9fa',
} as const;

/** Tema scuro: solo i ruoli che cambiano. */
export const COLORI_SCURO = {
  marchio: '#7d1535',
  primario: '#e889a6',
  primario2: '#f0a3ba',
  tenue: '#3b2229',
  tenueForte: '#4a2a33',
  profondo: '#000000',
  bosco: '#8fc4a0',
  boscoTenue: '#1c2e22',
  sfondo: '#1b1416',
  superficie: '#271d20',
  pietra: '#2c2225',
  riflesso: '#3a2d31',
  bordo: '#463539',
  segnaposto: '#7d6d72',
  grigio: '#bfb0b5',
  testo: '#f1e7ea',
  inchiostro: '#120d0f',
  ok: '#8fc4a0',
  okBg: '#1c2e22',
  attenzione: '#e8b86a',
  attenzioneBg: '#3a2c14',
  errore: '#ff8a80',
  erroreBg: '#3d1c1a',
  info: '#8cc3e0',
  infoBg: '#16303c',
} as const;

export type NomeColore = keyof typeof COLORI;

/** Colore con trasparenza, per canvas e stili in linea: alfa da 0 a 1. */
export function conAlfa(hex: string, alfa: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alfa})`;
}

/** Mescola due colori della palette (t = 0 dà il primo, 1 il secondo), per sfumature su canvas. */
export function mescola(a: string, b: string, t: number): string {
  const x = parseInt(a.slice(1), 16);
  const y = parseInt(b.slice(1), 16);
  const c = (s: number) => Math.round(((x >> s) & 255) * (1 - t) + ((y >> s) & 255) * t);
  return `#${((1 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)).toString(16).slice(1)}`;
}
