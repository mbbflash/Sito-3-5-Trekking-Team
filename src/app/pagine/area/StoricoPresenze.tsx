// Importazione una tantum dello storico delle presenze da un foglio Google del direttivo (change storico-presenze,
// spec gestione-direttivo): link, anteprima per escursione, nomi da scegliere, Importa.
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useConferma } from '../../componenti/Conferma';
import type { AnteprimaStorico, EsitoStorico } from '../../../shared/tipi';
import { api, ErroreApi } from '../../api';
import { Messaggio } from '../../componenti/Pagina';
import { dataIt } from '../../date';
import type { Socio } from '../../tipi';

const SALTA = '';
/** "1 evento", "3 eventi" */
const conta = (n: number, uno: string, tanti: string) => `${n} ${n === 1 ? uno : tanti}`;
const numero = (n: number | null, unita: string) => (n === null ? '' : `${n.toLocaleString('it-IT')} ${unita}`);

export function StoricoPresenze() {
  const qc = useQueryClient();
  const chiedi = useConferma();
  const [link, setLink] = useState('');
  const [a, setA] = useState<AnteprimaStorico | null>(null);
  const [scelte, setScelte] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const [occupato, setOccupato] = useState(false);
  // tutti i soci, per abbinare a mano un nome scritto in modo diverso (soprannome, secondo nome)
  const soci = useQuery({
    queryKey: ['admin', 'soci'],
    queryFn: () => api<Socio[]>('/api/admin/soci'),
    enabled: !!a?.daScegliere.length,
  }).data;

  const lancia = async (fn: () => Promise<void>) => {
    setOccupato(true);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg({ testo: e instanceof ErroreApi ? e.message : 'Errore di rete' });
    }
    setOccupato(false);
  };
  const anteprima = (ev: FormEvent) => {
    ev.preventDefault();
    void lancia(async () => {
      const r = await api<AnteprimaStorico>('/api/admin/storico-presenze/anteprima', {
        method: 'POST',
        body: { link },
      });
      setA(r);
      // omonimi: nessuna scelta già fatta; nomi senza socio: "salta"
      setScelte(Object.fromEntries(r.daScegliere.map((n) => [n.chiave, SALTA])));
    });
  };
  const importa = () =>
    lancia(async () => {
      if (!a) return;
      if (
        !(await chiedi({
          titolo: `Importare le presenze di ${conta(a.escursioni.length, 'escursione', 'escursioni')}?`,
          testo: 'Le presenze vengono aggiunte al sito. Rifarlo non crea doppioni.',
          conferma: 'Importa',
        }))
      )
        return;
      const r = await api<EsitoStorico>('/api/admin/storico-presenze/importa', {
        method: 'POST',
        body: {
          link,
          scelte: Object.fromEntries(Object.entries(scelte).map(([k, v]) => [k, v === SALTA ? null : Number(v)])),
        },
      });
      setA(null);
      setMsg({
        testo: `Salvate ${conta(r.salvate, 'presenza', 'presenze')} (${r.giaPresenti} c'erano già), ${conta(r.nuoviEventi, 'evento aggiunto', 'eventi aggiunti')} all'archivio, ${conta(r.saltati, 'persona saltata', 'persone saltate')}.${r.daControllare ? ` ${conta(r.daControllare, 'evento resta', 'eventi restano')} da controllare nel registro presenze, perché qualche nome non è abbinato.` : ''}`,
        ok: true,
      });
      await qc.invalidateQueries();
    });

  return (
    <div className="card" style={{ maxWidth: 720, marginTop: '1rem' }} data-testid="storico-presenze">
      <h3>Importa lo storico delle presenze</h3>
      <p className="meta">
        Da un foglio Google con una riga per presenza e le colonne Socio, Data e NomeEscursione (più Km e Dislivello),
        condiviso con l&apos;account di servizio del sito. Le presenze diventano eventi fatti nel profilo dei soci.
        Prima si vede l&apos;anteprima; rifare l&apos;importazione non crea doppioni.
      </p>
      <form onSubmit={anteprima} style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap', alignItems: 'end' }}>
        <label style={{ flex: '1 1 18rem' }}>
          Link del foglio
          <input
            type="url"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="https://docs.google.com/spreadsheets/d/…"
            required
          />
        </label>
        <button className="btn sec" disabled={occupato || !link.trim()}>
          Anteprima
        </button>
      </form>
      {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
      {a && (
        <div style={{ marginTop: '1rem' }} data-testid="anteprima-storico">
          <h4>Anteprima</h4>
          <p>
            {conta(a.escursioni.length, 'escursione', 'escursioni')},{' '}
            {conta(a.abbinate, 'presenza abbinata', 'presenze abbinate')} a un socio
            {a.nuoviEventi > 0 && <>, {conta(a.nuoviEventi, 'evento', 'eventi')} da aggiungere all&apos;archivio</>}
            {a.scartate > 0 && (
              <>, {conta(a.scartate, 'riga ignorata', 'righe ignorate')} senza nome, data o escursione</>
            )}
            .
          </p>
          {a.escursioni.length === 0 ? (
            <p className="meta">
              Nel foglio non ci sono schede con le colonne Socio, Data e NomeEscursione, o le escursioni sono future.
            </p>
          ) : (
            <div className="scorri">
              <table className="tabella-schede">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Escursione nel foglio</th>
                    <th>Evento del sito</th>
                    <th>Soci</th>
                  </tr>
                </thead>
                <tbody>
                  {a.escursioni.map((e) => (
                    <tr key={`${e.data}|${e.titolo}`}>
                      <td data-etichetta="Data">
                        {dataIt(e.data)}
                        {e.giorni > 1 && <span className="meta"> ({e.giorni} giorni)</span>}
                      </td>
                      <td data-etichetta="Nel foglio">
                        {e.titolo}{' '}
                        <span className="meta">
                          {[numero(e.km, 'km'), numero(e.dislivello, 'm')].filter(Boolean).join(' · ')}
                        </span>
                      </td>
                      <td data-etichetta="Nel sito">
                        {e.evento ? (
                          e.evento.titolo
                        ) : (
                          <>
                            <span className="tag">nuovo in archivio</span>
                            {e.diverso && (
                              <span className="meta" style={{ display: 'block' }}>
                                Quel giorno c&apos;è già «{e.diverso}», con un titolo diverso
                              </span>
                            )}
                          </>
                        )}
                      </td>
                      <td data-etichetta="Soci">
                        {e.abbinati} su {e.partecipanti}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {a.daScegliere.length > 0 && (
            <>
              <h4 style={{ marginTop: '1rem' }}>Nomi da abbinare ({a.daScegliere.length})</h4>
              <p className="meta">
                Nomi senza un socio con lo stesso nome e cognome, oppure con più soci possibili. Scegli il socio giusto
                o lascia &quot;Salta&quot;: le persone saltate non vengono salvate.
              </p>
              <div className="scorri">
                <table className="tabella-schede">
                  <thead>
                    <tr>
                      <th>Nel foglio</th>
                      <th>Presenze</th>
                      <th>Socio del sito</th>
                    </tr>
                  </thead>
                  <tbody>
                    {a.daScegliere.map((n) => (
                      <tr key={n.chiave}>
                        <td data-etichetta="Nel foglio">
                          {n.nome}
                          {n.candidati.length > 1 && <span className="meta"> (omonimi)</span>}
                        </td>
                        <td data-etichetta="Presenze">{n.righe}</td>
                        <td data-etichetta="Socio">
                          <SceltaSocio
                            nome={n.nome}
                            candidati={n.candidati}
                            altri={soci ?? []}
                            valore={scelte[n.chiave] ?? SALTA}
                            cambia={(v) => setScelte((s) => ({ ...s, [n.chiave]: v }))}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          <div style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap', marginTop: '.6rem' }}>
            <button className="btn" disabled={occupato || a.escursioni.length === 0} onClick={() => void importa()}>
              Importa le presenze
            </button>
            <button className="btn sec" disabled={occupato} onClick={() => setA(null)}>
              Annulla
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Scelta del socio per un nome: prima i soci con lo stesso nome (omonimi), poi tutti gli altri soci per i nomi
 * scritti in modo diverso, oppure "Salta". */
function SceltaSocio({
  nome,
  candidati,
  altri,
  valore,
  cambia,
}: {
  nome: string;
  candidati: AnteprimaStorico['daScegliere'][number]['candidati'];
  altri: Socio[];
  valore: string;
  cambia: (v: string) => void;
}) {
  const giaProposti = new Set(candidati.map((c) => c.id));
  const resto = altri
    .filter((x) => x.socio !== 0 && !giaProposti.has(x.id))
    .sort((x, y) => x.cognome.localeCompare(y.cognome) || x.nome.localeCompare(y.nome));
  return (
    <select aria-label={`Socio per ${nome}`} value={valore} onChange={(e) => cambia(e.target.value)}>
      <option value={SALTA}>Salta</option>
      {candidati.length > 0 && (
        <optgroup label="Stesso nome">
          {candidati.map((c) => (
            <option key={c.id} value={String(c.id)}>
              {c.nome}
              {c.numero_tessera ? ` · n° ${c.numero_tessera}` : ''}
              {c.attivo ? '' : ' · non attivo'}
            </option>
          ))}
        </optgroup>
      )}
      {resto.length > 0 && (
        <optgroup label="Altri soci">
          {resto.map((x) => (
            <option key={x.id} value={String(x.id)}>
              {x.cognome} {x.nome}
              {x.numero_tessera ? ` · n° ${x.numero_tessera}` : ''}
              {x.attivo ? '' : ' · non attivo'}
            </option>
          ))}
        </optgroup>
      )}
    </select>
  );
}
