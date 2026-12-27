import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, messaggioDi } from '../../api';
import { Messaggio } from '../../componenti/Pagina';
import { useAvvisiTecnici, useFunzione } from '../../query';
import {
  giorniA,
  MAX_CHIAVI,
  MAX_DESTINATARI,
  MAX_NOME_CHIAVE,
  PRIMO_AVVISO,
  quandoScade,
  type StatoAvvisiTecnici,
} from '../../../shared/avvisi-tecnici';

// Card "Avvisi tecnici" in Impostazioni (change avvisi-chiavi-in-scadenza, spec gestione-direttivo): le chiavi del sito
// con la data in cui scadono e gli indirizzi che ricevono scadenze, errori nuovi e riepilogo del lunedì.

interface Riga {
  id: number;
  nome: string;
  scade: string;
}
interface Campi {
  righe: Riga[];
  destinatari: string;
}

let ultimoId = 0;
const rigaNuova = (nome = '', scade = ''): Riga => ({ id: ++ultimoId, nome, scade });
const inCampi = (d: StatoAvvisiTecnici): Campi => ({
  righe: d.chiavi.map((k) => rigaNuova(k.nome, k.scade)),
  destinatari: d.destinatari.join('\n'),
});
const inDati = (c: Campi) => ({
  chiavi: c.righe.map(({ nome, scade }) => ({ nome, scade })),
  destinatari: c.destinatari.split(/[\s,;]+/).filter(Boolean),
});

function Scadenza({ scade, oggi }: { scade: string; oggi: string }) {
  if (!scade) return null;
  const giorni = giorniA(scade, oggi);
  return (
    <span className={`tag ${giorni < 0 ? 'errore' : giorni <= PRIMO_AVVISO ? 'attenzione' : 'dato'}`}>
      {quandoScade(giorni)}
    </span>
  );
}

export function AvvisiTecnici() {
  const id = useId();
  const qc = useQueryClient();
  const q = useAvvisiTecnici(true);
  const accesi = useFunzione('avvisi_scadenze');
  const [c, setC] = useState<Campi | null>(null);
  const [errore, setErrore] = useState('');
  const [salvato, setSalvato] = useState(false);
  const [invio, setInvio] = useState(false);
  const aggiungi = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (q.data && !c) setC(inCampi(q.data));
  }, [q.data, c]);

  if (q.isError) return <Messaggio testo={messaggioDi(q.error)} />;
  if (!q.data || !c) return <p className="meta">Carico gli avvisi tecnici…</p>;
  const { oggi, riserva } = q.data;
  const dati = inDati(c);
  const cambiato = JSON.stringify(dati) !== JSON.stringify({ chiavi: q.data.chiavi, destinatari: q.data.destinatari });
  const cambia = (nuovi: Partial<Campi>) => {
    setSalvato(false);
    setC({ ...c, ...nuovi });
  };
  const cambiaRiga = (r: Riga) => cambia({ righe: c.righe.map((x) => (x.id === r.id ? r : x)) });

  const salva = async (e: FormEvent) => {
    e.preventDefault();
    setInvio(true);
    setErrore('');
    try {
      const r = await api<StatoAvvisiTecnici>('/api/admin/avvisi-tecnici', { method: 'PUT', body: dati });
      qc.setQueryData(['admin', 'avvisi-tecnici'], r);
      setC(inCampi(r));
      setSalvato(true);
    } catch (err) {
      setErrore(messaggioDi(err));
    } finally {
      setInvio(false);
    }
  };

  return (
    <form className="avvisi-tecnici" onSubmit={(e) => void salva(e)} aria-label="Avvisi tecnici">
      <h3>Chiavi in scadenza</h3>
      <p className="meta">
        Le chiavi che il sito usa per parlare con altri servizi. Un mese e una settimana prima della data parte
        un&apos;email. Scrivi solo il nome, mai il valore della chiave.
        {!accesi && ' Ora queste email sono spente in "Funzioni del sito".'}
      </p>
      {!c.righe.length && <p>Nessuna chiave in elenco.</p>}
      {c.righe.map((r, i) => (
        <fieldset key={r.id} className="avvisi-chiave">
          <legend className="solo-lettori">Chiave {i + 1}</legend>
          <div>
            <label htmlFor={`${id}-n-${r.id}`}>Nome</label>
            <input
              id={`${id}-n-${r.id}`}
              required
              maxLength={MAX_NOME_CHIAVE}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              autoFocus={!r.nome && !r.scade}
              value={r.nome}
              onChange={(e) => cambiaRiga({ ...r, nome: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor={`${id}-s-${r.id}`}>Scade il</label>
            <input
              id={`${id}-s-${r.id}`}
              type="date"
              required
              value={r.scade}
              onChange={(e) => cambiaRiga({ ...r, scade: e.target.value })}
            />
          </div>
          <Scadenza scade={r.scade} oggi={oggi} />
          <button
            type="button"
            className="btn sec pic"
            onClick={() => {
              cambia({ righe: c.righe.filter((x) => x.id !== r.id) });
              aggiungi.current?.focus();
            }}
          >
            Togli<span className="solo-lettori"> {r.nome || `la chiave ${i + 1}`}</span>
          </button>
        </fieldset>
      ))}
      <button
        ref={aggiungi}
        type="button"
        className="btn sec pic"
        disabled={c.righe.length >= MAX_CHIAVI}
        onClick={() => cambia({ righe: [...c.righe, rigaNuova()] })}
      >
        Aggiungi una chiave
      </button>

      <h3>
        <label htmlFor={`${id}-dest`}>Chi riceve gli avvisi</label>
      </h3>
      <p className="meta" id={`${id}-dest-aiuto`}>
        Chiavi in scadenza, errori nuovi del sito e riepilogo del lunedì. Un indirizzo per riga, al massimo{' '}
        {MAX_DESTINATARI}. {!dati.destinatari.length && `Finché è vuoto arrivano a ${riserva.join(', ')}.`}
      </p>
      <textarea
        id={`${id}-dest`}
        aria-describedby={`${id}-dest-aiuto`}
        rows={4}
        inputMode="email"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={c.destinatari}
        onChange={(e) => cambia({ destinatari: e.target.value })}
      />
      {errore && <Messaggio testo={errore} />}
      <div className="guida-salva">
        <button className="btn" disabled={!cambiato || invio}>
          {invio ? 'Salvo…' : 'Salva gli avvisi'}
        </button>
        <span className="meta" aria-live="polite">
          {salvato ? 'Salvati.' : cambiato ? 'Modifiche non salvate.' : ''}
        </span>
      </div>
    </form>
  );
}
