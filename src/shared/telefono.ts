// Numero di telefono per i collegamenti WhatsApp e Telegram (change strumenti-direttivo).

/**
 * Solo cifre, con il prefisso internazionale e senza "+": "333 123 4567" diventa "393331234567".
 * Un "+" o "00" iniziale indica già il prefisso; un numero italiano senza prefisso (cellulare di 10 cifre che inizia
 * con 3, oppure fisso che inizia con 0) prende 39. Sotto le 8 cifre il numero non è utilizzabile: null.
 */
export function normalizzaTelefono(t: string | null | undefined): string | null {
  if (!t) return null;
  const pulito = t.trim();
  let cifre = pulito.replace(/\D/g, '');
  if (pulito.startsWith('+')) {
    // già internazionale
  } else if (cifre.startsWith('00')) cifre = cifre.slice(2);
  else if ((cifre.length === 10 && cifre.startsWith('3')) || (cifre.startsWith('0') && cifre.length >= 6))
    cifre = '39' + cifre;
  return cifre.length >= 8 && cifre.length <= 15 ? cifre : null;
}
