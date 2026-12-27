import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { api, ErroreApi } from '../../api';
import { Messaggio } from '../../componenti/Pagina';
import { quandoRoma } from '../../date';

// Copia dei dati del direttivo sul foglio della vecchia app (change strumenti-direttivo, gruppo 6). Il sito scrive solo nelle schede Sito_* e non rilegge mai la copia.

interface EsitoCopia {
  configurato: boolean;
  ultima?: string;
  tentativo?: string;
  errore?: string;
  sospesa?: boolean;
}

const UN_GIORNO = 864e5;
const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : 'Errore di rete');

export function CopiaFogli() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['copia-fogli'], queryFn: () => api<EsitoCopia>('/api/admin/copia-fogli') });
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const [occupato, setOccupato] = useState(false);

  if (q.isPending) return null;
  if (q.isError) return <Messaggio testo={q.error.message} />;
  const d = q.data;

  const copiaOra = async () => {
    setOccupato(true);
    setMsg(null);
    try {
      const r = await api<EsitoCopia>('/api/admin/copia-fogli', { method: 'POST' });
      setMsg(r.errore ? { testo: `Copia non riuscita: ${r.errore}` } : { testo: 'Copia fatta.', ok: true });
      await qc.invalidateQueries({ queryKey: ['copia-fogli'] });
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
    setOccupato(false);
  };

  const vecchia = d.ultima && Date.now() - Date.parse(d.ultima.replace(' ', 'T') + 'Z') > UN_GIORNO;
  return (
    <div className="card" style={{ maxWidth: 720, marginTop: '1rem' }} data-testid="copia-fogli">
      <h3>Copia sui Fogli della vecchia app</h3>
      {!d.configurato ? (
        <p>
          La copia è spenta. Per accenderla chi gestisce il sito salva nel secret del Worker{' '}
          <code>FOGLIO_DIRETTIVO_ID</code> l&apos;ID del foglio &quot;NON TOCCARE - DATABASE APP DI GESTIONE&quot; e lo
          condivide come Editor con l&apos;account di servizio.
        </p>
      ) : (
        <>
          <p className="meta">
            Tessere cartacee, note, solleciti, conferme e registro vengono copiati nelle schede Sito_ del foglio dopo
            ogni modifica. Ogni ora il sito controlla se è cambiato altro e almeno una volta al giorno riscrive tutto.
            Le schede della vecchia app non vengono toccate; quello che si corregge a mano nelle schede Sito_ viene
            sovrascritto alla copia successiva.
          </p>
          <p>
            {d.ultima ? <>Ultima copia sui Fogli: {quandoRoma(d.ultima)}</> : 'Nessuna copia ancora riuscita.'}
            {d.sospesa && ' Un’altra copia è in attesa.'}
          </p>
          {(vecchia || d.errore) && (
            <div className="msg attenzione">
              {d.errore ? `L'ultimo tentativo non è riuscito: ${d.errore}. ` : ''}
              {vecchia
                ? "L'ultima copia riuscita è di più di un giorno fa: controlla che il foglio sia ancora condiviso con l'account di servizio. "
                : ''}
              I dati restano comunque salvati nel sito.
            </div>
          )}
          <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap', marginTop: '.6rem' }}>
            <button className="btn" disabled={occupato} onClick={() => void copiaOra()}>
              Copia ora
            </button>
          </div>
        </>
      )}
      {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
    </div>
  );
}
