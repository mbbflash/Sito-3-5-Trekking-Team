// Copie WebP delle foto del sito (change foto-leggere, spec sito-pubblico "Foto più leggere").
import { describe, expect, it } from 'vitest';
import { FOTO_WEBP, img, immagine, inquadratura, srcsetFoto, versioneLeggera } from '../../src/app/img';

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

// Copie piccole per i telefoni (change foto-home-subito, spec sito-pubblico "Foto della testata subito").
describe('copie piccole delle foto', () => {
  it('le testate hanno 800 e 1200 px (ultima solo 800) e i file esistono', () => {
    const file = Object.keys(import.meta.glob('/public/img/*.{jpg,webp}')).map((f) => f.split('/').pop());
    expect(srcsetFoto('/img/home.webp')).toBe(
      '/img/home-800.webp 800w, /img/home-1200.webp 1200w, /img/home.webp 1600w',
    );
    expect(srcsetFoto('./img/ultima.webp')).toBe('./img/ultima-800.webp 800w, ./img/ultima.webp 1280w');
    for (const nome of [
      'home-800.webp',
      'home-1200.webp',
      'associazione-800.webp',
      'associazione-1200.webp',
      'ultima-800.webp',
    ])
      expect(file).toContain(nome);
  });

  it("le fasce hanno 800 px, le foto dell'archivio nessuna copia", () => {
    expect(srcsetFoto('/img/fascia-valle.jpg')).toBe('/img/fascia-valle-800.jpg 800w, /img/fascia-valle.jpg 1600w');
    expect(srcsetFoto('/foto/abc.jpg')).toBe('');
  });
});
