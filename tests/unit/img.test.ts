// Copie WebP delle foto del sito (change foto-leggere, spec sito-pubblico "Foto più leggere").
import { describe, expect, it } from 'vitest';
import { FOTO_WEBP, img, immagine, inquadratura, versioneLeggera } from '../../src/app/img';

describe('foto in WebP', () => {
  it('ogni foto con copia WebP ha il file accanto al JPEG', () => {
    // solo i nomi dei file, senza caricarli
    const file = Object.keys(import.meta.glob('/public/img/*.{jpg,webp}')).map((f) => f.split('/').pop());
    for (const nome of FOTO_WEBP) {
      expect(file).toContain(nome);
      expect(file).toContain(nome.replace(/\.jpg$/, '.webp'));
    }
  });

  it('il sito mostra la copia WebP, anche per le pagine salvate che nominano il JPEG', () => {
    expect(versioneLeggera('home.jpg')).toBe('home.webp');
    expect(img('associazione.jpg')).toMatch(/img\/associazione\.webp$/);
    expect(immagine('/img/ultima.jpg')).toMatch(/img\/ultima\.webp$/);
  });

  it('le altre foto restano come sono', () => {
    expect(img('fascia-valle.jpg')).toMatch(/img\/fascia-valle\.jpg$/);
    expect(immagine('/foto/abc.jpg')).toBe('/foto/abc.jpg');
  });

  it("l'inquadratura vale anche per la copia WebP", () => {
    expect(inquadratura('/img/home.webp')).toBe(inquadratura('home.jpg'));
    expect(inquadratura('/img/home.webp')).toBeDefined();
  });
});
