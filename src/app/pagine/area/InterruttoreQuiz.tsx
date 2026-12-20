import { avvisa } from '../../componenti/Avvisi';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../api';
import { Messaggio } from '../../componenti/Pagina';
import type { Impostazioni } from '../../tipi';
import { INTERRUTTORE } from '../../componenti/interruttore';

// Interruttore del pulsante Quiz, in cima alla scheda "Pagine del sito" perché decide cosa compare nel menu e in
// home del sito (prima stava in "Bacheca e documenti"; change quiz-in-pagine-sito).

/** Pulsante "Quiz" nel menu e in home, acceso o spento dal direttivo (change quiz-annuale). */
export function InterruttoreQuiz() {
  const qc = useQueryClient();
  // /api/impostazioni ha una cache di 60 secondi nel browser: qui si legge sempre il valore vero (chiave a parte,
  // senza cache), altrimenti l'interruttore tornava acceso subito dopo averlo spento: salvato, ma riletto vecchio
  const q = useQuery({
    queryKey: ['impostazioni', 'direttivo'],
    queryFn: () => api<Impostazioni>('/api/impostazioni', { cache: 'no-store' }),
  });
  const cambia = async (acceso: boolean) => {
    try {
      const r = await api<{ quizPulsante: boolean }>('/api/admin/impostazioni/quiz', {
        method: 'PUT',
        body: { acceso },
      });
      const aggiorna = (v: Impostazioni | undefined) => (v ? { ...v, quizPulsante: r.quizPulsante } : v);
      // il pannello e il menu del sito di chi ha appena cambiato l'interruttore mostrano subito il valore salvato
      qc.setQueryData<Impostazioni>(['impostazioni', 'direttivo'], aggiorna);
      qc.setQueryData<Impostazioni>(['impostazioni'], aggiorna);
    } catch (e) {
      avvisa(e instanceof Error ? e.message : 'Errore di rete');
    }
  };
  return (
    <div className="card interruttore-quiz">
      <h3>Quiz della serata</h3>
      {q.isError ? (
        <Messaggio testo={q.error.message} />
      ) : !q.data ? (
        <p className="meta">Caricamento…</p>
      ) : (
        <label style={{ display: 'flex', gap: '.5rem', alignItems: 'center' }}>
          <input
            type="checkbox"
            {...INTERRUTTORE}
            checked={q.data.quizPulsante}
            onChange={(e) => void cambia(e.currentTarget.checked)}
          />
          Mostra il pulsante Quiz nel sito
        </label>
      )}
      <p className="meta">Il pulsante porta a {q.data?.quizIndirizzo ?? 'quiz.trequintitrekking.it'}.</p>
    </div>
  );
}
