// Drive finto per i backup del foglio soci (change libro-soci-dal-sito): sottocartella "Foglio soci" già presente,
// nome del file originale e copia registrata in `copie`. Restituisce null per gli indirizzi che non sono di Drive.

export interface CopiaFinta {
  file: string;
  nome: string;
  cartella: string;
  segno: Record<string, string>;
}

export function rispostaDrive(url: string, init: RequestInit | undefined, copie: CopiaFinta[]): Response | null {
  if (!url.startsWith('https://www.googleapis.com/drive/v3/files')) return null;
  const copia = /\/files\/([^/?]+)\/copy/.exec(url);
  if (copia && init?.method === 'POST') {
    const corpo = JSON.parse(String(init.body)) as {
      name: string;
      parents: string[];
      appProperties: Record<string, string>;
    };
    copie.push({
      file: copia[1] ?? '',
      nome: corpo.name,
      cartella: corpo.parents[0] ?? '',
      segno: corpo.appProperties,
    });
    return Response.json({ id: `COPIA${copie.length}` });
  }
  if (url.includes('?q=')) return Response.json({ files: [{ id: 'SOTTO', name: 'Foglio soci' }] });
  const file = /\/files\/([^/?]+)\?fields=name/.exec(url);
  if (file) return Response.json({ name: `File ${file[1] ?? ''}` });
  return new Response('?', { status: 404 });
}
