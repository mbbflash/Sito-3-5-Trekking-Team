import { plurale } from '../../../shared/formatta';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useConferma } from '../../componenti/Conferma';
import { api, ErroreApi } from '../../api';
import { Messaggio } from '../../componenti/Pagina';
import { quandoRoma } from '../../date';

// Copia dei dati del direttivo sul foglio della vecchia app e importazione (change strumenti-direttivo, gruppo 6;
// Log nel registro: change registro-vecchia-app). Il sito scrive solo nelle schede Sito_* e non rilegge mai la copia.

interface EsitoCopia {
  configurato: boolean;
  ultima?: string;
  tentativo?: string;
  errore?: string;
  sospesa?: boolean;
}

interface RigaVecchia {
  tipo: 'tessera' | 'nota' | 'sollecito' | 'registro';
  tessera: string;
  socio: string;
  valore: string;
  nome_sito: string | null;
  esito: 'importa' | 'gia_presente' | 'senza_socio' | 'non_valida' | 'troppo_vecchia';
}

const NOME_ESITO: Record<RigaVecchia['esito'], string> = {
  importa: 'da importare',
  gia_presente: 'già presente nel sito, resta quello del sito',
  senza_socio: 'nessun socio corrispondente',
  non_valida: 'data non leggibile',
  troppo_vecchia: 'più vecchia di 24 mesi, non si importa',
};

/** Righe del registro mostrate nell'anteprima: il Log può averne migliaia. */
const MAX_REGISTRO = 100;

const UN_GIORNO = 864e5;
const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : 'Errore di rete');

export function CopiaFogli() {
  const qc = useQueryClient();
  const chiedi = useConferma();
  const q = useQuery({ queryKey: ['copia-fogli'], queryFn: () => api<EsitoCopia>('/api/admin/copia-fogli') });
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const [occupato, setOccupato] = useState(false);
  const [righe, setRighe] = useState<RigaVecchia[] | null>(null);

  if (q.isPending) return null;
  if (q.isError) return <Messaggio testo={q.error.message} />;
  const d = q.data;

  const lancia = async (fai: () => Promise<void>) => {
    setOccupato(true);
    setMsg(null);
    try {
      await fai();
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    }
    setOccupato(false);
  };
  const copiaOra = () =>
    lancia(async () => {
      const r = await api<EsitoCopia>('/api/admin/copia-fogli', { method: 'POST' });
      setMsg(r.errore ? { testo: `Copia non riuscita: ${r.errore}` } : { testo: 'Copia fatta.', ok: true });
      await qc.invalidateQueries({ queryKey: ['copia-fogli'] });
    });
  const anteprima = () =>
    lancia(async () => {
      setRighe((await api<{ righe: RigaVecchia[] }>('/api/admin/vecchia-app/anteprima', { method: 'POST' })).righe);
    });
  const importa = () =>
    lancia(async () => {
      if (
        !(await chiedi({
          titolo: 'Importare i dati dalla vecchia app?',
          testo:
            'Spunte, note, solleciti e registro vengono aggiunti al sito. I dati già presenti nel sito non cambiano.',
          conferma: 'Importa',
        }))
      )
        return;
      const r = await api<{ tessere: number; note: number; solleciti: number; registro: number }>(
        '/api/admin/vecchia-app/importa',
        { method: 'POST' },
      );
      setRighe(null);
      setMsg({
        testo: `Importati ${r.tessere} tessere, ${r.note} note, ${r.solleciti} solleciti e ${r.registro} voci del registro.`,
        ok: true,
      });
      await qc.invalidateQueries({ queryKey: ['admin', 'soci'] });
      await qc.invalidateQueries({ queryKey: ['registro'] });
    });

  const vecchia = d.ultima && Date.now() - Date.parse(d.ultima.replace(' ', 'T') + 'Z') > UN_GIORNO;
  const daImportare = righe?.filter((r) => r.esito === 'importa').length ?? 0;
  const delRegistro = righe?.filter((r) => r.tipo === 'registro') ?? [];
  const visibili = righe ? [...righe.filter((r) => r.tipo !== 'registro'), ...delRegistro.slice(0, MAX_REGISTRO)] : [];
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
            <button className="btn sec" disabled={occupato} onClick={() => void anteprima()}>
              Importa dalla vecchia app…
            </button>
          </div>
        </>
      )}
      {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
      {righe && (
        <div style={{ marginTop: '1rem' }} data-testid="anteprima-vecchia-app">
          <h4>Anteprima dell&apos;importazione</h4>
          <p className="meta">
            Spunte delle tessere, note e solleciti della vecchia app, abbinati per numero di tessera o per cognome e
            nome, e le righe del suo Log come voci del registro, con la loro data (per il registro, nelle colonne dei
            soci c&apos;è chi ha fatto la modifica). Si importa solo dove il sito non ha già un dato e rifarlo non crea
            doppioni; il testo delle note non entra nel registro. Da fare il giorno del passaggio al sito, poi la
            vecchia app si spegne.
          </p>
          {righe.length === 0 ? (
            <p className="meta">Nella vecchia app non ci sono dati da importare.</p>
          ) : (
            <div className="scorri">
              <table className="tabella-schede">
                <thead>
                  <tr>
                    <th>Tipo</th>
                    <th>Socio nella vecchia app</th>
                    <th>Socio nel sito</th>
                    <th>Valore</th>
                    <th>Esito</th>
                  </tr>
                </thead>
                <tbody>
                  {visibili.map((r, i) => (
                    <tr key={i}>
                      <td data-etichetta="Tipo">{r.tipo}</td>
                      <td data-etichetta="Vecchia app">
                        {r.socio} {r.tessera && <span className="meta">n° {r.tessera}</span>}
                      </td>
                      <td data-etichetta="Sito">{r.nome_sito ?? ''}</td>
                      <td data-etichetta="Valore">{r.valore}</td>
                      <td data-etichetta="Esito">{NOME_ESITO[r.esito]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {delRegistro.length > MAX_REGISTRO && (
                <p className="meta">
                  E{' '}
                  {delRegistro.length - MAX_REGISTRO === 1
                    ? 'un’altra riga'
                    : `altre ${delRegistro.length - MAX_REGISTRO} righe`}{' '}
                  del registro, non mostrate qui.
                </p>
              )}
            </div>
          )}
          <div style={{ display: 'flex', gap: '.5rem', marginTop: '.6rem' }}>
            <button className="btn" disabled={occupato || !daImportare} onClick={() => void importa()}>
              Importa {plurale(daImportare, 'riga', 'righe')}
            </button>
            <button className="btn sec" disabled={occupato} onClick={() => setRighe(null)}>
              Annulla
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
