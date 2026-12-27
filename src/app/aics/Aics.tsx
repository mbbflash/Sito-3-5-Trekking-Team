// Stato AICS delle richieste e segnalibro per il portale AICS (change attivazione-assicurazione-aics, spec aics).
// Il sito non parla mai con AICS: prepara i dati per gli appunti e registra cosa ha fatto il direttivo.
import { avvisa } from '../componenti/Avvisi';
import { useEffect, useRef, useState } from 'react';
import { useConferma } from '../componenti/Conferma';
import { datiAics, testoAppuntiAics } from '../../shared/aics';
import { api, ErroreApi, messaggioDi } from '../api';
import { giorno, giornoRoma } from '../date';
import type { Richiesta } from '../tipi';

/** La richiesta va su AICS: partecipante approvata, con i dati anagrafici o già segnata. */
export const vaSuAics = (x: Richiesta): boolean =>
  x.stato === 'approvata' && (x.tessera || 'partecipante') === 'partecipante' && !!(x.codice_fiscale || x.aics);

const dataCorta = (utc: string) => giorno(giornoRoma(utc)).toLocaleDateString('it-IT');

export function CellaAics({ x, aggiorna }: { x: Richiesta; aggiorna: () => Promise<unknown> }) {
  const [nota, setNota] = useState('');
  const [occupato, setOccupato] = useState(false);
  const chiedi = useConferma();
  if (!vaSuAics(x)) return null;

  const segna = async (azione: 'fatto' | 'annulla') => {
    const ok = await chiedi(
      azione === 'fatto'
        ? {
            titolo: `Segnare ${x.nome} ${x.cognome} come inserito su AICS?`,
            testo: 'Fallo solo dopo aver premuto Conferma sul portale AICS.',
            conferma: 'Segna come inserito',
          }
        : { titolo: `Togliere il segno "fatto su AICS" a ${x.nome} ${x.cognome}?`, conferma: 'Togli il segno' },
    );
    if (!ok) return;
    setOccupato(true);
    try {
      await api(`/api/admin/richieste/${x.id}/aics`, { method: 'POST', body: { azione } });
      setNota('');
      await aggiorna();
    } catch (e) {
      avvisa(messaggioDi(e));
    }
    setOccupato(false);
  };

  const compila = async () => {
    setOccupato(true);
    try {
      const { CATASTALI } = await import('./catastali');
      const esito = datiAics(x, CATASTALI);
      if (!esito.ok) {
        avvisa(esito.errore);
        return;
      }
      const data = esito.avvisi.find((a) => a.startsWith('La data'));
      if (
        data &&
        !(await chiedi({
          titolo: 'Copiare lo stesso i dati con la data della richiesta?',
          testo: data,
          conferma: 'Copia i dati',
        }))
      )
        return;
      await navigator.clipboard.writeText(testoAppuntiAics(esito.dati));
      const altri = esito.avvisi.filter((a) => a !== data);
      setNota(
        'Dati copiati. Sul portale AICS apri Soci > Nuovo socio e premi il segnalibro "Compila AICS".' +
          (altri.length ? ' ' + altri.join(' ') : ''),
      );
      // solo per il registro: se non riesce i dati sono comunque negli appunti
      await api(`/api/admin/richieste/${x.id}/aics`, { method: 'POST', body: { azione: 'copiato' } });
    } catch (e) {
      avvisa(e instanceof ErroreApi ? e.message : 'Non riesco a copiare negli appunti: riprova da un computer.');
    } finally {
      setOccupato(false);
    }
  };

  if (x.aics)
    return (
      <div className="aics">
        <span className="tag ok">AICS: fatto il {dataCorta(x.aics)}</span>{' '}
        <button className="btn sec pic" disabled={occupato} onClick={() => void segna('annulla')}>
          Annulla
        </button>
      </div>
    );
  return (
    <div className="aics">
      <span className="tag terra">AICS: da fare</span>
      <br />
      {x.codice_fiscale && (
        <button className="btn pic" disabled={occupato} onClick={() => void compila()}>
          Compila AICS
        </button>
      )}{' '}
      <button className="btn sec pic" disabled={occupato} onClick={() => void segna('fatto')}>
        Fatto su AICS
      </button>
      {nota && (
        <p className="meta" role="status">
          {nota}
        </p>
      )}
    </div>
  );
}

/** Spiegazione e link del segnalibro da trascinare nella barra dei preferiti. */
export function SegnalibroAics() {
  const link = useRef<HTMLAnchorElement>(null);
  const [codice, setCodice] = useState('');
  const [copiato, setCopiato] = useState(false);
  useEffect(() => {
    // React blocca gli href "javascript:": il link si imposta qui, solo su questo elemento
    void import('./segnalibro').then(({ LINK_SEGNALIBRO }) => {
      link.current?.setAttribute('href', LINK_SEGNALIBRO);
      setCodice(LINK_SEGNALIBRO);
    });
  }, []);
  const copia = async () => {
    try {
      await navigator.clipboard.writeText(codice);
      setCopiato(true);
    } catch {
      avvisa('Non riesco a copiare: tieni premuto sul link e scegli "Copia indirizzo".');
    }
  };
  return (
    <details className="card" id="segnalibro-aics">
      <summary>
        <b>Segnalibro AICS</b>: come si inserisce un nuovo socio sul portale AICS
      </summary>
      <p>
        Il segnalibro compila il modulo <b>Nuovo socio</b> del portale AICS con i dati della richiesta. Funziona da
        computer (Chrome, Edge, Firefox) e non salva mai nulla da solo: il clic su Conferma resta vostro.
      </p>
      <ol>
        <li>
          Una volta sola: trascina questo pulsante nella barra dei preferiti del browser.{' '}
          <a
            ref={link}
            className="btn pic"
            onClick={(e) => {
              e.preventDefault();
              avvisa('Non va premuto qui: trascinalo nella barra dei preferiti e usalo sul portale AICS.');
            }}
          >
            Compila AICS
          </a>{' '}
          Se non riesci a trascinarlo,{' '}
          <button className="btn sec pic" disabled={!codice} onClick={() => void copia()}>
            {copiato ? 'Codice copiato' : 'copia il codice'}
          </button>{' '}
          e crea un preferito nuovo incollandolo come indirizzo.
        </li>
        <li>Qui nelle Richieste premi &quot;Compila AICS&quot; sul socio partecipante approvato.</li>
        <li>
          Sul portale AICS entra con le credenziali del circolo, apri Soci &gt; Nuovo socio e premi il segnalibro. Se il
          browser lo chiede, consenti la lettura degli appunti e le finestre popup.
        </li>
        <li>
          Si apre una finestra nuova che si compila da sola (la pagina si ricarica qualche volta). I campi da completare
          a mano restano bordati in arancione.
        </li>
        <li>
          Premi &quot;Controlla se il codice fiscale è duplicato&quot;, guarda i dati e premi <b>Conferma</b>. Poi qui
          premi &quot;Fatto su AICS&quot;.
        </li>
      </ol>
      <p className="meta">
        Gli appunti vengono svuotati appena il segnalibro li legge. Se AICS cambia il modulo e qualcosa non si compila
        più, avvisa chi cura il sito: si aggiorna il segnalibro e lo si ritrascina.
      </p>
    </details>
  );
}
