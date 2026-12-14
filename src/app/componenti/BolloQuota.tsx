// Stato della quota del socio in testata dell'area soci e nel menu del profilo (change quota-in-regola, spec
// area-soci "Stato della quota del socio"): stessa regola dello stato delle tessere del direttivo, mai l'anno solare.
import type { Utente } from '../../shared/tipi';
import { statoTessera } from '../../shared/tessera';
import { oggiRoma } from '../date';

const gma = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

export function BolloQuota({ io }: { io: Pick<Utente, 'scadenza' | 'quota_anno'> }) {
  const t = statoTessera({ scadenza: io.scadenza ?? null, quota_anno: io.quota_anno }, oggiRoma());
  const titolo = !t.scadenza
    ? 'Nessuna tessera registrata nel Libro Soci'
    : t.stato === 'scaduta'
      ? `Tessera scaduta il ${gma(t.scadenza)}`
      : `Tessera valida fino al ${gma(t.scadenza)}`;
  if (t.stato === 'attiva')
    return (
      <span className="tag" title={titolo}>
        quota ✓
      </span>
    );
  return (
    <span className="tag terra" title={titolo}>
      {t.stato === 'in_scadenza' ? 'quota in scadenza' : 'quota da rinnovare'}
    </span>
  );
}
