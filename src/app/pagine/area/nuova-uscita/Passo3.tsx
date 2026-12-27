// Nuova uscita, passo 3: iscrizioni.
// Diviso da NuovaUscita.tsx senza cambiare nulla (change componenti-divisi).
import { erroreDi, Campo } from './comuni';
import type { Coda, Lavoro } from './comuni';
import { INTERRUTTORE } from '../../../componenti/interruttore';

export function Passo3({
  l,
  cambia,
  errori,
}: {
  l: Lavoro;
  cambia: (x: Partial<Lavoro>) => void;
  errori: [string, string][];
}) {
  return (
    <>
      <h3 className="nu-domanda">Iscrizioni</h3>
      <div className="riga">
        <Campo id="nu-posti" etichetta="Posti" aiuto="Lascia vuoto se non c'è un limite.">
          <input
            id="nu-posti"
            type="number"
            min={0}
            value={l.posti}
            onChange={(x) => cambia({ posti: x.target.value })}
          />
        </Campo>
        <Campo
          id="nu-scad"
          etichetta="Iscrizioni entro"
          errore={erroreDi(errori, 'scadenza')}
          aiuto="Ultimo giorno per iscriversi: di solito due giorni prima. Vuoto = fino al giorno dell'uscita."
        >
          <input id="nu-scad" type="date" value={l.scadenza} onChange={(x) => cambia({ scadenza: x.target.value })} />
        </Campo>
        <Campo
          id="nu-apre"
          etichetta="Iscrizioni aperte dal"
          errore={erroreDi(errori, 'iscrizioni_dal')}
          aiuto="Facoltativo: giorno e ora da cui ci si può iscrivere. I soci possono chiedere un'email l'ora prima. Vuoto = aperte subito."
        >
          <input
            id="nu-apre"
            type="datetime-local"
            value={l.iscrizioni_dal}
            aria-invalid={!!erroreDi(errori, 'iscrizioni_dal')}
            onChange={(x) => cambia({ iscrizioni_dal: x.target.value })}
          />
        </Campo>
        {l.tipo === 'evento' && (
          <Campo id="nu-prezzo" etichetta="Prezzo (€)" aiuto="Vuoto se è gratis.">
            <input
              id="nu-prezzo"
              type="number"
              min={0}
              step="0.5"
              value={l.prezzo}
              onChange={(x) => cambia({ prezzo: x.target.value })}
            />
          </Campo>
        )}
      </div>
      <fieldset className="nu-gruppo">
        <legend>Chi può iscriversi</legend>
        <label className="check">
          <input
            type="radio"
            name="nu-aperta"
            checked={!l.aperto_non_soci}
            onChange={() => cambia({ aperto_non_soci: false })}
          />
          Solo i soci, dall&apos;area soci
        </label>
        <label className="check">
          <input
            type="radio"
            name="nu-aperta"
            checked={l.aperto_non_soci}
            onChange={() => cambia({ aperto_non_soci: true })}
          />
          Tutti: anche i non soci, dal sito pubblico
        </label>
      </fieldset>
      <fieldset className="nu-gruppo">
        <legend>Quando i posti finiscono</legend>
        {(
          [
            ['no', 'Le iscrizioni si chiudono'],
            ['soci', "Lista d'attesa solo per i soci"],
            ['tutti', "Lista d'attesa per tutti"],
          ] as [Coda, string][]
        ).map(([v, t]) => (
          <label key={v} className="check">
            <input
              type="radio"
              name="nu-coda"
              checked={l.lista_attesa === v}
              onChange={() => cambia({ lista_attesa: v })}
            />
            {t}
          </label>
        ))}
        {l.lista_attesa !== 'no' && (
          <label className="check">
            <input
              type="checkbox"
              {...INTERRUTTORE}
              checked={l.conferma_subentro}
              onChange={(x) => cambia({ conferma_subentro: x.target.checked })}
            />
            Chi subentra dalla lista deve confermare entro 24 ore
          </label>
        )}
      </fieldset>
    </>
  );
}

// ---------- passo 4: pagina e anteprima ----------
