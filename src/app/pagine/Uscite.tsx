import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import { Icona } from '../componenti/Icona';
import { Hero, Messaggio, Modale, Principale, Segnaposto } from '../componenti/Pagina';
import { img } from '../img';
import { useMe } from '../componenti/Google';
import {
  CardEvento,
  FormOspite,
  linkIscrizione,
  puoAttendereOspite,
  puoIscriversiOspite,
  maiuscola,
  statoFermo,
  testoIscrizioneFerma,
} from '../componenti/Uscite';
import { NOME_STATO_USCITA } from '../../shared/uscite';
import { MESI_L, chiuso, dataIt, oggiRoma } from '../date';
import { Apertura } from '../componenti/Apertura';
import { nonAncoraAperte } from '../../shared/apertura';
import { useArchivio, useEventi, useFunzione, useMie } from '../query';
import { FiltriEventi, NessunEvento, useFiltri } from '../componenti/FiltriEventi';
import { filtra, meteVisitate } from '../../shared/filtri-eventi';
import type { EventoPubblico, MiaIscrizione } from '../tipi';
import { titoloPagina } from '../../shared/titoli';
import { useTitolo } from '../titolo';

type Vista = 'lista' | 'mese' | 'archivio';
const VISTE: [Vista, string][] = [
  ['lista', 'Elenco'],
  ['mese', 'Mese'],
  ['archivio', 'Archivio'],
];

/** Uscite: elenco, mese e archivio, come pagUscite del sito storico. La vista sta nell'indirizzo (?vista=). */
export function Uscite() {
  const [parametri, setParametri] = useSearchParams();
  const v = parametri.get('vista');
  const vista: Vista = v === 'mese' || v === 'archivio' ? v : 'lista';
  useTitolo(titoloPagina(vista === 'archivio' ? 'Archivio delle escursioni' : 'Eventi ed escursioni'));
  const eventi = useEventi();
  const qc = useQueryClient();
  const [ospite, setOspite] = useState<EventoPubblico | null>(null);
  const fatto = () => void qc.invalidateQueries({ queryKey: ['eventi'] });

  // chi è entrato si iscrive dall'area soci (auto, ritrovo, le mie uscite), mai come ospite
  const entrato = !!useMe().data?.utente;
  // per chi è entrato: iscrizioni valide (non disdette) per dire "sei iscritto" al posto di "Iscriviti"
  const mieTutte = useMie(entrato).data;
  const mie = new Map((mieTutte ?? []).filter((x) => !x.disdetto).map((x) => [x.id, x]));
  // filtri di elenco e archivio (change filtri-eventi); "mete nuove" solo per chi è entrato
  const conFiltri = useFunzione('filtri_eventi');
  const filtri = useFiltri();
  const visitate = entrato && mieTutte ? meteVisitate(mieTutte, oggiRoma()) : undefined;
  const azioni = (e: EventoPubblico) =>
    statoFermo(e) ? (
      <IscrizioneFerma e={e} mia={mie.get(e.id)} />
    ) : chiuso(e) ? (
      <div style={{ marginTop: '.7rem' }} className="meta">
        Iscrizioni chiuse.
      </div>
    ) : nonAncoraAperte(e) && !mie.get(e.id) ? (
      // iscrizioni che aprono più avanti (change avvisami-iscrizioni)
      <Apertura e={e} entrato={entrato} />
    ) : entrato ? (
      <PulsanteSocio e={e} mia={mie.get(e.id)} />
    ) : puoIscriversiOspite(e) || puoAttendereOspite(e) ? (
      <div style={{ marginTop: '.7rem' }}>
        <button className="btn pic" onClick={() => setOspite(e)}>
          {puoAttendereOspite(e) ? 'Mettiti in lista d’attesa' : 'Iscriviti a questo evento'}
        </button>
      </div>
    ) : !e.aperto_non_soci ? (
      <div style={{ marginTop: '.7rem' }} className="meta">
        I soci si iscrivono dall&apos;<Link to={linkIscrizione(e.id)}>area soci</Link>.
      </div>
    ) : null;

  let corpo;
  if (eventi.isPending) corpo = <Segnaposto testo="Caricamento eventi…" />;
  else if (eventi.isError) corpo = <Messaggio testo={eventi.error.message} />;
  else if (vista === 'mese') corpo = <Mese eventi={eventi.data} iscrivi={setOspite} entrato={entrato} mie={mie} />;
  else if (vista === 'archivio') corpo = <Archivio filtri={conFiltri} visitate={visitate} />;
  else if (!eventi.data.length)
    corpo = (
      <div className="card vuoto-msg">
        Nessun evento in programma. Il calendario del mese prossimo esce a fine mese.
      </div>
    );
  else {
    const restano = conFiltri ? filtra(eventi.data, filtri.f, { visitate }) : eventi.data;
    corpo = (
      <>
        {conFiltri && <FiltriEventi eventi={eventi.data} restano={restano.length} conPosti conNuove={entrato} />}
        {restano.length ? restano.map((e) => <CardEvento key={e.id} e={e} azioni={azioni(e)} />) : <NessunEvento />}
      </>
    );
  }

  return (
    <>
      <Hero
        titolo="I nostri eventi"
        testo="Escursioni ogni mese, dal facile al difficile, e serate per stare insieme anche a tavola."
        foto={img('fascia-crinale.jpg')}
        classe="hero-corto"
      />
      <Principale>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '.5rem',
            marginBottom: '1rem',
          }}
        >
          <h2 style={{ margin: 0 }}>Prossimi eventi</h2>
          <div className="schede" style={{ margin: 0 }}>
            {VISTE.map(([id, nome]) => (
              <button
                key={id}
                className={vista === id ? 'attivo' : ''}
                onClick={() => setParametri(id === 'lista' ? {} : { vista: id })}
              >
                {nome}
              </button>
            ))}
            <a
              className="btn sec pic"
              href="/calendario.ics"
              title="Scarica un file con tutte le uscite da importare nel tuo calendario (Google, Apple, Outlook)"
            >
              <Icona nome="calendario" /> Importa in Google, Apple, Outlook
            </a>
          </div>
        </div>
        <div id="cal">{corpo}</div>
        {ospite && <FormOspite e={ospite} chiudi={() => setOspite(null)} fatto={fatto} />}
      </Principale>
    </>
  );
}

