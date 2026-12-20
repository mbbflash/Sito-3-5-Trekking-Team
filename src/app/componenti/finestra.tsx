// Finestre native (change finestre-native, guida web moderna `dialog`): ogni finestra è un <dialog> aperto con
// showModal(), così il browser rende inerte la pagina sotto, tiene il focus dentro e porta la finestra sopra a tutto.
// Apertura e chiusura le decide sempre React: la finestra si apre quando il componente compare e sparisce quando il
// genitore lo toglie. Esc e il gesto indietro arrivano come evento `cancel` e chiamano `chiudi`.

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore, type ReactNode, type RefObject } from 'react';
import './finestra.css';

// Finestre aperte, dalla più vecchia alla più recente: gli avvisi della pagina si disegnano in quella in cima, perché
// fuori sarebbero coperti e inerti.
const aperte: HTMLDialogElement[] = [];
const ascoltatori = new Set<() => void>();
const avvisa = () => ascoltatori.forEach((a) => a());

function iscrivi(a: () => void) {
  ascoltatori.add(a);
  return () => ascoltatori.delete(a);
}

/** La finestra aperta più in alto, o null se non ce n'è nessuna. */
export function useFinestraInCima(): HTMLDialogElement | null {
  return useSyncExternalStore(
    iscrivi,
    () => aperte[aperte.length - 1] ?? null,
    () => null,
  );
}

/**
 * Apre il <dialog> di `rif` come finestra modale finché il componente è montato. Esc (o il gesto indietro del
 * telefono) chiama `chiudi`; se il browser la chiude lo stesso e il genitore la tiene, la riapre.
 */
export function useFinestraNativa(rif: RefObject<HTMLDialogElement | null>, chiudi: () => void): void {
  const chiudiRif = useRef(chiudi);
  useEffect(() => {
    chiudiRif.current = chiudi;
  }, [chiudi]);
  useLayoutEffect(() => {
    const d = rif.current;
    if (!d) return;
    // il focus si rimette a mano alla chiusura: React toglie la finestra e la riapre (StrictMode, ritorni), quindi il
    // browser non sempre sa dove ridarlo
    const daRidare = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!d.open) d.showModal();
    aperte.push(d);
    avvisa();
    let chiesta = false;
    const annulla = (e: Event) => {
      if (e.target !== d) return;
      e.preventDefault();
      chiesta = true;
      chiudiRif.current();
      requestAnimationFrame(() => (chiesta = false));
    };
    const chiusa = (e: Event) => {
      // `close` arriva dopo: se nel frattempo la finestra è stata riaperta (StrictMode monta due volte) non vale più
      if (e.target !== d || d.open) return;
      // Esc ripetuto senza un gesto dell'utente: il browser chiude anche se `cancel` è fermato (guida `dialog`)
      if (!chiesta) chiudiRif.current();
      requestAnimationFrame(() => {
        if (d.isConnected && !d.open) d.showModal();
      });
    };
    d.addEventListener('cancel', annulla);
    d.addEventListener('close', chiusa);
    return () => {
      d.removeEventListener('cancel', annulla);
      d.removeEventListener('close', chiusa);
      const i = aperte.lastIndexOf(d);
      if (i >= 0) aperte.splice(i, 1);
      avvisa();
      // chiusa prima che React la tolga: finché è aperta la pagina sotto è inerte e non può riprendere il focus
      if (d.open) d.close();
      if (daRidare?.isConnected) daRidare.focus();
    };
  }, [rif]);
}

/** Finestra a tutto schermo con la sua grafica (anteprima e storico dell'editor): solo il <dialog> e il nome. */
export function FinestraNativa({
  classe,
  etichetta,
  chiudi,
  children,
}: {
  classe: string;
  etichetta: string;
  chiudi: () => void;
  children: ReactNode;
}) {
  const rif = useRef<HTMLDialogElement>(null);
  useFinestraNativa(rif, chiudi);
  return (
    <dialog ref={rif} className={`finestra ${classe}`} aria-label={etichetta}>
      {children}
    </dialog>
  );
}
