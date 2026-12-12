import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Worker (Hono) e frontend React del sito, servito su / (change migrazione-stack, fase 4).
// Ogni pubblicazione cambia almeno i file js (la versione nel piè di pagina è scritta nel bundle), quindi
// produce un /sw.js diverso e l'avviso "Nuova versione disponibile".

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
      },
      devOptions: { enabled: false },
    }),
  ],
  environments: {
    client: {
      // quiz.html e quiz-accesso.html: quiz della cena sociale (change quiz-annuale), serviti dal Worker su quiz.beta
      build: { rolldownOptions: { input: ['index.html', 'quiz.html', 'quiz-accesso.html'] } },
    },
  },
});
