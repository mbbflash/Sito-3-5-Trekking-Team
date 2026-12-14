import { useEffect } from 'react';

// Pagina ferma finché c'è una finestra aperta (change pagina-ferma-con-finestre, spec interfaccia).
// Un contatore per le finestre una sopra l'altra: la pagina torna a scorrere quando si chiude l'ultima.
// overflow: hidden su html e body (Safari lo rispetta da iOS 16) tiene la posizione di scorrimento, quindi alla
// chiusura la pagina è dove era senza doverla rimettere a mano.

let aperte = 0;
let originali: { html: string; body: string; destra: string } | null = null;

/** Blocca lo scorrimento della pagina; restituisce la funzione che lo sblocca (chiamarla due volte non fa danni). */
export function blocca(): () => void {
  if (aperte++ === 0) {
    const html = document.documentElement;
    const body = document.body;
    // larghezza della barra di scorrimento, da compensare perché il contenuto non si sposti di lato (0 sui telefoni)
    const barra = window.innerWidth - html.clientWidth;
    originali = { html: html.style.overflow, body: body.style.overflow, destra: body.style.paddingRight };
    if (barra > 0) body.style.paddingRight = `${parseFloat(getComputedStyle(body).paddingRight) + barra}px`;
    html.style.overflow = 'hidden';
    body.style.overflow = 'hidden';
    html.dataset.paginaFerma = '';
  }
  let sbloccato = false;
  return () => {
    if (sbloccato) return;
    sbloccato = true;
    if (--aperte > 0 || !originali) return;
    const html = document.documentElement;
    const body = document.body;
    html.style.overflow = originali.html;
    body.style.overflow = originali.body;
    body.style.paddingRight = originali.destra;
    delete html.dataset.paginaFerma;
    originali = null;
  };
}

/** Tiene ferma la pagina finché il componente è montato (e `attivo` è vero). */
export function useBloccaScorrimento(attivo = true) {
  useEffect(() => (attivo ? blocca() : undefined), [attivo]);
}
