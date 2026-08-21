let worker: Worker | null = null;
let pendingCallbacks = new Map<string, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();
let msgCounter = 0;

function getWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL("./db-worker.ts", import.meta.url), { type: "module" });
  worker.onmessage = (e) => {
    const { id, result, error } = e.data;
    const pending = pendingCallbacks.get(id);
    if (pending) {
      pendingCallbacks.delete(id);
      if (error) pending.reject(new Error(error));
      else pending.resolve(result);
    }
  };
  worker.onerror = (e) => {
    console.error("DB worker error:", e);
  };
  return worker;
}

function send(method: string, params: unknown[] = []): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const id = `msg-${++msgCounter}`;
    pendingCallbacks.set(id, { resolve, reject });
    getWorker().postMessage({ id, method, params });
  });
}

export async function dbQuery<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  return send("query", [sql, params]) as Promise<T[]>;
}

export async function dbExec(sql: string, params: unknown[] = []): Promise<{ changes: number }> {
  return send("exec", [sql, params]) as Promise<{ changes: number }>;
}

export async function dbRun(sql: string, params: unknown[] = []): Promise<{ changes: number; lastInsertRowid: number }> {
  return send("run", [sql, params]) as Promise<{ changes: number; lastInsertRowid: number }>;
}

export async function dbMigrate(): Promise<void> {
  await send("migrate");
}

export function dbReady(): Promise<void> {
  return send("migrate") as Promise<void>;
}
