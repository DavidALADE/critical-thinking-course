// The production tables in a real, throwaway SQLite database, behind the part of Cloudflare's D1 interface we use.
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";

export function d1() {
  const db = new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE answers (id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT NOT NULL, source TEXT NOT NULL, item TEXT NOT NULL, chosen TEXT, correct INTEGER NOT NULL);
    CREATE TABLE checks (id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT NOT NULL, kind TEXT NOT NULL, form TEXT NOT NULL, score INTEGER NOT NULL, total INTEGER NOT NULL, start_score INTEGER);`);
  db.exec(readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8"));
  const prepare = (sql, args = []) => ({
    bind: (...a) => prepare(sql, a),
    run: async () => db.prepare(sql).run(...args),
    all: async () => ({ results: db.prepare(sql).all(...args) }),
  });
  return {
    db,
    prepare,
    async batch(list) {
      db.exec("BEGIN");
      try {
        for (const s of list) await s.run();
        db.exec("COMMIT");
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  };
}
