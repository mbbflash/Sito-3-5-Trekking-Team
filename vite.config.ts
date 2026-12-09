import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Worker (Hono) e nuovo frontend React sotto /nuovo/ (change migrazione-stack, fase 2).
export default defineConfig({
  plugins: [react(), tailwindcss(), cloudflare()],
  environments: {
    client: {
      build: { rolldownOptions: { input: 'nuovo/index.html' } },
    },
  },
});
