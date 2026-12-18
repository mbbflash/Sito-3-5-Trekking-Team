import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ErroreApi } from '../../api';
import { se, useConferma } from '../../componenti/Conferma';
import { Messaggio } from '../../componenti/Pagina';
import { useInLinea } from '../../pwa/rete';
import { daQuanto } from './Dispositivi';
import './connettore.css';

// Card "Connettore per assistenti AI" in Gestione › Impostazioni (change connettore-mcp-direttivo): indirizzo da
// incollare nell'assistente, come collegarlo, assistenti collegati di tutto il direttivo con Scollega, modifiche
// degli assistenti ancora annullabili con Annulla, ultime chiamate.
// Si scarica a parte, solo quando il direttivo apre la riga.

interface Card {
  attivo: boolean;
  indirizzo: string;
  collegamenti: {
    utente_id: number;
    persona: string;
    client_id: string;
    client: string;
    permesso: 'lettura' | 'modifiche';
    creato: number;
    ultimo_uso: number | null;
  }[];
  chiamate: {
    id: number;
    persona: string | null;
    client: string | null;
    strumento: string;
    /** nome dello strumento in parole, dal catalogo */
    titolo: string | null;
    parametri: string | null;
    esito: string;
    creato: string;
  }[];
  /** modifiche fatte dagli assistenti ancora annullabili (10 minuti) */
  annullabili: { id: number; persona: string; strumento: string; titolo: string; scade: number }[];
}

const messaggioDi = (e: unknown) => (e instanceof ErroreApi ? e.message : 'Errore di rete');

