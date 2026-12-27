import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { linkifica, migliaia, plurale } from '../../shared/formatta';
import { api, ErroreApi } from '../api';
import { amicoSalvato } from '../amico';
import { MESI, chiuso, dataIt, giorno } from '../date';
import { NOME_STATO_USCITA, ferma } from '../../shared/uscite';
import { nonAncoraAperte, quandoApre } from '../../shared/apertura';
import type { EventoPubblico } from '../tipi';
import { useMie } from '../query';
import { ATTENDI_TURNSTILE, AntiRobot, tokenPronto, useChiaveTurnstile } from './AntiRobot';
import { useMe } from './Google';
import { Icona } from './Icona';
import { LinkScheda, Messaggio, Modale } from './Pagina';
import { htmlFidato } from '../fidato';

/** Iscrizione del socio a un'uscita: scheda Uscite dell'area soci con il modulo già aperto (accesso prima, se serve). */
export const linkIscrizione = (id: number): string => `/area/uscite?iscrivi=${id}`;
export const pieno = (e: EventoPubblico) => !!e.posti && e.iscritti >= e.posti;
/** L'uscita ha la lista d'attesa attiva (change lista-attesa). */
export const conCoda = (e: EventoPubblico) => !!e.lista_attesa && e.lista_attesa !== 'no';
/** "completa, 3 in lista d'attesa" per le uscite piene con la lista attiva, altrimenti "completo" come prima. */
export const completo = (e: EventoPubblico): string =>
  !conCoda(e)
    ? 'completo'
    : e.in_attesa
      ? `completa, ${e.in_attesa} in lista d'attesa`
      : "completa, lista d'attesa aperta";

type StatoFermo = 'annullata' | 'rimandata';
/** Stato di un'uscita annullata o rimandata, null se è in programma (change uscite-annullate-chiare). */
export const statoFermo = (e: { stato?: string | null }): StatoFermo | null =>
  ferma(e) ? (e.stato as StatoFermo) : null;

/** Riga dello stato sotto il titolo di un'uscita ferma: icona e testo, non solo un colore. */
export function StatoUscita({ stato }: { stato: StatoFermo }) {
  return (
    <p className="stato-fermo">
      <Icona nome="attenzione" />
      {NOME_STATO_USCITA[stato]}
    </p>
  );
}

/** Data di un'uscita: barrata se è rimandata, perché quel giorno non vale più. */
export function DataUscita({ e }: { e: EventoPubblico }) {
  const quando = dataIt(e.data) + (e.ora ? ', ore ' + e.ora : '');
  return e.stato === 'rimandata' ? (
    <>
      <s>
        <span className="solo-lettori">era il </span>
        {quando}
      </s>
      , nuova data da definire
    </>
  ) : (
    <>{quando}</>
  );
}

/** Scheda di un'uscita con segnavia, data, dati e etichette (come cardEvento del sito storico). */
export function CardEvento({ e, azioni, ancora }: { e: EventoPubblico; azioni?: ReactNode; ancora?: string }) {
  const d = giorno(e.data);
  // uscita annullata o rimandata: data spenta, stato sotto il titolo, niente posti né scadenza
  const fermo = statoFermo(e);
  const titolo = e.ha_pagina ? (
    <Link to={`/eventi/${e.id}`} style={{ color: 'inherit' }}>
      {e.titolo}
    </Link>
  ) : (
    e.titolo
  );
  return (
    <div className={'card evento' + (fermo ? ' fermo' : '')} id={ancora}>
      <div className="data">
        <b>{d.getDate()}</b>
        <span>{MESI[d.getMonth()]}</span>
      </div>
      <div style={{ flex: 1 }}>
        <h3>{titolo}</h3>
        {fermo && <StatoUscita stato={fermo} />}
        <div className="dati-ev">
          <span>
            <Icona nome="calendario" />
            <DataUscita e={e} />
          </span>
          {e.ritrovo && (
            <span>
              <Icona nome="luogo" />
              {e.ritrovo}
            </span>
          )}
          {e.scadenza && !fermo && (
            <span>
              <Icona nome="orologio" />
              iscrizioni entro {dataIt(e.scadenza)}
            </span>
          )}
        </div>
        <div>
          {e.tipo === 'evento' && <span className="tag">evento</span>}
          {!!e.prezzo && <span className="tag dato">{e.prezzo} €</span>}
          {e.difficolta && <span className="tag dato">{e.difficolta}</span>}
          {!!e.km && <span className="tag dato">{e.km} km</span>}
          {!!e.dislivello && <span className="tag dato">{migliaia(e.dislivello)} m D+</span>}
          {e.aperto_non_soci ? <span className="tag">aperta a tutti</span> : <span className="tag">solo soci</span>}
          {!!e.posti &&
            !fermo &&
            (pieno(e) ? (
              <span className="tag attenzione">{completo(e)}</span>
            ) : (
              <span className="tag ok">{plurale(e.posti - e.iscritti, 'posto libero', 'posti liberi')}</span>
            ))}
        </div>
        {e.descrizione && (
          <p
            style={{ margin: '.5rem 0 0', whiteSpace: 'pre-line' }}
            dangerouslySetInnerHTML={{ __html: htmlFidato(linkifica(e.descrizione)) }}
          />
        )}
        {azioni}
      </div>
    </div>
  );
}

