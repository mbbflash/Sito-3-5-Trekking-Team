import { describe, expect, it } from 'vitest';
import { istruzioniSql } from '../sql';

describe('divisione del SQL in istruzioni', () => {
  it('rispetta stringhe, commenti e trigger', () => {
    const sql = `
      -- commento; con punto e virgola
      CREATE TABLE a (x TEXT DEFAULT 'uno;due'); /* blocco; */
      INSERT INTO a VALUES ('l''altro; testo');
      CREATE TRIGGER t AFTER INSERT ON a BEGIN
        UPDATE a SET x = 'b;c';
        DELETE FROM a WHERE x = '';
      END;
      SELECT "col;onna" FROM a`;
    expect(istruzioniSql(sql)).toEqual([
      "CREATE TABLE a (x TEXT DEFAULT 'uno;due')",
      "INSERT INTO a VALUES ('l''altro; testo')",
      "CREATE TRIGGER t AFTER INSERT ON a BEGIN\n        UPDATE a SET x = 'b;c';\n        DELETE FROM a WHERE x = '';\n      END",
      'SELECT "col;onna" FROM a',
    ]);
  });
});