/** Data e ora di una riga del registro (UTC dal database) nel fuso italiano. */
const quando = (creato: string) =>
  new Date(creato.replace(' ', 'T') + 'Z').toLocaleString('it-IT', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

/** Parametri della chiamata in breve: "id 12, vista iscritti". */
function inBreve(parametri: string | null): string {
  try {
    const p = JSON.parse(parametri ?? '{}') as Record<string, unknown>;
    return Object.entries(p)
      .map(([k, v]) => `${k.replaceAll('_', ' ')} ${String(v)}`)
      .join(', ');
  } catch {
    return '';
  }
}

export default function ConnettoreAI() {
  const qc = useQueryClient();
  const inLinea = useInLinea();
  const chiedi = useConferma();
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const [occupato, setOccupato] = useState(false);
  const q = useQuery({ queryKey: ['admin', 'connettore'], queryFn: () => api<Card>('/api/admin/connettore') });

  if (q.isPending) return <p className="meta">Caricamento…</p>;
  if (q.isError) return <Messaggio testo={messaggioDi(q.error)} />;
  const c = q.data;

  const copia = async () => {
    try {
      await navigator.clipboard.writeText(c.indirizzo);
      setMsg({ testo: 'Indirizzo copiato.', ok: true });
    } catch {
      setMsg({ testo: 'Copia non riuscita: seleziona l’indirizzo e copialo a mano.' });
    }
  };

  const scollega = (x: Card['collegamenti'][number]) =>
    void chiedi({
      titolo: `Scollegare ${x.client} di ${x.persona}?`,
      testo: 'Smette subito di leggere il pannello. Per usarlo di nuovo andrà collegato dall’app.',
      conferma: 'Scollega',
    }).then(
      se(async () => {
        setOccupato(true);
        setMsg(null);
        try {
          await api(
            `/api/admin/connettore/collegamenti?utente=${x.utente_id}&client=${encodeURIComponent(x.client_id)}`,
            { method: 'DELETE' },
          );
          await qc.invalidateQueries({ queryKey: ['admin', 'connettore'] });
          setMsg({ testo: `${x.client} di ${x.persona} scollegato.`, ok: true });
        } catch (e) {
          setMsg({ testo: messaggioDi(e) });
        } finally {
          setOccupato(false);
        }
      }),
    );

  const annulla = async (x: Card['annullabili'][number]) => {
    setOccupato(true);
    setMsg(null);
    try {
      const r = await api<{ messaggio: string }>(`/api/admin/connettore/modifiche/${x.id}/annulla`, { method: 'POST' });
      setMsg({ testo: r.messaggio, ok: true });
    } catch (e) {
      setMsg({ testo: messaggioDi(e) });
    } finally {
      await qc.invalidateQueries({ queryKey: ['admin', 'connettore'] });
      setOccupato(false);
    }
  };

  return (
    <div className="connettore" data-testid="connettore-ai">
      <p>
        Chi è nel direttivo può usare il pannello da Claude, ChatGPT o un altro assistente che supporta i connettori
        MCP, entrando con il proprio account del sito. Con il permesso Lettura e modifiche segna anche presenze, note e
        bozze (si annullano per 10 minuti) e mostra un&apos;anteprima prima delle modifiche importanti. Email ai gruppi
        e cancellazioni restano nel sito; email e telefoni li vede solo quando glieli chiedi.
      </p>
      {!c.attivo && (
        <Messaggio testo="Il connettore è spento: si accende da Funzioni del sito, qui sopra. Spento, gli assistenti già collegati smettono di funzionare." />
      )}
      <p className="etichetta">Indirizzo da incollare nell&apos;assistente</p>
      <div className="connettore-indirizzo">
        <code>{c.indirizzo}</code>
        <button type="button" className="btn sec pic" onClick={() => void copia()}>
          Copia
        </button>
      </div>
      <ol className="connettore-passi">
        <li>
          <b>Claude</b>: Impostazioni, Connettori, Aggiungi connettore personalizzato. Incolla l&apos;indirizzo e premi
          Collega.
        </li>
        <li>
          <b>ChatGPT</b>: Impostazioni, App e connettori, attiva la modalità sviluppatore e crea un&apos;app con questo
          indirizzo e autenticazione OAuth.
        </li>
        <li>
          Si apre il sito: entra con il tuo account, scegli Solo lettura oppure Lettura e modifiche, premi Collega.
        </li>
      </ol>

      <h4>Assistenti collegati</h4>
      {c.collegamenti.length === 0 ? (
        <p className="meta">Nessuno, per ora.</p>
      ) : (
        <ul className="metodi-accesso">
          {c.collegamenti.map((x) => (
            <li key={`${x.utente_id}-${x.client_id}`}>
              <span>
                <b>{x.client}</b> di {x.persona}
                <br />
                <span className="meta">
                  {x.permesso === 'lettura' ? 'Solo lettura' : 'Lettura e modifiche'},{' '}
                  {x.ultimo_uso ? `ultimo uso ${daQuanto(x.ultimo_uso)}` : 'non ancora usato'}
                </span>
              </span>
              <button
                type="button"
                className="btn sec pic"
                disabled={!inLinea || occupato}
                aria-label={`Scollega ${x.client} di ${x.persona}`}
                onClick={() => scollega(x)}
              >
                Scollega
              </button>
            </li>
          ))}
        </ul>
      )}

      {c.annullabili.length > 0 && (
        <>
          <h4>Modifiche da annullare</h4>
          <p className="meta">Fatte da un assistente negli ultimi 10 minuti: Annulla le rimette com&apos;erano.</p>
          <ul className="metodi-accesso">
            {c.annullabili.map((x) => (
              <li key={x.id}>
                <span>
                  <b>{x.titolo}</b>
                  <br />
                  <span className="meta">
                    {x.persona}, annullabile fino alle{' '}
                    {new Date(x.scade).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </span>
                <button
                  type="button"
                  className="btn sec pic"
                  disabled={!inLinea || occupato}
                  aria-label={`Annulla ${x.titolo}`}
                  onClick={() => void annulla(x)}
                >
                  Annulla
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      <h4>Ultime chiamate</h4>
      {c.chiamate.length === 0 ? (
        <p className="meta">Ancora nessuna.</p>
      ) : (
        <ul className="connettore-chiamate">
          {c.chiamate.map((x) => (
            <li key={x.id}>
              <b>{x.titolo ?? x.strumento}</b>
              {inBreve(x.parametri) && <span className="meta"> ({inBreve(x.parametri)})</span>}
              <br />
              <span className="meta">
                {x.persona ?? 'Persona tolta'}
                {x.client ? ` con ${x.client}` : ''}, {quando(x.creato)}
                {x.esito !== 'ok' ? `, ${x.esito}` : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
      {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
    </div>
  );
}
