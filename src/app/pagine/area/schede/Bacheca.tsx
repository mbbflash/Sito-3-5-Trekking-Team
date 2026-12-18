// Scheda Bacheca dei soci: avvisi e documenti.
// Diviso da Schede.tsx senza cambiare nulla (change componenti-divisi).
import { useQuery } from '@tanstack/react-query';
import { Icona } from '../../../componenti/Icona';
import { dataIt, giornoRoma } from '../../../date';
import { TELEGRAM_CHAT } from '../../../dati';
import { apiSocio } from '../../../pwa/area-offline';
import type { Avviso, Documento } from '../../../tipi';
import { useIo } from '../Area';
import { InvitoRinnovo } from '../Rinnovo';
import { DomandeGradimento } from '../Gradimento';
import { GiocoBacheca } from '../Gioco';
import { GiornoUscita } from '../GiornoUscita';
import { PresenzeRitrovo } from '../SenzaRete';
import { Stato } from './comuni';

export function Bacheca() {
  const io = useIo();
  const avvisi = useQuery({ queryKey: ['avvisi'], queryFn: () => apiSocio<Avviso[]>('/api/avvisi') });
  return (
    <>
      <PresenzeRitrovo io={io} />
      <GiornoUscita />
      <InvitoRinnovo />
      <DomandeGradimento />
      <GiocoBacheca />
      <a
        className="card canale"
        href={TELEGRAM_CHAT}
        target="_blank"
        rel="noopener"
        style={{ background: 'var(--tenue)', border: 0 }}
      >
        <Icona nome="chat" />
        <div>
          <b>Gruppo chat dei soci su Telegram</b>
          <div className="meta">Foto, passaggi in auto e ritrovi.</div>
        </div>
      </a>
      <Stato q={avvisi} />
      {avvisi.data &&
        (avvisi.data.length ? (
          avvisi.data.map((x) => (
            <div key={x.id} className="card">
              <h3>{x.titolo}</h3>
              <div className="meta">{dataIt(giornoRoma(x.creato))}</div>
              <p style={{ whiteSpace: 'pre-line', marginBottom: 0 }}>{x.testo}</p>
            </div>
          ))
        ) : (
          <div className="card vuoto-msg">Nessun avviso in bacheca.</div>
        ))}
      <h3 style={{ margin: '2rem 0 .8rem' }}>Documenti</h3>
      <Documenti />
    </>
  );
}

function Documenti() {
  const d = useQuery({ queryKey: ['documenti'], queryFn: () => apiSocio<Documento[]>('/api/documenti') });
  if (!d.data) return <Stato q={d} />;
  const cat = new Map<string, Documento[]>();
  for (const x of d.data) cat.set(x.categoria || 'Varie', [...(cat.get(x.categoria || 'Varie') ?? []), x]);
  if (!cat.size) return <div className="card vuoto-msg">Nessun documento caricato.</div>;
  return (
    <>
      {[...cat].map(([k, v]) => (
        <div key={k} className="card">
          <h3>{k}</h3>
          {v.map((x) => (
            <div key={x.id} style={{ padding: '.35rem 0' }}>
              <a className="link-documento" href={x.url} target="_blank" rel="noopener">
                <Icona nome="documento" /> <span>{x.titolo}</span>
              </a>
            </div>
          ))}
        </div>
      ))}
    </>
  );
}
