// Editor dell'avatar del socio (change area-socio-arricchita, spec area-soci "Avatar da escursionista"): le stesse
// scelte dell'avatar del quiz, ma con i pulsanti e i colori del sito e senza animazioni (DESIGN.md). Caricato a
// richiesta con React.lazy, per non appesantire il pacchetto principale.

import { useState } from 'react';
import {
  ACCESSORI,
  BARBE,
  CAPELLI,
  CAPPELLI,
  COLORI,
  COLORI_CAPELLI,
  COLORI_PANTALONI,
  COLORI_SCARPONI,
  ESPRESSIONI,
  GENERI,
  MAGLIE,
  OCCHIALI,
  PANTALONI,
  PELLI,
  SFONDI,
  ZAINI,
  avatarACaso,
  codificaAvatar,
  decodificaAvatar,
  type Avatar,
} from '../../shared/quiz/avatar';
import { Escursionista } from '../../quiz/Escursionista';

const NOMI: Record<string, string> = {
  f: 'Donna',
  m: 'Uomo',
  short: 'Corti',
  side: 'Ciuffo',
  long: 'Lunghi',
  bob: 'Caschetto',
  curly: 'Ricci',
  afro: 'Afro',
  bun: 'Chignon',
  braids: 'Trecce',
  hijab: 'Hijab',
  bald: 'Rasati',
  none: 'Nessuno',
  cap: 'Cappellino',
  beanie: 'Zuccotto',
  bucket: 'Pescatore',
  headband: 'Fascia',
  alpino: 'Alpino',
  paglia: 'Paglia',
  pompon: 'Pompon',
  round: 'Da vista',
  sun: 'Da sole',
  full: 'Folta',
  sorriso: 'Sorriso',
  risata: 'Risata',
  occhiolino: 'Occhiolino',
  concentrato: 'Concentrato',
  nessuno: 'Nessuno',
  piccolo: 'Piccolo',
  grande: 'Grande',
  borraccia: 'Borraccia',
  binocolo: 'Binocolo',
  mappa: 'Mappa',
  fiore: 'Fiore',
  bosco: 'Bosco',
  vetta: 'Vetta',
  lago: 'Lago',
  tramonto: 'Tramonto',
  no: 'No',
  si: 'Sì',
  lunghi: 'Lunghi',
  corti: 'Corti',
  zip: 'Zip-off',
};

const SCHEDE = ['Viso', 'Capelli', 'Cappello', 'Vestiti', 'Zaino', 'Sfondo'] as const;

