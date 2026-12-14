import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import type { Consumi as DatiConsumi, ConsumiGithub, StatoCopie, VoceConsumo } from '../../../shared/tipi';
import { api } from '../../api';
import { Messaggio } from '../../componenti/Pagina';

// Scheda Consumi del direttivo (change controllo-consumi): uso dell'account Cloudflare rispetto ai limiti
// gratuiti. I numeri li calcola il Worker (GET /api/admin/consumi); la guida è in docs/costi-cloudflare.md.
// Sotto, minuti e spesa di GitHub Actions del mese (change consumi-github-actions, docs/costi-github.md) e le copie
// settimanali del database su R2 e Drive (change copie-database, docs/database.md).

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

function SezioneCloudflare() {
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

const quando = (iso: string) =>
  new Date(iso).toLocaleString('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Rome',
  });

function Riga({ titolo, children }: { titolo: string; children: ReactNode }) {
  return (
    <div
      style={{
        padding: '.7rem 0',
        borderBottom: '1px solid var(--bordo)',
        display: 'flex',
        justifyContent: 'space-between',
        gap: '.25rem 1rem',
        flexWrap: 'wrap',
      }}
    >
      <b>{titolo}</b>
      <span>{children}</span>
    </div>
  );
}

function SezioneCopie() {
  const q = useQuery({
    queryKey: ['copie-database'],
    queryFn: () => api<StatoCopie>('/api/admin/copie-database'),
    staleTime: 5 * 60_000,
  });
  return (
    <div className="card" style={{ maxWidth: 720, marginTop: '1rem' }}>
      <h3>Copie del database</h3>
      {q.isPending ? (
        <p className="meta">Caricamento…</p>
      ) : q.isError ? (
        <Messaggio testo={q.error.message} />
      ) : (
        <>
          <p className="meta">
            Ogni domenica notte il sito si fa una copia completa del database. Si tengono le ultime 8 nell&apos;archivio
            privato di Cloudflare e nel Drive condiviso, così si può tornare indietro di due mesi.
          </p>
          {q.data.avviso && (
            <Messaggio
              testo={
                q.data.r2.length
                  ? 'Nessuna copia nuova da più di 8 giorni: controlla su GitHub il workflow "Copia del database" (Actions).'
                  : 'Non c\'è ancora nessuna copia: su GitHub lancia a mano il workflow "Copia del database" (Actions).'
              }
            />
          )}
          <Riga titolo="Ultima copia su Cloudflare">
            {q.data.r2[0] ? (
              <>
                {quando(q.data.r2[0].data)} <span className="meta">({valore(q.data.r2[0].dimensione, 'byte')})</span>
              </>
            ) : (
              <span className="meta">nessuna</span>
            )}
          </Riga>
          <Riga titolo="Copie conservate">{numero.format(q.data.r2.length)} su 8</Riga>
          <Riga titolo="Ultima copia sul Drive">
            {!q.data.drive.configurato ? (
              <span className="meta">non collegato (segreto COPIE_DATABASE_CARTELLA)</span>
            ) : !q.data.drive.esito ? (
              <span className="meta">non ancora fatta, arriva la notte dopo la prima copia</span>
            ) : q.data.drive.esito.errore ? (
              <span className="tag terra">{q.data.drive.esito.errore}</span>
            ) : (
              <>{quando(q.data.drive.esito.quando)}</>
            )}
          </Riga>
          <p className="meta" style={{ marginTop: '.8rem' }}>
            Come si usa una copia per rimettere i dati: guida docs/database.md della repository.
          </p>
        </>
      )}
    </div>
  );
}

const dollari = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'USD' });

function SezioneGithub() {
  const q = useQuery({
    queryKey: ['consumi-github'],
    queryFn: () => api<ConsumiGithub>('/api/admin/consumi-github'),
    staleTime: 5 * 60_000,
  });
  return (
    <div className="card" style={{ maxWidth: 720, marginTop: '1rem' }}>
      <h3>GitHub Actions</h3>
      {q.isPending ? (
        <p className="meta">Caricamento…</p>
      ) : q.isError ? (
        <Messaggio testo={q.error.message} />
      ) : !q.data.configurato ? (
        <>
          <p>
            La sezione non è ancora collegata a GitHub. Chi gestisce il sito deve creare un token fine-grained con il
            solo permesso <b>Plan: Read</b> e salvarlo, insieme al nome dell&apos;account GitHub, nei secret del Worker{' '}
            <code>GH_BILLING_TOKEN</code> e <code>GH_BILLING_UTENTE</code>.
          </p>
          <p className="meta">Passi nella guida docs/costi-github.md della repository.</p>
        </>
      ) : 'errore' in q.data ? (
        <Messaggio testo={`Consumi GitHub non disponibili. ${q.data.errore}`} />
      ) : (
        <>
          <p className="meta">
            Minuti usati dai controlli automatici (CI) questo mese. La repository è pubblica, quindi su GitHub non
            costano nulla: la spesa deve restare a zero.
          </p>
          <div
            style={{
              padding: '.7rem 0',
              borderBottom: '1px solid var(--bordo)',
              display: 'flex',
              justifyContent: 'space-between',
            }}
          >
            <b>Minuti di Actions</b>
            <span>{numero.format(q.data.minuti)}</span>
          </div>
          <div
            style={{
              padding: '.7rem 0',
              borderBottom: '1px solid var(--bordo)',
              display: 'flex',
              justifyContent: 'space-between',
              gap: '.5rem',
              flexWrap: 'wrap',
            }}
          >
            <b>Spesa del mese</b>
            {q.data.spesa > 0 ? (
              <span className="tag terra">{dollari.format(q.data.spesa)} da pagare</span>
            ) : (
              <span>{dollari.format(0)}</span>
            )}
          </div>
          <p className="meta" style={{ marginTop: '.8rem' }}>
            Aggiornato alle{' '}
            {new Date(q.data.aggiornato).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}; il mese è
            quello di GitHub (UTC) e la pagina rilegge i dati al massimo ogni 15 minuti.
          </p>
        </>
      )}
    </div>
  );
}

export function Consumi() {
  return (
    <>
      <SezioneCloudflare />
      <SezioneCopie />
      <SezioneGithub />
    </>
  );
}
