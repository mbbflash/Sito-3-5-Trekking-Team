import { describe, expect, it } from 'vitest';
import { messaggioSollecito, postaInCcn } from '../../src/shared/solleciti';

// Spec solleciti-rinnovo e gestione-direttivo (change strumenti-direttivo). Solo dati inventati.

const OGGI = '2026-12-13';
const socio = { nome: 'Maria Grazia', numero_tessera: '42', quota_anno: 2026 };

describe('messaggioSollecito', () => {
  it('tessera che scade domani: nome di battesimo, numero e "scade domani"', () => {
    const m = messaggioSollecito({ ...socio, scadenza: '2026-12-14' }, OGGI);
    expect(m).toContain('Ciao Maria!');
    expect(m).toContain('la tua tessera n° 42 scade domani.');
  });
  it('oggi, tra N giorni e scaduta', () => {
    expect(messaggioSollecito({ ...socio, scadenza: OGGI }, OGGI)).toContain('scade oggi');
    expect(messaggioSollecito({ ...socio, scadenza: '2026-12-23' }, OGGI)).toContain(
      'scadrà il 23/12/2026 (tra 10 giorni)',
    );
    expect(messaggioSollecito({ ...socio, scadenza: '2026-11-30' }, OGGI)).toContain('è scaduta il 30/11/2026');
  });
  it('senza numero di tessera non scrive "n°"', () => {
    expect(messaggioSollecito({ ...socio, numero_tessera: null, scadenza: OGGI }, OGGI)).toContain(
      'la tua tessera scade oggi',
    );
  });
});

describe('postaInCcn', () => {
  it('toglie i duplicati e mette gli indirizzi in CCN', () => {
    const p = postaInCcn(['a@esempio.it', 'A@esempio.it ', 'b@esempio.it', '', null], 'Oggetto', 'Testo');
    expect(p.indirizzi).toEqual(['a@esempio.it', 'b@esempio.it']);
    expect(p.daCopiare).toBe(false);
    expect(p.href.startsWith('mailto:?bcc=a%40esempio.it%2Cb%40esempio.it&subject=Oggetto')).toBe(true);
  });
  it('troppi indirizzi per un link: si copiano a mano', () => {
    const tanti = Array.from({ length: 120 }, (_, i) => `socio${i}@esempio.it`);
    const p = postaInCcn(tanti, 'Oggetto', 'Testo');
    expect(p.daCopiare).toBe(true);
    expect(p.href).not.toContain('bcc=');
    expect(p.indirizzi).toHaveLength(120);
  });
});
