// Utilità comuni a Worker e (in futuro) frontend React.

/**
 * Testo pulito e limitato: tutto ciò che non è una stringa diventa ''. Gli spazi si tolgono anche dopo il taglio, così
 * lo stesso valore ha sempre la stessa forma.
 */
export const testo = (v: unknown, max = 500): string => (typeof v === 'string' ? v.trim().slice(0, max).trimEnd() : '');

/** Un solo indirizzo, senza i caratteri che nelle intestazioni di un'email separano o racchiudono altri indirizzi. */
export const emailValida = (e: unknown): e is string =>
  typeof e === 'string' &&
  /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]+$/.test(e) &&
  e.length < 200;

/** Elenco di indirizzi scritto nel pannello: minuscoli, senza righe vuote né doppioni. */
export function controllaIndirizzi(elenco: unknown[], max: number): { indirizzi: string[] } | { errore: string } {
  const indirizzi = new Set<string>();
  for (const d of elenco) {
    const email = testo(d, 200).toLowerCase();
    if (!email) continue;
    if (!emailValida(email)) return { errore: `L'indirizzo "${email}" non è valido.` };
    indirizzi.add(email);
  }
  if (indirizzi.size > max) return { errore: `Al massimo ${max} indirizzi.` };
  return { indirizzi: [...indirizzi] };
}

/** Nome di persona: lettere di ogni alfabeto, spazi, punti, apostrofi e trattini (change ospite-conferma-posto). */
export const nomeValido = (n: string): boolean => /^[\p{L}\p{M} .'’-]+$/u.test(n) && /\p{L}/u.test(n);

/**
 * Casella a cui arriva davvero un indirizzo, per confrontare due email e mai per scrivere: senza la parte dopo il "+"
 * e, su Gmail, senza i punti (change ospite-conferma-posto).
 */
export function casella(email: string): string {
  const [nome = '', dominio = ''] = email.trim().toLowerCase().split('@');
  const base = nome.replace(/(?!^)\+.*$/, '');
  return dominio === 'gmail.com' || dominio === 'googlemail.com'
    ? `${base.replaceAll('.', '')}@gmail.com`
    : `${base}@${dominio}`;
}

/** URL ammessi nelle pagine delle uscite: https esterni o foto caricate su R2. */
export const urlSicuro = (u: unknown): u is string =>
  typeof u === 'string' &&
  (/^https:\/\/[^\s"'<>]+$/.test(u) || /^\/foto\/[a-z0-9-]+\.(jpg|png|webp)$/.test(u)) &&
  u.length < 600;

/** Foto delle pagine: solo file caricati sul sito, mai immagini di altri domini (change privacy-senza-terzi). */
export const fotoDelSito = (u: unknown): u is string =>
  typeof u === 'string' && /^\/foto\/[a-z0-9-]+\.(jpg|png|webp)$/.test(u);

/** Data di oggi, o dell'istante dato (AAAA-MM-GG), nel fuso di Roma. */
export const oggiRoma = (adesso = new Date()): string =>
  adesso.toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });

/** L'anno di oggi in ora italiana: tra mezzanotte e l'una del 1° gennaio in UTC è ancora l'anno prima. */
export const annoRoma = (): number => Number(oggiRoma().slice(0, 4));

export const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Giorno di Roma (AAAA-MM-GG) di un istante UTC salvato da SQLite ("AAAA-MM-GG HH:MM:SS"): tra mezzanotte e le 2
 * di Roma il giorno UTC è ancora quello prima (change date-e-orari). Una data senza ora resta com'è.
 */
export function giornoRomaDi(utc: string): string {
  if (DATA_ISO.test(utc)) return utc;
  const t = new Date(utc.replace(' ', 'T') + (/[zZ]|[+-]\d{2}:?\d{2}$/.test(utc) ? '' : 'Z'));
  return Number.isNaN(t.getTime()) ? utc.slice(0, 10) : oggiRoma(t);
}
