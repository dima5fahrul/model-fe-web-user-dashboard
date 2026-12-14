// Runes counterpart of the prototype's useDebouncedValue(): the value as it was `delay` ms ago, so a
// burst of keystrokes costs one request instead of one per key. Call during component init.
export function debounced<T>(get: () => T, delay = 300): { readonly value: T } {
  let value = $state(get());
  $effect(() => {
    const next = get();
    const id = window.setTimeout(() => (value = next), delay);
    return () => window.clearTimeout(id);
  });
  return { get value() { return value; } };
}
