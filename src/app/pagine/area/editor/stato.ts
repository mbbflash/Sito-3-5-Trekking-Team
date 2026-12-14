import { useCallback, useRef, useState } from 'react';
import type { Blocco } from '../../../../shared/blocchi';

// Stato dei blocchi nell'editor con Annulla e Ripeti (change pagine-modificabili, spec pagine-uscite
// "Strumenti dell'editor"): al massimo 100 passi; mentre si scrive nello stesso campo i cambi si uniscono.

export type Voce = { id: number; b: Blocco };

let contatore = 0;
export const nuovoId = (): number => ++contatore;
export const conId = (bl: Blocco[]): Voce[] => bl.map((b) => ({ id: nuovoId(), b }));

const PASSI = 100;
const UNIONE_MS = 1500;

export function useStoria(iniziali: Blocco[]) {
  const [voci, setVoci] = useState<Voce[]>(() => conId(iniziali));
  // cambia a ogni Annulla/Ripeti/sostituzione: i testi modificabili sul posto si ridisegnano dal nuovo stato
  const [giro, setGiro] = useState(0);
  const passato = useRef<Voce[][]>([]);
  const futuro = useRef<Voce[][]>([]);
  const ultimo = useRef<{ chiave: string; quando: number } | null>(null);
  const attuali = useRef(voci);
  attuali.current = voci;
  const [, setVersione] = useState(0);

  const applica = useCallback((f: (v: Voce[]) => Voce[], unisci?: string) => {
    const prima = attuali.current;
    const dopo = f(prima);
    if (dopo === prima) return;
    const ora = Date.now();
    const continua = unisci && ultimo.current?.chiave === unisci && ora - ultimo.current.quando < UNIONE_MS;
    if (!continua) {
      passato.current = [...passato.current, prima].slice(-PASSI);
      futuro.current = [];
    }
    ultimo.current = unisci ? { chiave: unisci, quando: ora } : null;
    attuali.current = dopo;
    setVoci(dopo);
  }, []);

  const annulla = useCallback(() => {
    const prima = passato.current.pop();
    if (!prima) return;
    futuro.current.push(attuali.current);
    ultimo.current = null;
    attuali.current = prima;
    setVoci(prima);
    setGiro((g) => g + 1);
    setVersione((x) => x + 1);
  }, []);

  const ripeti = useCallback(() => {
    const dopo = futuro.current.pop();
    if (!dopo) return;
    passato.current.push(attuali.current);
    ultimo.current = null;
    attuali.current = dopo;
    setVoci(dopo);
    setGiro((g) => g + 1);
    setVersione((x) => x + 1);
  }, []);

  /** Sostituisce tutto (modello, copia da un'altra pagina, versione ricaricata): si può annullare. */
  const sostituisci = useCallback(
    (bl: Blocco[], annullabile = true) => {
      if (annullabile) applica(() => conId(bl));
      else {
        passato.current = [];
        futuro.current = [];
        attuali.current = conId(bl);
        setVoci(attuali.current);
      }
      setGiro((g) => g + 1);
    },
    [applica],
  );

  return {
    voci,
    giro,
    applica,
    annulla,
    ripeti,
    sostituisci,
    puoAnnullare: passato.current.length > 0,
    puoRipetere: futuro.current.length > 0,
  };
}
