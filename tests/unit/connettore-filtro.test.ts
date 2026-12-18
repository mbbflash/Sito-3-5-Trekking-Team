import { describe, expect, it } from 'vitest';
import { classe, filtra, MAX_RIGHE } from '../../src/worker/mcp/filtro';

// Filtro delle risposte del connettore (change connettore-piu-stretto, spec connettore-mcp "Campi ammessi nelle
// risposte" e "Contatti solo su richiesta"). Solo dati inventati.

describe('filtro del connettore', () => {
  it('i campi classificati passano, i contatti solo con lo strumento contatti, i segreti mai', () => {
    const socio = { id: 1, nome: 'Mario', email: 'm@esempio.it', telefono: '333', password: 'x', codice: 'ABC' };
    expect(filtra(socio)).toEqual({ dati: { id: 1, nome: 'Mario' }, omessi: [] });
    expect(filtra(socio, true).dati).toEqual({ id: 1, nome: 'Mario', email: 'm@esempio.it', telefono: '333' });
  });

  it('un campo nuovo non classificato non esce e la risposta lo dice', () => {
    expect(filtra([{ id: 1, campo_nuovo: 'x', altro_nuovo: 2 }])).toEqual({
      dati: [{ id: 1 }],
      omessi: ['altro_nuovo', 'campo_nuovo'],
    });
  });

  it('un campo nuovo con la forma di un contatto o di un segreto non esce neanche come omesso', () => {
    const r = filtra({ email_lavoro: 'x', cellulare_casa: '1', api_token: 't', 'a@b.it': 1 });
    expect(r).toEqual({ dati: {}, omessi: [] });
    expect(classe('email_lavoro')).toBe('contatto');
    expect(classe('api_token')).toBe('segreto');
    // i nomi già classificati valgono più della forma
    expect(classe('email_inviata_il')).toBe('sicuro');
  });

  it('dentro i contenuti del sito le chiavi sono libere, ma contatti e segreti restano fuori', () => {
    const r = filtra({ blocchi: [{ tipo: 'testo', colonne: 2, Email: 'x@esempio.it', token: 't' }] });
    expect(r).toEqual({ dati: { blocchi: [{ tipo: 'testo', colonne: 2 }] }, omessi: [] });
  });

  it('le chiavi che sono valori (anni, date) passano', () => {
    expect(filtra({ anni: { '2025': 10, '2026-01': 3 } }).dati).toEqual({ anni: { '2025': 10, '2026-01': 3 } });
  });

  it('gli elenchi lunghi sono tagliati con una nota', () => {
    const r = filtra(Array.from({ length: MAX_RIGHE + 5 }, (_, i) => ({ id: i }))).dati as {
      righe: unknown[];
      nota: string;
    };
    expect(r.righe).toHaveLength(MAX_RIGHE);
    expect(r.nota).toContain('Elenco tagliato');
  });
});
