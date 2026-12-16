import { describe, expect, it } from 'vitest';
import { parola } from '../../src/worker/lib/email';

// Revisione del 16 dicembre (B19): oggetti lunghi con lettere accentate in più parole RFC 2047 da 75 caratteri al massimo.
const leggi = (s: string) =>
  s
    .split('\r\n ')
    .map((p) => {
      const b = /^=\?UTF-8\?B\?([^?]+)\?=$/.exec(p)?.[1] ?? '';
      return new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)));
    })
    .join('');

describe('oggetto delle email', () => {
  it('ASCII resta com’è', () => {
    expect(parola('Iscrizioni aperte: Monte Prova')).toBe('Iscrizioni aperte: Monte Prova');
  });

  it('un oggetto lungo con accenti si divide in parole da 75 caratteri e si ricompone uguale', () => {
    const oggetto = 'Giovedì 18 dicembre alle 20:00 si aprono le iscrizioni: Traversata è più bella di là';
    const fatto = parola(oggetto);
    const righe = fatto.split('\r\n ');
    expect(righe.length).toBeGreaterThan(1);
    for (const r of righe) expect(r.length).toBeLessThanOrEqual(75);
    expect(leggi(fatto)).toBe(oggetto);
  });
});
