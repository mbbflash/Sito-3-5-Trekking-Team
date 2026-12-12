import { describe, expect, it } from 'vitest';
import { dataAccesso, metodoAccesso } from '../../src/shared/accesso';

// Tabella del design della change accessi-soci-direttivo.
describe('metodoAccesso', () => {
  it('password temporanea mai cambiata e nessun Google: Mai entrato', () => {
    expect(metodoAccesso({ ha_password: 1, cambio_password: 1, google: 0 })).toBe('Mai entrato');
  });
  it('password scelta dal socio: Solo password', () => {
    expect(metodoAccesso({ ha_password: 1, cambio_password: 0, google: 0 })).toBe('Solo password');
  });
  it('Google senza password: Solo Google', () => {
    expect(metodoAccesso({ ha_password: 0, cambio_password: 0, google: 1 })).toBe('Solo Google');
    expect(metodoAccesso({ ha_password: 0, cambio_password: 1, google: 1 })).toBe('Solo Google');
  });
  it('Google e password scelta: Google + password', () => {
    expect(metodoAccesso({ ha_password: 1, cambio_password: 0, google: 1 })).toBe('Google + password');
  });
  it('Google e password temporanea del direttivo: Google, password temporanea', () => {
    expect(metodoAccesso({ ha_password: 1, cambio_password: 1, google: 1 })).toBe('Google, password temporanea');
  });
  it('né Google né password: Nessun accesso', () => {
    expect(metodoAccesso({ ha_password: 0, cambio_password: 0, google: 0 })).toBe('Nessun accesso');
  });
  it('ha_password assente vale come password attiva', () => {
    expect(metodoAccesso({ cambio_password: 0 })).toBe('Solo password');
  });
});

describe('dataAccesso', () => {
  it('converte da UTC a ora italiana', () => {
    expect(dataAccesso('2026-12-12 15:00:00')).toBe('12/12/2026');
    // 23:30 UTC del 31 dicembre è già 1 gennaio in Italia
    expect(dataAccesso('2026-12-31 23:30:00')).toBe('01/01/2027');
  });
  it('vuoto o non valido: null', () => {
    expect(dataAccesso(null)).toBeNull();
    expect(dataAccesso('')).toBeNull();
    expect(dataAccesso('boh')).toBeNull();
  });
});
