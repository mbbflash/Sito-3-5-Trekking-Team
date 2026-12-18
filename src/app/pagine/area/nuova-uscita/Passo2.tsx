// Nuova uscita, passo 2: quando e dove.
// Diviso da NuovaUscita.tsx senza cambiare nulla (change componenti-divisi).
import { useMemo } from 'react';
import { RITROVI } from '../../../../shared/assistente';
import type { EventoPubblico } from '../../../tipi';
import { LIVELLI, erroreDi, Campo } from './comuni';
import type { Lavoro } from './comuni';

export function Passo2({
  l,
  cambia,
  uscite,
  errori,
}: {
  l: Lavoro;
  cambia: (x: Partial<Lavoro>) => void;
  uscite: EventoPubblico[];
  errori: [string, string][];
}) {
  const recenti = useMemo(() => {
    const visti = new Set<string>();
    const tutti = [...uscite.map((e) => e.ritrovo ?? ''), ...RITROVI.map((r) => r.nome)];
    return tutti
      .map((r) => r.trim())
      .filter((r) => {
        const k = r.toLowerCase();
        if (!r || visti.has(k)) return false;
        visti.add(k);
        return true;
      })
      .slice(0, 6);
  }, [uscite]);
  const escursione = l.tipo === 'escursione';
  const e = (c: string) => erroreDi(errori, c);
  return (
    <>
      <h3 className="nu-domanda">Quando e dove</h3>
      <Campo
        id="nu-titolo"
        etichetta="Titolo *"
        errore={e('titolo')}
        aiuto="Il nome della meta, come lo vedranno i soci."
      >
        <input
          id="nu-titolo"
          value={l.titolo}
          maxLength={150}
          aria-invalid={!!e('titolo')}
          onChange={(x) => cambia({ titolo: x.target.value })}
        />
      </Campo>
      <div className="riga">
        <Campo id="nu-data" etichetta="Data *" errore={e('data')}>
          <input
            id="nu-data"
            type="date"
            value={l.data}
            aria-invalid={!!e('data')}
            onChange={(x) => cambia({ data: x.target.value })}
          />
        </Campo>
        <Campo id="nu-ora" etichetta="Ora del ritrovo">
          <input id="nu-ora" type="time" value={l.ora} onChange={(x) => cambia({ ora: x.target.value })} />
        </Campo>
      </div>
      <Campo id="nu-ritrovo" etichetta="Luogo di ritrovo" aiuto="Dove ci si trova per partire insieme.">
        <input
          id="nu-ritrovo"
          value={l.ritrovo}
          maxLength={200}
          onChange={(x) => cambia({ ritrovo: x.target.value })}
        />
      </Campo>
      {recenti.length > 0 && (
        <div className="nu-chips" aria-label="Ritrovi usati di recente">
          {recenti.map((r) => (
            <button
              key={r}
              type="button"
              className={'btn sec pic' + (l.ritrovo === r ? ' attivo-pic' : '')}
              onClick={() => cambia({ ritrovo: r })}
            >
              {r}
            </button>
          ))}
        </div>
      )}
      <Campo
        id="nu-contatto"
        etichetta="Contatto per il giorno dell'uscita"
        aiuto="Facoltativo: nome e telefono di chi accompagna. Lo vedono solo gli iscritti, in Bacheca dal pomeriggio prima."
      >
        <input
          id="nu-contatto"
          value={l.contatto_giorno}
          maxLength={120}
          autoComplete="off"
          placeholder="Marco 333 123 4567"
          onChange={(x) => cambia({ contatto_giorno: x.target.value })}
        />
      </Campo>
      {escursione && (
        <div className="riga">
          <Campo id="nu-diff" etichetta="Difficoltà">
            <select id="nu-diff" value={l.difficolta} onChange={(x) => cambia({ difficolta: x.target.value })}>
              <option value="">Non indicata</option>
              {[...LIVELLI, ...(l.difficolta && !LIVELLI.includes(l.difficolta) ? [l.difficolta] : [])].map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </Campo>
          <Campo id="nu-km" etichetta="Lunghezza (km)">
            <input
              id="nu-km"
              type="number"
              min={0}
              step="0.1"
              value={l.km}
              onChange={(x) => cambia({ km: x.target.value })}
            />
          </Campo>
          <Campo id="nu-disl" etichetta="Dislivello (m)">
            <input
              id="nu-disl"
              type="number"
              min={0}
              value={l.dislivello}
              onChange={(x) => cambia({ dislivello: x.target.value })}
            />
          </Campo>
          <Campo
            id="nu-durata"
            etichetta="Durata"
            aiuto="Ore di cammino, per esempio 4,30 h. Vanno anche nel foglio Wrapped."
          >
            <input
              id="nu-durata"
              value={l.durata}
              maxLength={30}
              onChange={(x) => cambia({ durata: x.target.value })}
            />
          </Campo>
        </div>
      )}
      {escursione && (
        <>
          {/* box del percorso: la pagina esce già completa, senza testi da scrivere a mano (change uscita-dalle-box) */}
          <div className="riga">
            <Campo id="nu-inizio" etichetta="Località di partenza" aiuto="Da dove si parte a piedi.">
              <input
                id="nu-inizio"
                value={l.inizio}
                maxLength={120}
                placeholder="Piglionico"
                onChange={(x) => cambia({ inizio: x.target.value })}
              />
            </Campo>
            <Campo id="nu-ora-partenza" etichetta="Partenza a piedi">
              <input
                id="nu-ora-partenza"
                type="time"
                value={l.ora_partenza}
                onChange={(x) => cambia({ ora_partenza: x.target.value })}
              />
            </Campo>
            <Campo id="nu-rientro" etichetta="Rientro previsto">
              <input
                id="nu-rientro"
                type="time"
                value={l.rientro}
                onChange={(x) => cambia({ rientro: x.target.value })}
              />
            </Campo>
          </div>
          <Campo
            id="nu-traccia"
            etichetta="Link della traccia"
            aiuto="Facoltativo: Wikiloc, Komoot o simili. Diventa il pulsante Apri la traccia nella pagina."
          >
            <input
              id="nu-traccia"
              type="url"
              inputMode="url"
              value={l.traccia}
              maxLength={500}
              placeholder="https://"
              onChange={(x) => cambia({ traccia: x.target.value })}
            />
          </Campo>
        </>
      )}
      <Campo
        id="nu-desc"
        etichetta="Descrizione breve"
        aiuto="Compare nel calendario sotto il titolo e, per le escursioni, nella pagina come descrizione del percorso."
      >
        <textarea
          id="nu-desc"
          value={l.descrizione}
          maxLength={3000}
          onChange={(x) => cambia({ descrizione: x.target.value })}
        />
      </Campo>
    </>
  );
}

// ---------- passo 3: iscrizioni ----------
