// Storico e traguardi in cima a "Le mie uscite" (change area-socio-arricchita, spec iscrizioni-uscite). I conti
// li fa calcolaStorico dalla risposta di /api/mie, quindi funzionano anche dalla copia offline.

import { useQuery } from '@tanstack/react-query';
import { calcolaStorico, migliaia, type IdTraguardo, type UscitaStorico } from '../../../shared/traguardi';
import { Scudo } from '../../componenti/Scudo';
import { apiSocio } from '../../pwa/area-offline';
import type { MieiCompagni } from '../../tipi';

const num = migliaia;
const volte = (n: number) => `${n} ${n === 1 ? 'volta' : 'volte'}`;

/** Compagni di viaggio e scelta di non comparire: stessa richiesta, salvata anche per l'offline. */
export const useCompagni = () =>
  useQuery({ queryKey: ['compagni'], queryFn: () => apiSocio<MieiCompagni>('/api/mie/compagni') });

/** Icona del set del sito per ogni traguardo (DESIGN.md: niente emoji). */
export const ICONA_TRAGUARDO: Record<IdTraguardo, string> = {
  prima: 'scarpone',
  dieci: 'sentiero',
  venticinque: 'stella',
  'cento-km': 'bussola',
  mille: 'montagna',
  ee: 'zaino',
  stagioni: 'sole',
  auto: 'auto',
};

export function Storico({
  iscrizioni,
  future,
  traguardi = true,
}: {
  iscrizioni: UscitaStorico[];
  future: number;
  /** false con livelli e badge accesi (change livelli-badge-sfide): i traguardi diventano badge */
  traguardi?: boolean;
}) {
  const s = calcolaStorico(iscrizioni);
  const piuAnno = Math.max(1, ...s.perAnno.map((x) => x.uscite));
  const a = s.auto;
  const conAuto = a.guidate + a.passeggero + a.partenza > 0;
  const c = useCompagni().data;
  const conCompagni = !!c?.compagni.length;
  return (
    <>
      <div className="card storico" data-testid="storico">
        <h3>Riepilogo di tutti gli anni</h3>
        <ul className="storico-numeri">
          <li>
            <b>{num(s.fatte)}</b>
            <span>{s.fatte === 1 ? 'evento fatto' : 'eventi fatti'}</span>
          </li>
          <li>
            <b>{num(s.km)}</b>
            <span>km a piedi</span>
          </li>
          <li>
            <b>{num(s.salita)}</b>
            <span>metri di salita</span>
          </li>
        </ul>
        {s.everest >= 1 && (
          <p className="meta storico-everest">
            Come salire {num(s.everest)} {s.everest === 1 ? 'volta' : 'volte'} sull&apos;Everest partendo dal mare.
          </p>
        )}
        {future > 0 && (
          <p className="storico-future">
            Sei iscritto a <b>{future}</b> {future === 1 ? 'evento' : 'eventi'} in programma.
          </p>
        )}

        {/* statistiche in una sola scheda (change area-soci-compatta) */}
        {(s.perAnno.length > 0 || conAuto || conCompagni) && (
          <div className="storico-blocchi">
            {s.perAnno.length > 0 && (
              <section className="storico-blocco">
                <h4>Eventi per anno</h4>
                <ul className="storico-anni">
                  {s.perAnno.map((x) => (
                    <li key={x.anno}>
                      <span>{x.anno}</span>
                      <span className="storico-barra" aria-hidden="true">
                        <i style={{ width: `${(x.uscite / piuAnno) * 100}%` }} />
                      </span>
                      <b>{x.uscite}</b>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {conAuto && (
              <section className="storico-blocco">
                <h4>In auto</h4>
                <ul className="storico-auto">
                  <li>
                    <span>Con la tua auto</span>
                    <b>{volte(a.guidate)}</b>
                  </li>
                  <li>
                    <span>Posti offerti agli altri</span>
                    <b>{num(a.posti)}</b>
                  </li>
                  <li>
                    <span>In auto con altri</span>
                    <b>{volte(a.passeggero)}</b>
                  </li>
                  <li>
                    <span>Direttamente alla partenza</span>
                    <b>{volte(a.partenza)}</b>
                  </li>
                </ul>
              </section>
            )}
            {c && conCompagni && (
              <section className="storico-blocco" data-testid="compagni">
                <h4>Con chi viaggi più spesso</h4>
                <ul className="storico-auto">
                  {c.compagni.map((x, i) => (
                    <li key={i}>
                      {/* chi ha scelto di non comparire resta contato, senza nome */}
                      <span>{x.nome ?? <i>Un&apos;altra persona</i>}</span>
                      <b>{volte(x.volte)}</b>
                    </li>
                  ))}
                </ul>
                <p className="meta storico-diversi">
                  In tutto hai viaggiato in auto con {c.diversi} {c.diversi === 1 ? 'socio' : 'soci diversi'}.
                </p>
              </section>
            )}
          </div>
        )}
      </div>

      {traguardi && (
        <div className="card">
          <h3>Traguardi</h3>
          <ul className="traguardi" data-testid="traguardi">
            {s.traguardi.map((t) => (
              <li key={t.id} className={t.raggiunto ? 'preso' : ''} data-traguardo={t.id} title={t.regola}>
                {/* stesso scudo dei badge, non un cerchio (change area-soci-rifinita) */}
                <Scudo icona={ICONA_TRAGUARDO[t.id]} grado={t.raggiunto ? 1 : 0} gradi={1} classe="traguardo-scudo" />
                <b>{t.nome}</b>
                <span className="meta">{t.raggiunto ? 'raggiunto' : (t.manca ?? 'da raggiungere')}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