/** Uscita annullata o rimandata: nessuna iscrizione possibile, e a chi era iscritto si dice cosa succede. */
function IscrizioneFerma({ e, mia }: { e: EventoPubblico; mia: MiaIscrizione | undefined }) {
  const fermo = statoFermo(e);
  if (!fermo) return null;
  const testo = mia
    ? testoIscrizioneFerma(fermo, !!mia.in_attesa)
    : fermo === 'annullata'
      ? 'uscita annullata, ti aspettiamo alla prossima'
      : 'uscita rimandata, le iscrizioni riaprono con la nuova data';
  return (
    <div style={{ marginTop: '.7rem' }} className="meta">
      {maiuscola(testo)}.
    </div>
  );
}

/** Pulsante dell'elenco pubblico per chi è entrato: porta al modulo dell'area soci, dicendo se è già iscritto. */
function PulsanteSocio({ e, mia }: { e: EventoPubblico; mia: MiaIscrizione | undefined }) {
  return (
    <div style={{ marginTop: '.7rem' }}>
      {mia && (
        <>
          <span className={mia.in_attesa ? 'tag attenzione' : 'tag ok'}>
            {mia.in_attesa ? `in lista d'attesa, posizione ${mia.posizione ?? '—'}` : '✓ sei iscritto'}
          </span>{' '}
        </>
      )}
      <Link className="btn pic" to={linkIscrizione(e.id)}>
        {mia ? 'Modifica' : 'Iscriviti'}
      </Link>
    </div>
  );
}

