import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// Worker (Hono) e nuovo frontend React sotto /nuovo/ (change migrazione-stack, fase 2).

// Impronta della pagina del sito storico: entra nel service worker, così ogni modifica a src/pagina.html
// (o una nuova versione pubblicata) produce un /sw.js diverso e l'avviso "Nuova versione disponibile".
const impronta = createHash('sha256')
  .update(readFileSync('src/pagina.html'))
  .update(process.env.VITE_VERSIONE_SITO ?? '')
  .digest('hex')
  .slice(0, 16);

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
        globPatterns: ['nuovo/index.html', 'assets/*.{js,css}', 'img/{marchio-bianco,logo,icona-192}.png'],
        additionalManifestEntries: [{ url: '/', revision: impronta }],
      },
      devOptions: { enabled: false },
    }),
  ],
  environments: {
    client: {
      build: { rolldownOptions: { input: 'nuovo/index.html' } },
    },
  },
});
