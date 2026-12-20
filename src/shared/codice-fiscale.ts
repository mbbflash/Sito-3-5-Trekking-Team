// Controllo del codice fiscale delle persone fisiche, comune a modulo di adesione e ricevute (change ricevute-direttivo).

/** Codice fiscale: formato (con omocodie) e carattere di controllo. Va passato già in maiuscolo e senza spazi. */
export function codiceFiscaleValido(cf: string): boolean {
  if (!/^[A-Z]{6}[0-9LMNPQRSTUV]{2}[ABCDEHLMPRST][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/.test(cf))
    return false;
  const dispari = [1, 0, 5, 7, 9, 13, 15, 17, 19, 21, 2, 4, 18, 20, 11, 3, 6, 8, 12, 14, 16, 10, 22, 25, 24, 23];
  let somma = 0;
  for (let i = 0; i < 15; i++) {
    const c = cf.charCodeAt(i);
    const n = c >= 48 && c <= 57 ? c - 48 : c - 65;
    somma += i % 2 === 0 ? (dispari[n] ?? 0) : n;
  }
  return String.fromCharCode(65 + (somma % 26)) === cf[15];
}

/** Codice fiscale scritto a mano: maiuscolo e senza spazi. */
export const normalizzaCodiceFiscale = (v: string): string => v.replace(/\s+/g, '').toUpperCase();

/** Codice fiscale numerico di enti e società (11 cifre, come la partita IVA): cifra di controllo. */
export function codiceFiscaleNumericoValido(cf: string): boolean {
  if (!/^\d{11}$/.test(cf)) return false;
  let somma = 0;
  for (let i = 0; i < 10; i++) {
    let n = Number(cf[i]);
    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    somma += n;
  }
  return (10 - (somma % 10)) % 10 === Number(cf[10]);
}
