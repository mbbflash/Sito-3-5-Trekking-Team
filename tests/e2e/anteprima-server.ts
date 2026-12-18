import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';

// Anteprima statica con dati di esempio (change migrazione-stack, task 3.2; spec anteprima), comune ai test che la
// usano (change impaginazione-sorvegliata). Il build si fa in una cartella temporanea e si serve da una sottocartella,
// come su un hosting di file statici.
const TIPI: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
};

/** Un solo build per esecuzione: i worker di Playwright condividono il processo padre e si aspettano tra loro. */
async function costruisci(): Promise<string> {
  const cartella = join(tmpdir(), `anteprima-${process.ppid}`);
  const pronto = cartella + '.pronto';
  try {
    mkdirSync(cartella + '.lock');
  } catch {
    for (let i = 0; i < 240 && !existsSync(pronto); i++) await new Promise((r) => setTimeout(r, 500));
    return cartella;
  }
  execFileSync(
    'npx',
    ['vite', 'build', '--config', 'vite.anteprima.config.ts', '--outDir', cartella, '--logLevel', 'error'],
    { stdio: 'inherit' },
  );
  writeFileSync(pronto, '');
  return cartella;
}

/** Costruisce (una volta) e serve l'anteprima; restituisce l'indirizzo base e la funzione per chiudere il server. */
export async function avviaAnteprima(): Promise<{ base: string; server: Server }> {
  const cartella = await costruisci();
  const server = createServer((req, res) => {
    const percorso = decodeURIComponent((req.url ?? '/').split('?')[0] ?? '/');
    if (!percorso.startsWith('/sotto/')) {
      res.writeHead(404).end();
      return;
    }
    const relativo = normalize(percorso.slice('/sotto/'.length) || 'index.html').replace(/^(\.\.[/\\])+/, '');
    readFile(join(cartella, relativo.endsWith('/') || relativo === '.' ? 'index.html' : relativo))
      .then((dati) => res.writeHead(200, { 'content-type': TIPI[extname(relativo)] ?? 'text/html' }).end(dati))
      .catch(() => res.writeHead(404).end());
  });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  const indirizzo = server.address();
  const base = `http://127.0.0.1:${typeof indirizzo === 'object' && indirizzo ? indirizzo.port : 0}/sotto/`;
  return { base, server };
}
