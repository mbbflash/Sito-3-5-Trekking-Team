// Finestra di conferma per le azioni che non si possono annullare (change conferme-azioni-irreversibili, spec
// interfaccia "Conferma delle azioni irreversibili"). Prende il posto di confirm() del browser: stessa grafica delle
// altre finestre, focus su "Annulla" così un Invio per sbaglio non conferma, e per le azioni più pesanti una spunta
// che accende il pulsante.
//
// Uso: const chiedi = useConferma(); if (!(await chiedi({ titolo: 'Eliminare…?', conferma: 'Elimina' }))) return;

import { createContext, useCallback, useContext, useId, useRef, useState, type ReactNode } from 'react';
import { Modale } from './Pagina';

export interface RichiestaConferma {
  /** domanda breve, titolo della finestra */
  titolo: string;
  /** cosa succede e cosa non si può annullare */
  testo?: ReactNode;
  /** verbo dell'azione sul pulsante; predefinito "Conferma" */
  conferma?: string;
  /** pulsante rosso, per le cancellazioni */
  pericolo?: boolean;
  /** livello forte: il pulsante si accende solo con la spunta (true per il testo predefinito) */
  spunta?: boolean | string;
  /** contenuto in più sotto il testo, per esempio l'elenco dei destinatari */
  dettagli?: ReactNode;
}

export const SPUNTA_PREDEFINITA = 'Ho controllato e so che non si può annullare';

type Chiedi = (r: RichiestaConferma) => Promise<boolean>;

/** Classi dei pulsanti e della finestra: quelle del sito, oppure quelle del quiz (Tailwind). */
export interface ClassiConferma {
  primario: string;
  secondario: string;
  pericolo: string;
  velo?: string;
  finestra?: string;
}

const CLASSI_SITO: ClassiConferma = { primario: 'btn', secondario: 'btn sec', pericolo: 'btn conferma-pericolo' };

const Contesto = createContext<Chiedi | null>(null);

/** Chiede conferma con la finestra del sito; risponde true solo se si preme il pulsante dell'azione. */
export function useConferma(): Chiedi {
  const chiedi = useContext(Contesto);
  if (!chiedi) throw new Error('useConferma senza ConfermaProvider');
  return chiedi;
}

interface Aperta extends RichiestaConferma {
  rispondi: (ok: boolean) => void;
}

export function ConfermaProvider({ children, classi = CLASSI_SITO }: { children: ReactNode; classi?: ClassiConferma }) {
  const [aperta, setAperta] = useState<Aperta | null>(null);
  const occupata = useRef(false);
  const chiedi = useCallback<Chiedi>(
    (r) =>
      new Promise<boolean>((risolvi) => {
        // una finestra alla volta: una seconda richiesta mentre la prima è aperta vale "no"
        if (occupata.current) return risolvi(false);
        occupata.current = true;
        setAperta({
          ...r,
          rispondi: (ok) => {
            occupata.current = false;
            setAperta(null);
            risolvi(ok);
          },
        });
      }),
    [],
  );
  return (
    <Contesto.Provider value={chiedi}>
      {children}
      {aperta && <FinestraConferma r={aperta} classi={classi} />}
    </Contesto.Provider>
  );
}

function FinestraConferma({ r, classi }: { r: Aperta; classi: ClassiConferma }) {
  const [spuntata, setSpuntata] = useState(false);
  const idSpunta = useId();
  const idTesto = useId();
  const forte = !!r.spunta;
  const annulla = useCallback(() => r.rispondi(false), [r]);
  return (
    <Modale
      chiudi={annulla}
      fuoco="[data-annulla]"
      descrizione={r.testo ? idTesto : undefined}
      classi={classi.velo && classi.finestra ? { velo: classi.velo, finestra: classi.finestra } : undefined}
    >
      <div className="conferma" data-testid="conferma">
        <h2>{r.titolo}</h2>
        {r.testo && (
          <div className="conferma-testo" id={idTesto}>
            {r.testo}
          </div>
        )}
        {r.dettagli}
        {forte && (
          <label className="conferma-spunta" htmlFor={idSpunta}>
            <input id={idSpunta} type="checkbox" checked={spuntata} onChange={(e) => setSpuntata(e.target.checked)} />
            <span>{typeof r.spunta === 'string' ? r.spunta : SPUNTA_PREDEFINITA}</span>
          </label>
        )}
        <div className="conferma-pulsanti">
          <button type="button" className={classi.secondario} data-annulla onClick={annulla}>
            Annulla
          </button>
          <button
            type="button"
            className={r.pericolo ? classi.pericolo : classi.primario}
            disabled={forte && !spuntata}
            onClick={() => r.rispondi(true)}
          >
            {r.conferma ?? 'Conferma'}
          </button>
        </div>
      </div>
    </Modale>
  );
}

/** Per `chiedi(...).then(se(() => azione()))`: esegue l'azione solo se la risposta è sì. */
export const se =
  (fai: () => unknown) =>
  (ok: boolean): void => {
    if (ok) void fai();
  };
