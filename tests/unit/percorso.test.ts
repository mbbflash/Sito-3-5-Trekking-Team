import { describe, expect, it } from 'vitest';
import { formatta } from '../../src/shared/formatta';
import {
  leggiPercorso,
  linkTraccia,
  riallineaPagina,
  testoDescrizione,
  testoRitrovo,
  type DatiBox,
} from '../../src/shared/percorso';

describe('testi del percorso (change uscita-dalle-box)', () => {
  it('senza dati facoltativi non lascia «…» da completare', () => {
    const p = leggiPercorso(null);
    expect(testoDescrizione('Giro ad anello.', p)).toBe('Giro ad anello.');
    const r = testoRitrovo('Stadio di Camaiore', '09:30', p);
    expect(r).toContain(
      '[Stadio di Camaiore](https://www.google.com/maps/search/?api=1&query=Stadio%20di%20Camaiore), ore 09:30',
    );
    expect(r).not.toContain('…');
    expect(r).not.toContain('Rientro');
  });
  it('legge male formati senza errori', () => {
    expect(leggiPercorso('non json').partenza).toBe('');
  });
});

describe('pagina di una uscita nuova riallineata alle box (change uscite-senza-sorprese)', () => {
  const box = (x: Partial<DatiBox> = {}): DatiBox => ({
    descrizione: 'Giro ad anello.',
    ritrovo: 'Vecchio posto',
    ora: '08:00',
    durata: '4 h',
    percorso: { partenza: 'Isola Santa', ora_partenza: '', rientro: '', traccia: '' },
    ...x,
  });
  const p = box().percorso;
  const pagina = [
    { tipo: 'dati', nome: 'Dati tecnici', durata: '4 h' },
    { tipo: 'testo', nome: 'Necessario', testo: 'Scarponi' },
    { tipo: 'testo', nome: 'Descrizione del percorso', testo: testoDescrizione('Giro ad anello.', p) },
    { tipo: 'testo', nome: 'Auto e punti di ritrovo', testo: testoRitrovo('Vecchio posto', '08:00', p) },
  ];
  const testoDi = (l: { nome?: string; testo?: string }[], nome: string) => l.find((b) => b.nome === nome)?.testo;

  it('cambia solo le parti delle box cambiate', () => {
    const n = riallineaPagina(pagina, box(), box({ ritrovo: 'Posto nuovo', ora: '06:30', durata: '5 h' }));
    expect(testoDi(n, 'Auto e punti di ritrovo')).toContain('Posto nuovo');
    expect(testoDi(n, 'Auto e punti di ritrovo')).toContain('ore 06:30');
    expect(n[0]).toMatchObject({ durata: '5 h' });
    expect(n[1]).toBe(pagina[1]);
    expect(n[2]).toBe(pagina[2]);
    expect(riallineaPagina(pagina, box(), box())).toEqual(pagina);
  });

  it('una descrizione scritta a mano resta, cambia solo la partenza', () => {
    const mia = pagina.map((b) =>
      b.nome === 'Descrizione del percorso' ? { ...b, testo: 'Partenza e arrivo: Isola Santa\n\nRacconto lungo.' } : b,
    );
    const n = riallineaPagina(mia, box(), box({ descrizione: 'Altra', percorso: { ...p, partenza: 'Arni' } }));
    expect(testoDi(n, 'Descrizione del percorso')).toBe('Partenza e arrivo: Arni\n\nRacconto lungo.');
  });

  it('nella sezione del ritrovo cambiata a mano si aggiornano solo le righe delle box (change uscite-modificate-bene)', () => {
    const mia = [
      {
        tipo: 'testo',
        nome: 'Auto e punti di ritrovo',
        testo: '- Ritrovo principale: davanti alla chiesa\n- Secondo ritrovo: casello, ore 07:30',
      },
    ];
    const n = riallineaPagina(mia, box(), box({ ritrovo: 'Posto nuovo', percorso: { ...p, rientro: '17:00' } }));
    const righe = testoDi(n, 'Auto e punti di ritrovo')?.split('\n') ?? [];
    expect(righe).toHaveLength(3);
    expect(righe.find((r) => r.startsWith('- Ritrovo principale:'))).toContain('Posto nuovo');
    expect(righe).toContain('- Secondo ritrovo: casello, ore 07:30');
    expect(righe).toContain('- Rientro previsto: ore 17:00');
    expect(riallineaPagina(mia, box(), box())).toEqual(mia);
  });

  it('un ritrovo con le parentesi resta un link alla mappa', () => {
    const html = formatta(testoRitrovo('Piazzale Verdi (Lucca)', '08:00', p));
    expect(html).toContain('query=Piazzale%20Verdi%20%28Lucca%29"');
    expect(html).toContain('>Piazzale Verdi (Lucca)</a>, ore 08:00');
    // anche nelle pagine salvate prima, con le parentesi nell'indirizzo
    expect(formatta('[Verdi](https://a.it/?q=Verdi%20(Lucca)), ore 8')).toContain(
      'href="https://a.it/?q=Verdi%20(Lucca)"',
    );
  });

  it('la traccia http diventa https, come vogliono i pulsanti', () => {
    expect(linkTraccia('http://it.wikiloc.com/x')).toBe('https://it.wikiloc.com/x');
    expect(linkTraccia('javascript:alert(1)')).toBe('');
  });
});
