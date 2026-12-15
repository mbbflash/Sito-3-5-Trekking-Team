// Barra dell'obiettivo di gruppo (change livelli-badge-sfide, spec livelli-e-badge e sito-pubblico): solo i totali
// di tutto il gruppo da /api/gruppo, mai dati di singoli soci. Leggera: la usa anche la home pubblica.

import { useQuery } from '@tanstack/react-query';
import { api } from '../api';
import { useFunzione } from '../query';
import type { Gioco, Gruppo } from '../../shared/gioco';
import { migliaia } from '../../shared/traguardi';

export const useGruppo = (attivo = true) =>
  useQuery({ queryKey: ['gruppo'], queryFn: () => api<Gruppo>('/api/gruppo'), enabled: attivo });

/** Barra dell'obiettivo di gruppo: solo totali, e il contributo del socio se c'è. */
export function BarraGruppo({
  gruppo,
  contributo,
  mese,
}: {
  gruppo: Gruppo;
  contributo?: number;
  mese?: Gioco['meseInCorso'];
}) {
  if (!gruppo.obiettivo) return null;
  const quota = Math.min(1, gruppo.salita / gruppo.obiettivo);
  const everest = Math.round(gruppo.obiettivo / 8849);
  return (
    <section className="gioco-gruppo" data-testid="gioco-gruppo" aria-labelledby="gioco-gruppo-titolo">
      <span className="gioco-occhiello">Obiettivo di gruppo {gruppo.anno}</span>
      <h3 id="gioco-gruppo-titolo">
        Saliamo insieme {migliaia(gruppo.obiettivo)} m{everest >= 2 ? `, ${everest} volte l’Everest` : ''}
      </h3>
      <div
        className="gioco-gruppo-barra"
        role="progressbar"
        aria-label="Metri saliti insieme"
        aria-valuemin={0}
        aria-valuemax={gruppo.obiettivo}
        aria-valuenow={Math.min(gruppo.salita, gruppo.obiettivo)}
      >
        <i style={{ width: `${quota * 100}%` }} />
      </div>
      <ul className="gioco-gruppo-numeri">
        <li>
          <b>{migliaia(gruppo.salita)} m</b>
          <span>saliti insieme</span>
        </li>
        <li>
          <b>{migliaia(gruppo.presenze)}</b>
          <span>presenze</span>
        </li>
        {contributo !== undefined && (
          <li>
            <b>{migliaia(contributo)} m</b>
            <span>il tuo contributo</span>
          </li>
        )}
      </ul>
      {mese && (
        <p className="gioco-mese-sfida">
          Sfida di {mese.nome}: {migliaia(Math.min(mese.presenze, mese.obiettivo))} presenze su{' '}
          {migliaia(mese.obiettivo)}. Se il gruppo ce la fa, chi è uscito a {mese.nome} prende il badge del mese.
        </p>
      )}
    </section>
  );
}

/** Barra del gruppo nella home pubblica (spec sito-pubblico "Obiettivo di gruppo in home"). */
export function GruppoPubblico() {
  const gioco = useFunzione('gioco');
  const home = useFunzione('gioco_home');
  const acceso = gioco && home;
  const g = useGruppo(acceso).data;
  if (!acceso || !g?.obiettivo) return null;
  return (
    <div className="sezione">
      <BarraGruppo gruppo={g} />
    </div>
  );
}
