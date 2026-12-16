// Foto caricate che nessuna pagina usa più (change manutenzione-codice, spec pagine-uscite "Foto non usate"):
// si eliminano solo a mano, con una conferma. Le foto degli ultimi 7 giorni non compaiono mai.

import { useState } from 'react';
import { se, useConferma } from '../../componenti/Conferma';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ErroreApi } from '../../api';
import { immagine } from '../../componenti/Blocchi';
import { Messaggio } from '../../componenti/Pagina';
import { dataIt, giornoRoma } from '../../date';
import { useFunzione } from '../../query';

interface Risposta {
  configurato: boolean;
  foto: { nome: string; url: string; dimensione: number; caricata: string }[];
  totale: number;
  spazio: number;
}

const peso = (byte: number) =>
  byte >= 1e6
    ? `${(byte / 1e6).toLocaleString('it-IT', { maximumFractionDigits: 1 })} MB`
    : `${Math.max(1, Math.round(byte / 1e3))} KB`;

export function FotoNonUsate() {
  const accesa = useFunzione('foto_non_usate');
  const qc = useQueryClient();
  const chiedi = useConferma();
  const [aperto, setAperto] = useState(false);
  const [occupato, setOccupato] = useState(false);
  const [msg, setMsg] = useState<{ testo: string; ok?: boolean } | null>(null);
  const q = useQuery({
    queryKey: ['admin', 'foto-non-usate'],
    queryFn: () => api<Risposta>('/api/admin/foto-non-usate'),
    enabled: accesa && aperto,
  });
  if (!accesa) return null;

  const elimina = async (nomi: string[]) => {
    setOccupato(true);
    setMsg(null);
    let fatte = 0;
    let errore = '';
    for (const nome of nomi) {
      try {
        await api(`/api/admin/foto/${nome}`, { method: 'DELETE' });
        fatte++;
      } catch (e) {
        errore = e instanceof ErroreApi ? e.message : 'Errore di rete';
      }
    }
    await qc.invalidateQueries({ queryKey: ['admin', 'foto-non-usate'] });
    setOccupato(false);
    setMsg(
      errore
        ? { testo: `${fatte ? `Eliminate ${fatte}. ` : ''}Una non è stata eliminata: ${errore}` }
        : { testo: fatte === 1 ? 'Foto eliminata.' : `Eliminate ${fatte} foto.`, ok: true },
    );
  };
  const d = q.data;

  return (
    <section className="card foto-non-usate" data-testid="foto-non-usate" aria-labelledby="foto-non-usate-titolo">
      <h2 id="foto-non-usate-titolo">Foto non usate</h2>
      <p className="meta">
        Foto caricate da più di 7 giorni che nessuna pagina, uscita o versione salvata usa più. Eliminarle libera spazio
        nell&apos;archivio; non si possono recuperare.
      </p>
      {!aperto ? (
        <button type="button" className="btn sec" onClick={() => setAperto(true)}>
          Cerca le foto non usate
        </button>
      ) : q.isError ? (
        <Messaggio testo={q.error.message} />
      ) : !d ? (
        <p className="meta" aria-live="polite">
          Controllo le foto…
        </p>
      ) : !d.configurato ? (
        <Messaggio testo="Archivio foto non configurato." />
      ) : (
        <>
          <p aria-live="polite">
            {d.totale
              ? `${d.totale} ${d.totale === 1 ? 'foto non usata' : 'foto non usate'}, ${peso(d.spazio)} in tutto.`
              : 'Nessuna foto da eliminare: tutte le foto caricate sono usate.'}
          </p>
          {msg && <Messaggio testo={msg.testo} ok={!!msg.ok} />}
          {d.foto.length > 0 && (
            <>
              <ul className="foto-griglia">
                {d.foto.map((f) => (
                  <li key={f.nome}>
                    <img src={immagine(f.url)} alt="" loading="lazy" />
                    <span className="meta">
                      <span>{dataIt(giornoRoma(f.caricata))}</span>
                      <span>{peso(f.dimensione)}</span>
                    </span>
                    <button
                      type="button"
                      className="btn sec pic elimina"
                      disabled={occupato}
                      aria-label={`Elimina la foto caricata ${dataIt(giornoRoma(f.caricata))}`}
                      onClick={() =>
                        void chiedi({
                          titolo: 'Eliminare questa foto?',
                          testo: 'Il file viene cancellato dallo spazio delle foto e non si può recuperare.',
                          conferma: 'Elimina la foto',
                          pericolo: true,
                        }).then(se(() => elimina([f.nome])))
                      }
                    >
                      Elimina
                    </button>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="btn sec elimina"
                disabled={occupato}
                onClick={() =>
                  void chiedi({
                    titolo: `Eliminare tutte le ${d.foto.length} foto mostrate?`,
                    testo: 'I file vengono cancellati dallo spazio delle foto e non si possono recuperare.',
                    conferma: `Elimina ${d.foto.length} foto`,
                    pericolo: true,
                    spunta: true,
                  }).then(se(() => elimina(d.foto.map((f) => f.nome))))
                }
              >
                Elimina tutte le foto mostrate
              </button>
            </>
          )}
        </>
      )}
    </section>
  );
}
