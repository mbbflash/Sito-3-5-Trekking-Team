import { describe, expect, it } from 'vitest';
import { linkSicuro, pulisciBlocchi, pulisciPagina, type Blocco } from '../../src/shared/blocchi';
import { controllaPagina, nonSalvati, differenze } from '../../src/shared/controlli-pagina';
import { PAGINE_BASE, blocchiPredefiniti, indirizzoValido } from '../../src/shared/pagine-predefinite';

// change pagine-modificabili: regole dei blocchi del sito, contenuto di partenza e controlli prima di pubblicare.

describe('contenuto di partenza', () => {
  it('ogni pagina di base passa dalle regole dei blocchi senza perdere nulla', () => {
    for (const slug of PAGINE_BASE) {
      const b = blocchiPredefiniti(slug);
      expect(b.length).toBeGreaterThan(1);
      expect(b[0]?.tipo).toBe('intestazione');
      expect(pulisciPagina(slug, JSON.parse(JSON.stringify(b)))).toEqual(b);
      expect(controllaPagina(b).errori).toEqual([]);
    }
  });

  it('Associazione ha il modulo e i quattro membri del direttivo', () => {
    const b = blocchiPredefiniti('associazione');
    expect(b.filter((x) => x.tipo === 'adesione')).toHaveLength(1);
    const persone = b.find((x) => x.tipo === 'persone');
    expect(persone?.tipo === 'persone' && persone.persone.map((p) => p.ruolo)[0]).toBe('Presidente');
    expect(persone?.tipo === 'persone' && persone.persone.every((p) => p.foto.startsWith('/img/direttivo/'))).toBe(
      true,
    );
  });
});

describe('regole dei blocchi', () => {
  it('le pagine delle uscite non accettano i blocchi del sito né le foto di /img/', () => {
    const b = pulisciBlocchi([
      { tipo: 'persone', persone: [] },
      { tipo: 'foto', url: '/img/home.jpg' },
      { tipo: 'punti', punti: [{ icona: 'scarpone', titolo: 'A', testo: 'B' }] },
    ]);
    expect(b).toEqual([
      { tipo: 'foto', url: '', didascalia: '' },
      { tipo: 'punti', punti: [{ icona: 'scarpone', titolo: 'A', testo: 'B' }] },
    ]);
  });

  it('limita il numero di elementi', () => {
    const domande = Array.from({ length: 50 }, (_, i) => ({ d: `D${i}`, r: 'R' }));
    const [b] = pulisciBlocchi([{ tipo: 'domande', domande }], true);
    expect(b?.tipo === 'domande' && b.domande).toHaveLength(40);
    const [p] = pulisciBlocchi([{ tipo: 'intestazione', pulsanti: [{}, {}, {}] }], true);
    expect(p?.tipo === 'intestazione' && p.pulsanti).toHaveLength(2);
  });

  it('link ammessi', () => {
    for (const u of ['https://a.it/x', '/uscite', '/associazione#adesione', '#adesione', 'mailto:a@b.it', 'tel:+39333'])
      expect(linkSicuro(u)).toBe(true);
    for (const u of ['javascript:alert(1)', '//altro.it', 'http://a.it', 'data:text/html,x', 'tel:abc', ''])
      expect(linkSicuro(u)).toBe(false);
  });

  it('indirizzi delle pagine nuove', () => {
    expect(indirizzoValido('corso-base')).toBe(true);
    expect(indirizzoValido('ciaspolate-2027')).toBe(true);
    for (const s of ['area', 'faq', 'a', 'Corso', 'corso_base', 'corso-', 'quiz'])
      expect(indirizzoValido(s)).toBe(false);
  });
});

describe('controlli prima di pubblicare', () => {
  const b = (x: unknown[]): Blocco[] => pulisciBlocchi(x, true);

  it('foto senza descrizione: avviso, non errore', () => {
    const c = controllaPagina(
      b([
        { tipo: 'foto', url: '/foto/a.jpg' },
        { tipo: 'galleria', foto: [{ url: '/foto/b.jpg' }] },
      ]),
    );
    expect(c.errori).toEqual([]);
    expect(c.avvisi[0]).toEqual({ indice: 0, testo: '2 foto senza descrizione' });
  });

  it('pulsanti senza link e titoli vuoti: errori', () => {
    const c = controllaPagina(
      b([
        { tipo: 'pulsante', testo: 'Iscriviti', url: '' },
        { tipo: 'titolo', testo: '' },
        { tipo: 'intestazione', titolo: 'Ciao', pulsanti: [{ testo: 'Vai', url: '' }] },
      ]),
    );
    expect(c.errori.map((e) => e.testo)).toEqual([
      'Pulsante "Iscriviti" senza link',
      'Titolo vuoto',
      'Pulsante "Vai" senza link',
    ]);
  });

  it('testi di esempio rimasti', () => {
    const c = controllaPagina(b([{ tipo: 'testo', testo: 'Partenza e arrivo: …' }]));
    expect(c.avvisi).toHaveLength(1);
  });

  it('riepilogo dei blocchi aggiunti, modificati e tolti', () => {
    const prima = b([{ tipo: 'titolo', testo: 'A' }, { tipo: 'testo', testo: 'B' }, { tipo: 'separatore' }]);
    const dopo = b([
      { tipo: 'titolo', testo: 'A2' },
      { tipo: 'testo', testo: 'B' },
      { tipo: 'foto', url: '' },
    ]);
    expect(differenze(prima, dopo)).toEqual({ aggiunti: 1, modificati: 1, tolti: 1 });
    expect(controllaPagina(dopo, prima).riepilogo).toEqual([
      '1 blocco aggiunto',
      '1 blocco modificato',
      '1 blocco tolto',
    ]);
  });
});

// change editor-che-non-perde
describe('parti che il salvataggio taglierebbe', () => {
  const foto = (n: number) => Array.from({ length: n }, () => ({ url: '/foto/a.webp', didascalia: '' }));
  it('testo lungo, troppe foto, link non valido e troppi blocchi si segnalano', () => {
    const b = [
      { tipo: 'testo', testo: 'a'.repeat(6002), allinea: '', dim: '' },
      { tipo: 'galleria', foto: foto(42) },
      { tipo: 'pulsante', testo: 'Apri', url: 'www.esempio.it' },
    ] as Blocco[];
    expect(nonSalvati(b, false).map((x) => x.testo)).toEqual([
      'Testo troppo lungo: gli ultimi 2 caratteri non si salvano',
      'Sono più di 40: gli ultimi 2 non si salvano',
      'Link non valido, non si salva: serve un indirizzo completo, che inizia con https://',
    ]);
    const tanti = Array.from({ length: 81 }, () => ({ tipo: 'separatore' }) as Blocco);
    expect(nonSalvati(tanti, true)).toEqual([{ indice: 80, testo: expect.stringContaining('più di 80') }]);
  });
  it('ciò che si salva intero non dà avvisi', () => {
    const b = [
      { tipo: 'testo', testo: ' con spazi attorno ', allinea: '', dim: '' },
      { tipo: 'pulsante', testo: '', url: '' },
      { tipo: 'contatti', email: 'a@example.com', telefono: 'Tel. 333', pec: '', nota: '', canali: [] },
      { tipo: 'galleria', foto: foto(40) },
    ] as Blocco[];
    expect(nonSalvati(b, true)).toEqual([]);
  });
});
