// Avatar da escursionista dei giocatori: stessa codifica del quiz originale ("custom:genere:pelle:..."),
// così gli avatar restano compatibili. Il server normalizza ogni valore prima di salvarlo.

export const GENERI = ['f', 'm'] as const;
export const PELLI = ['#FCE2CE', '#F3C6A5', '#E0A37A', '#C68658', '#8D5524', '#5C381F'] as const;
export const CAPELLI = ['short', 'side', 'long', 'bob', 'curly', 'afro', 'bun', 'braids', 'hijab', 'bald'] as const;
export const COLORI_CAPELLI = ['#1F1B1A', '#4A2E1B', '#7C482B', '#B5472A', '#E5B85C', '#94A3B8', '#E2E8F0'] as const;
export const BARBE = ['none', 'short', 'full'] as const;
export const OCCHIALI = ['none', 'round', 'sun'] as const;
export const CAPPELLI = ['none', 'cap', 'beanie', 'bucket', 'headband'] as const;
export const MAGLIE = ['#720D2A', '#2F6F4E', '#D97706', '#0369A1', '#7C3AED', '#334155'] as const;
export const SFONDI = ['#FDE8ED', '#FEF3C7', '#E0F2FE', '#DCFCE7', '#F3E8FF', '#F1F5F9'] as const;

export interface Avatar {
  genere: (typeof GENERI)[number];
  pelle: number;
  capelli: (typeof CAPELLI)[number];
  coloreCapelli: number;
  barba: (typeof BARBE)[number];
  occhiali: (typeof OCCHIALI)[number];
  cappello: (typeof CAPPELLI)[number];
  maglia: number;
  sfondo: number;
}

export const AVATAR_BASE: Avatar = {
  genere: 'f',
  pelle: 0,
  capelli: 'long',
  coloreCapelli: 1,
  barba: 'none',
  occhiali: 'none',
  cappello: 'none',
  maglia: 0,
  sfondo: 0,
};

const indice = (v: string | undefined, lunghezza: number): number => {
  const n = parseInt(v ?? '', 10);
  return Number.isNaN(n) ? 0 : Math.min(lunghezza - 1, Math.max(0, n));
};
const scelta = <T extends string>(v: string | undefined, valori: readonly T[], base: T): T =>
  valori.includes(v as T) ? (v as T) : base;

export function codificaAvatar(a: Avatar): string {
  return [
    'custom',
    a.genere,
    a.pelle,
    a.capelli,
    a.coloreCapelli,
    a.barba,
    a.occhiali,
    a.cappello,
    a.maglia,
    a.sfondo,
  ].join(':');
}

/** Legge un avatar; qualunque valore rotto o mancante diventa l'avatar di base. */
export function decodificaAvatar(valore: unknown): Avatar {
  if (typeof valore !== 'string' || !valore.startsWith('custom:')) return { ...AVATAR_BASE };
  const p = valore.slice(0, 120).split(':');
  if (p.length < 10) return { ...AVATAR_BASE };
  return {
    genere: scelta(p[1], GENERI, 'f'),
    pelle: indice(p[2], PELLI.length),
    capelli: scelta(p[3], CAPELLI, 'short'),
    coloreCapelli: indice(p[4], COLORI_CAPELLI.length),
    barba: scelta(p[5], BARBE, 'none'),
    occhiali: scelta(p[6], OCCHIALI, 'none'),
    cappello: scelta(p[7], CAPPELLI, 'none'),
    maglia: indice(p[8], MAGLIE.length),
    sfondo: indice(p[9], SFONDI.length),
  };
}

/** Avatar pulito, pronto da salvare. */
export const avatarNormale = (valore: unknown): string => codificaAvatar(decodificaAvatar(valore));
