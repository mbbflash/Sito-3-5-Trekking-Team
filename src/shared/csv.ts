// Celle dei CSV scaricati dal direttivo (change rinforzi-sicurezza, spec gestione-direttivo "CSV senza formule").

/** Solo un numero, con segno iniziale facoltativo: un telefono come +39 333 1234567 resta com'è. */
const NUMERO = /^[+-]?[\d\s().]+$/;
/** Caratteri iniziali che Excel e simili interpretano come formula. */
const FORMULA = /^[=+\-@\t\r]/;

/** Cella CSV tra virgolette, con un apostrofo davanti se il testo sembra una formula. */
export function cellaCsv(v: unknown): string {
  let s = String(v ?? '');
  if (FORMULA.test(s) && !NUMERO.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}
