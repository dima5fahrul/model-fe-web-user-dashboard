// Web Storage can throw (private mode, blocked cookies), so every access is guarded.
export type StorageKind = "local" | "session";

function store(kind: StorageKind): Storage {
  return kind === "local" ? localStorage : sessionStorage;
}

export function readStorage(kind: StorageKind, key: string): string | null {
  try { return store(kind).getItem(key); } catch { return null; }
}

export function writeStorage(kind: StorageKind, key: string, value: string): void {
  try { store(kind).setItem(key, value); } catch { /* storage blocked */ }
}

export function removeStorage(kind: StorageKind, key: string): void {
  try { store(kind).removeItem(key); } catch { /* storage blocked */ }
}
