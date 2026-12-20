import { avvisa } from '../../componenti/Avvisi';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FUNZIONI, GRUPPI_FUNZIONI, GRUPPO_DI, type ChiaveFunzione } from '../../../shared/funzioni';
import { api } from '../../api';
import { Messaggio } from '../../componenti/Pagina';
import type { Impostazioni } from '../../tipi';
import { INTERRUTTORE } from '../../componenti/interruttore';

// Interruttori delle funzioni non essenziali del sito (change funzioni-attivabili). Le voci vengono da FUNZIONI in
// src/shared/funzioni.ts: una funzione nuova compare qui senza toccare questo file.

export function FunzioniSito() {
  const qc = useQueryClient();
  // come per il Quiz si legge sempre il valore vero, senza la cache di 60 secondi di /api/impostazioni
  const q = useQuery({
    queryKey: ['impostazioni', 'direttivo'],
    queryFn: () => api<Impostazioni>('/api/impostazioni', { cache: 'no-store' }),
  });
  const cambia = async (chiave: ChiaveFunzione, acceso: boolean) => {
    try {
      const r = await api<{ funzioni: Impostazioni['funzioni'] }>('/api/admin/impostazioni/funzioni', {
        method: 'PUT',
        body: { chiave, acceso },
      });
      const aggiorna = (v: Impostazioni | undefined) => (v ? { ...v, funzioni: r.funzioni } : v);
      qc.setQueryData<Impostazioni>(['impostazioni', 'direttivo'], aggiorna);
      qc.setQueryData<Impostazioni>(['impostazioni'], aggiorna);
    } catch (e) {
      avvisa(e instanceof Error ? e.message : 'Errore di rete');
    }
  };
  return (
    <div className="card funzioni-sito">
      <h3>Funzioni del sito</h3>
      <p className="meta">Accendi o spegni le funzioni in più. Il cambio vale per tutti entro un minuto.</p>
      {q.isError ? (
        <Messaggio testo={q.error.message} />
      ) : !q.data ? (
        <p className="meta">Caricamento…</p>
      ) : (
        <div className="funzioni-gruppi">
          {GRUPPI_FUNZIONI.map((g) => {
            const voci = FUNZIONI.filter((f) => GRUPPO_DI[f.chiave] === g);
            const accese = voci.filter((f) => q.data.funzioni?.[f.chiave] ?? f.predefinita).length;
            return (
              <details key={g} className="funzioni-gruppo">
                <summary>
                  <span>{g}</span>
                  <span className="meta">
                    {accese} accese su {voci.length}
                  </span>
                </summary>
                <ul className="funzioni-elenco">
                  {voci.map((f) => (
                    <li key={f.chiave}>
                      <label>
                        <input
                          type="checkbox"
                          {...INTERRUTTORE}
                          checked={q.data.funzioni?.[f.chiave] ?? f.predefinita}
                          onChange={(e) => void cambia(f.chiave, e.currentTarget.checked)}
                          aria-describedby={`funzione-${f.chiave}`}
                        />
                        <span>{f.nome}</span>
                      </label>
                      <p className="meta" id={`funzione-${f.chiave}`}>
                        {f.descrizione}
                      </p>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
      )}
    </div>
  );
}