/** Cartello della prossima uscita nel blocco in alto della home. */
export function Cartello({ e }: { e: EventoPubblico }) {
  // chi è entrato ed è già iscritto lo vede, con "Modifica iscrizione" come nell'elenco e nella pagina dell'evento
  // (change iscritto-in-home); chi è entrato e non è iscritto va dritto al modulo dell'area soci
  const entrato = !!useMe().data?.utente;
  const mia = useMie(entrato).data?.find((x) => x.id === e.id && !x.disdetto);
  // qui arriva un'uscita ferma solo se nessun evento è in programma (change uscite-annullate-chiare): niente posti,
  // apertura o iscrizione, e il pulsante porta agli altri eventi
  const fermo = statoFermo(e);
  const righe: [string, ReactNode][] = [
    ...(fermo
      ? ([
          [
            'Stato',
            <span key="s" className="tag errore">
              {NOME_STATO_USCITA[fermo]}
            </span>,
          ],
        ] as [string, ReactNode][])
      : []),
    ['Quando', <DataUscita key="q" e={e} />],
  ];
  if (!fermo || e.ritrovo) righe.push(['Ritrovo', e.ritrovo || '—']);
  if (e.difficolta) righe.push(['Difficoltà', e.difficolta]);
  if (e.km || e.dislivello)
    righe.push([
      'Percorso',
      [e.km && e.km + ' km', e.dislivello && e.dislivello + ' m di dislivello'].filter(Boolean).join(', '),
    ]);
  if (e.prezzo) righe.push(['Costo', e.prezzo + ' €']);
  if (e.posti && !fermo)
    righe.push([
      'Posti',
      e.posti - e.iscritti > 0 ? <span className="liberi">{e.posti - e.iscritti} liberi</span> : completo(e),
    ]);
  // iscrizioni che aprono più avanti (change avvisami-iscrizioni)
  const prima = !fermo && !mia && nonAncoraAperte(e);
  if (prima && e.iscrizioni_dal) righe.push(['Iscrizioni', 'da ' + quandoApre(e.iscrizioni_dal)]);
  // chiusura passata: niente "Iscriviti", che porterebbe a un modulo che non si apre (change uscite-senza-sorprese)
  const chiuse = !fermo && chiuso(e);
  if (chiuse) righe.push(['Iscrizioni', 'chiuse']);
  if (mia && fermo) righe.push(['Tu', <b key="tu">{testoIscrizioneFerma(fermo, !!mia.in_attesa)}</b>]);
  else if (mia)
    righe.push([
      'Tu',
      <b key="tu">{mia.in_attesa ? `in lista d'attesa, posizione ${mia.posizione ?? '—'}` : 'sei iscritto'}</b>,
    ]);
  return (
    <div className={'cartello' + (fermo ? ' fermo' : '')}>
      <div className="bande" />
      <div className="corpo">
        <div className="meta">
          {fermo === 'annullata' ? 'Evento annullato' : fermo === 'rimandata' ? 'Evento rimandato' : 'Prossimo evento'}
        </div>
        <div className="meta-c">{e.titolo}</div>
        <dl>
          {righe.map(([a, b]) => (
            <div key={a} style={{ display: 'contents' }}>
              <dt>{a}</dt>
              <dd>{b}</dd>
            </div>
          ))}
        </dl>
        {fermo ? (
          <Link className="btn" to="/eventi">
            Guarda gli altri eventi
          </Link>
        ) : prima ? (
          <Link className="btn" to={e.ha_pagina ? `/eventi/${e.id}` : entrato ? '/area/uscite' : '/eventi'}>
            {entrato ? 'Scopri e fatti avvisare' : 'Scopri l’evento'}
          </Link>
        ) : chiuse ? (
          <Link className="btn" to={mia ? linkIscrizione(e.id) : e.ha_pagina ? `/eventi/${e.id}` : '/eventi'}>
            {mia ? 'La tua iscrizione' : 'Scopri l’evento'}
          </Link>
        ) : (
          <Link className="btn" to={entrato ? linkIscrizione(e.id) : '/eventi'}>
            {mia ? 'Modifica iscrizione' : entrato || e.aperto_non_soci ? 'Iscriviti' : 'Scopri e iscriviti'}
          </Link>
        )}
      </div>
    </div>
  );
}

