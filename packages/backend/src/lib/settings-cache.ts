// Tiny cross-process-safe TTL cache for DB-backed operator settings (api <-> worker).
export interface SettingsCache<T> {
  get(): T | undefined;
  set(value: T): T;
  invalidate(): void;
}

export function createSettingsCache<T>(ttlMs = 30_000): SettingsCache<T> {
  let value: T | undefined = undefined;
  let expiresAt = 0;

  return {
    get(): T | undefined {
      if (value === undefined || Date.now() >= expiresAt) {
        value = undefined;
        return undefined;
      }
      return value;
    },
    set(next: T): T {
      value = next;
      expiresAt = Date.now() + ttlMs;
      return next;
    },
    invalidate(): void {
      value = undefined;
      expiresAt = 0;
    },
  };
}
