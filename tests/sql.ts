// Divide un file SQL in istruzioni come fa wrangler d1 execute: il punto e virgola separa solo fuori da stringhe,
// identificatori tra virgolette e commenti, e dentro un CREATE TRIGGER solo dopo END (revisione del 16 dicembre,
// change test-affidabili). Prima si usava split(';'), che spezzava trigger e testi con il punto e virgola.

export function istruzioniSql(sql: string): string[] {
  const fuori: string[] = [];
  let corrente = '';
  let i = 0;
  const chiudi = () => {
    const s = corrente.trim();
    if (s) fuori.push(s);
    corrente = '';
  };
  while (i < sql.length) {
    const c = sql[i] ?? '';
    const dopo = sql[i + 1] ?? '';
    if (c === '-' && dopo === '-') {
      // commento di riga: si salta fino all'a capo
      const fine = sql.indexOf('\n', i);
      i = fine === -1 ? sql.length : fine;
      continue;
    }
    if (c === '/' && dopo === '*') {
      const fine = sql.indexOf('*/', i + 2);
      i = fine === -1 ? sql.length : fine + 2;
      corrente += ' ';
      continue;
    }
    if (c === "'" || c === '"' || c === '`' || c === '[') {
      // stringa o identificatore: fino alla chiusura, con le virgolette raddoppiate dentro
      const chiusura = c === '[' ? ']' : c;
      let j = i + 1;
      while (j < sql.length) {
        if (sql[j] === chiusura) {
          if (chiusura !== ']' && sql[j + 1] === chiusura) j += 2;
          else break;
        } else j++;
      }
      corrente += sql.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    if (c === ';') {
      const s = corrente.trim();
      if (/^CREATE\s+(TEMP\s+|TEMPORARY\s+)?TRIGGER\b/i.test(s) && !/\bEND$/i.test(s)) corrente += c;
      else chiudi();
      i++;
      continue;
    }
    corrente += c;
    i++;
  }
  chiudi();
  return fuori;
}
