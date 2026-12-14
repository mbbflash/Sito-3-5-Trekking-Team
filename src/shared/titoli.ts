// Titoli delle pagine, uguali per la scheda del browser (frontend) e per l'intestazione scritta dal Worker
// (change anteprima-link-e-ricerca).

export const NOME_SITO = 'Tre Quinti Trekking';
export const TITOLO_HOME = `${NOME_SITO} | Escursioni e trekking in compagnia`;

/** "Associazione | Tre Quinti Trekking"; senza nome, il titolo della home. */
export const titoloPagina = (nome?: string | null): string => (nome ? `${nome} | ${NOME_SITO}` : TITOLO_HOME);

/** "Monte Forato, 20 dicembre 2026 | Tre Quinti Trekking": scheda del browser e anteprima dei link. */
export const titoloEvento = (titolo: string, data: string): string =>
  titoloPagina(`${titolo}, ${dataLunga(data).replace(/^\S+ /, '')}`);

const MESI = [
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
const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
/** "domenica 20 dicembre 2026" da "2026-12-20". */
export function dataLunga(s: string): string {
  const [a, m, g] = s.split('-').map(Number);
  if (!a || !m || !g) return s;
  const d = new Date(Date.UTC(a, m - 1, g));
  return `${GIORNI[d.getUTCDay()]} ${g} ${MESI[m - 1]} ${a}`;
}
