// Conversione del testo formattato delle pagine delle uscite in HTML (task 3.6 di migrazione-stack).
// Porta fedele di `formatta`/`inLinea` del sito storico: le pagine già salvate nel database
// devono apparire identiche. Sintassi: **grassetto**, *corsivo*, __sottolineato__, ==evidenziato==,
// ^^rosso^^, righe che iniziano con "- " = elenco, riga vuota = nuovo paragrafo, link https automatici,
// [parole](indirizzo) = parole collegate a un https, mailto:, tel: o a una pagina del sito (change pagine-modificabili).

/** Numero con il punto delle migliaia anche sotto 10.000 ("3.500 m"): l'italiano di sistema scrive "3500". */
export const migliaia = (n: number, decimali = 0): string =>
  n.toLocaleString('it-IT', {
    useGrouping: 'always',
    minimumFractionDigits: decimali,
    maximumFractionDigits: decimali,
  });

/** Numero e parola al singolare o al plurale: "1 posto libero", "3 posti liberi" (mai "1 righe"). */
export const plurale = (n: number, uno: string, tanti: string): string => `${migliaia(n)} ${n === 1 ? uno : tanti}`;

/** Escape HTML di qualsiasi valore. */
export const esc = (s: unknown): string =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  );

/** Parole mostrate per un indirizzo scritto da solo. */
export const testoDelLink = (u: string): string => u.replace(/^https:\/\/(www\.)?/, '').slice(0, 40);

// `u` è già escapato: le parole si accorciano sull'indirizzo vero, altrimenti si taglia a metà un "&amp;"
const link = (u: string) =>
  `<a href="${u}" target="_blank" rel="noopener">${esc(testoDelLink(u.replace(/&amp;/g, '&').replace(/&#39;/g, "'")))}</a>`;

/** Indirizzi https dentro un testo già escapato: finiscono a uno spazio o a una virgoletta. */
const INDIRIZZI = /https:\/\/(?:(?!&(?:quot|lt|gt);)[^\s<\uE000])+/g;
// il lookbehind iniziale fa provare una volta sola una fila lunga di segni
const PUNTEGGIATURA = /(?<![.,:!?])(?:[.,:!?]|(?<!&amp);|&#39;)+$/;
const PUNTEGGIATURA_E_FORMATO = /(?<![*_=^.,:!?])(?:[*_=^.,:!?]|(?<!&amp);|&#39;)+$/;

/** L'indirizzo senza i segni della frase che lo contiene: "(vedi https://a.it/b)." porta a https://a.it/b. */
function senzaCoda(u: string, coda: RegExp): string {
  for (;;) {
    let corto = u.replace(coda, '');
    // una parentesi chiusa in più è della frase; "…/Pania_(monte)" invece resta intero
    if (corto.endsWith(')') && corto.split(')').length > corto.split('(').length) corto = corto.slice(0, -1);
    if (corto === u) return u;
    u = corto;
  }
}

// [parole](indirizzo): il testo è già escapato, quindi l'indirizzo non contiene < > " '. Il link diventa un segnaposto
// (carattere privato U+E000) per non essere toccato dalle altre sostituzioni, link https compresi, e torna alla fine.
const LINK_NOMINATO =
  /\[([^\]\n]{1,120})\]\(((?:https:\/\/|mailto:|tel:)(?:[^\s()]|\([^\s()]*\))+|\/(?!\/)[^\s()]*|#[\w-]+)\)/g;
const SEGNAPOSTO = /\uE000(\d+)\uE000/g;

function conLink(s: string, resto: (s: string) => string): string {
  const fatti: string[] = [];
  const via = s.replace(LINK_NOMINATO, (_, parole: string, u: string) => {
    const fuori = u.startsWith('https://') ? ' target="_blank" rel="noopener"' : '';
    return '\uE000' + (fatti.push(`<a href="${u}"${fuori}>${parole}</a>`) - 1) + '\uE000';
  });
  // anche i link https automatici diventano segnaposti prima di grassetto, sottolineato e simili: un indirizzo con
  // "__" o "==" dentro resta intero (revisione del 16 dicembre). I segni di formattazione e la punteggiatura in fondo
  // restano fuori, così "**https://esempio.it**" è ancora un link in grassetto.
  const conAutomatici = via.replace(INDIRIZZI, (trovato: string) => {
    const u = senzaCoda(trovato, PUNTEGGIATURA_E_FORMATO);
    return '\uE000' + (fatti.push(link(u)) - 1) + '\uE000' + trovato.slice(u.length);
  });
  return resto(conAutomatici).replace(SEGNAPOSTO, (_, n: string) => fatti[Number(n)] ?? '');
}

const inLineaSemplice = (s: string): string =>
  s
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/__(.+?)__/g, '<u>$1</u>')
    .replace(/==(.+?)==/g, '<mark>$1</mark>')
    .replace(/\^\^(.+?)\^\^/g, '<span class="rosso">$1</span>');

/** Nei paragrafi l'ordine delle sostituzioni è diverso da quello degli elenchi: si conserva com'era. */
const paragrafoSemplice = (s: string): string =>
  s
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/__(.+?)__/g, '<u>$1</u>')
    .replace(/==(.+?)==/g, '<mark>$1</mark>')
    .replace(/\^\^(.+?)\^\^/g, '<span class="rosso">$1</span>')
    .replace(/\n/g, '<br>');

const inLinea = (s: string): string => conLink(s, inLineaSemplice);
const paragrafo = (s: string): string => conLink(s, paragrafoSemplice);

export function formatta(t: string): string {
  return esc(t)
    .split(/\n{2,}/)
    .map((par) =>
      /^\s*- /.test(par)
        ? '<ul>' +
          par
            .split('\n')
            .filter((r) => r.trim())
            .map((r) => '<li>' + inLinea(r.replace(/^\s*- /, '')) + '</li>')
            .join('') +
          '</ul>'
        : '<p>' + paragrafo(par) + '</p>',
    )
    .join('');
}

/** Una riga formattata senza paragrafi (intestazioni, punti, risposte): a capo = <br>. */
export const formattaRiga = (t: string): string => paragrafo(esc(t));

/** Testo semplice con i link https resi cliccabili (descrizioni delle uscite). */
export const linkifica = (t: string): string =>
  esc(t).replace(INDIRIZZI, (trovato) => {
    const u = senzaCoda(trovato, PUNTEGGIATURA);
    return `<a href="${u}" target="_blank" rel="noopener">${u}</a>${trovato.slice(u.length)}`;
  });

/** Foto ammesse nelle pagine: solo dal sito, più blob: e data: per l'anteprima nell'editor (change privacy-senza-terzi). */
export const urlFoto = (u: unknown): string =>
  typeof u === 'string' && /^(\/foto\/|blob:|data:image\/)/.test(u) ? u : '';
