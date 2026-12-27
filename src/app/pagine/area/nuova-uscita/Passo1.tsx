// Nuova uscita, passo 1: da dove parti (scheda tecnica, uscita da rifare o da zero).
// Diviso da NuovaUscita.tsx senza cambiare nulla (change componenti-divisi).
import { migliaia } from '../../../../shared/formatta';
import { useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { classifica, dataPrevista, NOMI_DIFFICOLTA, percorsi, type Percorso } from '../../../../shared/assistente';
import type { Blocco } from '../../../../shared/blocchi';
import { api } from '../../../api';
import { Messaggio } from '../../../componenti/Pagina';
import { dataIt, oggiRoma } from '../../../date';
import type { EventoPubblico } from '../../../tipi';
import { VUOTO, testoDi, messaggioDi, daEvento, datiBox, paginaDaRifare, Scelta, Voce } from './comuni';
import type { Partenza, Lavoro, DatiAssistente } from './comuni';

export function Passo1({
  l,
  cambia,
  uscite,
}: {
  l: Lavoro;
  cambia: (x: Partial<Lavoro>) => void;
  uscite: EventoPubblico[];
}) {
  const [testo, setTesto] = useState('');
  const [errore, setErrore] = useState('');
  const ultimaScelta = useRef(0);
  const assistente = useQuery({
    queryKey: ['admin', 'assistente'],
    queryFn: () => api<DatiAssistente>('/api/admin/assistente'),
  });
  const schede = assistente.data?.schede;
  const conSchede = !!schede?.configurato && !schede.messaggio;
  const oggi = oggiRoma();
  const righe = schede?.righe;
  const lista = useMemo(() => percorsi(righe ?? []), [righe]);
  const usciteNote = assistente.data?.uscite;
  const proposte = useMemo(
    () =>
      classifica(
        lista,
        usciteNote ?? [],
        { data: l.data || dataPrevista(oggi), difficolta: 0, disl: 0, ore: 0, ritrovo: '', escludiRecenti: false },
        oggi,
      ),
    [lista, usciteNote, l.data, oggi],
  );
  const passate = useMemo(() => {
    const viste = new Set<string>();
    return uscite
      .filter((e) => e.data < oggi && !e.bozza)
      .filter((e) => {
        const k = e.titolo.trim().toLowerCase();
        if (viste.has(k)) return false;
        viste.add(k);
        return true;
      });
  }, [uscite, oggi]);
  const cerca = testo.trim().toLowerCase();

  const scegliScheda = (p: Percorso) =>
    cambia({
      scelta: p.nome,
      tipo: 'escursione',
      titolo: p.nome,
      difficolta: (p.livello && NOMI_DIFFICOLTA[p.livello]) || p.difficolta.slice(0, 20),
      km: testoDi(p.km),
      dislivello: testoDi(p.disl),
      durata: p.durata,
      quota_max: testoDi(p.quotaMax),
      quota_min: '',
      ritrovo: p.ritrovoNome || p.ritrovo,
      inizio: p.partenza,
      percorso: p.descrizione,
      descrizione: p.descrizione.split(/(?<=[.!?])\s/)[0]?.slice(0, 300) ?? '',
      pagina: null,
    });
  const scegliUscita = async (e: EventoPubblico) => {
    setErrore('');
    // con due clic rapidi vale l'ultima uscita scelta, anche se la sua risposta arriva prima dell'altra
    const mio = ++ultimaScelta.current;
    try {
      const { blocchi } = await api<{ blocchi: Blocco[] }>(`/api/admin/eventi/${e.id}/bozza`);
      if (mio !== ultimaScelta.current) return;
      const dati = blocchi.find((b) => b.tipo === 'dati');
      const nuovo: Lavoro = {
        ...VUOTO,
        ...daEvento(e),
        partenza: 'rifai',
        scelta: String(e.id),
        data: '',
        scadenza: '',
        iscrizioni_dal: '',
        contatto_giorno: '',
        durata: dati?.tipo === 'dati' ? dati.durata : '',
        quota_max: dati?.tipo === 'dati' ? dati.quota_max : '',
        quota_min: dati?.tipo === 'dati' ? dati.quota_min : '',
        pagina: blocchi.length ? paginaDaRifare(blocchi) : null,
      };
      cambia({ ...nuovo, pagina_da: datiBox(nuovo), scadenza_proposta: undefined });
    } catch (err) {
      if (mio === ultimaScelta.current) setErrore(messaggioDi(err));
    }
  };
  const scegli = (p: Partenza) => {
    if (p === l.partenza) return;
    cambia(p === 'zero' ? { ...VUOTO, partenza: 'zero', tipo: l.tipo } : { partenza: p, scelta: '' });
  };

  return (
    <>
      <h3 className="nu-domanda">Da dove partiamo?</h3>
      <p className="meta">
        Scegli una base: il sito compila per te tutto quello che sa già. Potrai cambiare ogni cosa nei passi successivi.
      </p>
      <div className="nu-scelte" role="radiogroup" aria-label="Da dove parti">
        {conSchede && (
          <Scelta
            on={l.partenza === 'scheda'}
            icona="montagna"
            titolo="Da una scheda tecnica"
            testo="Difficoltà, dislivello, durata e descrizione presi dal foglio delle schede tecniche."
            scegli={() => scegli('scheda')}
          />
        )}
        <Scelta
          on={l.partenza === 'rifai'}
          icona="calendario"
          titolo="Rifai un'uscita già fatta"
          testo="Copia dati e pagina di un'uscita passata. Data e iscritti partono da zero."
          scegli={() => scegli('rifai')}
        />
        <Scelta
          on={l.partenza === 'zero'}
          icona="idea"
          titolo="Da zero"
          testo="Una pagina con il modello di sempre: foto, dati, necessario, percorso."
          scegli={() => scegli('zero')}
        />
      </div>
      {l.partenza === 'zero' && (
        <div className="interruttore" role="radiogroup" aria-label="Tipo di uscita">
          {(['escursione', 'evento'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="radio"
              aria-checked={l.tipo === t}
              className={l.tipo === t ? 'on' : ''}
              onClick={() => cambia({ tipo: t, pagina: null })}
            >
              {t === 'escursione' ? 'Escursione' : 'Evento (cena, serata…)'}
            </button>
          ))}
        </div>
      )}
      {(l.partenza === 'scheda' || l.partenza === 'rifai') && (
        <>
          <label htmlFor="nu-cerca" className="nu-nascosta">
            Cerca
          </label>
          <input
            id="nu-cerca"
            type="search"
            className="nu-cerca"
            placeholder={l.partenza === 'scheda' ? 'Cerca un percorso…' : "Cerca un'uscita passata…"}
            value={testo}
            onChange={(e) => setTesto(e.target.value)}
          />
          {errore && <Messaggio testo={errore} />}
          <ul className="nu-elenco" role="listbox" aria-label={l.partenza === 'scheda' ? 'Schede tecniche' : 'Uscite'}>
            {l.partenza === 'scheda'
              ? proposte
                  .filter((p) => !cerca || p.nome.toLowerCase().includes(cerca))
                  .slice(0, cerca ? 30 : 8)
                  .map((p) => (
                    <Voce
                      key={p.nome}
                      on={l.scelta === p.nome}
                      titolo={p.nome}
                      dati={[p.difficolta, p.lunghezza, p.dislivello && `${p.dislivello} D+`, p.durata, p.ritrovoNome]}
                      punti={p.punteggio}
                      nota={
                        p.inProgramma
                          ? `già in programma il ${dataIt(p.inProgramma)}`
                          : (p.pro[0] ?? (p.ultimaData ? `ultima volta il ${dataIt(p.ultimaData)}` : ''))
                      }
                      scegli={() => scegliScheda(p)}
                    />
                  ))
              : passate
                  .filter((e) => !cerca || e.titolo.toLowerCase().includes(cerca))
                  .slice(0, cerca ? 30 : 8)
                  .map((e) => (
                    <Voce
                      key={e.id}
                      on={l.scelta === String(e.id)}
                      titolo={e.titolo}
                      dati={[
                        e.difficolta,
                        e.km ? `${e.km} km` : '',
                        e.dislivello ? `${migliaia(e.dislivello)} m D+` : '',
                        e.ha_pagina ? 'con pagina' : '',
                      ]}
                      nota={`fatta il ${dataIt(e.data)}`}
                      scegli={() => void scegliUscita(e)}
                    />
                  ))}
          </ul>
          {l.partenza === 'scheda' && (
            <p className="meta">Il punteggio è quello dell&apos;assistente Prossima uscita.</p>
          )}
          {l.partenza === 'rifai' && !passate.length && <p className="meta">Non ci sono ancora uscite passate.</p>}
        </>
      )}
    </>
  );
}
