import { Link, useParams } from 'react-router';
import { Blocchi } from '../componenti/Blocchi';
import { useMe } from '../componenti/Google';
import { Hero, Principale, Segnaposto } from '../componenti/Pagina';
import { StrumentiEvento } from '../componenti/StrumentiEvento';
import { linkIscrizione, maiuscola, statoFermo, testoIscrizioneFerma } from '../componenti/Uscite';
import { NOME_STATO_USCITA } from '../../shared/uscite';
import { ErroreApi } from '../api';
import { chiuso, dataIt, oggiRoma } from '../date';
import { useFunzione, useMie, usePagina } from '../query';
import { notaEvento } from '../../shared/nota-evento';
import type { PaginaUscita } from '../tipi';
import { titoloEvento, titoloPagina } from '../../shared/titoli';
import { useTitolo } from '../titolo';
import { Apertura } from '../componenti/Apertura';
import { nonAncoraAperte, quandoApre } from '../../shared/apertura';
import { migliaia } from '../../shared/formatta';

/** Pagina di un'uscita, come pagUscita del sito storico. */
export function Uscita() {
  const { id = '' } = useParams();
  const q = usePagina(id);
  useTitolo(
    q.data
      ? titoloEvento(q.data.evento.titolo, q.data.evento.data)
      : q.isError
        ? titoloPagina('Pagina non trovata')
        : null,
  );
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
              : 'Questo evento non ha ancora una pagina. '}
            <Link to="/eventi">Torna agli eventi</Link>.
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
  // uscita annullata o rimandata: stato nella testata al posto del ritrovo (change uscite-annullate-chiare)
  const fermo = statoFermo(e);
  // chi è entrato (socio o direttivo) va dritto al modulo d'iscrizione dell'area soci, con auto e ritrovo;
  // chi non è entrato passa dall'accesso, oppure dal modulo per gli ospiti se l'uscita è aperta a tutti
  const entrato = !!useMe().data?.utente;
  // chi è già iscritto (non in coda, non disdetto) vede "Modifica iscrizione" al posto di "Iscriviti"
  const mie = useMie(entrato).data;
  const mia = mie?.find((x) => x.id === e.id && !x.disdetto);
  // nota del gioco (change livelli-badge-sfide): se questa uscita, fatta, fa prendere un badge di presenze
  const gioco = useFunzione('gioco');
  const nota = gioco && futura && mia && !mia.in_attesa && mie ? notaEvento(mie) : null;
  // iscrizioni chiuse: resta solo il pulsante di chi è già iscritto (change uscite-senza-sorprese)
  const chiuse = futura && chiuso(e);
  const etichetta = mia ? (chiuse ? 'La tua iscrizione' : 'Modifica iscrizione') : 'Iscriviti';
  // iscrizioni che aprono più avanti (change avvisami-iscrizioni)
  const prima = futura && !mia && nonAncoraAperte(e);
  const ospite = !!e.aperto_non_soci && !entrato;
  const dove = ospite ? '/eventi' : linkIscrizione(e.id);
  const dati = (
    [
      e.difficolta && ['Difficoltà', e.difficolta],
      e.km && ['Distanza', e.km + ' km'],
      e.dislivello && ['Dislivello', migliaia(e.dislivello) + ' m'],
      e.prezzo && ['Costo', e.prezzo + ' €'],
    ] as (false | null | 0 | [string, string])[]
  ).filter((x): x is [string, string] => !!x);
  const contenuto = <Blocchi blocchi={blocchi ?? []} evento={e} />;
  return (
    <>
      <Hero
        titolo={e.titolo}
        testo={
          fermo ? (
            <>
              <span className="tag errore">{NOME_STATO_USCITA[fermo]}</span>{' '}
              {fermo === 'rimandata' ? 'Nuova data da definire' : dataIt(e.data)}
            </>
          ) : (
            dataIt(e.data) + (e.ora ? ', ore ' + e.ora : '') + (e.ritrovo ? ' · ritrovo: ' + e.ritrovo : '')
          )
        }
      >
        {futura && !prima && (!chiuse || mia) && (
          <div className="pulsanti">
            <Link className="btn" to={dove}>
              {etichetta}
            </Link>
          </div>
        )}
      </Hero>
      <Principale>
        <p>
          <Link to="/eventi">← Tutti gli eventi</Link>
        </p>
        <StrumentiEvento e={e} />
        {(!e.pagina_pubblicata || !!e.bozza) && (
          <div className="msg err">Bozza: questa pagina è visibile solo al direttivo.</div>
        )}
        {fermo && (
          <div className="msg err">
            <b>
              {fermo === 'annullata' ? 'Questa uscita è annullata.' : 'Questa uscita è rimandata a data da definire.'}
            </b>{' '}
            {mia
              ? maiuscola(testoIscrizioneFerma(fermo, !!mia.in_attesa)) + '.'
              : fermo === 'annullata'
                ? 'Ti aspettiamo alla prossima.'
                : 'Le iscrizioni riaprono con la nuova data.'}{' '}
            <Link to="/eventi">Guarda i prossimi eventi</Link>
          </div>
        )}
        {nota && (
          <p className="avviso gioco-nota" data-testid="nota-gioco">
            {nota}
          </p>
        )}
        {futura && (
          <div className="avviso">
            {e.aperto_non_soci ? (
              'Aperta a tutti, anche a chi non è socio.'
            ) : (
              <>
                Riservata ai soci con tessera valida.
                {!entrato && (
                  <>
                    {' '}
                    Non sei ancora socio? <Link to="/associazione">Associati qui</Link>.
                  </>
                )}
              </>
            )}
            {e.scadenza && !chiuse && (
              <>
                {' '}
                Iscrizioni entro <b>{dataIt(e.scadenza)}</b>.
              </>
            )}{' '}
            {/* il pulsante per iscriversi è già nella testata: qui solo lo stato (change pagine-pubbliche-rifinite) */}
            {mia
              ? mia.in_attesa
                ? `Sei in lista d'attesa${mia.posizione ? `, posizione ${mia.posizione}` : ''}.`
                : 'Sei già iscritto.'
              : null}
            {chiuse
              ? `${mia ? ' ' : ''}Le iscrizioni sono chiuse.`
              : prima && e.iscrizioni_dal
                ? `Le iscrizioni aprono ${quandoApre(e.iscrizioni_dal)}.`
                : null}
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
          {prima && (
            <div className="card" style={{ marginTop: 'var(--sp-6)' }}>
              <h2 style={{ marginTop: 0 }}>Iscrizioni</h2>
              <Apertura e={e} entrato={entrato} />
            </div>
          )}
          {futura && !prima && (!chiuse || mia) && (
            <div className="card" style={{ marginTop: 'var(--sp-6)' }}>
              <h2 style={{ marginTop: 0 }}>{mia ? 'La tua iscrizione' : 'Iscriviti'}</h2>
              <p>
                {mia
                  ? mia.in_attesa
                    ? `Sei in lista d'attesa, posizione ${mia.posizione ?? '—'}: se si libera un posto subentri in automatico.`
                    : chiuse
                      ? "Sei iscritto. Le iscrizioni sono chiuse; se non puoi più venire annulla la tua dall'area soci."
                      : 'Sei iscritto: puoi cambiare auto, ritrovo e note fino alla chiusura delle iscrizioni.'
                  : ospite
                    ? 'Compila il modulo dalla pagina degli eventi.'
                    : entrato
                      ? "Premi il pulsante: puoi anche dire se porti l'auto."
                      : "Entra nell'area soci e conferma l'iscrizione: puoi anche dire se porti l'auto."}
              </p>
              <Link className="btn" to={dove}>
                {ospite ? 'Vai al modulo di iscrizione' : entrato ? etichetta : 'Entra e iscriviti'}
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
