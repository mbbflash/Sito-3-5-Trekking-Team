import { describe, expect, it } from 'vitest';
import { formatta, linkifica } from '../../src/shared/formatta';

// Casi presi dalle pagine esistenti: l'HTML atteso è quello prodotto da formatta() di src/pagina.html.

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
