import { describe, expect, it } from 'vitest';
import { classe, filtra, haContattiNascosti, MAX_RIGHE, nascondiContatti } from '../../src/worker/mcp/filtro';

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

// Change connettore-limiti-e-contatti: anche quello che è scritto dentro i testi.
describe('contatti scritti nei testi', () => {
  const E = '[email nascosta]';
  const T = '[telefono nascosto]';
  it('nasconde email e telefoni', () => {
    for (const [t, atteso] of [
      ['Scrivi a mario.rossi+cai@esempio.it, grazie', `Scrivi a ${E}, grazie`],
      ['Mario (mario@esempio.it)', `Mario (${E})`],
      ['chiama 333 1234567 / 347-12.34.567', `chiama ${T} / ${T}`],
      ['+39 333 123 4567', T],
      ['0039 0583 123456', T],
      ['tel.3331234567', `tel.${T}`],
      ['Lucia 0583 12 34 56', `Lucia ${T}`],
      ['casa 0583123456', `casa ${T}`],
      ['https://wa.me/393331234567 ok', `https://wa.me/${T} ok`],
      ['https://x.it/?a=mario@esempio.it', `https://x.it/?a=${E}`],
    ])
      expect(nascondiContatti(t as string), t).toBe(atteso);
  });

  it('lascia date, numeri, coordinate, codici e indirizzi web', () => {
    for (const t of [
      '2026-12-22 08:31:20',
      '01/12/2026 alle 08.30',
      'dal 31/12/2026 al 03/01/2027',
      '12,5 km, 1.200 m, 3500 passi',
      '44.0123456, 10.3331234567',
      'https://drive.google.com/file/d/1a3331234567b/view?id=3331234567',
      'a3f0333123456789',
      'tessera 215, quota 2026',
    ])
      expect(nascondiContatti(t)).toBe(t);
  });

  it('un contatto che l’assistente ha appena scritto resta leggibile', () => {
    expect(nascondiContatti('da a@esempio.it a b@esempio.it', '{"email":"b@esempio.it"}')).toBe(
      `da ${E} a b@esempio.it`,
    );
  });

  it('nelle risposte: valore e precedente di un contatto non escono, i testi sono puliti, le pagine restano intere', () => {
    expect(
      filtra([
        { campo: 'telefono', nome: 'Mario', valore: '12', precedente: '13' },
        { campo: 'tessera', valore: 'sostenitore', precedente: 'partecipante' },
      ]).dati,
    ).toEqual([
      { campo: 'telefono', nome: 'Mario' },
      { campo: 'tessera', valore: 'sostenitore', precedente: 'partecipante' },
    ]);
    expect(filtra({ righe: [{ socio: 'm@esempio.it', valore: 'di m@esempio.it' }] }).dati).toEqual({
      righe: [{ socio: E, valore: `di ${E}` }],
    });
    const pagina = { blocchi: [{ tipo: 'testo', testo: 'info@esempio.it 333 1234567' }] };
    expect(filtra(pagina).dati).toEqual(pagina);
    expect(filtra({ nota: 'm@esempio.it' }, true).dati).toEqual({ nota: 'm@esempio.it' });
  });

  it('un testo lungo senza spazi si controlla in fretta', () => {
    const lungo = 'a'.repeat(200_000);
    const da = performance.now();
    expect(nascondiContatti(`${lungo} ${'1@'.repeat(50_000)} ${'0 '.repeat(50_000)}`)).toContain(lungo);
    expect(performance.now() - da).toBeLessThan(2000);
  });

  it('riconosce un testo già nascosto', () => {
    expect(haContattiNascosti({ a: [`x ${T}`] })).toBe(true);
    expect(haContattiNascosti({ a: 'x' })).toBe(false);
  });
});
