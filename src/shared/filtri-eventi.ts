// Filtri della pagina Eventi (change filtri-eventi, spec sito-pubblico "Filtri nella pagina Eventi"). Funzioni pure,
// usate nel browser: i dati arrivano già da /api/eventi, /api/archivio e /api/mie, nessuna richiesta in più.

import { ferma } from './uscite';

export interface Filtri {
  /** testo da cercare nel titolo */
  q: string;
  tipo: '' | 'escursione' | 'evento';
  diff: string;
  /** fascia di dislivello */
  dsl: '' | '0-500' | '500-1000' | '1000+';
  /** solo con posti liberi (o senza limite) */
  posti: boolean;
  /** solo mete dove non si è ancora stati */
  nuove: boolean;
}

export const FASCE_DISLIVELLO = [
  ['0-500', 'fino a 500 m'],
  ['500-1000', 'da 500 a 1000 m'],
  ['1000+', 'oltre 1000 m'],
] as const;

const ORDINE_DIFFICOLTA = ['facile', 'medio-facile', 'media', 'medio', 'medio+', 'medio-difficile', 'difficile'];

/** Parametri dell'indirizzo che appartengono ai filtri (gli altri, come `vista`, restano). */
export const PARAMETRI_FILTRI = ['q', 'tipo', 'diff', 'dsl', 'posti', 'nuove'] as const;

export function leggiFiltri(p: URLSearchParams): Filtri {
  const tipo = p.get('tipo');
  const dsl = p.get('dsl');
  return {
    q: (p.get('q') ?? '').slice(0, 60),
    tipo: tipo === 'escursione' || tipo === 'evento' ? tipo : '',
    diff: (p.get('diff') ?? '').slice(0, 40),
    dsl: dsl === '0-500' || dsl === '500-1000' || dsl === '1000+' ? dsl : '',
    posti: p.get('posti') === '1',
    nuove: p.get('nuove') === '1',
  };
}

/** Nuovi parametri dell'indirizzo: quelli che non sono filtri restano, i filtri vuoti spariscono. */
export function scriviFiltri(p: URLSearchParams, f: Filtri): URLSearchParams {
  const n = new URLSearchParams(p);
  for (const k of PARAMETRI_FILTRI) n.delete(k);
  if (f.q.trim()) n.set('q', f.q);
  if (f.tipo) n.set('tipo', f.tipo);
  if (f.diff) n.set('diff', f.diff);
  if (f.dsl) n.set('dsl', f.dsl);
  if (f.posti) n.set('posti', '1');
  if (f.nuove) n.set('nuove', '1');
  return n;
}

/** Quanti filtri sono attivi (`posti` e `nuove` contano solo dove si possono usare). */
export function filtriAttivi(f: Filtri, conPosti = true, conNuove = true): number {
  return (
    [f.q.trim(), f.tipo, f.diff, f.dsl].filter(Boolean).length +
    (conPosti && f.posti ? 1 : 0) +
    (conNuove && f.nuove ? 1 : 0)
  );
}

/** Titolo confrontabile: minuscole, senza accenti né punteggiatura, spazi compressi. */
export function normalizza(t: string): string {
  return t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Difficoltà presenti nei dati, nell'ordine dal facile al difficile, poi le altre in ordine alfabetico. */
export function opzioniDifficolta(eventi: readonly { difficolta: string | null }[]): string[] {
  const valori = [...new Set(eventi.map((e) => e.difficolta?.trim()).filter((d): d is string => !!d))];
  const pos = (d: string) => {
    const i = ORDINE_DIFFICOLTA.indexOf(d.toLowerCase());
    return i < 0 ? ORDINE_DIFFICOLTA.length : i;
  };
  return valori.sort((a, b) => pos(a) - pos(b) || a.localeCompare(b, 'it'));
}

export interface EventoFiltrabile {
  titolo: string;
  tipo: string;
  difficolta: string | null;
  dislivello: number | null;
  posti?: number | null;
  iscritti?: number;
  /** '' | 'annullata' | 'rimandata': un'uscita ferma non ha posti liberi (change uscite-annullate-chiare) */
  stato?: string | null;
}

function nellaFascia(d: number | null, fascia: Filtri['dsl']): boolean {
  if (!fascia) return true;
  if (d == null) return false;
  if (fascia === '0-500') return d < 500;
  if (fascia === '500-1000') return d >= 500 && d <= 1000;
  return d > 1000;
}

/**
 * Eventi che passano i filtri. `visitate` sono i titoli normalizzati delle uscite passate del socio: senza (chi non è
 * entrato) "mete nuove" non filtra nulla. `conPosti` falso (archivio) ignora "con posti liberi".
 */
export function filtra<T extends EventoFiltrabile>(
  eventi: readonly T[],
  f: Filtri,
  opz: { visitate?: ReadonlySet<string>; conPosti?: boolean } = {},
): T[] {
  const q = normalizza(f.q);
  return eventi.filter(
    (e) =>
      (!q || normalizza(e.titolo).includes(q)) &&
      (!f.tipo || e.tipo === f.tipo) &&
      (!f.diff || (e.difficolta ?? '').trim().toLowerCase() === f.diff.toLowerCase()) &&
      nellaFascia(e.dislivello, f.dsl) &&
      (!f.posti || opz.conPosti === false || (!ferma(e) && (e.posti == null || (e.iscritti ?? 0) < e.posti))) &&
      (!f.nuove || !opz.visitate || !opz.visitate.has(normalizza(e.titolo))),
  );
}

/** Titoli normalizzati delle uscite passate (prima di `oggi`) a cui il socio era iscritto senza disdire. */
export function meteVisitate(
  mie: readonly { titolo: string; data: string; disdetto?: string | number | null; in_attesa?: number }[],
  oggi: string,
): Set<string> {
  return new Set(mie.filter((m) => m.data < oggi && !m.disdetto && !m.in_attesa).map((m) => normalizza(m.titolo)));
}