function Archivio({ filtri: conFiltri, visitate }: { filtri: boolean; visitate: Set<string> | undefined }) {
  const a = useArchivio();
  const { f } = useFiltri();
  if (a.isPending) return <Segnaposto forma="testo" quante={6} />;
  if (a.isError) return <Messaggio testo={a.error.message} />;
  const righe = conFiltri ? filtra(a.data, f, { visitate, conPosti: false }) : a.data;
  return (
    <>
      {conFiltri && a.data.length > 0 && (
        <FiltriEventi eventi={a.data} restano={righe.length} conPosti={false} conNuove={!!visitate} />
      )}
      {a.data.length > 0 && !righe.length ? (
        <NessunEvento />
      ) : (
        <div className="card scorri">
          <table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Uscita</th>
                <th>Dettagli</th>
              </tr>
            </thead>
            <tbody>
              {righe.length ? (
                righe.map((x) => (
                  <tr key={x.id}>
                    <td>{dataIt(x.data)}</td>
                    <td>{x.ha_pagina ? <Link to={`/eventi/${x.id}`}>{x.titolo}</Link> : x.titolo}</td>
                    <td className="meta">
                      {[
                        x.difficolta,
                        x.km && x.km + ' km',
                        x.dislivello && x.dislivello + ' m D+',
                        x.partecipanti && x.partecipanti + ' partecipanti',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={3} className="vuoto-msg">
                    Archivio vuoto.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

const due = (n: number) => String(n).padStart(2, '0');

function Mese({
  eventi,
  iscrivi,
  entrato,
  mie,
}: {
  eventi: EventoPubblico[];
  iscrivi: (e: EventoPubblico) => void;
  entrato: boolean;
  mie: Map<number, MiaIscrizione>;
}) {
  const [mese, setMese] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [aperto, setAperto] = useState<EventoPubblico | null>(null);
  const y = mese.getFullYear();
  const m = mese.getMonth();
  const primo = (new Date(y, m, 1).getDay() + 6) % 7;
  const giorni = new Date(y, m + 1, 0).getDate();
  const oggi = oggiRoma();
  return (
    <>
      <div className="navmese">
        <button className="btn sec pic" aria-label="Mese precedente" onClick={() => setMese(new Date(y, m - 1, 1))}>
          ‹
        </button>
        <h3 style={{ margin: 0 }}>
          {MESI_L[m]} {y}
        </h3>
        <button className="btn sec pic" aria-label="Mese successivo" onClick={() => setMese(new Date(y, m + 1, 1))}>
          ›
        </button>
      </div>
      <div className="mese">
        {['lun', 'mar', 'mer', 'gio', 'ven', 'sab', 'dom'].map((g) => (
          <div key={g} className="int">
            {g}
          </div>
        ))}
        {Array.from({ length: primo }, (_, i) => (
          <div key={'v' + i} className="g vuoto" />
        ))}
        {Array.from({ length: giorni }, (_, i) => {
          const ds = `${y}-${due(m + 1)}-${due(i + 1)}`;
          return (
            <div key={ds} className={'g' + (ds === oggi ? ' oggi' : '')}>
              {i + 1}
              {eventi
                .filter((e) => e.data === ds)
                .map((e) => ({ e, fermo: statoFermo(e) }))
                .map(({ e, fermo }) => (
                  <span
                    key={e.id}
                    className={fermo ? 'ev fermo' : 'ev'}
                    role="button"
                    tabIndex={0}
                    onClick={() => setAperto(e)}
                    onKeyDown={(k) => k.key === 'Enter' && setAperto(e)}
                  >
                    {e.titolo}
                    {/* la riga barrata non arriva agli screen reader: lo stato si legge in testo */}
                    {fermo && <span className="solo-lettori"> ({NOME_STATO_USCITA[fermo]})</span>}
                  </span>
                ))}
            </div>
          );
        })}
      </div>
      {aperto && (
        <Modale chiudi={() => setAperto(null)}>
          <CardEvento
            e={aperto}
            azioni={
              statoFermo(aperto) ? (
                <IscrizioneFerma e={aperto} mia={mie.get(aperto.id)} />
              ) : !chiuso(aperto) && nonAncoraAperte(aperto) && !mie.get(aperto.id) ? (
                <Apertura e={aperto} entrato={entrato} />
              ) : entrato && !chiuso(aperto) ? (
                <PulsanteSocio e={aperto} mia={mie.get(aperto.id)} />
              ) : puoIscriversiOspite(aperto) || puoAttendereOspite(aperto) ? (
                <button
                  className="btn pic"
                  style={{ marginTop: '.6rem' }}
                  onClick={() => {
                    setAperto(null);
                    iscrivi(aperto);
                  }}
                >
                  {puoAttendereOspite(aperto) ? 'Mettiti in lista d’attesa' : 'Iscriviti'}
                </button>
              ) : null
            }
          />
          <button className="btn sec" onClick={() => setAperto(null)}>
            Chiudi
          </button>
        </Modale>
      )}
    </>
  );
}
