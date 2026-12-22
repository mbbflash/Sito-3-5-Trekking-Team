// "Com'è andata?" dopo le uscite (change gradimento-uscite, spec iscrizioni-uscite "Gradimento dopo l'uscita").
// Il voto arriva al direttivo senza nome; "Non ora" resta solo su questo dispositivo.

import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ErroreApi } from '../../api';
import { Messaggio } from '../../componenti/Pagina';
import { dataIt } from '../../date';
import { useInLinea } from '../../pwa/rete';
import { CHIAVE_NON_ORA } from '../../pwa/dispositivo';
import { useFunzione } from '../../query';

interface Domanda {
  id: number;
  titolo: string;
  data: string;
}

const VOTI: [number, string][] = [
  [1, 'Male'],
  [2, 'Così così'],
  [3, 'Bene'],
  [4, 'Molto bene'],
  [5, 'Benissimo'],
];

const rimandate = (): number[] => {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(CHIAVE_NON_ORA) ?? '[]');
    return Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number') : [];
  } catch {
    return [];
  }
};

/** Domande aperte del socio, una scheda per uscita. Niente se la funzione è spenta o senza rete. */
export function DomandeGradimento() {
  const accesa = useFunzione('gradimento');
  const inLinea = useInLinea();
  const q = useQuery({
    queryKey: ['gradimento'],
    queryFn: () => api<Domanda[]>('/api/mie/gradimento'),
    enabled: accesa && inLinea,
    retry: false,
  });
  const [nascoste, setNascoste] = useState(rimandate);
  if (!accesa || !q.data) return null;
  const nonOra = (id: number) => {
    const v = [...nascoste, id].slice(-30);
    setNascoste(v);
    try {
      localStorage.setItem(CHIAVE_NON_ORA, JSON.stringify(v));
    } catch {
      /* spazio del browser non disponibile: si nasconde solo fino al prossimo caricamento */
    }
  };
  return (
    <>
      {q.data
        .filter((d) => !nascoste.includes(d.id))
        .map((d) => (
          <DomandaUscita key={d.id} d={d} nonOra={() => nonOra(d.id)} />
        ))}
    </>
  );
}

function DomandaUscita({ d, nonOra }: { d: Domanda; nonOra: () => void }) {
  const qc = useQueryClient();
  const inLinea = useInLinea();
  const [voto, setVoto] = useState(0);
  const [errore, setErrore] = useState('');
  const [fatto, setFatto] = useState(false);
  const [invio, setInvio] = useState(false);
  const invia = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (!voto) return setErrore('Scegli un voto da 1 a 5.');
    const nota = String(new FormData(ev.currentTarget).get('nota') ?? '');
    setInvio(true);
    setErrore('');
    try {
      await api(`/api/eventi/${d.id}/gradimento`, { method: 'POST', body: { voto, nota } });
      setFatto(true);
    } catch (e) {
      setErrore(e instanceof ErroreApi ? e.message : 'Errore di rete');
    } finally {
      setInvio(false);
    }
  };
  const nome = `gradimento-${d.id}`;
  if (fatto)
    return (
      <div className="card gradimento" data-testid="gradimento">
        <Messaggio ok testo="Grazie! Il tuo voto è arrivato al direttivo senza il tuo nome." />
        <button
          type="button"
          className="btn sec pic"
          onClick={() => void qc.invalidateQueries({ queryKey: ['gradimento'] })}
        >
          Chiudi
        </button>
      </div>
    );
  return (
    <form className="card gradimento" data-testid="gradimento" onSubmit={(ev) => void invia(ev)}>
      <h3>Com&apos;è andata?</h3>
      <p className="meta gradimento-uscita">
        {d.titolo}, {dataIt(d.data)}
      </p>
      <fieldset className="gradimento-scelta">
        <legend>Il tuo voto</legend>
        <div className="gradimento-voti">
          {VOTI.map(([n, testo]) => (
            <label key={n} className={voto === n ? 'scelto' : ''}>
              <input type="radio" name={nome} value={n} checked={voto === n} onChange={() => setVoto(n)} />
              <b>{n}</b>
              <span>{testo}</span>
            </label>
          ))}
        </div>
        {/* da telefono le parole dei voti stanno solo agli estremi (le leggono comunque i lettori di schermo) */}
        <p className="gradimento-estremi" aria-hidden="true">
          <span>1 = Male</span>
          <span>5 = Benissimo</span>
        </p>
      </fieldset>
      <label htmlFor={`${nome}-nota`}>Vuoi aggiungere qualcosa? (facoltativo)</label>
      <textarea
        id={`${nome}-nota`}
        name="nota"
        maxLength={500}
        rows={2}
        placeholder="Cosa ti è piaciuto, cosa cambieresti"
      />
      <p className="meta">Il direttivo vede voti e note senza nomi.</p>
      {errore && <Messaggio testo={errore} />}
      <div className="gradimento-azioni">
        <button type="button" className="btn sec" onClick={nonOra}>
          Non ora
        </button>
        <button className="btn" disabled={!inLinea || invio}>
          Invia
        </button>
      </div>
    </form>
  );
}
