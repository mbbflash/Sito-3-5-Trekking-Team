// Cosa fare di un'azione della coda senza rete dopo la risposta del server (change uscita-senza-rete). A parte da
// coda.ts perché non usa nessuna API del browser e si prova nei test.

export type Esito = 'inviata' | 'rifiutata' | 'sessione' | 'riprova';

export function esito(stato: number): Esito {
  if (stato >= 200 && stato < 300) return 'inviata';
  if (stato === 401) return 'sessione';
  if (stato === 408 || stato === 429 || stato >= 500 || stato < 200) return 'riprova';
  return 'rifiutata';
}