export const maiuscola = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

/** Cosa succede all'iscrizione di chi era iscritto (o in coda) a un'uscita ferma; testi neutri nel genere. */
export const testoIscrizioneFerma = (stato: StatoFermo, inCoda: boolean): string =>
  stato === 'annullata'
    ? inCoda
      ? "eri in lista d'attesa, non devi fare nulla"
      : 'la tua iscrizione è annullata, non devi fare nulla'
    : inCoda
      ? "resti in lista d'attesa per la nuova data"
      : 'la tua iscrizione resta valida per la nuova data';

/**
 * Striscia sopra il cartello della home per un'uscita annullata o rimandata che viene prima del prossimo evento
 * (change uscite-annullate-chiare): chi la cercava capisce subito cosa è successo e, se era iscritto, cosa fare.
 */
export function AvvisoFerma({ e }: { e: EventoPubblico }) {
  const entrato = !!useMe().data?.utente;
  const mia = useMie(entrato).data?.find((x) => x.id === e.id && !x.disdetto);
  const fermo = statoFermo(e);
  if (!fermo) return null;
  // "sab 19 dic": l'anno è quello corrente o il prossimo, nella striscia non serve
  const quando = dataIt(e.data).replace(/ \d{4}$/, '');
  const iscrizione = mia ? testoIscrizioneFerma(fermo, !!mia.in_attesa) : '';
  return (
    <div className="avviso-ferma">
      <Icona nome="attenzione" />
      <p>
        <b>{e.titolo}</b> di {quando} {fermo === 'annullata' ? 'è annullata.' : 'è rimandata a data da definire.'}
        {iscrizione && ' ' + maiuscola(iscrizione) + '.'}{' '}
        <Link to={e.ha_pagina ? `/eventi/${e.id}` : '/eventi'}>Dettagli</Link>
      </p>
    </div>
  );
}

/** Scelta del ritrovo nel modulo d'iscrizione (change strumenti-direttivo, spec iscrizioni-uscite). */
export function SceltaRitrovo({ partenza, cambia }: { partenza: boolean; cambia: (v: boolean) => void }) {
  return (
    <fieldset className="scelta">
      <legend>Come arrivi</legend>
      <label className="check">
        <input type="radio" name="ritrovo-scelta" checked={!partenza} onChange={() => cambia(false)} /> Al punto di
        ritrovo
      </label>
      <label className="check">
        <input type="radio" name="ritrovo-scelta" checked={partenza} onChange={() => cambia(true)} /> Vado direttamente
        alla partenza
      </label>
    </fieldset>
  );
}

