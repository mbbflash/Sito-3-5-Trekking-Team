// Avatar da escursionista dei giocatori (change quiz-annuale, requisito "Avatar personalizzabile").
// Escursionista a figura intera: formato "v3:" con 18 parti. Si leggono anche "v2:" (15 parti) e "custom:" del quiz
// originale, con le parti mancanti di base; si scrive sempre "v3:".
// Il server normalizza ogni valore prima di salvarlo: una parte fuori elenco torna al valore di base.
import { COLORI as T } from '../colori';

export const GENERI = ['f', 'm'] as const;
export const PELLI = ['#FCE2CE', '#F3C6A5', '#E0A37A', '#C68658', '#8D5524', '#5C381F'] as const;
export const CAPELLI = ['short', 'side', 'long', 'bob', 'curly', 'afro', 'bun', 'braids', 'hijab', 'bald'] as const;
export const COLORI_CAPELLI = ['#1F1B1A', '#4A2E1B', '#7C482B', '#B5472A', '#E5B85C', '#A39A97', '#ECE7E4'] as const;
export const BARBE = ['none', 'short', 'full'] as const;
export const OCCHIALI = ['none', 'round', 'sun'] as const;
export const CAPPELLI = ['none', 'cap', 'beanie', 'bucket', 'headband', 'alpino', 'paglia', 'pompon'] as const;
export const COLORI = [
  T.illBordeaux,
  T.illBosco,
  T.illOcra,
  T.illLago,
  T.illGenziana,
  T.illPietra,
  T.sole,
  T.illNeve,
] as const;
export const MAGLIE = [T.illBordeaux, T.illBosco, T.illOcra, T.illLago, T.illGenziana, T.illPietra] as const;
export const ESPRESSIONI = ['sorriso', 'risata', 'occhiolino', 'concentrato'] as const;
export const ZAINI = ['nessuno', 'piccolo', 'grande'] as const;
export const ACCESSORI = ['nessuno', 'borraccia', 'binocolo', 'mappa', 'fiore'] as const;
export const SFONDI = ['bosco', 'vetta', 'lago', 'tramonto'] as const;
export const PANTALONI = ['lunghi', 'corti', 'zip'] as const;
export const COLORI_PANTALONI = [T.illPietra, T.illTerra, T.illBosco, T.illLago, T.grigio, T.illBordeaux] as const;
export const COLORI_SCARPONI = [T.illTerra, T.inchiostro, T.illRuggine, T.illPietra, T.illRuggine] as const;

export interface Avatar {
  genere: (typeof GENERI)[number];
  pelle: number;
  capelli: (typeof CAPELLI)[number];
  coloreCapelli: number;
  barba: (typeof BARBE)[number];
  occhiali: (typeof OCCHIALI)[number];
  cappello: (typeof CAPPELLI)[number];
  coloreCappello: number;
  maglia: number;
  espressione: (typeof ESPRESSIONI)[number];
  zaino: (typeof ZAINI)[number];
  coloreZaino: number;
  bastoncini: boolean;
  accessorio: (typeof ACCESSORI)[number];
  sfondo: (typeof SFONDI)[number];
  pantaloni: (typeof PANTALONI)[number];
  colorePantaloni: number;
  coloreScarponi: number;
}

export const AVATAR_BASE: Avatar = {
  genere: 'f',
  pelle: 0,
  capelli: 'long',
  coloreCapelli: 1,
  barba: 'none',
  occhiali: 'none',
  cappello: 'none',
  coloreCappello: 0,
  maglia: 0,
  espressione: 'sorriso',
  zaino: 'piccolo',
  coloreZaino: 1,
  bastoncini: false,
  accessorio: 'nessuno',
  sfondo: 'bosco',
  pantaloni: 'lunghi',
  colorePantaloni: 0,
  coloreScarponi: 0,
};

const indice = (v: string | undefined, lunghezza: number, base: number): number => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n < lunghezza ? n : base;
};
const scelta = <T extends string>(v: string | undefined, valori: readonly T[], base: T): T =>
  valori.includes(v as T) ? (v as T) : base;

