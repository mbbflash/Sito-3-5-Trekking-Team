/** Dati del calendario del mese per i social, senza DOM (change calendario-social). */
import { leggiPercorso } from '../../shared/percorso';
import { GIORNI, MESI } from './copertine-dati';

export interface UscitaCalendario {
  id: number;
  titolo: string;
  data: string;
  difficolta: string | null;
  aperto_non_soci: number;
  bozza?: number;
  percorso_dati?: string | null;
}

export interface RigaCalendario {
  giorno: string;
  numero: string;
  titolo: string;
  luogo: string;
  difficolta: string;
}

export const MASSIMO_RIGHE = 8;

/** Mese successivo a oggi, "AAAA-MM". */
export function meseProssimo(oggi = new Date()): string {
  const d = new Date(oggi.getFullYear(), oggi.getMonth() + 1, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** "Gennaio 2027" da "2027-01". */
export function nomeMese(mese: string): string {
  const [a, m] = mese.split('-').map(Number);
  const n = MESI[(m ?? 1) - 1] ?? '';
  return `${n.charAt(0).toUpperCase()}${n.slice(1)} ${a}`;
}

/** Uscite pubblicate del mese in ordine di data, bozze escluse. */
export function usciteDelMese<T extends UscitaCalendario>(lista: T[], mese: string): T[] {
  return lista.filter((e) => !e.bozza && e.data.startsWith(`${mese}-`)).sort((a, b) => a.data.localeCompare(b.data));
}

export function righe(lista: UscitaCalendario[]): RigaCalendario[] {
  return lista.slice(0, MASSIMO_RIGHE).map((e) => {
    const [a, m, g] = e.data.split('-').map(Number);
    const d = new Date(a ?? 0, (m ?? 1) - 1, g ?? 1);
    return {
      giorno: (GIORNI[d.getDay()] ?? '').slice(0, 3).toUpperCase(),
      numero: String(d.getDate()),
      titolo: e.titolo,
      luogo: leggiPercorso(e.percorso_dati).partenza,
      difficolta: e.difficolta ?? '',
    };
  });
}

/** Tutte solo per soci: compare "Eventi riservati ai soci". */
export const tutteSoloSoci = (lista: UscitaCalendario[]): boolean =>
  lista.length > 0 && lista.every((e) => !e.aperto_non_soci);

/** Testo per Telegram del calendario. */
export function testoTelegramCalendario(lista: UscitaCalendario[], mese: string, link: string): string {
  const r = righe(lista).map(
    (x) =>
      `- ${x.giorno.charAt(0)}${x.giorno.slice(1).toLowerCase()} ${x.numero}: ${x.titolo}${x.difficolta ? ` (${x.difficolta.toLowerCase()})` : ''}`,
  );
  const out = [`Le uscite di ${nomeMese(mese).toLowerCase()}`, '', ...r, '', `Programma, auto e iscrizioni: ${link}`];
  if (tutteSoloSoci(lista)) out.push('', 'Uscite riservate ai soci.');
  return out.join('\n');
}

export const nomeFileCalendario = (mese: string, f: 'post' | 'storia') => `calendario-${mese}-${f}.png`;
