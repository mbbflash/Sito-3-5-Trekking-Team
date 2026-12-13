// Conversione del testo formattato delle pagine delle uscite in HTML (task 3.6 di migrazione-stack).
// Porta fedele di `formatta`/`inLinea` del sito storico: le pagine già salvate nel database
// devono apparire identiche. Sintassi: **grassetto**, *corsivo*, __sottolineato__, ==evidenziato==,
// ^^rosso^^, righe che iniziano con "- " = elenco, riga vuota = nuovo paragrafo, link https automatici.

/** Escape HTML di qualsiasi valore. */
export const esc = (s: unknown): string =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  );

const link = (u: string) =>
  `<a href="${u}" target="_blank" rel="noopener">${u.replace(/^https:\/\/(www\.)?/, '').slice(0, 40)}</a>`;

const inLinea = (s: string): string =>
  s
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/__(.+?)__/g, '<u>$1</u>')
    .replace(/==(.+?)==/g, '<mark>$1</mark>')
    .replace(/\^\^(.+?)\^\^/g, '<span class="rosso">$1</span>')
    .replace(/https:\/\/[^\s<]+/g, link);

/** Nei paragrafi l'ordine delle sostituzioni è diverso da quello degli elenchi: si conserva com'era. */
const paragrafo = (s: string): string =>
  s
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/https:\/\/[^\s<]+/g, link)
    .replace(/__(.+?)__/g, '<u>$1</u>')
    .replace(/==(.+?)==/g, '<mark>$1</mark>')
    .replace(/\^\^(.+?)\^\^/g, '<span class="rosso">$1</span>')
    .replace(/\n/g, '<br>');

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

/** Testo semplice con i link https resi cliccabili (descrizioni delle uscite). */
export const linkifica = (t: string): string =>
  esc(t).replace(/https:\/\/[^\s<]+/g, (u) => `<a href="${u}" target="_blank" rel="noopener">${u}</a>`);

/** Foto ammesse nelle pagine: solo dal sito, più blob: e data: per l'anteprima nell'editor (change privacy-senza-terzi). */
export const urlFoto = (u: unknown): string =>
  typeof u === 'string' && /^(\/foto\/|blob:|data:image\/)/.test(u) ? u : '';