/** Modulo d'iscrizione per chi non è socio, nelle uscite aperte a tutti. */
export function FormOspite({ e, chiudi, fatto }: { e: EventoPubblico; chiudi: () => void; fatto: () => void }) {
  const [errore, setErrore] = useState('');
  const [inviato, setInviato] = useState(false);
  const [posizione, setPosizione] = useState(0);
  const [conEmail, setConEmail] = useState(false);
  const [daConfermare, setDaConfermare] = useState('');
  const [partenza, setPartenza] = useState(false);
  const attesa = puoAttendereOspite(e);
  // controllo anti-robot (change moduli-anti-robot); giro cambia dopo un invio non riuscito
  const chiaveTurnstile = useChiaveTurnstile();
  const [giro, setGiro] = useState(0);
  const [invio, setInvio] = useState(false);
  const invia = async (ev: React.FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    if (invio) return;
    if (!tokenPronto(chiaveTurnstile, ev.currentTarget)) return setErrore(ATTENDI_TURNSTILE);
    const f = Object.fromEntries(new FormData(ev.currentTarget)) as Record<string, unknown>;
    f.privacy = !!f.privacy;
    f.attesa = attesa;
    f.partenza = partenza;
    // arrivato dal link "Porta un amico" di un socio (change area-soci-nuove-funzioni)
    f.amico = amicoSalvato();
    // un secondo tocco mentre il primo invio è in corso non manda un doppione
    setInvio(true);
    try {
      const r = await api<{ in_attesa?: boolean; posizione?: number; email?: boolean; da_confermare?: boolean }>(
        `/api/eventi/${e.id}/ospite`,
        { method: 'POST', body: f },
      );
      // con le email accese il posto si conferma dal link ricevuto (change ospite-conferma-posto)
      setDaConfermare(r.da_confermare ? String(f.email).trim() : '');
      setPosizione(r.in_attesa ? (r.posizione ?? 1) : 0);
      setConEmail(!!r.email);
      setInviato(true);
      fatto();
    } catch (err) {
      setGiro((g) => g + 1);
      setErrore(err instanceof ErroreApi ? err.message : 'Errore di rete');
    } finally {
      setInvio(false);
    }
  };
  return (
    <Modale chiudi={chiudi}>
      {inviato && daConfermare ? (
        <>
          <h2>Controlla l&apos;email</h2>
          <p>
            Abbiamo scritto a <b style={{ overflowWrap: 'anywhere' }}>{daConfermare}</b>. Apri il messaggio e premi
            &quot;Conferma il posto&quot; entro 48 ore, altrimenti{' '}
            {attesa ? 'esci dalla lista d’attesa' : 'il posto può passare a un’altra persona'}.
          </p>
          <p>Se non lo trovi, guarda nello spam.</p>
          <button className="btn" onClick={chiudi}>
            Chiudi
          </button>
        </>
      ) : inviato && posizione ? (
        <>
          <h2>Sei in lista d&apos;attesa</h2>
          <p>
            Sei in posizione <b>{posizione}</b>. Se si libera un posto subentri in automatico e ti scriviamo
            all&apos;email che hai indicato.
          </p>
          {conEmail && (
            <p>
              Ti abbiamo mandato un&apos;email di conferma con il link per cancellare l&apos;iscrizione. Se non la
              trovi, guarda nello spam.
            </p>
          )}
          <button className="btn" onClick={chiudi}>
            Chiudi
          </button>
        </>
      ) : inviato ? (
        <>
          <h2>Iscrizione ricevuta</h2>
          <p>Sei nella lista. Se serve, gli organizzatori ti scrivono all&apos;email che hai indicato.</p>
          {conEmail && (
            <p>
              Ti abbiamo mandato un&apos;email di conferma con il riepilogo e il link per cancellare l&apos;iscrizione.
              Se non la trovi, guarda nello spam.
            </p>
          )}
          <button className="btn" onClick={chiudi}>
            Chiudi
          </button>
        </>
      ) : (
        <>
          <h2>
            {attesa ? 'Lista d’attesa' : 'Iscrizione'}: {e.titolo}
          </h2>
          <p className="meta">{dataIt(e.data)}</p>
          {attesa && (
            <p>L&apos;evento è al completo. Ti mettiamo in coda: se qualcuno rinuncia, il primo della fila subentra.</p>
          )}
          <form onSubmit={invia}>
            <label htmlFor="o-nome">Nome e cognome *</label>
            <input id="o-nome" name="nome" required maxLength={160} autoComplete="name" />
            <div className="riga">
              <div>
                <label htmlFor="o-email">Email *</label>
                <input id="o-email" name="email" type="email" required autoComplete="email" />
              </div>
              <div>
                <label htmlFor="o-tel">Telefono</label>
                <input id="o-tel" name="telefono" type="tel" autoComplete="tel" />
              </div>
            </div>
            <label htmlFor="o-note">
              {e.tipo === 'evento' ? 'Note (es. esigenze alimentari)' : 'Note (es. esperienza, punto di partenza)'}
            </label>
            <textarea id="o-note" name="note" maxLength={500} />
            {e.tipo === 'escursione' && <SceltaRitrovo partenza={partenza} cambia={setPartenza} />}
            <input name="sito" className="nascosto" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            <AntiRobot chiave={chiaveTurnstile} giro={giro} />
            <label className="check">
              <input type="checkbox" name="privacy" required /> Acconsento al trattamento dei dati per
              l&apos;organizzazione dell&apos;uscita, come da <LinkScheda a="/privacy">informativa privacy</LinkScheda>.
            </label>
            {errore && <Messaggio testo={errore} />}
            <div style={{ display: 'flex', gap: '.5rem', marginTop: '1rem' }}>
              <button className="btn" disabled={invio}>
                {attesa ? 'Mettimi in lista d’attesa' : 'Invia iscrizione'}
              </button>
              <button type="button" className="btn sec" onClick={chiudi}>
                Annulla
              </button>
            </div>
          </form>
        </>
      )}
    </Modale>
  );
}

// iscrizioni scadute o non ancora aperte: niente modulo ospite (il server lo rifiuterebbe comunque)
const ospiteAmmesso = (e: EventoPubblico): boolean => !!e.aperto_non_soci && !chiuso(e) && !nonAncoraAperte(e);
export const puoIscriversiOspite = (e: EventoPubblico): boolean => ospiteAmmesso(e) && !pieno(e);
/** Uscita aperta, piena, con la lista d'attesa "Per tutti": l'ospite può mettersi in coda. */
export const puoAttendereOspite = (e: EventoPubblico): boolean =>
  ospiteAmmesso(e) && pieno(e) && e.lista_attesa === 'tutti';
