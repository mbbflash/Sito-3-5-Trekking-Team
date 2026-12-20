// Menu a tendina con `popover` (change menu-popover, guide web moderne `menu` e `dialog` regola 3): il browser li mette
// sopra a tutto, li chiude toccando fuori o con Esc e rimette il focus sul pulsante. Sono elenchi di link e comandi
// che si scorrono con Tab, quindi niente role="menu" (che promette le frecce). Dove `popover` manca (iPhone prima di
// iOS 18.3) il menu resta quello di sempre: si disegna solo da aperto e si chiude a mano.

import { useEffect, useLayoutEffect, type RefObject } from 'react';

/** Il browser conosce `popover`? */
export const CON_POPOVER = typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');

/** Il pulsante sta in una barra che resta ferma mentre la pagina scorre (intestazione fissa o adesiva)? */
function inBarraFerma(el: HTMLElement): boolean {
  for (let x: HTMLElement | null = el; x; x = x.parentElement) {
    const pos = getComputedStyle(x).position;
    if (pos === 'fixed' || pos === 'sticky') return true;
  }
  return false;
}

/** Mette il menu sotto al pulsante: allineato al bordo destro del pulsante se questo sta nella metà destra dello
 * schermo, al sinistro altrimenti. Il posizionamento con le ancore CSS non c'è ancora su tutti gli iPhone: per ora le
 * coordinate si calcolano all'apertura. Se il pulsante sta in una barra ferma il menu resta fermo con lei, altrimenti
 * scorre con la pagina. */
function posiziona(menu: HTMLElement, pulsante: HTMLElement | null) {
  if (!pulsante) return;
  const r = pulsante.getBoundingClientRect();
  const largo = document.documentElement.clientWidth;
  const fermo = inBarraFerma(pulsante);
  const dy = fermo ? 0 : scrollY;
  const dx = fermo ? 0 : scrollX;
  const st = menu.style;
  st.position = fermo ? 'fixed' : 'absolute';
  st.top = `${Math.round(r.bottom + 6 + dy)}px`;
  if (r.left + r.width / 2 > largo / 2) {
    st.left = 'auto';
    st.right = `${Math.max(8, Math.round(largo - r.right - dx))}px`;
  } else {
    st.right = 'auto';
    st.left = `${Math.max(8, Math.round(r.left + dx))}px`;
  }
}

/**
 * Collega lo stato React `aperto` al popover `menu`: aprirlo o chiuderlo da React lo mostra o lo nasconde, e la chiusura
 * fatta dal browser (tocco fuori, Esc, il pulsante stesso) arriva a `cambia(false)`. Senza `popover` non fa nulla.
 */
export function useMenuSopra(
  menu: RefObject<HTMLElement | null>,
  pulsante: RefObject<HTMLElement | null>,
  aperto: boolean,
  cambia: (aperto: boolean) => void,
): void {
  useLayoutEffect(() => {
    const m = menu.current;
    if (!CON_POPOVER || !m) return;
    const visibile = m.matches(':popover-open');
    if (aperto && !visibile) m.showPopover();
    else if (!aperto && visibile) m.hidePopover();
  }, [menu, aperto]);
  useEffect(() => {
    const m = menu.current;
    if (!CON_POPOVER || !m) return;
    const prima = (e: Event) => {
      if ((e as ToggleEvent).newState === 'open') posiziona(m, pulsante.current);
    };
    const dopo = (e: Event) => cambia((e as ToggleEvent).newState === 'open');
    m.addEventListener('beforetoggle', prima);
    m.addEventListener('toggle', dopo);
    return () => {
      m.removeEventListener('beforetoggle', prima);
      m.removeEventListener('toggle', dopo);
    };
  }, [menu, pulsante, cambia]);
}
