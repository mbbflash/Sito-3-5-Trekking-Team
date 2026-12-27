import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, messaggioDi } from '../../api';
import { Messaggio } from '../../componenti/Pagina';
import { GUIDA_CHIAVI, IMPOSTAZIONI, SENZA_SCADENZA, testiDiPartenza } from '../../chiavi-sito';
import { useAvvisiTecnici, useFunzione } from '../../query';
import {
  controllaAvvisiTecnici,
  giorniA,
  MAX_CHIAVI,
  MAX_DESTINATARI,
  MAX_NOME_CHIAVE,
  MAX_TESTO_CHIAVE,
  PRIMO_AVVISO,
  quandoScade,
  type AvvisiTecnici as Dati,
  type ElencoSegreti,
  type TestiChiave,
  type VoceSegreta,
} from '../../../shared/avvisi-tecnici';

// Card "Avvisi tecnici" in Impostazioni (change avvisi-chiavi-in-scadenza, spec gestione-direttivo): le chiavi del sito
// con la data in cui scadono e gli indirizzi che ricevono scadenze, errori nuovi e riepilogo del lunedì. In fondo, senza
// data, gli altri secret. Le spiegazioni di partenza sono nel codice, quelle scritte qui prevalgono (change
// secret-modificabili).

interface Riga extends VoceSegreta {
  id: number;
  scade: string;
  /** la spiegazione è in modifica */
  aperta: boolean;
}
interface Campi {
  chiavi: Riga[];
  fisse: Riga[];
  impostazioni: Riga[];
  destinatari: string;
}
type Etichette = Partial<Record<keyof TestiChiave, string>>;

const VUOTI: TestiChiave = { serve: '', dove: '', senza: '', rinnovo: '' };
const PARTENZA = { fisse: SENZA_SCADENZA, impostazioni: IMPOSTAZIONI };
const chiave = (senza: string): Etichette => ({
  serve: 'A cosa serve',
  dove: 'Dove è salvata',
  senza,
  rinnovo: 'Rinnovo',
});

let ultimoId = 0;
const riga = (v: VoceSegreta & { scade?: string }): Riga => ({ scade: '', aperta: false, ...v, id: ++ultimoId });
/** Le voci di partenza che non sono tra quelle date. */
const mancanti = (quale: keyof typeof PARTENZA, voci: { nome: string }[]) => {
  const nomi = new Set(voci.map((v) => v.nome.trim().toUpperCase()));
  return PARTENZA[quale].filter((p) => !nomi.has(p.nome)).map(({ nome }) => ({ nome }));
};
const inRighe = (quale: keyof typeof PARTENZA, e: ElencoSegreti = { voci: [], tolte: [] }) =>
  [...e.voci, ...mancanti(quale, [...e.voci, ...e.tolte.map((nome) => ({ nome }))])].map(riga);
