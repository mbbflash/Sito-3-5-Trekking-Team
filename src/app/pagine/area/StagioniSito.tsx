import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { periodoCalcolato, type Ricorrenza } from '../../../shared/stagioni';
import { api } from '../../api';
import { LinkScheda, Messaggio } from '../../componenti/Pagina';
import { MESI_L } from '../../date';
import { useFunzione } from '../../query';
import { INTERRUTTORE } from '../../componenti/interruttore';

// Calendario delle decorazioni di stagione (change tema-stagionale, spec gestione-direttivo): il direttivo accende o
// spegne ogni ricorrenza, ne cambia le date e apre l'anteprima. Pasqua e Carnevale hanno date calcolate.

interface StatoStagioni {
  calendario: Ricorrenza[];
  oggi: string;
  attiva: string | null;
}

/** "08-12" → "8 dicembre" */
const giorno = (mg: string) => `${Number(mg.slice(3))} ${(MESI_L[Number(mg.slice(0, 2)) - 1] ?? '').toLowerCase()}`;

/** Giorno e mese senza anno: le ricorrenze tornano ogni anno. Vuoto = nessuna data. */
function GiornoMese({
  etichetta,
  valore,
  cambia,
}: {
  etichetta: string;
  valore: string | null;
  cambia: (v: string | null) => void;
}) {
  const [m, g] = valore ? [valore.slice(0, 2), valore.slice(3)] : ['', ''];
  const metti = (mese: string, giorno: string) =>
    cambia(mese && giorno ? `${mese}-${giorno}` : mese || giorno ? `${mese || '01'}-${giorno || '01'}` : null);
  return (
    <fieldset className="giorno-mese">
      <legend>{etichetta}</legend>
      <select aria-label={`${etichetta}, giorno`} value={g} onChange={(e) => metti(m, e.currentTarget.value)}>
        <option value="">–</option>
        {Array.from({ length: 31 }, (_, i) => String(i + 1).padStart(2, '0')).map((x) => (
          <option key={x} value={x}>
            {Number(x)}
          </option>
        ))}
      </select>
      <select aria-label={`${etichetta}, mese`} value={m} onChange={(e) => metti(e.currentTarget.value, g)}>
        <option value="">–</option>
        {MESI_L.map((nome, i) => (
          <option key={nome} value={String(i + 1).padStart(2, '0')}>
            {nome}
          </option>
        ))}
      </select>
    </fieldset>
  );
}

