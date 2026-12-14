/** Dati e testi delle copertine social, senza DOM: testabili da Node (change copertine-social). */
import { giorno } from '../date';

export type Formato = 'post' | 'storia';

export interface DatiCopertina {
  titolo: string;
  data: string;
  ora: string | null;
  ritrovo: string | null;
  scadenza: string | null;
  difficolta: string | null;
  km: number | null;
  dislivello: number | null;
  aperto_non_soci: number;
}

export const GIORNI = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato'];
export const MESI = [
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

/** "camaiore-antiqua" dal titolo, senza accenti né simboli. */
export function slug(titolo: string): string {
  return (
    titolo
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'uscita'
  );
}

export const nomeFile = (titolo: string, f: Formato): string => `copertina-${slug(titolo)}-${f}.png`;

/** Etichette nell'ordine in cui compaiono; i dati mancanti non diventano etichette vuote. */
export function etichette(e: DatiCopertina): { testo: string; tipo: 'grado' | 'dato' | 'soci' }[] {
  const out: { testo: string; tipo: 'grado' | 'dato' | 'soci' }[] = [];
  if (e.difficolta?.trim()) out.push({ testo: e.difficolta.trim().toUpperCase(), tipo: 'grado' });
  if (e.km) out.push({ testo: `${String(e.km).replace('.', ',')} KM`, tipo: 'dato' });
  if (e.dislivello) out.push({ testo: `${e.dislivello} M D+`, tipo: 'dato' });
  if (!e.aperto_non_soci) out.push({ testo: 'SOLO SOCI', tipo: 'soci' });
  return out;
}

/** "SABATO · ORE 9:30" */
export function riga(e: DatiCopertina): string {
  const d = giorno(e.data);
  const ora = e.ora?.trim() ? `, ORE ${e.ora.trim().replace(/^0(\d)/, '$1')}` : '';
  return (GIORNI[d.getDay()] ?? '').toUpperCase() + ora;
}

/** "giovedì 17 dicembre" */
export function dataLunga(s: string): string {
  const d = giorno(s);
  return `${(GIORNI[d.getDay()] ?? '').toLowerCase()} ${d.getDate()} ${MESI[d.getMonth()] ?? ''}`;
}
