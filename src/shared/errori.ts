// Testi degli errori del sito ripuliti prima di salvarli (change errori-e-riepilogo): li usano il browser e il Worker.
// Si tolgono indirizzi email, codici fiscali, numeri lunghi (telefoni anche con spazi, punti o +39, codici) e la parte
// degli indirizzi dopo ? o #.

export const MAX_MESSAGGIO = 300;
export const MAX_PAGINA = 120;

/** Rumori del browser che non dicono nulla del sito. */
export const ERRORI_IGNORATI = [
  /^ResizeObserver loop/i,
  /^Script error\.?$/i,
  // rete assente o caduta: non è un errore del sito
  /^(Failed to fetch|Load failed|NetworkError when attempting to fetch resource\.?)$/i,
  // il messaggio del sito senza connessione (SERVE_RETE in src/app/api.ts)
  /^Serve la connessione a internet per questa operazione\.$/,
];

function togliDati(s: string): string {
  return (
    s
      .replace(/[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}/gi, '<email>')
      .replace(/(https?:\/\/[^\s?#]*)[?#][^\s]*/gi, '$1')
      .replace(/\b[a-z]{6}\d{2}[a-z]\d{2}[a-z]\d{3}[a-z]\b/gi, '<codice>')
      // telefoni scritti a gruppi ("+39 333 123 4567", "0583.123456"): almeno 8 cifre in tutto
      .replace(/\+?\d[\d\s./-]{5,}\d/g, (m) => (m.replace(/\D/g, '').length >= 8 ? '<numero>' : m))
      .replace(/\d{6,}/g, '<numero>')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

/** Testo guardato prima della pulizia: le espressioni di togliDati diventano lente su testi enormi. */
const MAX_GREZZO = 2000;

/** Primi MAX_GREZZO caratteri fino all'ultimo spazio, così un indirizzo o un numero non resta a metà e irriconoscibile. */
function accorcia(s: string): string {
  if (s.length <= MAX_GREZZO) return s;
  const inizio = s.slice(0, MAX_GREZZO);
  const spazio = inizio.lastIndexOf(' ');
  return spazio > 0 ? inizio.slice(0, spazio) : inizio;
}

const TIPI_ERRORE =
  /^(TypeError|ReferenceError|RangeError|SyntaxError|URIError|EvalError|AggregateError|AbortError|NotFoundError|NotAllowedError|NotSupportedError|SecurityError|InvalidStateError|QuotaExceededError|DataCloneError|Trusted Types)(?=:|$)/;

/** Tipo dell'errore tra quelli conosciuti, dall'inizio del messaggio; null per qualunque altro testo. */
export const tipoErrore = (messaggio: string): string | null => TIPI_ERRORE.exec(messaggio)?.[1] ?? null;

/** Errori del browser più comuni (Chrome, Safari, Firefox) spiegati con parole nostre. */
const SPIEGAZIONI: [RegExp, string][] = [
  [/dynamically imported module|Importing a module script failed/i, 'una parte del sito non si è scaricata'],
  [
    /Cannot (read|set) propert|(null|undefined) is not an object|can't access property|is (null|undefined)$/i,
    'il codice cercava un dato che non c’era',
  ],
  [/is not a function/i, 'il codice ha chiamato una funzione che non esiste'],
  [/is not defined|Can't find variable/i, 'il codice ha usato un nome che non esiste'],
  [/Maximum call stack|too much recursion/i, 'il codice si è ripetuto senza fine'],
  [/Minified React error/i, 'una parte della pagina non si è disegnata'],
  [/quota/i, 'la memoria del dispositivo è piena'],
];

/**
 * Spiegazione di un errore del browser per le email; null se non è tra quelli noti. Il messaggio può averlo scritto
 * chiunque: serve solo a scegliere la frase e non va mai copiato nel risultato.
 */
export const spiegaErrore = (messaggio: string): string | null =>
  SPIEGAZIONI.find(([forma]) => forma.test(messaggio))?.[1] ?? null;

/** Messaggio con davanti il tipo, se è tra quelli conosciuti: "TypeError: x is undefined". */
export const conTipo = (nome: string, messaggio: string): string =>
  tipoErrore(nome) === nome && !messaggio.startsWith(nome) ? `${nome}: ${messaggio}` : messaggio;

export function pulisciMessaggio(m: unknown): string {
  return togliDati(accorcia(typeof m === 'string' ? m : String(m ?? ''))).slice(0, MAX_MESSAGGIO);
}

/** Solo il percorso: niente dominio, query o frammento. */
export function pulisciPagina(p: unknown): string {
  let s = accorcia(typeof p === 'string' ? p : '');
  try {
    if (/^https?:\/\//i.test(s)) s = new URL(s).pathname;
  } catch {
    s = '';
  }
  s = s.split(/[?#]/)[0] ?? '';
  if (!s.startsWith('/')) s = '/' + s;
  return togliDati(s).slice(0, MAX_PAGINA);
}

export const daIgnorare = (messaggio: string): boolean => ERRORI_IGNORATI.some((re) => re.test(messaggio));