export function StagioniSito() {
  const qc = useQueryClient();
  const accese = useFunzione('stagioni');
  const q = useQuery({
    queryKey: ['stagioni'],
    queryFn: () => api<StatoStagioni>('/api/admin/impostazioni/stagioni', { cache: 'no-store' }),
  });
  const [bozza, setBozza] = useState<Ricorrenza[] | null>(null);
  const [esito, setEsito] = useState<{ testo: string; ok?: boolean } | null>(null);
  const [salvo, setSalvo] = useState(false);
  // la bozza si riempie una volta sola: un nuovo caricamento non cancella quello che si sta scrivendo
  useEffect(() => {
    if (q.data) setBozza((b) => b ?? q.data.calendario);
  }, [q.data]);

  if (q.isError) return <Messaggio testo={q.error.message} />;
  if (!q.data || !bozza) return <div className="card">Carico le decorazioni…</div>;
  const anno = Number(q.data.oggi.slice(0, 4));
  const attiva = q.data.calendario.find((r) => r.chiave === q.data.attiva);

  const cambia = (chiave: string, m: Partial<Ricorrenza>) => {
    setEsito(null);
    setBozza((b) => b && b.map((r) => (r.chiave === chiave ? { ...r, ...m } : r)));
  };

  const salva = async () => {
    const calendario = Object.fromEntries(
      bozza.map((r) => [
        r.chiave,
        r.tipo === 'fissa'
          ? { acceso: r.acceso, dal: r.dal, al: r.al, ...(r.chiave === 'ricorrenza' ? { nome: r.nome } : {}) }
          : { acceso: r.acceso },
      ]),
    );
    setSalvo(true);
    try {
      const r = await api<StatoStagioni>('/api/admin/impostazioni/stagioni', { method: 'PUT', body: { calendario } });
      qc.setQueryData(['stagioni'], r);
      setBozza(r.calendario);
      await qc.invalidateQueries({ queryKey: ['impostazioni'] });
      setEsito({ testo: 'Calendario salvato: vale per tutti entro un minuto.', ok: true });
    } catch (e) {
      setEsito({ testo: e instanceof Error ? e.message : 'Errore di rete' });
    } finally {
      setSalvo(false);
    }
  };

  return (
    <div className="card stagioni-sito">
      <h3>Decorazioni di stagione</h3>
      <p className="meta">
        {!accese
          ? 'L’interruttore "Decorazioni di stagione" qui sopra è spento: nessuno le vede.'
          : attiva
            ? `Oggi si vede: ${attiva.nome}.`
            : 'Oggi non si vede nessuna decorazione.'}{' '}
        Ogni giorno vale una sola decorazione, la prima accesa in questo elenco. Se la fine viene prima
        dell&apos;inizio, il periodo continua nell&apos;anno dopo.
      </p>
      <ul className="stagioni-elenco">
        {bozza.map((r) => {
          const id = `stagione-${r.chiave}`;
          const calcolato = r.tipo !== 'fissa' ? periodoCalcolato(r.tipo, anno) : null;
          return (
            <li key={r.chiave} className={r.chiave === q.data.attiva ? 'oggi' : undefined}>
              <div className="stagione-testa">
                <label>
                  <input
                    type="checkbox"
                    {...INTERRUTTORE}
                    checked={r.acceso}
                    onChange={(e) => cambia(r.chiave, { acceso: e.currentTarget.checked })}
                    aria-describedby={id}
                  />
                  <span>
                    {/* "Inverno" c'è anche nella Lista dello zaino: il nome per i lettori di schermo lo distingue */}
                    <span className="solo-lettori">Decorazione </span>
                    {r.chiave === 'ricorrenza' ? 'Ricorrenza a scelta' : r.nome}
                  </span>
                </label>
                {r.chiave === q.data.attiva && <span className="tag verde">Oggi</span>}
                <LinkScheda a={`/?stagione=${r.decorazione}`}>
                  Anteprima<span className="solo-lettori"> di {r.nome}</span>
                </LinkScheda>
              </div>
              <p className="meta" id={id}>
                {r.descrizione}
              </p>
              {calcolato ? (
                <p className="meta">
                  Nel {anno}: dal {giorno(calcolato.dal.slice(5))} al {giorno(calcolato.al.slice(5))}, calcolato ogni
                  anno.
                </p>
              ) : (
                <div className="stagione-date">
                  {r.chiave === 'ricorrenza' && (
                    <label className="stagione-nome">
                      Nome
                      <input
                        type="text"
                        maxLength={60}
                        value={r.nome === 'Ricorrenza a scelta' ? '' : r.nome}
                        placeholder="Per esempio: Centesima uscita"
                        onChange={(e) => cambia(r.chiave, { nome: e.currentTarget.value })}
                      />
                    </label>
                  )}
                  <GiornoMese etichetta="Dal" valore={r.dal} cambia={(v) => cambia(r.chiave, { dal: v })} />
                  <GiornoMese etichetta="Al" valore={r.al} cambia={(v) => cambia(r.chiave, { al: v })} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {esito && <Messaggio testo={esito.testo} ok={esito.ok} />}
      <button type="button" className="btn" disabled={salvo} onClick={() => void salva()}>
        {salvo ? 'Salvo…' : 'Salva il calendario'}
      </button>
    </div>
  );
}
