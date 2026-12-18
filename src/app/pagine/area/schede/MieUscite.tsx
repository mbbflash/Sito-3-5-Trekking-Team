// Schede Le mie uscite e Traguardi dei soci.
// Diviso da Schede.tsx senza cambiare nulla (change componenti-divisi).
import { Link } from 'react-router';
import { Icona } from '../../../componenti/Icona';
import { dataIt, oggiRoma, quandoRoma } from '../../../date';
import { useFunzione, useMie } from '../../../query';
import type { MiaIscrizione } from '../../../tipi';
import { CalendarioPersonale } from '../CalendarioPersonale';
import { Storico } from '../Storico';
import { TuoAnno } from '../TuoAnno';
import { usePrimeRighe } from '../../../componenti/MostraTutto';
import { GiocoMieiEventi, useGioco } from '../Gioco';
import { NotaDiario } from '../Diario';
import { PortaAmico } from '../PortaAmico';
import { Stato } from './comuni';
import { ferma } from '../../../../shared/uscite';

export function MieUscite() {
  const m = useMie();
  // diario privato delle uscite (change area-soci-nuove-funzioni)
  const diario = useFunzione('diario');
  if (!m.data) return <Stato q={m} />;
  const oggi = oggiRoma();
  return (
    <>
      <h2 className="solo-lettori">I miei eventi</h2>
      <Iscrizioni righe={m.data} diario={diario} oggi={oggi} />
      <CalendarioPersonale />
      <PortaAmico />
      <p>
        <Link to="/area/traguardi">Il tuo anno, badge e sfide sono in Traguardi →</Link>
      </p>
    </>
  );
}

/** Traguardi del socio: anno, statistiche, livello, badge, sfide e passaporto (change area-soci-compatta). */
export function Traguardi() {
  const m = useMie();
  // con livelli e badge spenti tornano i Traguardi di prima (change livelli-badge-sfide)
  const gioco = useGioco();
  if (!m.data) return <Stato q={m} />;
  const oggi = oggiRoma();
  const future = m.data.filter((x) => !x.in_attesa && !x.disdetto && x.data >= oggi && !x.stato).length;
  return (
    <>
      <h2 className="solo-lettori">Traguardi</h2>
      <TuoAnno iscrizioni={m.data} />
      <Storico iscrizioni={m.data} future={future} traguardi={!gioco} />
      {gioco && <GiocoMieiEventi g={gioco} />}
    </>
  );
}

/** Tabella di tutte le iscrizioni, le prime 10 e poi "Mostra tutto" (change area-soci-compatta). */
function Iscrizioni({ righe, diario, oggi }: { righe: MiaIscrizione[]; diario: boolean; oggi: string }) {
  const { visibili, pulsante } = usePrimeRighe(righe, 10, 'iscrizioni');
  return (
    <div className="card scorri">
      <h3>Tutte le tue iscrizioni</h3>
      <table>
        <thead>
          <tr>
            <th>Data</th>
            <th>Uscita</th>
            <th>Auto</th>
          </tr>
        </thead>
        <tbody>
          {visibili.length ? (
            visibili.map((x) => (
              <tr key={x.id}>
                <td>{dataIt(x.data)}</td>
                <td>
                  {x.titolo}
                  {diario && <NotaDiario x={x} />}
                  {!!x.disdetto && (
                    <>
                      {' '}
                      <span className="tag dato">disdetta</span>
                    </>
                  )}
                  {/* un'uscita annullata o rimandata non è "in programma" (change uscite-annullate-chiare) */}
                  {ferma(x) ? (
                    <>
                      {' '}
                      <span className="tag errore">{x.stato}</span>
                    </>
                  ) : (
                    x.data >= oggi &&
                    !x.in_attesa &&
                    !x.disdetto && (
                      <>
                        {' '}
                        <span className="tag">in programma</span>
                      </>
                    )
                  )}
                  {!!x.in_attesa && (
                    <>
                      {' '}
                      <span className="tag attenzione">in lista d&apos;attesa, posizione {x.posizione ?? '—'}</span>
                    </>
                  )}
                  {x.conferma_entro && !ferma(x) ? (
                    <>
                      {' '}
                      <span className="tag attenzione">da confermare entro {quandoRoma(x.conferma_entro)}</span>
                    </>
                  ) : (
                    x.subentrato && (
                      <>
                        {' '}
                        <span className="tag ok">posto confermato dalla lista d&apos;attesa</span>
                      </>
                    )
                  )}
                </td>
                <td>
                  {x.auto ? (
                    <>
                      <Icona nome="auto" /> {x.posti_auto} posti
                    </>
                  ) : (
                    '—'
                  )}
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={3} className="vuoto-msg">
                Ancora nessuna uscita.
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {pulsante}
    </div>
  );
}
