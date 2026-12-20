// Mappa del sito per i motori di ricerca (change anteprima-link-e-ricerca, spec sito-pubblico "Mappa del sito").
// Solo pagine pubbliche: niente bozze, area soci, API o pagine degli eventi non pubblicate.

import { GUIDA, eStagioneGuida } from '../shared/guida';
import { PAGINE_BASE } from '../shared/pagine-predefinite';
import { funzioneAccesa } from './funzioni';
import { origineCanonica } from './meta-pagine';

/** Eventi con pagina pubblicata messi nella mappa, i più recenti per primi. */
const MAX_EVENTI = 1000;

const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function mappaDelSito(env: Env, indirizzo: string): Promise<Response> {
  const origine = origineCanonica(indirizzo);
  const [pagine, eventi, guidaAccesa, donazioniAccese] = await Promise.all([
    env.DB.prepare(
      'SELECT slug, pubblicata_il FROM pagine WHERE di_base = 0 AND pubblicata IS NOT NULL ORDER BY ordine, slug',
    ).all<{ slug: string; pubblicata_il: string | null }>(),
    env.DB.prepare('SELECT id FROM eventi_pubblicati WHERE pagina_pubblicata = 1 ORDER BY data DESC LIMIT ?')
      .bind(MAX_EVENTI)
      .all<{ id: number }>(),
    funzioneAccesa(env.DB, 'guida_prima_uscita'),
    funzioneAccesa(env.DB, 'donazioni'),
  ]);
  // guida per la prima uscita: solo /prima-uscita, e solo se il direttivo non l'ha spenta (change guida-prima-uscita)
  const voci: [string, string?][] = [
    ['/'],
    ['/eventi'],
    ['/eventi?vista=archivio'],
    // pagina Sostienici solo con l'interruttore "donazioni" acceso (change sostienici-donazioni)
    ...PAGINE_BASE.filter(
      (s) =>
        s !== 'home' && !eStagioneGuida(s) && (s !== GUIDA || guidaAccesa) && (s !== 'sostienici' || donazioniAccese),
    ).map((s): [string] => [`/${s}`]),
    ['/privacy'],
    ['/statuto'],
    ...pagine.results.map((p): [string, string?] => [`/${p.slug}`, p.pubblicata_il?.slice(0, 10)]),
    ...eventi.results.map((e): [string] => [`/eventi/${e.id}`]),
  ];
  const corpo =
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    voci
      .map(
        ([p, quando]) =>
          `<url><loc>${xml(origine + p)}</loc>${quando && /^\d{4}-\d{2}-\d{2}$/.test(quando) ? `<lastmod>${quando}</lastmod>` : ''}</url>`,
      )
      .join('\n') +
    '\n</urlset>\n';
  return new Response(corpo, {
    headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' },
  });
}
