/** A tiny observable value: demos' DOM and scenes share state through these, outside React and the deck store. */
export function live<T extends object>(initial: T) {
  let value = initial;
  const fns = new Set<() => void>();
  return {
    get: (): T => value,
    set(patch: Partial<T>): void {
      value = { ...value, ...patch };
      fns.forEach((f) => f());
    },
    reset(): void {
      value = initial;
      fns.forEach((f) => f());
    },
    subscribe(fn: () => void): () => void {
      fns.add(fn);
      return () => fns.delete(fn);
    },
  };
}
