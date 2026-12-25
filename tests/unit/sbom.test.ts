// SBOM allegato alle release (change sbom-release): le parti pure di scripts/sbom/.
import { describe, expect, it } from 'vitest';
import { type Sbom, completa, pacchettiImportati } from '../../scripts/sbom/regole';

const componente = (name: string, scope: string) => ({ 'bom-ref': `${name}@1.0.0`, name, version: '1.0.0', scope });

// come lo scrive npm: workbox-expiration e idb sono "di sviluppo", quindi facoltativi
const grezzo = (): Sbom => ({
  bomFormat: 'CycloneDX',
  metadata: { component: { 'bom-ref': 'tq-x@0.0.0', name: 'tq-x', version: '0.0.0', purl: 'pkg:npm/tq-x@0.0.0' } },
  components: [
    componente('hono', 'required'),
    componente('workbox-expiration', 'optional'),
    componente('idb', 'optional'),
    componente('eslint', 'optional'),
    componente('tipi', 'optional'),
  ],
  dependencies: [
    { ref: 'tq-x@0.0.0', dependsOn: ['hono@1.0.0', 'workbox-expiration@1.0.0', 'eslint@1.0.0'] },
    { ref: 'hono@1.0.0', dependsOn: ['tipi@1.0.0'] },
    { ref: 'workbox-expiration@1.0.0', dependsOn: ['idb@1.0.0'] },
    { ref: 'idb@1.0.0', dependsOn: [] },
    { ref: 'eslint@1.0.0', dependsOn: [] },
  ],
});
const opzioni = {
  nome: 'sito',
  versione: '2027.01.09-a1b2c3d',
  sorgente: 'https://esempio.it/tree/a1b2c3d',
  nelSito: ['hono', 'workbox-expiration'],
};

describe('pacchetti importati dal codice', () => {
  it('import statici, su più righe, dinamici, senza nomi e nei fogli di stile', () => {
    const codice = [
      "import { a } from 'workbox-core';",
      'import {',
      '  b,',
      "} from '@dnd-kit/core/dist';",
      "import 'solo-effetti';",
      "export { c } from 'riesportato';",
      "const d = await import('dinamico/parte');",
      "@import 'tailwindcss/theme.css' layer(theme);",
    ].join('\n');
    expect(pacchettiImportati(codice).sort()).toEqual([
      '@dnd-kit/core',
      'dinamico',
      'riesportato',
      'solo-effetti',
      'tailwindcss',
      'workbox-core',
    ]);
  });
  it('non conta i soli tipi, i file della repo e i commenti', () => {
    const codice = "import type { A } from 'vite';\nimport { b } from './b';\n// lo stile di 'eslint'\n";
    expect(pacchettiImportati(codice)).toEqual([]);
  });
});

describe('SBOM completato', () => {
  it('segna come necessari i pacchetti del sito e ciò da cui dipendono', () => {
    const scope = Object.fromEntries(completa(grezzo(), opzioni).components.map((c) => [c.name, c.scope]));
    expect(scope).toEqual({
      hono: 'required',
      'workbox-expiration': 'required',
      idb: 'required',
      eslint: 'optional',
      tipi: 'optional',
    });
  });
  it('riporta versione pubblicata e commit, con i riferimenti coerenti', () => {
    const sbom = completa(grezzo(), opzioni);
    expect(sbom.metadata.component).toMatchObject({
      'bom-ref': 'sito@2027.01.09-a1b2c3d',
      name: 'sito',
      version: '2027.01.09-a1b2c3d',
      purl: 'pkg:npm/sito@2027.01.09-a1b2c3d',
      externalReferences: [{ type: 'vcs', url: 'https://esempio.it/tree/a1b2c3d' }],
    });
    expect(sbom.dependencies[0]?.ref).toBe('sito@2027.01.09-a1b2c3d');
    expect(JSON.stringify(sbom)).not.toContain('tq-x');
  });
  it('si ferma se manca un pacchetto del sito', () => {
    expect(() => completa(grezzo(), { ...opzioni, nelSito: ['hono', 'react'] })).toThrow('react');
  });
});
