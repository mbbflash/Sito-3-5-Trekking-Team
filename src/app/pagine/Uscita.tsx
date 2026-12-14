import { Link, useParams } from 'react-router';
import { Blocchi } from '../componenti/Blocchi';
import { useMe } from '../componenti/Google';
import { Hero, Principale, Segnaposto } from '../componenti/Pagina';
import { linkIscrizione } from '../componenti/Uscite';
import { ErroreApi } from '../api';
import { dataIt, oggiRoma } from '../date';
import { usePagina } from '../query';
import type { PaginaUscita } from '../tipi';

/** Pagina di un'uscita, come pagUscita del sito storico. */
export function Uscita() {
  const { id = '' } = useParams();
  const q = usePagina(id);
  if (q.isPending)
    return (
      <Principale>
        <Segnaposto forma="testo" quante={5} />
      </Principale>
    );
  if (q.isError) {
    const offline = q.error instanceof ErroreApi && q.error.offline;
    return (
      <Principale>
        <div className="card">
          <h2>{offline ? 'Sei offline' : 'Pagina non trovata'}</h2>
          <p>
            {offline
              ? 'Questa pagina non è ancora salvata sul dispositivo: aprila una volta con la connessione. '
              : 'Questa uscita non ha ancora una pagina. '}
            <Link to="/uscite">Torna alle uscite</Link>.
          </p>
        </div>
      </Principale>
    );
  }
  return <VistaUscita e={q.data.evento} blocchi={q.data.blocchi} />;
}

/** La pagina di un'uscita come la vede il visitatore; serve anche all'anteprima dell'editor. */
export function VistaUscita({ e, blocchi }: { e: PaginaUscita['evento']; blocchi: PaginaUscita['blocchi'] }) {
  const futura = e.data >= oggiRoma() && !e.stato;
  // chi è entrato (socio o direttivo) va dritto al modulo d'iscrizione dell'area soci, con auto e ritrovo;
  // chi non è entrato passa dall'accesso, oppure dal modulo per gli ospiti se l'uscita è aperta a tutti
  const entrato = !!useMe().data?.utente;
  const ospite = !!e.aperto_non_soci && !entrato;
  const dove = ospite ? '/uscite' : linkIscrizione(e.id);
  const dati = (
    [
      e.difficolta && ['Difficoltà', e.difficolta],
      e.km && ['Distanza', e.km + ' km'],
      e.dislivello && ['Dislivello', e.dislivello + ' m'],
      e.prezzo && ['Costo', e.prezzo + ' €'],
    ] as (false | null | 0 | [string, string])[]
  ).filter((x): x is [string, string] => !!x);
  const contenuto = <Blocchi blocchi={blocchi ?? []} evento={e} />;
  return (
    <>
      <Hero
        titolo={e.titolo}
        testo={dataIt(e.data) + (e.ora ? ', ore ' + e.ora : '') + (e.ritrovo ? ' · ritrovo: ' + e.ritrovo : '')}
      >
        {futura && (
          <div className="pulsanti">
            <Link className="btn" to={dove}>
              Iscriviti
            </Link>
          </div>
        )}
      </Hero>
      <Principale>
        <p>
          <Link to="/uscite">← Tutte le uscite</Link>
        </p>
        {!e.pagina_pubblicata && <div className="msg err">Bozza: questa pagina è visibile solo al direttivo.</div>}
        {e.stato && (
          <div className="msg attenzione">
            Uscita {e.stato === 'annullata' ? 'annullata' : 'rimandata'}: le iscrizioni sono chiuse.
          </div>
        )}
        {futura && (
          <div className="avviso">
            {e.aperto_non_soci ? (
              'Aperta a tutti, anche a chi non è socio.'
            ) : (
              <>
                Riservata ai soci con tessera valida. Non sei ancora socio?{' '}
                <Link to="/associazione">Associati qui</Link>.
              </>
            )}
            {e.scadenza && (
              <>
                {' '}
                Iscrizioni entro <b>{dataIt(e.scadenza)}</b>.
              </>
            )}{' '}
            In fondo alla pagina trovi il pulsante per iscriverti.
          </div>
        )}
        {dati.length > 0 && !(blocchi ?? []).some((b) => b.tipo === 'dati') && (
          <div className="dati-ev" style={{ marginBottom: 'var(--sp-5)' }}>
            {dati.map(([a, b]) => (
              <span key={a}>
                <b style={{ color: 'var(--testo)' }}>{a}</b> {b}
              </span>
            ))}
          </div>
        )}
        <div className="blocchi">
          {(blocchi ?? []).length ? contenuto : <p className="vuoto-msg">Pagina in preparazione.</p>}
          {futura && (
            <div className="card" style={{ marginTop: 'var(--sp-6)' }}>
              <h2 style={{ marginTop: 0 }}>Iscriviti</h2>
              <p>
                {ospite
                  ? 'Compila il modulo dalla pagina delle uscite.'
                  : entrato
                    ? "Premi il pulsante: puoi anche dire se porti l'auto."
                    : "Entra nell'area soci e conferma l'iscrizione: puoi anche dire se porti l'auto."}
              </p>
              <Link className="btn" to={dove}>
                {ospite ? 'Vai al modulo di iscrizione' : entrato ? 'Iscriviti' : 'Entra e iscriviti'}
              </Link>
            </div>
          )}
          <p className="meta" style={{ marginTop: 'var(--sp-5)' }}>
            Dubbi? Scrivici a trequintitrekking@gmail.com o sui nostri <Link to="/contatti">canali social</Link>.
          </p>
        </div>
      </Principale>
    </>
  );
}
