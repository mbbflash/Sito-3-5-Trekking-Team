// Storico e traguardi in cima a "Le mie uscite" (change area-socio-arricchita, spec iscrizioni-uscite). I conti
// li fa calcolaStorico dalla risposta di /api/mie, quindi funzionano anche dalla copia offline.

import { calcolaStorico, type IdTraguardo, type UscitaStorico } from '../../../shared/traguardi';
import { Icona } from '../../componenti/Icona';

const num = (n: number) => n.toLocaleString('it-IT');

/** Icona del set del sito per ogni traguardo (DESIGN.md: niente emoji). */
const ICONA_TRAGUARDO: Record<IdTraguardo, string> = {
  prima: 'scarpone',
  dieci: 'sentiero',
  venticinque: 'stella',
  'cento-km': 'bussola',
  mille: 'montagna',
  ee: 'zaino',
  stagioni: 'sole',
  auto: 'auto',
};

export function Storico({ iscrizioni, future }: { iscrizioni: UscitaStorico[]; future: number }) {
  const s = calcolaStorico(iscrizioni);
  const piuAnno = Math.max(1, ...s.perAnno.map((x) => x.uscite));
  const a = s.auto;
  const conAuto = a.guidate + a.passeggero + a.partenza > 0;
  return (
    <>
      <div className="card storico" data-testid="storico">
        <h3>Riepilogo</h3>
        <ul className="storico-numeri">
          <li>
            <b>{num(s.fatte)}</b>
            <span>{s.fatte === 1 ? 'uscita fatta' : 'uscite fatte'}</span>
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
            Come salire {s.everest.toLocaleString('it-IT')} {s.everest === 1 ? 'volta' : 'volte'} sull&apos;Everest
            partendo dal mare.
          </p>
        )}
        {future > 0 && (
          <p className="storico-future">
            Sei iscritto a <b>{future}</b> {future === 1 ? 'uscita' : 'uscite'} in programma.
          </p>
        )}
      </div>

      {(s.perAnno.length > 0 || conAuto) && (
        <div className="storico-griglia">
          {s.perAnno.length > 0 && (
            <div className="card">
              <h3>Uscite per anno</h3>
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
            </div>
          )}
          {conAuto && (
            <div className="card">
              <h3>In auto</h3>
              <ul className="storico-auto">
                <li>
                  <span>Con la tua auto</span>
                  <b>
                    {a.guidate} {a.guidate === 1 ? 'volta' : 'volte'}
                  </b>
                </li>
                <li>
                  <span>Posti offerti agli altri</span>
                  <b>{num(a.posti)}</b>
                </li>
                <li>
                  <span>In auto con altri</span>
                  <b>
                    {a.passeggero} {a.passeggero === 1 ? 'volta' : 'volte'}
                  </b>
                </li>
                <li>
                  <span>Direttamente alla partenza</span>
                  <b>
                    {a.partenza} {a.partenza === 1 ? 'volta' : 'volte'}
                  </b>
                </li>
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="card">
        <h3>Traguardi</h3>
        <ul className="traguardi" data-testid="traguardi">
          {s.traguardi.map((t) => (
            <li key={t.id} className={t.raggiunto ? 'preso' : ''} data-traguardo={t.id} title={t.regola}>
              <span className="traguardo-segno">
                <Icona nome={ICONA_TRAGUARDO[t.id]} />
              </span>
              <b>{t.nome}</b>
              <span className="meta">{t.raggiunto ? 'raggiunto' : (t.manca ?? 'da raggiungere')}</span>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
