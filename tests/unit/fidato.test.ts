import { afterEach, describe, expect, it, vi } from 'vitest';

// Politica Trusted Types "tq" del frontend (change trusted-types-osservazione).

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

/** Fabbrica finta: crea oggetti che ricordano la stringa, come TrustedHTML. */
function fabbricaFinta() {
  const nomi: string[] = [];
  return {
    nomi,
    createPolicy(nome: string, r: { createHTML: (s: string) => string; createScriptURL: (s: string) => string }) {
      nomi.push(nome);
      return {
        createHTML: (s: string) => ({ html: r.createHTML(s) }),
        createScriptURL: (s: string) => ({ url: r.createScriptURL(s) }),
      };
    },
  };
}

describe('htmlFidato e scriptFidato', () => {
  it('senza Trusted Types restituiscono la stringa così com’è', async () => {
    const { htmlFidato, scriptFidato } = await import('../../src/app/fidato');
    expect(htmlFidato('<b>x</b>')).toBe('<b>x</b>');
    expect(scriptFidato('/sw.js')).toBe('/sw.js');
  });

  it('con Trusted Types usano la politica "tq" e la stessa stringa dà lo stesso oggetto', async () => {
    const f = fabbricaFinta();
    vi.stubGlobal('trustedTypes', f);
    vi.stubGlobal('location', { href: 'https://trequintitrekking.it/eventi', origin: 'https://trequintitrekking.it' });
    const { htmlFidato } = await import('../../src/app/fidato');
    expect(f.nomi).toEqual(['tq']);
    const a = htmlFidato('<b>x</b>');
    expect(a).toEqual({ html: '<b>x</b>' });
    // React riscrive innerHTML solo se l'oggetto cambia
    expect(htmlFidato('<b>x</b>')).toBe(a);
  });

  it('gli script ammessi sono solo quelli del sito e di Turnstile', async () => {
    vi.stubGlobal('trustedTypes', fabbricaFinta());
    vi.stubGlobal('location', { href: 'https://trequintitrekking.it/eventi', origin: 'https://trequintitrekking.it' });
    const { scriptFidato } = await import('../../src/app/fidato');
    expect(scriptFidato('/sw.js')).toEqual({ url: '/sw.js' });
    const turnstile = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    expect(scriptFidato(turnstile)).toEqual({ url: turnstile });
    expect(() => scriptFidato('https://altro.example/x.js')).toThrow(/non ammesso/);
  });
});
