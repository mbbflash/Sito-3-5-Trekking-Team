import { urlFoto } from '../shared/formatta';

/** Foto di public/img che hanno anche una copia WebP più leggera (change foto-leggere). Il JPEG resta per l'anteprima
 * dei link (og:image) e per le pagine salvate che lo nominano; il sito mostra la copia WebP. */
export const FOTO_WEBP = new Set(['home.jpg', 'associazione.jpg', 'ultima.jpg']);

/** Nome del file da mostrare: la copia WebP se c'è, altrimenti il file com'è. */
export const versioneLeggera = (nome: string): string => (FOTO_WEBP.has(nome) ? nome.replace(/\.jpg$/, '.webp') : nome);

/** Indirizzo di un'immagine di public/img: in produzione /img/..., nell'anteprima statica relativo alla pagina. */
export const img = (nome: string): string => import.meta.env.BASE_URL + 'img/' + versioneLeggera(nome);

/** Punto da tenere al centro quando una foto viene ritagliata (change inquadratura-foto); senza voce resta il centro. */
export const INQUADRATURA: Record<string, string> = {
  'home.jpg': '72% 40%',
  'associazione.jpg': '62% 45%',
  'fascia-crinale.jpg': '40% 45%',
  'fascia-valle.jpg': '45% 62%',
  'fascia-pianoro.jpg': '75% 55%',
  'ultima.jpg': '50% 35%',
};

/** Posizione CSS per l'indirizzo o il nome di una foto. */
export const inquadratura = (foto: string): string | undefined =>
  INQUADRATURA[(foto.split('/').pop() ?? '').replace(/\.webp$/, '.jpg')];

/** Indirizzo di una foto delle pagine: /foto/ dall'archivio, /img/ dai file del sito (anche nell'anteprima statica),
 * con la copia WebP quando c'è (change foto-leggere). */
export const immagine = (u: unknown): string =>
  typeof u === 'string' && /^\/img\//.test(u) ? img(u.slice(5)) : urlFoto(u);

/** Copie più piccole delle foto grandi di public/img, per i telefoni (change foto-home-subito): le testate (WebP) hanno
 * 800 e 1200 px, le fasce (JPEG) 800 px. Restituisce il srcset, o '' per le foto che non ne hanno (archivio). */
export const srcsetFoto = (u: string): string => {
  const testata = /\/img\/(home|associazione|ultima)\.webp$/.exec(u);
  if (testata) {
    const base = u.slice(0, -'.webp'.length);
    // ultima.jpg è larga 1280 px: niente copia da 1200
    return testata[1] === 'ultima'
      ? `${base}-800.webp 800w, ${u} 1280w`
      : `${base}-800.webp 800w, ${base}-1200.webp 1200w, ${u} 1600w`;
  }
  return /\/img\/fascia-[a-z]+\.jpg$/.test(u) ? `${u.slice(0, -'.jpg'.length)}-800.jpg 800w, ${u} 1600w` : '';
};
