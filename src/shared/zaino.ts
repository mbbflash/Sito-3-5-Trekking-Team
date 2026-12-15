// Lista dello zaino per stagione (change giorno-uscita-zaino, spec area-soci "Lista dello zaino" e
// gestione-direttivo "Liste dello zaino"). Le liste le scrive il direttivo in "Pagine del sito"; finché non le salva
// valgono quelle qui sotto. Le spunte del socio restano nel suo telefono.

export const STAGIONI = ['inverno', 'primavera', 'estate', 'autunno'] as const;
export type Stagione = (typeof STAGIONI)[number];
export type ListeZaino = Record<Stagione, string[]>;

export const NOMI_STAGIONE: Record<Stagione, string> = {
  inverno: 'Inverno',
  primavera: 'Primavera',
  estate: 'Estate',
  autunno: 'Autunno',
};

/** Chiave nella tabella impostazioni. */
export const CHIAVE_ZAINO = 'zaino';
export const MAX_VOCI = 40;
export const MAX_VOCE = 80;

const BASE = [
  'Scarponi da trekking',
  'Zaino da giornata',
  'Acqua (almeno 1,5 litri)',
  'Pranzo al sacco e qualcosa da sgranocchiare',
  'Giacca impermeabile',
  'Cambio asciutto da lasciare in auto',
  'Documento e tessera',
  'Telefono carico',
];

export const ZAINO_PREDEFINITO: ListeZaino = {
  inverno: [
    ...BASE,
    'Pile o piumino leggero',
    'Berretto e guanti',
    'Thermos con una bevanda calda',
    'Bastoncini',
    'Frontale',
  ],
  primavera: [...BASE, 'Pile leggero', 'Occhiali da sole', 'Crema solare', 'Bastoncini'],
  estate: [...BASE, 'Cappello', 'Occhiali da sole', 'Crema solare', 'Acqua in più (almeno 2 litri)', 'Sali minerali'],
  autunno: [...BASE, 'Pile', 'Berretto', 'Frontale', 'Bastoncini'],
};

/** Stagione dal mese della data (AAAA-MM-GG): dicembre-febbraio inverno, marzo-maggio primavera, e così via. */
export function stagioneDi(data: string): Stagione {
  const m = Number(data.slice(5, 7));
  if (m === 12 || m <= 2) return 'inverno';
  if (m <= 5) return 'primavera';
  if (m <= 8) return 'estate';
  return 'autunno';
}

/** Una lista pulita: righe non vuote, spazi tolti, niente doppioni, entro i limiti. */
export function pulisciLista(v: unknown): string[] {
  const righe = Array.isArray(v) ? v : typeof v === 'string' ? v.split('\n') : [];
  const viste = new Set<string>();
  const fuori: string[] = [];
  for (const r of righe) {
    if (typeof r !== 'string') continue;
    const t = r.replace(/\s+/g, ' ').trim().slice(0, MAX_VOCE);
    if (!t || viste.has(t.toLowerCase())) continue;
    viste.add(t.toLowerCase());
    fuori.push(t);
    if (fuori.length >= MAX_VOCI) break;
  }
  return fuori;
}

/** Liste dal valore salvato (JSON) o dal corpo di una richiesta; le stagioni mancanti prendono quelle di partenza. */
export function listeDa(v: unknown): ListeZaino {
  let o: unknown = v;
  if (typeof v === 'string') {
    try {
      o = JSON.parse(v);
    } catch {
      o = null;
    }
  }
  const r = o && typeof o === 'object' ? (o as Record<string, unknown>) : {};
  return Object.fromEntries(
    STAGIONI.map((s) => [s, s in r ? pulisciLista(r[s]) : [...ZAINO_PREDEFINITO[s]]]),
  ) as ListeZaino;
}
