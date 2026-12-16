import { useEffect } from 'react';
import { Link, useRouteError } from 'react-router';
import { titoloPagina } from '../../shared/titoli';
import { useTitolo } from '../titolo';
import { Principale } from './Pagina';

const RICARICATA = 'tq_ricaricata_per_versione';

/** Errore nel caricare un pezzo di pagina scaricato a parte: succede quando è uscita una versione nuova del sito. */
function versioneCambiata(e: unknown): boolean {
  const testo = e instanceof Error ? `${e.name} ${e.message}` : String(e);
  return /dynamically imported module|importing a module script failed|ChunkLoadError|Loading chunk/i.test(testo);
}

/**
 * Pagina mostrata quando una schermata si rompe (change interfaccia-affidabile), al posto dell'errore grezzo in
 * inglese del router. Se manca un file della versione precedente del sito la pagina si ricarica da sola, una volta.
 */
export function ErrorePagina() {
  const errore = useRouteError();
  useTitolo(titoloPagina('Qualcosa non ha funzionato'));
  const nuovaVersione = versioneCambiata(errore);
  useEffect(() => {
    if (!nuovaVersione) return;
    try {
      // una sola ricarica automatica ogni 30 secondi, per non girare in tondo se il file manca davvero
      const prima = Number(sessionStorage.getItem(RICARICATA) ?? 0);
      if (Date.now() - prima < 30_000) return;
      sessionStorage.setItem(RICARICATA, String(Date.now()));
    } catch {
      return;
    }
    location.reload();
  }, [nuovaVersione]);
  return (
    <Principale>
      <div className="card">
        <h2>Qualcosa non ha funzionato</h2>
        <p>
          {nuovaVersione
            ? 'Il sito è stato aggiornato mentre lo stavi usando: ricarica la pagina per avere la versione nuova.'
            : 'Questa pagina non si è aperta come doveva. Ricaricala; se succede ancora torna alla home.'}
        </p>
        <p style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn" onClick={() => location.reload()}>
            Ricarica la pagina
          </button>
          <Link className="btn sec" to="/">
            Torna alla home
          </Link>
        </p>
      </div>
    </Principale>
  );
}
