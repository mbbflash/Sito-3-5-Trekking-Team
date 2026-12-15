import { useEffect, useState, type ReactNode } from 'react';
import { useConferma } from '../../../componenti/Conferma';
import type { Blocco } from '../../../../shared/blocchi';
import { confronta, type RigaConfronto, type StatoRiga } from '../../../../shared/confronto-blocchi';
import { testiDi } from '../../../../shared/controlli-pagina';
import { quandoRoma } from '../../../date';
import { nomeBlocco } from './catalogo';

// Storico delle versioni nell'editor (change storico-pagine, spec pagine-sito "Storico delle versioni" e
// "Confronto e ripristino"): elenco delle pubblicazioni, confronto con la versione online, anteprima e Ripristina.

export type VoceStorico = { id: number; titolo: string; nota: string | null; creato: string; autore: string | null };
export type FunzioniStorico = {
  elenco: () => Promise<VoceStorico[]>;
  leggi: (id: number) => Promise<Blocco[]>;
  /** copia la versione nella bozza e restituisce i blocchi della bozza */
  ripristina: (id: number) => Promise<Blocco[]>;
};

const messaggioDi = (e: unknown) => (e instanceof Error ? e.message : 'Errore di rete');

/** Testo semplice di un campo che può contenere la formattazione (grassetto, link). */
function piano(t: string): string {
  return (new DOMParser().parseFromString(t, 'text/html').body.textContent ?? '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__|==|\^\^|\*)(.+?)\1/g, '$2')
    .replace(/\s+/g, ' ')
    .trim();
}
const leggibile = (t: string) => {
  const s = piano(t);
  return s.length > 220 ? s.slice(0, 220) + '…' : s;
};
const CONTESTO = 50;

/** Un testo cambiato: solo il pezzo diverso evidenziato, con un po' di testo intorno. */
function Cambio({ prima, dopo, nomi }: { prima: string; dopo: string; nomi: [string, string] }) {
  const a = piano(prima);
  const b = piano(dopo);
  let inizio = 0;
  while (inizio < a.length && inizio < b.length && a[inizio] === b[inizio]) inizio++;
  let fine = 0;
  while (fine < a.length - inizio && fine < b.length - inizio && a[a.length - 1 - fine] === b[b.length - 1 - fine])
    fine++;
  // si allarga alla parola intera, per non spezzare le parole a metà
  const bordo = (t: string, i: number) => i <= 0 || i >= t.length || t[i - 1] === ' ' || t[i] === ' ';
  while (inizio > 0 && !(bordo(a, inizio) && bordo(b, inizio))) inizio--;
  while (fine > 0 && !(bordo(a, a.length - fine) && bordo(b, b.length - fine))) fine--;
  const riga = (t: string, Tag: 'del' | 'ins', nome: string) => {
    // il contesto parte e finisce a parola intera
    let da = Math.max(0, inizio - CONTESTO);
    if (da > 0) da = Math.min(inizio, t.indexOf(' ', da) + 1 || inizio);
    let al = Math.min(t.length, t.length - fine + CONTESTO);
    if (al < t.length) al = Math.max(t.length - fine, t.lastIndexOf(' ', al));
    const pezzo = t.slice(inizio, t.length - fine);
    return (
      <span className="ed-cf-riga">
        <span>{nome}</span> {da > 0 && '…'}
        {t.slice(da, inizio)}
        {pezzo && <Tag>{pezzo}</Tag>}
        {t.slice(t.length - fine, al)}
        {al < t.length && '…'}
      </span>
    );
  };
  return (
    <span className="ed-cf-cambio">
      {riga(a, 'del', nomi[0])}
      {riga(b, 'ins', nomi[1])}
    </span>
  );
}

const ETICHETTE: Record<Exclude<StatoRiga, 'uguale'>, [string, string]> = {
  aggiunto: ['Aggiunto', 'verde'],
  tolto: ['Tolto', 'rosso'],
  cambiato: ['Modificato', 'giallo'],
  spostato: ['Spostato', 'grigio'],
};

/**
 * Differenze blocco per blocco tra due versioni; i blocchi uguali sono raggruppati. `nomi` dice cosa sono le due
 * righe di un testo cambiato (per esempio "In questa versione" e "Online ora"), così il verso si legge senza dubbi.
 */
export function ElencoConfronto({ righe, nomi }: { righe: RigaConfronto[]; nomi: [string, string] }) {
  const voci: ReactNode[] = [];
  let uguali = 0;
  const chiudiUguali = (k: number) => {
    if (!uguali) return;
    voci.push(
      <li key={'u' + k} className="ed-cf-uguali">
        {uguali === 1 ? '1 blocco uguale' : `${uguali} blocchi uguali`}
      </li>,
    );
    uguali = 0;
  };
  righe.forEach((r, k) => {
    if (r.stato === 'uguale') {
      uguali++;
      return;
    }
    chiudiUguali(k);
    const b = (r.dopo ?? r.prima) as Blocco;
    const [etichetta, colore] = ETICHETTE[r.stato];
    const testo = testiDi(b).map(leggibile).find(Boolean);
    voci.push(
      <li key={k} className={'ed-cf ed-cf-' + r.stato}>
        <span className="ed-cf-testa">
          <span className={'tag ' + colore}>{etichetta}</span> <b>{nomeBlocco(b)}</b>
        </span>
        {r.stato === 'cambiato' ? (
          r.cambi.length ? (
            r.cambi.map((c, i) => <Cambio key={i} prima={c.prima} dopo={c.dopo} nomi={nomi} />)
          ) : (
            <span className="meta">Cambiate foto, link o impostazioni del blocco.</span>
          )
        ) : (
          testo && <span className={r.stato === 'tolto' ? 'ed-cf-tolto-testo' : 'meta'}>{testo}</span>
        )}
      </li>,
    );
  });
  chiudiUguali(righe.length);
  return <ol className="ed-confronto">{voci}</ol>;
}

/** Pannello a tutto schermo con le versioni pubblicate della pagina. */
export function PannelloStorico({
  storico,
  sito,
  confrontaCon,
  nomeConfronto,
  online,
  anteprima,
  chiudi,
  ripristina,
}: {
  storico: FunzioniStorico;
  sito: boolean;
  /** blocchi con cui confrontare la versione scelta (la versione online, o la bozza se la pagina non è online) */
  confrontaCon: Blocco[];
  nomeConfronto: string;
  /** confrontaCon è la versione online: la versione uguale non si ripristina */
  online: boolean;
  anteprima: (bl: Blocco[]) => ReactNode;
  chiudi: () => void;
  ripristina: (v: VoceStorico) => Promise<void>;
}) {
  const [elenco, setElenco] = useState<VoceStorico[] | null>(null);
  const chiedi = useConferma();
  const [scelta, setScelta] = useState<VoceStorico | null>(null);
  const [blocchi, setBlocchi] = useState<Blocco[] | null>(null);
  const [vista, setVista] = useState<'confronto' | 'anteprima'>('confronto');
  const [errore, setErrore] = useState('');
  const [attendo, setAttendo] = useState(false);

  useEffect(() => {
    storico
      .elenco()
      .then((l) => {
        setElenco(l);
        setScelta(l[0] ?? null);
      })
      .catch((e: unknown) => setErrore(messaggioDi(e)));
  }, [storico]);

  useEffect(() => {
    if (!scelta) return;
    let valido = true;
    setBlocchi(null);
    storico
      .leggi(scelta.id)
      .then((bl) => valido && setBlocchi(bl))
      .catch((e: unknown) => valido && setErrore(messaggioDi(e)));
    return () => {
      valido = false;
    };
  }, [storico, scelta]);

  useEffect(() => {
    const tasti = (e: KeyboardEvent) => e.key === 'Escape' && chiudi();
    document.addEventListener('keydown', tasti);
    return () => document.removeEventListener('keydown', tasti);
  }, [chiudi]);

  const righe = blocchi ? confronta(blocchi, confrontaCon) : [];
  const uguale = righe.every((r) => r.stato === 'uguale');
  // ripristinare la versione già online non cambierebbe nulla
  const giaOnline = online && !!blocchi && uguale;
  const etichettaConfronto = online ? 'Online ora' : 'Nella bozza';

  return (
    <div className="ed-anteprima ed-storico" role="dialog" aria-modal="true" aria-label="Storico delle versioni">
      <div className="ed-anteprima-banda">
        <b>Storico delle versioni</b>
        <button type="button" className="btn sec pic" onClick={chiudi}>
          Torna a modificare
        </button>
      </div>
      {errore && <div className="ed-banda err">{errore}</div>}
      <div className="ed-storico-corpo">
        <div className="ed-versioni">
          {!elenco ? (
            <p className="meta">Carico le versioni…</p>
          ) : !elenco.length ? (
            <p className="meta">Ancora nessuna versione.</p>
          ) : (
            <ol aria-label="Versioni pubblicate">
              {elenco.map((v, i) => (
                <li key={v.id}>
                  <button type="button" aria-pressed={scelta?.id === v.id} onClick={() => setScelta(v)}>
                    <b>{quandoRoma(v.creato)}</b>
                    {i === 0 && online && <span className="tag verde">Online ora</span>}
                    <span className="meta">{v.autore ?? 'Sito'}</span>
                    {v.nota && <span className="ed-versione-nota">{v.nota}</span>}
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
        <section className="ed-storico-dettaglio" aria-live="polite">
          {elenco && !elenco.length && (
            <div className="ed-storico-vuoto">
              <b>Qui troverai le versioni pubblicate</b>
              <p>Ogni volta che premi Pubblica la pagina viene salvata in questo elenco, con data, autore e nota.</p>
              <p>
                Se una modifica non ti convince potrai confrontarla con la pagina online e rimettere una versione
                precedente nella bozza.
              </p>
            </div>
          )}
          {scelta && (
            <>
              <div className="ed-storico-azioni">
                <span className="ed-vista ed-mostra" role="group" aria-label="Cosa mostrare">
                  <button type="button" aria-pressed={vista === 'confronto'} onClick={() => setVista('confronto')}>
                    Differenze
                  </button>
                  <button type="button" aria-pressed={vista === 'anteprima'} onClick={() => setVista('anteprima')}>
                    Pagina intera
                  </button>
                </span>
                <button
                  type="button"
                  className={giaOnline ? 'btn sec pic' : 'btn pic'}
                  disabled={!blocchi || attendo || giaOnline}
                  onClick={async () => {
                    const ok = await chiedi({
                      titolo: 'Rimettere questa versione nella bozza?',
                      testo: 'La bozza attuale viene sostituita. Il sito non cambia finché non premi Pubblica.',
                      conferma: 'Rimetti nella bozza',
                    });
                    if (!ok) return;
                    setAttendo(true);
                    setErrore('');
                    ripristina(scelta)
                      .catch((e: unknown) => setErrore(messaggioDi(e)))
                      .finally(() => setAttendo(false));
                  }}
                >
                  {giaOnline ? 'È la versione online' : attendo ? 'Ripristino…' : 'Ripristina questa versione'}
                </button>
              </div>
              {!blocchi ? (
                <p className="meta">Carico la versione…</p>
              ) : vista === 'confronto' ? (
                <>
                  <p>
                    {uguale
                      ? `Questa versione è uguale a ${nomeConfronto}.`
                      : `Differenze tra questa versione e ${nomeConfronto}. Se ripristini questa versione, ogni testo torna come nella riga "In questa versione".`}
                  </p>
                  {!uguale && <ElencoConfronto righe={righe} nomi={['In questa versione', etichettaConfronto]} />}
                </>
              ) : (
                <div className="ed-storico-pagina" inert>
                  <div className={'ed-pagina' + (sito ? ' ed-sito' : ' ed-uscita')}>{anteprima(blocchi)}</div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
