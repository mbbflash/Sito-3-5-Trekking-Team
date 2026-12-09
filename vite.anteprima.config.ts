import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

// Anteprima con dati di esempio (change migrazione-stack, task 3.2; spec anteprima): `npm run build:anteprima`.
// Stessa interfaccia React del sito, senza Worker: le API le risponde src/app/anteprima/server.ts.
// Produce file statici in dist-anteprima/, apribili da qualsiasi cartella di un server web, senza service worker.

/** La pagina d'ingresso anteprima.html diventa index.html nella cartella prodotta. */
const comeIndex = (): Plugin => ({
  name: 'anteprima-come-index',
  enforce: 'post',
  generateBundle(_opzioni, bundle) {
    const pagina = bundle['anteprima.html'];
    if (pagina) pagina.fileName = 'index.html';
  },
});

export default defineConfig({
  mode: 'anteprima',
  base: './',
  plugins: [react(), tailwindcss(), comeIndex()],
  build: {
    outDir: 'dist-anteprima',
    emptyOutDir: true,
    rolldownOptions: { input: 'anteprima.html' },
  },
});
