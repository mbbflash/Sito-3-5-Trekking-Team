// Versione del sito mostrata nel piè di pagina (change versione-pubblicazione).
// Il workflow "Pubblica in produzione" passa al build VITE_VERSIONE_SITO (es. 1.19.0, da CHANGELOG.md)
// e VITE_DATA_SITO (AAAA-MM-GG). In sviluppo e nei test mancano e si mostra "sviluppo".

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

/** Testo della versione: "Versione 1.19.0, aggiornato il 9 gennaio 2027". */
export function testoVersione(versione?: string, data?: string): string {
  if (!versione) return 'Versione di sviluppo';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(data ?? '');
  const quando = m ? `, aggiornato il ${Number(m[3])} ${MESI[Number(m[2]) - 1] ?? ''} ${m[1]}` : '';
  return `Versione ${versione}${quando}`;
}

/** Il quiz ha un numero suo e la data del suo ultimo cambiamento, già scritta per esteso (change versione-del-quiz). */
export function testoVersioneQuiz(versione?: string, data?: string): string {
  if (!versione) return 'Quiz, versione di sviluppo';
  return `Quiz ${versione}${data ? `, aggiornato il ${data}` : ''}`;
}

/** Versione di questo build. */
export const VERSIONE_SITO = testoVersione(
  import.meta.env.VITE_VERSIONE_SITO as string | undefined,
  import.meta.env.VITE_DATA_SITO as string | undefined,
);

/** Versione del quiz in questo build, dalle variabili VITE_VERSIONE_QUIZ e VITE_DATA_QUIZ del workflow. */
export const VERSIONE_QUIZ = testoVersioneQuiz(
  import.meta.env.VITE_VERSIONE_QUIZ as string | undefined,
  import.meta.env.VITE_DATA_QUIZ as string | undefined,
);
