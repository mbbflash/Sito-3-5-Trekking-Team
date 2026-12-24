import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Worker (Hono) e frontend React del sito, servito su / (change migrazione-stack, fase 4).
// Ogni pubblicazione cambia almeno i file js (la versione nel piè di pagina è scritta nel bundle), quindi
// produce un /sw.js diverso e l'avviso "Nuova versione disponibile".

const SOLO_CON_LA_RETE = [
  'Admin',
  'Consumi',
  'Editor',
  'EditorBlocchi',
  'EditorPagina',
  'FoglioSoci',
  'NuovaUscita',
  'RicevuteDirettivo',
  'Social',
  'Statistiche',
  'calendario-social',
  'catastali',
  'editor-util',
  'quiz',
  'segnalibro',
];

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    cloudflare(),
    // Service worker generato dal build (change migrazione-stack, fase 3): src/app/pwa/sw.ts diventa /sw.js.
    // Il manifest resta public/manifest.webmanifest e la registrazione è in src/app/pwa/registra.ts.
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src/app/pwa',
      filename: 'sw.ts',
      manifest: false,
      injectRegister: false,
      injectManifest: {
        globPatterns: ['index.html', 'assets/*.{js,css}', 'img/{marchio-bianco,logo,icona-192}.png'],
        // Pagine che senza rete non servono: strumenti di scrittura del direttivo e quiz della serata. Si scaricano quando
        // si aprono (change file-statici-diretti). scripts/file-offline.mjs controlla che nessuna pagina salvata ne dipenda.
        globIgnores: SOLO_CON_LA_RETE.map((nome) => `assets/${nome}-*.{js,css}`),
      },
      devOptions: { enabled: false },
    }),
  ],
  environments: {
    client: {
      // quiz.html: app del quiz della serata (change quiz-annuale), servita dal Worker su quiz.trequintitrekking.it
      build: { rolldownOptions: { input: ['index.html', 'quiz.html'] } },
    },
  },
});
