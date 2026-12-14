// Guida "La tua prima uscita" per chi arriva nuovo (change guida-prima-uscita, spec guida-prima-uscita).
// Cinque versioni, ognuna una pagina di base del sito; il direttivo sceglie quale mostrare su /prima-uscita.

export const STAGIONI = ['primavera', 'estate', 'autunno', 'inverno'] as const;
export type Stagione = (typeof STAGIONI)[number];
export const VERSIONI_GUIDA = ['generale', ...STAGIONI] as const;
export type VersioneGuida = (typeof VERSIONI_GUIDA)[number];

export const GUIDA = 'prima-uscita';
export const TITOLO_GUIDA = 'La tua prima uscita';
export const NOMI_VERSIONI: Record<VersioneGuida, string> = {
  generale: 'Generale',
  primavera: 'Primavera',
  estate: 'Estate',
  autunno: 'Autunno',
  inverno: 'Inverno',
};

export const SLUG_VERSIONI = {
  generale: 'prima-uscita',
  primavera: 'prima-uscita-primavera',
  estate: 'prima-uscita-estate',
  autunno: 'prima-uscita-autunno',
  inverno: 'prima-uscita-inverno',
} as const satisfies Record<VersioneGuida, string>;
export const slugGuida = (v: VersioneGuida): string => SLUG_VERSIONI[v];

/** Pagina di una versione della guida (generale compresa). */
export const eGuida = (slug: string): boolean => (Object.values(SLUG_VERSIONI) as string[]).includes(slug);
/** Versione di stagione: non ha un indirizzo pubblico suo. */
export const eStagioneGuida = (slug: string): boolean => eGuida(slug) && slug !== GUIDA;

export type PeriodoStagione = { attiva: boolean; dal: string; al: string };
export type ImpostazioniGuida = {
  /** interruttore del direttivo: spenta, /prima-uscita non esiste e i link spariscono */
  attiva: boolean;
  modo: 'stagioni' | 'fissa';
  fissa: VersioneGuida;
  stagioni: Record<Stagione, PeriodoStagione>;
};

/** Chiave della tabella impostazioni. */
export const CHIAVE_GUIDA = 'guida_prima_uscita';

/** Di partenza: guida accesa, con la stagione, tutte spente, quindi online la generale. Date "MM-GG". */
export const GUIDA_PARTENZA: ImpostazioniGuida = {
  attiva: true,
  modo: 'stagioni',
  fissa: 'generale',
  stagioni: {
    primavera: { attiva: false, dal: '03-21', al: '06-20' },
    estate: { attiva: false, dal: '06-21', al: '09-22' },
    autunno: { attiva: false, dal: '09-23', al: '12-20' },
    inverno: { attiva: false, dal: '12-21', al: '03-20' },
  },
};

const GIORNI_MESE = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/** "MM-GG" valido (il 29 febbraio è ammesso). */
export const giornoMeseValido = (s: unknown): s is string => {
  if (typeof s !== 'string') return false;
  const m = /^(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const mese = Number(m[1]);
  const giorno = Number(m[2]);
  return mese >= 1 && mese <= 12 && giorno >= 1 && giorno <= (GIORNI_MESE[mese - 1] ?? 0);
};

/** "21/6" o "21/06" scritto dal direttivo → "06-21", null se non è una data valida. */
export function daGiornoMese(s: string): string | null {
  const m = /^\s*(\d{1,2})\s*[/.-]\s*(\d{1,2})\s*$/.exec(s);
  if (!m) return null;
  const v = `${(m[2] ?? '').padStart(2, '0')}-${(m[1] ?? '').padStart(2, '0')}`;
  return giornoMeseValido(v) ? v : null;
}
/** "06-21" → "21/06". */
export const aGiornoMese = (s: string): string => `${s.slice(3, 5)}/${s.slice(0, 2)}`;

const eVersione = (v: unknown): v is VersioneGuida =>
  typeof v === 'string' && (VERSIONI_GUIDA as readonly string[]).includes(v);

/**
 * Impostazioni dal corpo di una richiesta o dal database. `rigido`: un valore non valido dà un errore (salvataggio);
 * altrimenti torna a quello di partenza (lettura).
 */
export function leggiGuida(grezzo: unknown, rigido = false): ImpostazioniGuida | string {
  const g = (grezzo && typeof grezzo === 'object' ? grezzo : {}) as Record<string, unknown>;
  const st = (g.stagioni && typeof g.stagioni === 'object' ? g.stagioni : {}) as Record<string, unknown>;
  if (rigido && g.modo !== 'stagioni' && g.modo !== 'fissa') return 'Scegli quale versione mostrare.';
  if (rigido && !eVersione(g.fissa)) return 'Scegli la versione da mostrare sempre.';
  const stagioni = {} as Record<Stagione, PeriodoStagione>;
  for (const s of STAGIONI) {
    const x = (st[s] && typeof st[s] === 'object' ? st[s] : {}) as Record<string, unknown>;
    const p = GUIDA_PARTENZA.stagioni[s];
    for (const k of ['dal', 'al'] as const)
      if (rigido && !giornoMeseValido(x[k]))
        return `Il periodo di ${NOMI_VERSIONI[s].toLowerCase()} non è una data valida.`;
    stagioni[s] = {
      attiva: x.attiva === true,
      dal: giornoMeseValido(x.dal) ? x.dal : p.dal,
      al: giornoMeseValido(x.al) ? x.al : p.al,
    };
  }
  return {
    attiva: g.attiva !== false,
    modo: g.modo === 'fissa' ? 'fissa' : 'stagioni',
    fissa: eVersione(g.fissa) ? g.fissa : 'generale',
    stagioni,
  };
}

/** Impostazioni salvate nel database (JSON), con quelle di partenza se mancano o sono rovinate. */
export function guidaDa(json: string | null | undefined): ImpostazioniGuida {
  if (!json) return GUIDA_PARTENZA;
  try {
    const g = leggiGuida(JSON.parse(json));
    return typeof g === 'string' ? GUIDA_PARTENZA : g;
  } catch {
    return GUIDA_PARTENZA;
  }
}

/** Il periodo "dal-al" (MM-GG) comprende il giorno; se dal viene dopo al, passa il capodanno. */
export const nelPeriodo = (giorno: string, dal: string, al: string): boolean =>
  dal <= al ? giorno >= dal && giorno <= al : giorno >= dal || giorno <= al;

/** Versione da mostrare oggi (data "AAAA-MM-GG" di Roma). */
export function versioneDellaGuida(g: ImpostazioniGuida, oggi: string): VersioneGuida {
  if (g.modo === 'fissa') return g.fissa;
  const giorno = oggi.slice(5, 10);
  return (
    STAGIONI.find((s) => g.stagioni[s].attiva && nelPeriodo(giorno, g.stagioni[s].dal, g.stagioni[s].al)) ?? 'generale'
  );
}
