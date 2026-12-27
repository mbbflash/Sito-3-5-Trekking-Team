import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, messaggioDi } from '../../api';
import { Messaggio } from '../../componenti/Pagina';
import { CHE_SCADONO, GUIDA_CHIAVI, IMPOSTAZIONI, SENZA_SCADENZA, type ChiaveSpiegata } from '../../chiavi-sito';
import { useAvvisiTecnici, useFunzione } from '../../query';
import {
  giorniA,
  MAX_CHIAVI,
  MAX_DESTINATARI,
  MAX_NOME_CHIAVE,
  MAX_NOTA_CHIAVE,
  PRIMO_AVVISO,
  quandoScade,
  type StatoAvvisiTecnici,
} from '../../../shared/avvisi-tecnici';

// Card "Avvisi tecnici" in Impostazioni (change avvisi-chiavi-in-scadenza, spec gestione-direttivo): le chiavi del sito
// con la data in cui scadono e gli indirizzi che ricevono scadenze, errori nuovi e riepilogo del lunedì. In fondo, in sola
// lettura, le chiavi senza scadenza e le altre impostazioni segrete (change spiegazione-chiavi).

interface Riga {
  id: number;
  nome: string;
  scade: string;
  nota: string;
}
interface Campi {
  righe: Riga[];
  destinatari: string;
}

let ultimoId = 0;
const rigaNuova = (nome = '', scade = '', nota = ''): Riga => ({ id: ++ultimoId, nome, scade, nota });
const spiegata = (nome: string) => CHE_SCADONO.find((k) => k.nomi.includes(nome.trim().toUpperCase()));
const inCampi = (d: StatoAvvisiTecnici): Campi => ({
  righe: d.chiavi.map((k) => rigaNuova(k.nome, k.scade, k.nota)),
  destinatari: d.destinatari.join('\n'),
});
const inDati = (c: Campi) => ({
  chiavi: c.righe.map(({ nome, scade, nota }) => ({ nome, scade, ...(nota && !spiegata(nome) && { nota }) })),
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

function Spiegazione({ k, seManca }: { k: ChiaveSpiegata; seManca: string }) {
  return (
    <dl className="chiave-spiegata">
      <dt>A cosa serve</dt>
      <dd>{k.serve}</dd>
      <dt>Dove è salvata</dt>
      <dd>{k.dove}</dd>
      <dt>{seManca}</dt>
      <dd>{k.senza}</dd>
      <dt>Rinnovo</dt>
      <dd>
        {k.rinnovo.startsWith('#') ? (
          <a href={GUIDA_CHIAVI + k.rinnovo} target="_blank" rel="noopener">
            Passi per rinnovarla<span className="solo-lettori"> ({k.nomi.join(', ')})</span>
          </a>
        ) : (
          k.rinnovo
        )}
      </dd>
    </dl>
  );
}

/** In sola lettura: nomi e uso di quello che il sito tiene segreto, mai i valori. */
function AltriSegreti() {
  return (
    <div className="avvisi-tecnici">
      <h3>Gli altri secret del sito</h3>
      <p className="meta">
        Non scadono e non c&apos;è niente da compilare. I valori da qui non si vedono.{' '}
        <a href={`${GUIDA_CHIAVI}#segreti`} target="_blank" rel="noopener">
          Guida completa a chiavi e secret
        </a>
      </p>
      <div className="funzioni-gruppi">
        <details className="funzioni-gruppo">
          <summary>
            <span>Chiavi senza scadenza</span>
            <span className="meta">Google, email, firme, anti-robot e primo avvio</span>
          </summary>
          {SENZA_SCADENZA.map((k) => (
            <section key={k.nomi[0]} className="chiave-fissa">
              <h4>{k.nomi.join(', ')}</h4>
              <Spiegazione k={k} seManca="Se manca o è sbagliata" />
            </section>
          ))}
        </details>
        <details className="funzioni-gruppo">
          <summary>
            <span>Impostazioni salvate come secret</span>
            <span className="meta">Fogli, cartelle, account e caselle</span>
          </summary>
          <p className="meta">Non sono chiavi e non si rinnovano: si cambiano solo se cambia quello che indicano.</p>
          <dl className="impostazioni-segrete">
            {IMPOSTAZIONI.map((k) => (
              <div key={k.nomi[0]}>
                <dt>{k.nomi.join(', ')}</dt>
                <dd>{k.contiene}</dd>
              </div>
            ))}
          </dl>
        </details>
      </div>
    </div>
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
    <>
      <form className="avvisi-tecnici" onSubmit={(e) => void salva(e)} aria-label="Avvisi tecnici">
        <h3>Chiavi in scadenza</h3>
        <p className="meta">
          Le chiavi che il sito usa per parlare con altri servizi. Un mese e una settimana prima della data parte
          un&apos;email. Scrivi solo il nome, mai il valore della chiave.
          {!accesi && ' Ora queste email sono spente in "Funzioni del sito".'}
        </p>
        {!c.righe.length && <p>Nessuna chiave in elenco.</p>}
        {c.righe.map((r, i) => {
          const k = spiegata(r.nome);
          return (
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
              <Scadenza scade={r.scade} oggi={oggi} />
              {k ? (
                <Spiegazione k={k} seManca="Se scade" />
              ) : (
                <div className="chiave-nota">
                  <label htmlFor={`${id}-a-${r.id}`}>A cosa serve (facoltativo)</label>
                  <input
                    id={`${id}-a-${r.id}`}
                    aria-describedby={`${id}-a-${r.id}-aiuto`}
                    maxLength={MAX_NOTA_CHIAVE}
                    autoComplete="off"
                    value={r.nota}
                    onChange={(e) => cambiaRiga({ ...r, nota: e.target.value })}
                  />
                  <p className="meta" id={`${id}-a-${r.id}-aiuto`}>
                    Una nota per chi verrà dopo: cosa fa e dove è salvata, mai il valore.
                  </p>
                </div>
              )}
            </fieldset>
          );
        })}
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
      <AltriSegreti />
    </>
  );
}
