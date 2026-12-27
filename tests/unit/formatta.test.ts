import { describe, expect, it } from 'vitest';
import { formatta, formattaRiga, linkifica } from '../../src/shared/formatta';

// Casi presi dalle pagine esistenti: l'HTML atteso è quello prodotto da formatta() del sito storico.

describe('formatta', () => {
  it('paragrafi, a capo e formattazione in linea', () => {
    expect(formatta('**Ritrovo** alle *8*\nsul piazzale\n\nPortare __acqua__ e ==pila== ^^obbligatoria^^')).toBe(
      '<p><strong>Ritrovo</strong> alle <em>8</em><br>sul piazzale</p><p>Portare <u>acqua</u> e <mark>pila</mark> <span class="rosso">obbligatoria</span></p>',
    );
  });

  it('elenchi puntati', () => {
    expect(formatta('- scarponi\n- **giacca** antivento\n\nfine')).toBe(
      '<ul><li>scarponi</li><li><strong>giacca</strong> antivento</li></ul><p>fine</p>',
    );
  });

  it('link https accorciati, niente javascript', () => {
    expect(formatta('Mappa: https://www.example.com/percorso/molto/lungo/da/accorciare/oltre/quaranta')).toBe(
      '<p>Mappa: <a href="https://www.example.com/percorso/molto/lungo/da/accorciare/oltre/quaranta" target="_blank" rel="noopener">example.com/percorso/molto/lungo/da/acco</a></p>',
    );
    expect(formatta('javascript:alert(1)')).toBe('<p>javascript:alert(1)</p>');
  });

  it("fa sempre l'escape dell'HTML", () => {
    expect(formatta('<img src=x onerror=alert(1)> & "ciao"')).toBe(
      '<p>&lt;img src=x onerror=alert(1)&gt; &amp; &quot;ciao&quot;</p>',
    );
  });

  it('linkifica le descrizioni', () => {
    expect(linkifica('Vedi https://a.it <b>')).toBe(
      'Vedi <a href="https://a.it" target="_blank" rel="noopener">https://a.it</a> &lt;b&gt;',
    );
  });
});

// change pagine-modificabili: parole collegate a un indirizzo, anche a una pagina del sito
describe('link con parole', () => {
  it('pagine del sito, siti esterni, email e telefono', () => {
    expect(formatta("Proponi dall'[area soci](/area) o [scrivici](mailto:a@b.it)")).toBe(
      '<p>Proponi dall&#39;<a href="/area">area soci</a> o <a href="mailto:a@b.it">scrivici</a></p>',
    );
    expect(formatta('- Vedi i [partner](https://esempio.it/partner)')).toBe(
      '<ul><li>Vedi i <a href="https://esempio.it/partner" target="_blank" rel="noopener">partner</a></li></ul>',
    );
    expect(formattaRiga('Chiama il [numero](tel:+39333)\nsubito')).toBe(
      'Chiama il <a href="tel:+39333">numero</a><br>subito',
    );
  });

  it('niente javascript né indirizzi di altri protocolli', () => {
    expect(formatta('[clicca](javascript:alert(1))')).not.toContain('href');
    expect(formatta('[clicca](//altro.sito/x)')).not.toContain('href');
    expect(formatta('[a"b](/x" onclick="y)')).not.toContain('onclick="');
  });
});

describe('link automatici', () => {
  // revisione del 16 dicembre (B8): un indirizzo con __ o == dentro resta un link intero
  it('non applica sottolineato o evidenziato dentro un indirizzo', () => {
    const html = formatta('Mappa: https://esempio.it/a__b__c==d==e');
    expect(html).toContain('href="https://esempio.it/a__b__c==d==e"');
    expect(html).not.toContain('<u>');
    expect(html).not.toContain('<mark>');
  });

  it('la punteggiatura della frase resta fuori dal link (change uscite-modificate-bene)', () => {
    const href = (t: string) => [...formatta(t).matchAll(/href="([^"]*)"/g)].map((m) => m[1]);
    for (const t of [
      'Vedi https://a.it/b.',
      '(https://a.it/b)',
      '"https://a.it/b", poi',
      'https://a.it/b!?',
      "'https://a.it/b'.",
    ])
      expect(href(t), t).toEqual(['https://a.it/b']);
    expect(href('https://it.wikipedia.org/wiki/Pania_(monte)')).toEqual([
      'https://it.wikipedia.org/wiki/Pania_(monte)',
    ]);
    expect(href("https://a.it/L'Aquila?x=1&y=2")).toEqual(['https://a.it/L&#39;Aquila?x=1&amp;y=2']);
    expect(formatta('**https://a.it/b.**')).toBe(
      '<p><strong><a href="https://a.it/b" target="_blank" rel="noopener">a.it/b</a>.</strong></p>',
    );
    expect(linkifica('(vedi https://a.it/b).')).toContain('>https://a.it/b</a>).');
    expect(linkifica('https://a.it/b_')).toContain('href="https://a.it/b_"');
  });
  it('le parole accorciate non si tagliano a metà di un simbolo', () => {
    expect(formatta(`https://a.it/${'x'.repeat(33)}&y=1`)).toContain(`>a.it/${'x'.repeat(33)}&amp;y</a>`);
  });
  it('un link in grassetto resta un link in grassetto', () => {
    expect(formatta('**https://esempio.it**')).toContain('<strong><a href="https://esempio.it"');
  });
});