const inCampi = (d: Dati): Campi => ({
  chiavi: d.chiavi.map(riga),
  fisse: inRighe('fisse', d.fisse),
  impostazioni: inRighe('impostazioni', d.impostazioni),
  destinatari: d.destinatari.join('\n'),
});
const inVoce = ({ nome, testi }: Riga): VoceSegreta => ({ nome, ...(testi && { testi }) });
const inElenco = (quale: keyof typeof PARTENZA, righe: Riga[]): ElencoSegreti => ({
  voci: righe.map(inVoce),
  tolte: mancanti(quale, righe).map((v) => v.nome),
});
const inDati = (c: Campi): Dati => ({
  chiavi: c.chiavi.map((r) => ({ ...inVoce(r), scade: r.scade })),
  destinatari: c.destinatari.split(/[\s,;]+/).filter(Boolean),
  fisse: inElenco('fisse', c.fisse),
  impostazioni: inElenco('impostazioni', c.impostazioni),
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

/** Le righe scritte di una spiegazione; un rinnovo che è un indirizzo diventa un link. */
function Spiegazione({ nome, testi, etichette }: { nome: string; testi: TestiChiave; etichette: Etichette }) {
  const scritte = (Object.keys(etichette) as (keyof TestiChiave)[]).filter((k) => testi[k]);
  if (!scritte.length) return null;
  return (
    <dl className="chiave-spiegata">
      {scritte.map((k) => (
        <div key={k}>
          <dt>{etichette[k]}</dt>
          <dd>
            {k === 'rinnovo' && /^https:\/\/\S+$/.test(testi[k]) ? (
              <a href={testi[k]} target="_blank" rel="noopener noreferrer">
                Passi per rinnovarla<span className="solo-lettori"> ({nome})</span>
              </a>
            ) : (
              testi[k]
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function VoceModificabile({
  r,
  titolo,
  etichette,
  oggi,
  cambia,
  togli,
}: {
  r: Riga;
  titolo: string;
  etichette: Etichette;
  /** solo per le chiavi che scadono */
  oggi?: string;
  cambia: (r: Riga) => void;
  togli: () => void;
}) {
  const id = useId();
  const partenza = testiDiPartenza(r.nome);
  const testi = r.testi ?? partenza ?? VUOTI;
  return (
    <fieldset className={`avvisi-chiave${oggi ? '' : ' senza-data'}`}>
      <legend className="solo-lettori">{titolo}</legend>
      <div>
        <label htmlFor={`${id}-n`}>Nome</label>
        <textarea
          id={`${id}-n`}
          required
          // dove il campo non cresce da solo con il testo: circa 26 lettere per riga su un telefono
          rows={Math.ceil(r.nome.length / 26) || 1}
          maxLength={MAX_NOME_CHIAVE}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoFocus={!r.nome && !r.scade}
          value={r.nome}
          onChange={(e) => cambia({ ...r, nome: e.target.value.replace(/\n/g, ' ') })}
        />
      </div>
      {oggi && (
        <div>
          <label htmlFor={`${id}-s`}>Scade il</label>
          <input
            id={`${id}-s`}
            type="date"
            required
            value={r.scade}
            onChange={(e) => cambia({ ...r, scade: e.target.value })}
          />
        </div>
      )}
      <button type="button" className="btn sec pic" onClick={togli}>
        Togli<span className="solo-lettori"> {r.nome || titolo}</span>
      </button>
      {oggi && <Scadenza scade={r.scade} oggi={oggi} />}
      {r.aperta ? (
        <div className="chiave-testi">
          {(Object.keys(etichette) as (keyof TestiChiave)[]).map((k, i) => (
            <div key={k}>
              <label htmlFor={`${id}-${k}`}>{etichette[k]}</label>
              <textarea
                id={`${id}-${k}`}
                aria-describedby={k === 'rinnovo' ? `${id}-aiuto` : undefined}
                rows={2}
                maxLength={MAX_TESTO_CHIAVE}
                autoFocus={i === 0 && Boolean(r.nome)}
                value={testi[k]}
                onChange={(e) => cambia({ ...r, testi: { ...testi, [k]: e.target.value } })}
              />
              {k === 'rinnovo' && (
                <p className="meta" id={`${id}-aiuto`}>
                  Due parole, oppure l&apos;indirizzo di una pagina con i passi.
                </p>
              )}
            </div>
          ))}
        </div>
      ) : (
        <Spiegazione nome={r.nome} testi={testi} etichette={etichette} />
      )}
      <div className="chiave-comandi">
        <button
          type="button"
          className="link"
          aria-expanded={r.aperta}
          onClick={() => cambia({ ...r, aperta: !r.aperta })}
        >
          {r.aperta ? 'Chiudi la modifica' : 'Modifica la spiegazione'}
          <span className="solo-lettori"> di {r.nome || titolo}</span>
        </button>
        {r.testi && partenza && (
          <button type="button" className="link" onClick={() => cambia({ ...r, testi: undefined })}>
            Torna al testo di partenza<span className="solo-lettori"> di {r.nome}</span>
          </button>
        )}
      </div>
    </fieldset>
  );
}

function Elenco({
  righe,
  cambia,
  titolo,
  aggiungi,
  children,
  ...voce
}: {
  righe: Riga[];
  cambia: (righe: Riga[]) => void;
  /** "Chiave": ogni voce si chiama "Chiave 1", "Chiave 2"… */
  titolo: string;
  aggiungi: string;
  etichette: Etichette;
  oggi?: string;
  /** altri pulsanti accanto ad "Aggiungi" */
  children?: ReactNode;
}) {
  const pulsante = useRef<HTMLButtonElement>(null);
  return (
    <>
      {!righe.length && <p>Nessuna voce in elenco.</p>}
      {righe.map((r, i) => (
        <VoceModificabile
          key={r.id}
          {...voce}
          r={r}
          titolo={`${titolo} ${i + 1}`}
          cambia={(nuova) => cambia(righe.map((x) => (x.id === r.id ? nuova : x)))}
          togli={() => {
            cambia(righe.filter((x) => x.id !== r.id));
            pulsante.current?.focus();
          }}
        />
      ))}
      <div className="chiave-comandi">
        <button
          ref={pulsante}
          type="button"
          className="btn sec pic"
          disabled={righe.length >= MAX_CHIAVI}
          onClick={() => cambia([...righe, { ...riga({ nome: '' }), aperta: true }])}
        >
          {aggiungi}
        </button>
        {children}
      </div>
    </>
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
  useEffect(() => {
    if (q.data && !c) setC(inCampi(q.data));
  }, [q.data, c]);

  if (q.isError) return <Messaggio testo={messaggioDi(q.error)} />;
  if (!q.data || !c) return <p className="meta">Carico gli avvisi tecnici…</p>;
  const { oggi, riserva } = q.data;
  const dati = inDati(c);
  const cambiato = JSON.stringify(dati) !== JSON.stringify(inDati(inCampi(q.data)));
  const cambia = (nuovi: Partial<Campi>) => {
    setSalvato(false);
    setC({ ...c, ...nuovi });
  };

  const salva = async (e: FormEvent) => {
    e.preventDefault();
    // prima qui: se qualcuno ha incollato il valore di una chiave, non esce dal browser
    const r = controllaAvvisiTecnici(dati);
    if ('errore' in r) {
      setErrore(r.errore);
      return;
    }
    setInvio(true);
    setErrore('');
    try {
      const nuovi = await api<typeof q.data>('/api/admin/avvisi-tecnici', { method: 'PUT', body: r.dati });
      qc.setQueryData(['admin', 'avvisi-tecnici'], nuovi);
      setC(inCampi(nuovi));
      setSalvato(true);
    } catch (err) {
      setErrore(messaggioDi(err));
    } finally {
      setInvio(false);
    }
  };

  const sezione = (
    quale: keyof typeof PARTENZA,
    titolo: string,
    aiuto: string,
    etichette: Etichette,
    [voce, aggiungi]: [string, string],
  ) => {
    const tolte = mancanti(quale, c[quale]);
    return (
      // un campo obbligatorio vuoto in una sezione chiusa non si vedrebbe: la sezione si apre
      <details className="funzioni-gruppo" onInvalidCapture={(e) => (e.currentTarget.open = true)}>
        <summary>
          <span>{titolo}</span>
          <span className="meta">{aiuto}</span>
        </summary>
        <Elenco
          righe={c[quale]}
          cambia={(righe) => cambia({ [quale]: righe })}
          titolo={voce}
          aggiungi={aggiungi}
          etichette={etichette}
        >
          {tolte.length > 0 && (
            <button
              type="button"
              className="link"
              onClick={() => cambia({ [quale]: [...c[quale], ...tolte.map(riga)] })}
            >
              {tolte.length === 1 ? 'Rimetti la voce tolta' : `Rimetti le ${tolte.length} voci tolte`}
            </button>
          )}
        </Elenco>
      </details>
    );
  };

  return (
    <form className="avvisi-tecnici" onSubmit={(e) => void salva(e)} aria-label="Avvisi tecnici">
      <h3>Chiavi in scadenza</h3>
      <p className="meta">
        Le chiavi che il sito usa per parlare con altri servizi. Un mese e una settimana prima della data parte
        un&apos;email. Scrivi nome e spiegazione, mai il valore della chiave.
        {!accesi && ' Ora queste email sono spente in "Funzioni del sito".'}
      </p>
      <Elenco
        righe={c.chiavi}
        cambia={(chiavi) => cambia({ chiavi })}
        titolo="Chiave"
        aggiungi="Aggiungi una chiave"
        etichette={chiave('Se scade')}
        oggi={oggi}
      />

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

      <h3>Gli altri secret del sito</h3>
      <p className="meta">
        Non scadono, quindi niente data e niente email. Qui cambi solo nomi e spiegazioni; i valori restano dove sono
        salvati e non vanno mai scritti qui.{' '}
        <a href={`${GUIDA_CHIAVI}#segreti`} target="_blank" rel="noopener">
          Guida completa a chiavi e secret
        </a>
      </p>
      <div className="funzioni-gruppi">
        {sezione(
          'fisse',
          'Chiavi senza scadenza',
          'Google, email, firme, anti-robot e primo avvio',
          chiave('Se manca o è sbagliata'),
          ['Chiave senza scadenza', 'Aggiungi una chiave senza scadenza'],
        )}
        {sezione(
          'impostazioni',
          'Impostazioni salvate come secret',
          'Fogli, cartelle, account e caselle',
          { serve: 'Che cosa contiene' },
          ['Impostazione', "Aggiungi un'impostazione"],
        )}
      </div>

      <div className={`avvisi-salva${cambiato ? ' in-vista' : ''}`}>
        {errore && <Messaggio testo={errore} />}
        <div className="guida-salva">
          <button className="btn" disabled={!cambiato || invio}>
            {invio ? 'Salvo…' : 'Salva gli avvisi'}
          </button>
          <span className="meta" aria-live="polite">
            {salvato ? 'Salvati.' : cambiato ? 'Modifiche non salvate.' : ''}
          </span>
        </div>
      </div>
    </form>
  );
}
