// Celle dei CSV scaricati dal direttivo (change rinforzi-sicurezza, spec gestione-direttivo "CSV senza formule").

/** Solo un numero, con segno iniziale facoltativo: un telefono come +39 333 1234567 resta com'è. */
const NUMERO = /^[+-]?[\d\s().]+$/;
/** Caratteri iniziali che Excel e simili interpretano come formula. */
const FORMULA = /^[=+\-@\t\r]/;

/**
 * Lo stesso segno dopo un separatore dentro la cella: se il file si apre con un altro separatore la nota si spezza e quel
 * pezzo diventa l'inizio di una cella (change iscrizioni-e-presenze-ferme).
 */
const FORMULA_DOPO = /([,;\t\r\n][\s"]*)([=+\-@][^,;\t\r\n"]*)/g;

/** Cella CSV tra virgolette, con un apostrofo davanti a quello che sembra una formula. */
export function cellaCsv(v: unknown): string {
  let s = String(v ?? '');
  if (FORMULA.test(s) && !NUMERO.test(s)) s = "'" + s;
  s = s.replace(FORMULA_DOPO, (tutto, prima: string, pezzo: string) =>
    NUMERO.test(pezzo) ? tutto : `${prima}'${pezzo}`,
  );
  return `"${s.replace(/"/g, '""')}"`;
}
