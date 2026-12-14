// Stato della quota del socio in testata dell'area soci e nel menu del profilo (change quota-in-regola, spec
// area-soci "Stato della quota del socio"): stessa regola dello stato delle tessere del direttivo, mai l'anno solare.
import { Link } from 'react-router';
import type { Utente } from '../../shared/tipi';
import { statoTessera } from '../../shared/tessera';
import { oggiRoma } from '../date';
import { useImpostazioni } from '../query';

const gma = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;

export function BolloQuota({ io }: { io: Pick<Utente, 'scadenza' | 'quota_anno' | 'socio'> }) {
  // con il rinnovo dal sito acceso il bollino porta alla sezione "Quota e rinnovo" (change rinnovo-con-ricevuta)
  const rinnovo = useImpostazioni().data?.rinnovoSito === true && !!io.socio;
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
  const testo = t.stato === 'in_scadenza' ? 'quota in scadenza' : 'quota da rinnovare';
  if (rinnovo)
    return (
      <Link className="tag terra" title={`${titolo}: rinnova dal Profilo`} to="/area/profilo#rinnovo">
        {testo}
      </Link>
    );
  return (
    <span className="tag terra" title={titolo}>
      {testo}
    </span>
  );
}
