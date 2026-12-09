import { useQuery } from '@tanstack/react-query';
import type { Consumi as DatiConsumi, VoceConsumo } from '../../../shared/tipi';
import { api } from '../../api';
import { Messaggio } from '../../componenti/Pagina';

// Scheda Consumi del direttivo (change controllo-consumi): uso dell'account Cloudflare rispetto ai limiti
// gratuiti. I numeri li calcola il Worker (GET /api/admin/consumi); la guida è in docs/costi-cloudflare.md.

const SOGLIA_AVVISO = 80;
const PERIODI: Record<VoceConsumo['periodo'], string> = {
  oggi: "oggi (si azzera all'una di notte, alle 2 con l'ora legale)",
  mese: 'questo mese',
  totale: 'in totale',
};

const numero = new Intl.NumberFormat('it-IT');
function valore(n: number, unita: VoceConsumo['unita']): string {
  if (unita === 'numero') return numero.format(n);
  if (n >= 1e9) return `${(n / 1e9).toLocaleString('it-IT', { maximumFractionDigits: 2 })} GB`;
  if (n >= 1e6) return `${(n / 1e6).toLocaleString('it-IT', { maximumFractionDigits: 1 })} MB`;
  return `${Math.round(n / 1e3).toLocaleString('it-IT')} kB`;
}

function Voce({ v }: { v: VoceConsumo }) {
  const alta = v.percentuale >= SOGLIA_AVVISO;
  const larghezza = Math.min(100, Math.max(v.percentuale, v.uso > 0 ? 1 : 0));
  return (
    <div style={{ padding: '.7rem 0', borderBottom: '1px solid var(--bordo)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '.5rem', flexWrap: 'wrap' }}>
        <b>{v.nome}</b>
        {alta ? (
          <span className="tag terra">vicino al limite</span>
        ) : (
          <span className="meta">{v.percentuale.toLocaleString('it-IT')}%</span>
        )}
      </div>
      <div
        role="progressbar"
        aria-label={v.nome}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(100, v.percentuale)}
        style={{ height: 10, background: 'var(--tenue)', borderRadius: 'var(--r-pill)', margin: '.4rem 0' }}
      >
        <div
          style={{
            width: `${larghezza}%`,
            height: '100%',
            borderRadius: 'var(--r-pill)',
            background: alta ? 'var(--rosso)' : 'var(--primario)',
          }}
        />
      </div>
      <span className="meta">
        {valore(v.uso, v.unita)} su {valore(v.limite, v.unita)} gratuiti, {PERIODI[v.periodo]}
        {alta && ` (${v.percentuale.toLocaleString('it-IT')}%)`}
      </span>
    </div>
  );
}

export function Consumi() {
  const q = useQuery({
    queryKey: ['consumi'],
    queryFn: () => api<DatiConsumi>('/api/admin/consumi'),
    staleTime: 5 * 60_000,
  });
  if (q.isPending) return <p className="meta">Caricamento…</p>;
  if (q.isError) return <Messaggio testo={q.error.message} />;
  const d = q.data;
  return (
    <div className="card" style={{ maxWidth: 720 }}>
      <h3>Consumi rispetto al piano gratuito di Cloudflare</h3>
      {!d.configurato ? (
        <>
          <p>
            La scheda non è ancora collegata a Cloudflare. Chi gestisce il sito deve creare un token con il solo
            permesso <b>Account Analytics Read</b> e salvarlo, insieme all&apos;Account ID, nei secret del Worker{' '}
            <code>CF_ANALYTICS_TOKEN</code> e <code>CF_ACCOUNT_ID</code>.
          </p>
          <p className="meta">Passi dalla dashboard nella guida docs/costi-cloudflare.md della repository.</p>
        </>
      ) : 'errore' in d ? (
        <Messaggio testo={`Consumi non disponibili. ${d.errore}`} />
      ) : (
        <>
          <p className="meta">
            Workers e database, al limite, si fermano senza costi. Lo spazio e le operazioni R2 oltre la quota si
            pagano: oltre il 90% il sito smette da solo di salvare ricevute e foto.
          </p>
          {d.voci.map((v) => (
            <Voce key={v.chiave} v={v} />
          ))}
          <p className="meta" style={{ marginTop: '.8rem' }}>
            Aggiornato alle {new Date(d.aggiornato).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}
            ; i dati di Cloudflare arrivano con qualche minuto di ritardo e la pagina li rilegge al massimo ogni 15
            minuti.
          </p>
        </>
      )}
    </div>
  );
}
