import { afterEach, describe, expect, it, vi } from 'vitest';

// Dissolvenza tra le pagine solo nell'app installata (change transizioni-app-installata, spec pwa).

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

type Caso = { app?: boolean; iphone?: boolean; riduci?: boolean; animazioni?: string; supporto?: boolean };

async function prova(c: Caso) {
  const dataset: Record<string, string> = c.animazioni ? { animazioni: c.animazioni } : {};
  const documento: Record<string, unknown> = { documentElement: { dataset } };
  if (c.supporto !== false) documento.startViewTransition = () => undefined;
  vi.stubGlobal('document', documento);
  vi.stubGlobal('navigator', c.iphone ? { standalone: true } : {});
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: q.includes('display-mode') ? !!c.app : q.includes('reduce') ? !!c.riduci : false,
  }));
  const { transizioneTraPagine, inApp } = await import('../../src/app/transizioni');
  return { sfuma: transizioneTraPagine(), app: inApp() };
}

describe('transizioneTraPagine', () => {
  it("sfuma nell'app installata", async () => {
    expect(await prova({ app: true })).toEqual({ sfuma: true, app: true });
  });

  it("sfuma anche nell'app aggiunta alla schermata Home di iPhone", async () => {
    expect(await prova({ iphone: true })).toEqual({ sfuma: true, app: true });
  });

  it('non sfuma nel browser normale', async () => {
    expect(await prova({})).toEqual({ sfuma: false, app: false });
  });

  it('non sfuma con riduci movimento', async () => {
    expect((await prova({ app: true, riduci: true })).sfuma).toBe(false);
  });

  it('non sfuma con "Animazioni: no"', async () => {
    expect((await prova({ app: true, animazioni: 'no' })).sfuma).toBe(false);
    expect((await prova({ app: true, animazioni: 'si' })).sfuma).toBe(true);
  });

  it('non sfuma dove il browser non ha le View Transitions', async () => {
    expect((await prova({ app: true, supporto: false })).sfuma).toBe(false);
  });
});
