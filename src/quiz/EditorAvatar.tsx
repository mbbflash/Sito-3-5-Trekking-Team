import { useEffect, useState } from 'react';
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
  type Avatar as DatiAvatar,
} from '../shared/quiz';
import { Escursionista } from './Escursionista';

// Editor "Prepara il tuo escursionista" a schede, con anteprima che cammina sul posto e saltella a ogni cambio, e
// "a caso" (requisiti "Avatar personalizzabile" ed "Escursionista che cammina").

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

const SCHEDE = ['Viso', 'Capelli', 'Testa', 'Vestiti', 'Zaino e accessori', 'Sfondo'] as const;

function Scelte<T extends string>(props: { titolo: string; valori: readonly T[]; valore: T; cambia: (v: T) => void }) {
  return (
    <fieldset className="grid gap-1.5">
      <legend className="font-display text-sm font-bold uppercase tracking-wide text-bosco">{props.titolo}</legend>
      <div className="flex flex-wrap gap-1.5">
        {props.valori.map((v) => (
          <button
            key={v}
            type="button"
            aria-pressed={props.valore === v}
            onClick={() => props.cambia(v)}
            className="min-h-11 rounded-full border-2 px-3 text-sm font-semibold aria-pressed:border-bordeaux aria-pressed:bg-bordeaux aria-pressed:text-white border-stone-200 bg-white"
          >
            {NOMI[v] ?? v}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Colori(props: { titolo: string; colori: readonly string[]; valore: number; cambia: (i: number) => void }) {
  return (
    <fieldset className="grid gap-1.5">
      <legend className="font-display text-sm font-bold uppercase tracking-wide text-bosco">{props.titolo}</legend>
      <div className="flex flex-wrap gap-2">
        {props.colori.map((c, i) => (
          <button
            key={c}
            type="button"
            aria-label={`${props.titolo} ${i + 1}`}
            aria-pressed={props.valore === i}
            onClick={() => props.cambia(i)}
            className="size-11 rounded-full border-4 border-white shadow ring-2 ring-stone-200 aria-pressed:ring-bordeaux"
            style={{ background: c }}
          />
        ))}
      </div>
    </fieldset>
  );
}

export function EditorAvatar({ valore, cambia }: { valore: string; cambia: (v: string) => void }) {
  const [scheda, setScheda] = useState<(typeof SCHEDE)[number]>('Viso');
  const a = decodificaAvatar(valore);
  const metti = (parte: Partial<DatiAvatar>) => cambia(codificaAvatar({ ...a, ...parte }));
  // a ogni cambio l'anteprima fa un saltello (la chiave fa ripartire l'animazione)
  const [saltello, setSaltello] = useState(0);
  useEffect(() => setSaltello((n) => n + 1), [valore]);

  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-4">
        <div key={saltello} className="esc-saltello rounded-2xl shadow-lg">
          <Escursionista valore={valore} posa="cammina" altezza={190} sfondo titolo="Il tuo escursionista" />
        </div>
        <button
          type="button"
          onClick={() => cambia(codificaAvatar(avatarACaso()))}
          className="min-h-11 rounded-full bg-sole px-4 font-display text-lg font-bold text-inchiostro shadow"
        >
          A caso
        </button>
      </div>
      <div role="tablist" aria-label="Parti dell'escursionista" className="flex gap-1 overflow-x-auto pb-1">
        {SCHEDE.map((s) => (
          <button
            key={s}
            role="tab"
            type="button"
            aria-selected={scheda === s}
            onClick={() => setScheda(s)}
            className="min-h-11 shrink-0 rounded-xl px-3 font-display font-bold text-bosco aria-selected:bg-bosco aria-selected:text-white"
          >
            {s}
          </button>
        ))}
      </div>
      <div role="tabpanel" aria-label={scheda} className="grid gap-3 rounded-2xl bg-white/80 p-3">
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
            <Scelte titolo="Barba" valori={BARBE} valore={a.barba} cambia={(barba) => metti({ barba })} />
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
        {scheda === 'Testa' && (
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
        {scheda === 'Zaino e accessori' && (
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
    </div>
  );
}