export function codificaAvatar(a: Avatar): string {
  return [
    'v3',
    a.genere,
    a.pelle,
    a.capelli,
    a.coloreCapelli,
    a.barba,
    a.occhiali,
    a.cappello,
    a.coloreCappello,
    a.maglia,
    a.espressione,
    a.zaino,
    a.coloreZaino,
    a.bastoncini ? 1 : 0,
    a.accessorio,
    a.sfondo,
    a.pantaloni,
    a.colorePantaloni,
    a.coloreScarponi,
  ].join(':');
}

/** Legge un avatar; ogni parte rotta o mancante prende il valore di base. */
export function decodificaAvatar(valore: unknown): Avatar {
  if (typeof valore !== 'string') return { ...AVATAR_BASE };
  const p = valore.slice(0, 200).split(':');
  const b = AVATAR_BASE;
  if (p[0] === 'custom') {
    // quiz originale: genere, pelle, capelli, colore, barba, occhiali, cappello, maglia, sfondo (colore, non usato)
    return {
      ...b,
      genere: scelta(p[1], GENERI, b.genere),
      pelle: indice(p[2], PELLI.length, b.pelle),
      capelli: scelta(p[3], CAPELLI, b.capelli),
      coloreCapelli: indice(p[4], COLORI_CAPELLI.length, b.coloreCapelli),
      barba: scelta(p[5], BARBE, b.barba),
      occhiali: scelta(p[6], OCCHIALI, b.occhiali),
      cappello: scelta(p[7], CAPPELLI, b.cappello),
      maglia: indice(p[8], MAGLIE.length, b.maglia),
    };
  }
  if (p[0] !== 'v2' && p[0] !== 'v3') return { ...b };
  return {
    genere: scelta(p[1], GENERI, b.genere),
    pelle: indice(p[2], PELLI.length, b.pelle),
    capelli: scelta(p[3], CAPELLI, b.capelli),
    coloreCapelli: indice(p[4], COLORI_CAPELLI.length, b.coloreCapelli),
    barba: scelta(p[5], BARBE, b.barba),
    occhiali: scelta(p[6], OCCHIALI, b.occhiali),
    cappello: scelta(p[7], CAPPELLI, b.cappello),
    coloreCappello: indice(p[8], COLORI.length, b.coloreCappello),
    maglia: indice(p[9], MAGLIE.length, b.maglia),
    espressione: scelta(p[10], ESPRESSIONI, b.espressione),
    zaino: scelta(p[11], ZAINI, b.zaino),
    coloreZaino: indice(p[12], COLORI.length, b.coloreZaino),
    bastoncini: p[13] === '1',
    accessorio: scelta(p[14], ACCESSORI, b.accessorio),
    sfondo: scelta(p[15], SFONDI, b.sfondo),
    pantaloni: scelta(p[16], PANTALONI, b.pantaloni),
    colorePantaloni: indice(p[17], COLORI_PANTALONI.length, b.colorePantaloni),
    coloreScarponi: indice(p[18], COLORI_SCARPONI.length, b.coloreScarponi),
  };
}

/** Avatar pulito, pronto da salvare. */
export const avatarNormale = (valore: unknown): string => codificaAvatar(decodificaAvatar(valore));

/** Avatar a caso; `caso` restituisce un numero in [0, 1) (Math.random nell'interfaccia, fisso nei test). */
export function avatarACaso(caso: () => number = Math.random): Avatar {
  const da = <T>(lista: readonly T[]): T => lista[Math.floor(caso() * lista.length)] as T;
  const n = (lunghezza: number) => Math.floor(caso() * lunghezza);
  const genere = da(GENERI);
  return {
    genere,
    pelle: n(PELLI.length),
    capelli: da(CAPELLI),
    coloreCapelli: n(COLORI_CAPELLI.length),
    barba: genere === 'm' ? da(BARBE) : 'none',
    occhiali: da(OCCHIALI),
    cappello: da(CAPPELLI),
    coloreCappello: n(COLORI.length),
    maglia: n(MAGLIE.length),
    espressione: da(ESPRESSIONI),
    zaino: da(ZAINI),
    coloreZaino: n(COLORI.length),
    bastoncini: caso() < 0.5,
    accessorio: da(ACCESSORI),
    sfondo: da(SFONDI),
    pantaloni: da(PANTALONI),
    colorePantaloni: n(COLORI_PANTALONI.length),
    coloreScarponi: n(COLORI_SCARPONI.length),
  };
}
