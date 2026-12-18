// "Il tuo anno con 3/5" (change anno-con-tre-quinti, spec iscrizioni-uscite "Il tuo anno con 3/5"). Funzione pura:
// si calcola nel browser dalla risposta di /api/mie, come lo storico, anche dalla copia offline.

import { calcolaStorico, type Traguardo, type UscitaStorico } from './traguardi';

export const MESI_ANNO = [
  'gennaio',
  'febbraio',
  'marzo',
  'aprile',
  'maggio',
  'giugno',
  'luglio',
  'agosto',
  'settembre',
  'ottobre',
  'novembre',
  'dicembre',
];

/** Uscita dell'anno con il titolo, che /api/mie restituisce. */
export interface UscitaAnno extends UscitaStorico {
  titolo?: string | null;
}

export interface RiepilogoAnno {
  anno: number;
  fatte: number;
  km: number;
  salita: number;
  /** escursione con più metri di salita, a parità la più recente */
  piuSalita: { titolo: string; data: string; dislivello: number } | null;
  /** mese con più eventi fatti (1-12), solo se ne ha almeno due */
  mese: { mese: number; nome: string; uscite: number } | null;
  /** traguardi raggiunti proprio in quell'anno */
  traguardi: Traguardo[];
  /** eventi fatti in ogni mese, da gennaio a dicembre (change anno-storia-animata) */
  mesi: number[];
}

/** Altezza dell'Everest sul livello del mare, in metri. */
export const EVEREST = 8849;

/**
 * Paragone dei metri di salita con l'Everest (change anno-storia-animata): da 1.000 m in su, altrimenti null.
 * Sopra l'Everest "1,3 volte l'Everest", sotto "il 40% dell'Everest".
 */
export function paragoneEverest(salita: number): { frase: string; rapporto: number } | null {
  if (!(salita >= 1000)) return null;
  const rapporto = salita / EVEREST;
  if (rapporto < 0.95) return { frase: `il ${Math.round(rapporto * 100)}% dell'Everest, partendo dal mare`, rapporto };
  const volte = Math.round(rapporto * 10) / 10;
  const n = volte.toLocaleString('it-IT', { maximumFractionDigits: 1 });
  return {
    frase: volte === 1 ? "l'Everest intero, partendo dal mare" : `${n} volte l'Everest, partendo dal mare`,
    rapporto,
  };
}

/** Anno da mostrare oggi (AAAA-MM-GG, ora italiana): dicembre l'anno in corso, gennaio quello prima, altrimenti null. */
export function annoDaMostrare(oggi: string): number | null {
  const anno = Number(oggi.slice(0, 4));
  const mese = Number(oggi.slice(5, 7));
  if (mese === 12) return anno;
  if (mese === 1) return anno - 1;
  return null;
}

/** Riepilogo dell'anno, oppure null se nell'anno non c'è nessun evento fatto. */
export function riepilogoAnno(iscrizioni: UscitaAnno[], anno: number): RiepilogoAnno | null {
  const prefisso = String(anno);
  const dellAnno = iscrizioni.filter((x) => x.data.startsWith(prefisso));
  const s = calcolaStorico(dellAnno);
  if (!s.fatte) return null;

  const fatte = dellAnno.filter((x) => x.fatta === 1);
  let piuSalita: RiepilogoAnno['piuSalita'] = null;
  for (const x of fatte) {
    if ((x.tipo ?? 'escursione') !== 'escursione' || !x.dislivello || x.dislivello <= 0) continue;
    if (
      !piuSalita ||
      x.dislivello > piuSalita.dislivello ||
      (x.dislivello === piuSalita.dislivello && x.data > piuSalita.data)
    )
      piuSalita = { titolo: (x.titolo ?? '').trim() || 'Escursione', data: x.data, dislivello: x.dislivello };
  }

  let mese: RiepilogoAnno['mese'] = null;
  if (fatte.length >= 2) {
    const conta = new Map<number, number>();
    for (const x of fatte) {
      const m = Number(x.data.slice(5, 7));
      conta.set(m, (conta.get(m) ?? 0) + 1);
    }
    // a parità vince il mese più recente
    for (const [m, uscite] of [...conta.entries()].sort((a, b) => b[0] - a[0]))
      if (!mese || uscite > mese.uscite) mese = { mese: m, nome: MESI_ANNO[m - 1] ?? '', uscite };
  }
  // un mese con un solo evento non è "il più attivo"
  if (mese && mese.uscite < 2) mese = null;

  // traguardi presi entro il 31 dicembre dell'anno e non ancora presi entro il 31 dicembre dell'anno prima
  const fino = (a: number) => iscrizioni.filter((x) => Number(x.data.slice(0, 4)) <= a);
  const prima = new Set(
    calcolaStorico(fino(anno - 1))
      .traguardi.filter((t) => t.raggiunto)
      .map((t) => t.id),
  );
  const traguardi = calcolaStorico(fino(anno)).traguardi.filter((t) => t.raggiunto && !prima.has(t.id));

  const mesi = Array.from({ length: 12 }, () => 0);
  for (const x of fatte) {
    const m = Number(x.data.slice(5, 7));
    if (m >= 1 && m <= 12) mesi[m - 1] = (mesi[m - 1] ?? 0) + 1;
  }

  return { anno, fatte: s.fatte, km: s.km, salita: s.salita, piuSalita, mese, traguardi, mesi };
}
