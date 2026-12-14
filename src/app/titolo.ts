import { useEffect } from 'react';

// Titolo della scheda del browser per ogni pagina (change anteprima-link-e-ricerca, spec interfaccia "Titolo della
// scheda per ogni pagina"). I testi vengono da src/shared/titoli.ts, gli stessi che scrive il Worker.

/** Mette il titolo nella scheda; senza titolo (dati in arrivo) lascia quello che c'è. */
export function useTitolo(titolo: string | null | undefined): void {
  useEffect(() => {
    if (titolo) document.title = titolo;
  }, [titolo]);
}