function Scelte<T extends string>(p: {
  titolo: string;
  valori: readonly T[];
  valore: T;
  cambia: (v: T) => void;
  /** nomi diversi da quelli comuni, per l'accordo (la barba è "Corta") */
  nomi?: Record<string, string>;
}) {
  return (
    <fieldset className="avatar-scelte">
      <legend>{p.titolo}</legend>
      <div className="schede">
        {p.valori.map((v) => (
          <button
            key={v}
            type="button"
            className={p.valore === v ? 'attivo' : ''}
            aria-pressed={p.valore === v}
            onClick={() => p.cambia(v)}
          >
            {p.nomi?.[v] ?? NOMI[v] ?? v}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Colori(p: { titolo: string; colori: readonly string[]; valore: number; cambia: (i: number) => void }) {
  return (
    <fieldset className="avatar-scelte">
      <legend>{p.titolo}</legend>
      <div className="avatar-colori">
        {p.colori.map((c, i) => (
          <button
            key={c}
            type="button"
            aria-label={`${p.titolo} ${i + 1}`}
            aria-pressed={p.valore === i}
            onClick={() => p.cambia(i)}
            style={{ background: c }}
          />
        ))}
      </div>
    </fieldset>
  );
}

export default function EditorAvatar({
  iniziale,
  salva,
  annulla,
  occupato,
}: {
  /** avatar attuale; senza, l'editor parte da uno a caso */
  iniziale: string | null;
  salva: (codice: string) => void;
  annulla: () => void;
  occupato: boolean;
}) {
  const [valore, setValore] = useState(() => iniziale ?? codificaAvatar(avatarACaso()));
  const [scheda, setScheda] = useState<(typeof SCHEDE)[number]>('Viso');
  const a = decodificaAvatar(valore);
  const metti = (parte: Partial<Avatar>) => setValore(codificaAvatar({ ...a, ...parte }));

  return (
    <div className="editor-avatar">
      <h3>Il tuo escursionista</h3>
      <div className="editor-avatar-anteprima">
        <Escursionista valore={valore} posa="fermo" altezza={170} sfondo titolo="Anteprima del tuo avatar" />
        <button type="button" className="btn sec" onClick={() => setValore(codificaAvatar(avatarACaso()))}>
          A caso
        </button>
      </div>
      <div className="avatar-sezioni" role="tablist" aria-label="Parti dell'avatar">
        {SCHEDE.map((s) => (
          <button key={s} type="button" role="tab" aria-selected={scheda === s} onClick={() => setScheda(s)}>
            {s}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-label={scheda} className="editor-avatar-pannello">
        {scheda === 'Viso' && (
          <>
            <Scelte titolo="Genere" valori={GENERI} valore={a.genere} cambia={(genere) => metti({ genere })} />
            <Colori titolo="Carnagione" colori={PELLI} valore={a.pelle} cambia={(pelle) => metti({ pelle })} />
            <Scelte
              titolo="Espressione"
              valori={ESPRESSIONI}
              valore={a.espressione}
              cambia={(espressione) => metti({ espressione })}
            />
            <Scelte
              titolo="Barba"
              valori={BARBE}
              nomi={{ short: 'Corta' }}
              valore={a.barba}
              cambia={(barba) => metti({ barba })}
            />
            <Scelte
              titolo="Occhiali"
              valori={OCCHIALI}
              valore={a.occhiali}
              cambia={(occhiali) => metti({ occhiali })}
            />
          </>
        )}
        {scheda === 'Capelli' && (
          <>
            <Scelte titolo="Taglio" valori={CAPELLI} valore={a.capelli} cambia={(capelli) => metti({ capelli })} />
            <Colori
              titolo="Colore dei capelli"
              colori={COLORI_CAPELLI}
              valore={a.coloreCapelli}
              cambia={(coloreCapelli) => metti({ coloreCapelli })}
            />
          </>
        )}
        {scheda === 'Cappello' && (
          <>
            <Scelte
              titolo="Cappello"
              valori={CAPPELLI}
              valore={a.cappello}
              cambia={(cappello) => metti({ cappello })}
            />
            <Colori
              titolo="Colore del cappello"
              colori={COLORI}
              valore={a.coloreCappello}
              cambia={(coloreCappello) => metti({ coloreCappello })}
            />
          </>
        )}
        {scheda === 'Vestiti' && (
          <>
            <Colori titolo="Maglia" colori={MAGLIE} valore={a.maglia} cambia={(maglia) => metti({ maglia })} />
            <Scelte
              titolo="Pantaloni"
              valori={PANTALONI}
              valore={a.pantaloni}
              cambia={(pantaloni) => metti({ pantaloni })}
            />
            <Colori
              titolo="Colore dei pantaloni"
              colori={COLORI_PANTALONI}
              valore={a.colorePantaloni}
              cambia={(colorePantaloni) => metti({ colorePantaloni })}
            />
            <Colori
              titolo="Scarponi"
              colori={COLORI_SCARPONI}
              valore={a.coloreScarponi}
              cambia={(coloreScarponi) => metti({ coloreScarponi })}
            />
          </>
        )}
        {scheda === 'Zaino' && (
          <>
            <Scelte titolo="Zaino" valori={ZAINI} valore={a.zaino} cambia={(zaino) => metti({ zaino })} />
            <Colori
              titolo="Colore dello zaino"
              colori={COLORI}
              valore={a.coloreZaino}
              cambia={(coloreZaino) => metti({ coloreZaino })}
            />
            <Scelte
              titolo="Bastoncini"
              valori={['no', 'si'] as const}
              valore={a.bastoncini ? 'si' : 'no'}
              cambia={(v) => metti({ bastoncini: v === 'si' })}
            />
            <Scelte
              titolo="Accessorio"
              valori={ACCESSORI}
              valore={a.accessorio}
              cambia={(accessorio) => metti({ accessorio })}
            />
          </>
        )}
        {scheda === 'Sfondo' && (
          <Scelte titolo="Paesaggio" valori={SFONDI} valore={a.sfondo} cambia={(sfondo) => metti({ sfondo })} />
        )}
      </div>
      <div className="azioni-modale">
        <button type="button" className="btn" disabled={occupato} onClick={() => salva(valore)}>
          Salva
        </button>
        <button type="button" className="btn sec" onClick={annulla}>
          Annulla
        </button>
      </div>
    </div>
  );
}
