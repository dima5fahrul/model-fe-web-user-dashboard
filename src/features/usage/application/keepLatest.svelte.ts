// The last non-null value a getter produced: a later null (an answer without the field, a range
// cleared for a moment) keeps the previous value on screen, like the prototype's
// `useEffect(() => { if (x) setX(x) })` pattern.
export function keepLatest<T>(get: () => T | null | undefined): { readonly value: T | null } {
  let last: T | null = null;
  const value = $derived.by(() => {
    const next = get();
    if (next != null) last = next;
    return last;
  });
  return { get value() { return value; } };
}
