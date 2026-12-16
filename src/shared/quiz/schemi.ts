// Input dell'area amministrativa del quiz (change quiz-annuale). Tolleranti come gli altri schemi del sito:
// i valori sbagliati diventano vuoti e i controlli di senso li fa la rotta con messaggi chiari.
import { z } from 'zod';
import { testoZ } from '../schemi';
import { CODICE_MAX } from './accesso';
import type { Domanda } from './tipi';

export const MAX_DOMANDE = 100;

const domandaZ = z
  .object({
    categoria: testoZ(60),
    testo: testoZ(300),
    opzioni: z
      .array(z.unknown())
      .catch([])
      .transform((o) => o.slice(0, 4).map((x) => (typeof x === 'string' ? x.trim().slice(0, 120) : ''))),
    corretta: z.number().int().min(0).max(3).catch(0),
    nota: testoZ(400),
  })
  .transform((d): Domanda => {
    // le risposte vuote in fondo si tolgono (domande da 2 o 3 risposte)
    const opzioni = [...d.opzioni];
    while (opzioni.length > 0 && !opzioni[opzioni.length - 1]) opzioni.pop();
    return { ...d, opzioni };
  });

export const partitaQuizZ = z.object({
  titolo: testoZ(80),
  codice: testoZ(CODICE_MAX),
  secondi: z.number().int().catch(25),
  // il limite di MAX_DOMANDE lo controlla la rotta, con un messaggio invece di un errore 500
  domande: z.array(domandaZ).optional(),
});

/** Messaggio d'errore per una domanda non valida, oppure null. */
export function domandaNonValida(d: Domanda, n: number): string | null {
  if (!d.testo) return `Domanda ${n}: manca il testo.`;
  if (d.opzioni.length < 2 || d.opzioni.some((o) => !o)) return `Domanda ${n}: servono da 2 a 4 risposte, senza buchi.`;
  if (d.corretta < 0) return `Domanda ${n}: la lettera della risposta giusta non è valida (A, B, C o D).`;
  if (d.corretta >= d.opzioni.length) return `Domanda ${n}: la risposta giusta non è tra quelle scritte.`;
  return null;
}
