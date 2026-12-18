// Finestra degli iscritti: registro delle presenze.
// Diviso da IscrittiDirettivo.tsx senza cambiare nulla (change componenti-divisi).
import { useState } from 'react';
import { quandoRoma } from '../../../date';
import type { StatoPresenze } from '../../../../shared/tipi';

/** Barra sopra l'elenco: presenti, "Tutti presenti" e "Presenze a posto" (change registro-presenze). */
export function RegistroPresenze({
  p,
  tuttiPresenti,
  aPosto,
}: {
  p: StatoPresenze;
  tuttiPresenti: () => void;
  aPosto: (ore?: string) => void;
}) {
  const assenti = p.validi - p.presenti;
  // il foglio Wrapped vuole le ore di cammino: se l'uscita non le ha, si chiedono qui (change wrapped-dal-sito)
  const [ore, setOre] = useState('');
  const chiediOre = !!p.wrapped && !p.ore && !p.controllate;
  return (
    <section className="registro-presenze" aria-labelledby="titolo-presenze" data-testid="registro-presenze">
      <div>
        <h3 id="titolo-presenze">Registro presenze</h3>
        <p className="conteggio" aria-live="polite">
          <strong>{p.presenti}</strong> {p.presenti === 1 ? 'presente' : 'presenti'} su {p.validi}
          {assenti > 0 && ` · ${assenti} ${assenti === 1 ? 'assente' : 'assenti'}`}
        </p>
        <p className="meta">
          {p.controllate
            ? `Presenze a posto${p.da ? `, segnate da ${p.da}` : ''} (${quandoRoma(p.controllate)}).`
            : 'Di base sono tutti presenti: spegni "Presente" per chi non c’era, poi premi "Presenze a posto".'}
        </p>
      </div>
      <div className="azioni">
        {chiediOre && (
          <div className="ore-cammino">
            <label htmlFor="presenze-ore">Ore di cammino</label>
            <input
              id="presenze-ore"
              inputMode="decimal"
              placeholder="es. 4,30"
              value={ore}
              onChange={(x) => setOre(x.target.value)}
              aria-describedby="presenze-ore-aiuto"
            />
            <span id="presenze-ore-aiuto" className="meta">
              Ore e minuti, per il foglio Wrapped
            </span>
          </div>
        )}
        {assenti > 0 && (
          <button className="btn sec pic" onClick={tuttiPresenti}>
            Tutti presenti
          </button>
        )}
        {!p.controllate && (
          <button className="btn pic" onClick={() => aPosto(ore)}>
            Presenze a posto
          </button>
        )}
        {p.controllate && p.wrapped && (
          <button className="btn sec pic" onClick={() => aPosto()}>
            Aggiorna il foglio Wrapped
          </button>
        )}
      </div>
    </section>
  );
}
