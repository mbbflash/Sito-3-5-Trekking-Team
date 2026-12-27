import { describe, expect, it } from 'vitest';
import {
  leggiPercorso,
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
});
