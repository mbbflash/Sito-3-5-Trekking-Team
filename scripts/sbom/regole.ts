// Parti pure dello SBOM (change sbom-release), provate in tests/unit/sbom.test.ts. main.ts legge i file e lancia npm.

export interface Componente {
  'bom-ref': string;
  name: string;
  version?: string;
  scope?: string;
  purl?: string;
  properties?: { name: string; value: string }[];
  externalReferences?: { type: string; url: string }[];
}

export interface Sbom {
  bomFormat: string;
  metadata: { component: Componente };
  components: Componente[];
  dependencies: { ref: string; dependsOn?: string[] }[];
}

/** Pacchetti npm importati da un file TypeScript o CSS, senza gli import di soli tipi. */
export function pacchettiImportati(codice: string): string[] {
  const trovati = new Set<string>();
  const importazioni =
    /^\s*(?:import|export)\s+(?!type\b)(?:[^'";]*?\bfrom\s*)?['"]([^'"]+)['"]|\bimport\(\s*['"]([^'"]+)['"]|^\s*@(?:import|plugin)\s+['"]([^'"]+)['"]/gm;
  for (const [, statica, dinamica, foglio] of codice.matchAll(importazioni)) {
    const nome = /^(?:@[^/]+\/)?[^/]+/.exec(statica ?? dinamica ?? foglio ?? '')?.[0];
    if (nome && !nome.startsWith('.')) trovati.add(nome);
  }
  return [...trovati];
}

/**
 * Completa lo SBOM di `npm sbom`: nome, versione pubblicata, commit e `scope: required` per i pacchetti che finiscono nel
 * sito (`nelSito`, dipendenze dirette). Per quelli che npm credeva di sviluppo vale anche per ciò da cui dipendono; per gli
 * altri npm lo ha già fatto. Si ferma se uno di loro manca dall'elenco.
 */
export function completa(
  sbom: Sbom,
  opzioni: { nome: string; versione: string; sorgente: string; nelSito: string[] },
): Sbom {
  const radice = sbom.metadata.component;
  const prima = radice['bom-ref'];
  const dopo = `${opzioni.nome}@${opzioni.versione}`;
  const dipendenze = new Map(sbom.dependencies.map((d) => [d.ref, d.dependsOn ?? []]));
  const componenti = new Map(sbom.components.map((c) => [c['bom-ref'], c]));

  const dirette = (dipendenze.get(prima) ?? []).filter((ref) => {
    const nome = componenti.get(ref)?.name;
    return nome !== undefined && opzioni.nelSito.includes(nome);
  });
  const trovate = new Set(dirette.map((ref) => componenti.get(ref)?.name));
  const mancanti = opzioni.nelSito.filter((nome) => !trovate.has(nome));
  if (mancanti.length) throw new Error(`Nello SBOM mancano pacchetti del sito: ${mancanti.join(', ')}`);

  const necessari = new Set<string>();
  const daVisitare = dirette.filter((ref) => componenti.get(ref)?.scope !== 'required');
  for (let ref = daVisitare.pop(); ref !== undefined; ref = daVisitare.pop()) {
    if (necessari.has(ref)) continue;
    necessari.add(ref);
    daVisitare.push(...(dipendenze.get(ref) ?? []));
  }

  return {
    ...sbom,
    metadata: {
      ...sbom.metadata,
      component: {
        ...radice,
        'bom-ref': dopo,
        name: opzioni.nome,
        version: opzioni.versione,
        purl: `pkg:npm/${dopo}`,
        externalReferences: [{ type: 'vcs', url: opzioni.sorgente }],
      },
    },
    components: sbom.components.map((c) =>
      necessari.has(c['bom-ref']) && c.scope !== 'required'
        ? {
            ...c,
            scope: 'required',
            properties: [...(c.properties ?? []), { name: 'trequinti:uso', value: 'incluso nel sito' }],
          }
        : c,
    ),
    dependencies: sbom.dependencies.map((d) => (d.ref === prima ? { ...d, ref: dopo } : d)),
  };
}
