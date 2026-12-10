## 1. Immagini

- [x] 1.1 Ricavare `fascia-valle`, `fascia-pianoro`, `fascia-crinale` da `import/vecchio-sito/sfondi/` (branch delle foto) in 1600 e 800 px, JPG sotto 250 KB, in `public/img/`
- [x] 1.2 Aggiornare `public/img/LEGGIMI.txt`

## 2. Frontend React

- [x] 2.1 Componente `Fascia` in `src/app/componenti/Pagina.tsx` con `srcset`, `loading="lazy"` e riserva se la foto manca
- [x] 2.2 Due fasce in `Home.tsx`; `Hero` con foto e `hero-corto` in Uscite, Convenzioni, FAQ e Contatti
- [x] 2.3 Stili in `stili-storici.css` (e nello `<style>` di `src/pagina.html`, da cui si rigenera)

## 3. Sito storico

- [x] 3.1 Stesse fasce e intestazioni in `src/pagina.html` e copia in `anteprima/index.html`
- [x] 3.2 Cambiare `VERSIONE` in `public/sw.js`

## 4. Verifica

- [x] 4.1 Test e2e: le fasce ci sono in home e l'intestazione con foto in Convenzioni, nei due frontend
- [x] 4.2 `npm run check` e `npm run test:e2e` verdi; controllo dell'anteprima da telefono e computer — (chiuso il 10 dicembre 2026: confermato da Matteo)
- [x] 4.3 Aggiornare README o `docs/` se descrivono le immagini del sito
