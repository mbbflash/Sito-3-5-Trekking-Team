import { describe, expect, it } from 'vitest';
import { CorpoTroppoGrande, leggiCorpo, leggiModulo } from '../../src/worker/lib/corpo';
import { chiaveIp, reteDi } from '../../src/worker/lib/sessione';

// Change limiti-moduli-pubblici (spec piattaforma-sicurezza "Contatori per rete" e "Dimensione delle richieste").

const sorgenti = import.meta.glob<string>('../../src/worker/**/*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
});

describe('rete di chi fa la richiesta', () => {
  it("solo lib/sessione.ts legge l'intestazione con l'indirizzo: i contatori passano da reteDi", () => {
    const chi = Object.entries(sorgenti)
      .filter(([, testo]) => testo.includes('cf-connecting-ip'))
      .map(([file]) => file);
    expect(chi).toEqual(['../../src/worker/lib/sessione.ts']);
  });

  it('due indirizzi IPv6 della stessa connessione hanno la stessa chiave', () => {
    const rete = (ip: string) => reteDi(new Request('https://x.test', { headers: { 'cf-connecting-ip': ip } }));
    expect(rete('2001:db8:1:2::1')).toBe(rete('2001:db8:1:2:ffff::9'));
    expect(rete('2001:db8:1:2::1')).not.toBe(rete('2001:db8:1:3::1'));
    expect(rete('203.0.113.7')).toBe(chiaveIp('203.0.113.7'));
  });
});

describe('corpo letto fino al limite', () => {
  const aPezzi = (n: number, dimensione: number) =>
    new Request('https://x.test', {
      method: 'POST',
      body: new ReadableStream<Uint8Array>({
        start(c) {
          for (let i = 0; i < n; i++) c.enqueue(new Uint8Array(dimensione));
          c.close();
        },
      }),
    });

  it('conta i byte anche quando la dimensione non è dichiarata', async () => {
    expect(aPezzi(1, 1).headers.get('content-length')).toBeNull();
    await expect(leggiCorpo(aPezzi(11, 100), 1000)).rejects.toBeInstanceOf(CorpoTroppoGrande);
    expect((await leggiCorpo(aPezzi(10, 100), 1000)).byteLength).toBe(1000);
  });

  it('un modulo con un file arriva intero', async () => {
    const fd = new FormData();
    fd.set('nome', 'Perché no');
    fd.set('ricevuta', new File(['%PDF-1.4'], 'r.pdf', { type: 'application/pdf' }));
    const letto = await leggiModulo(new Request('https://x.test', { method: 'POST', body: fd }));
    expect(letto.get('nome')).toBe('Perché no');
    expect((letto.get('ricevuta') as File).type).toBe('application/pdf');
  });
});
