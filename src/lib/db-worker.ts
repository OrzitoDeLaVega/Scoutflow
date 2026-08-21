/// <reference lib="webworker" />

import sqlite3InitModule from "@sqlite.org/sqlite-wasm";

type DBMessage = {
  id: string;
  method: string;
  params?: unknown[];
};

let db: any = null;

async function initDB() {
  if (db) return db;
  const sqlite3 = await sqlite3InitModule({ print: console.log, printErr: console.error });
  if ("opfs" in sqlite3) {
    db = new sqlite3.oo1.OpfsDb("/scoutflow.sqlite3");
  } else {
    db = new sqlite3.oo1.DB("/scoutflow.sqlite3", "ct");
  }
  migrateDB(db);
  return db;
}

function migrateDB(database: any) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS coaches (
      id TEXT PRIMARY KEY,
      school TEXT NOT NULL,
      division TEXT NOT NULL,
      conference TEXT DEFAULT '',
      state TEXT DEFAULT '',
      head_coach TEXT DEFAULT '',
      email TEXT DEFAULT '',
      phone TEXT,
      athletics_url TEXT DEFAULT '',
      recruiting_url TEXT,
      questionnaire TEXT,
      roster_size INTEGER DEFAULT 13,
      international_players INTEGER DEFAULT 0,
      graduating_seniors INTEGER DEFAULT 3,
      positions_needed TEXT DEFAULT '[]',
      scholarship_level TEXT DEFAULT 'Full',
      stage TEXT DEFAULT 'Not Contacted',
      favorited INTEGER DEFAULT 0,
      last_contact TEXT,
      notes TEXT DEFAULT '',
      ranking INTEGER,
      region TEXT DEFAULT '',
      recruiting_coordinator TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS coach_staff (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      coach_id TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT DEFAULT '',
      email TEXT DEFAULT '',
      phone TEXT,
      FOREIGN KEY (coach_id) REFERENCES coaches(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS coach_assistants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      coach_id TEXT NOT NULL,
      name TEXT NOT NULL,
      FOREIGN KEY (coach_id) REFERENCES coaches(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS player_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT DEFAULT 'Your Name',
      position TEXT DEFAULT 'Point Guard / Shooting Guard',
      height TEXT DEFAULT '6''1"',
      height_cm TEXT DEFAULT '185 cm',
      weight TEXT DEFAULT '161 lbs',
      weight_kg TEXT DEFAULT '73 kg',
      graduation_class TEXT DEFAULT '2028',
      nationality TEXT DEFAULT 'France',
      current_team TEXT DEFAULT 'LMBC U18 France',
      gpa TEXT DEFAULT '3.6',
      highlight_url TEXT DEFAULT 'https://youtube.com/',
      full_film_url TEXT DEFAULT 'https://youtube.com/',
      primary_goal TEXT DEFAULT 'Earn a basketball scholarship in the United States.',
      languages TEXT DEFAULT '["French","English"]',
      passport_country TEXT DEFAULT 'France',
      stats TEXT DEFAULT '18.2 PPG · 7.4 APG · 3.8 RPG · 2.1 SPG · 42% 3P'
    );

    CREATE TABLE IF NOT EXISTS email_template (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      subject TEXT NOT NULL,
      body TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tracking (
      id TEXT PRIMARY KEY,
      coach_id TEXT NOT NULL,
      coach_name TEXT DEFAULT '',
      school TEXT DEFAULT '',
      timestamp TEXT NOT NULL,
      type TEXT NOT NULL,
      subject TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_coaches_division ON coaches(division);
    CREATE INDEX IF NOT EXISTS idx_coaches_stage ON coaches(stage);
    CREATE INDEX IF NOT EXISTS idx_coaches_school ON coaches(school);
    CREATE INDEX IF NOT EXISTS idx_tracking_coach_id ON tracking(coach_id);
    CREATE INDEX IF NOT EXISTS idx_tracking_timestamp ON tracking(timestamp);
    CREATE INDEX IF NOT EXISTS idx_coach_staff_coach_id ON coach_staff(coach_id);
  `);
}

function query(sql: string, params: unknown[] = []): unknown[] {
  if (!db) return [];
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows: unknown[] = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.finalize();
  return rows;
}

function exec(sql: string, params: unknown[] = []): void {
  if (!db) return;
  db.exec({ sql, bind: params, returnValue: "resultRows" });
}

function run(sql: string, params: unknown[] = []): { changes: number; lastInsertRowid: number } {
  if (!db) return { changes: 0, lastInsertRowid: 0 };
  db.exec({ sql, bind: params });
  return {
    changes: db.getRowsModified(),
    lastInsertRowid: db.lastInsertRowid,
  };
}

self.onmessage = async (e: MessageEvent<DBMessage>) => {
  const { id, method, params = [] } = e.data;

  try {
    await initDB();

    let result: unknown;

    switch (method) {
      case "query":
        result = query(params[0] as string, params[1] as unknown[]);
        break;
      case "exec":
        exec(params[0] as string, params[1] as unknown[]);
        result = { changes: db.getRowsModified() };
        break;
      case "run":
        result = run(params[0] as string, params[1] as unknown[]);
        break;
      case "migrate":
        migrateDB(db);
        result = { success: true };
        break;
      default:
        throw new Error(`Unknown method: ${method}`);
    }

    self.postMessage({ id, result, error: null });
  } catch (err) {
    self.postMessage({ id, result: null, error: (err as Error).message });
  }
};
