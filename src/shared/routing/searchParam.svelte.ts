// One query-string value, read reactively and written with history.replaceState,
// like the prototype's setParams(..., { replace: true }).
import { searchParams } from "sv-router";

export function searchParam(name: string): { readonly value: string | null; set(v: string): void; remove(): void } {
  return {
    get value() {
      const raw = searchParams.get(name);
      return raw === null ? null : String(raw);
    },
    set(v: string) {
      searchParams.set(name, v, { replace: true });
    },
    remove() {
      searchParams.delete(name, undefined, { replace: true });
    },
  };
}
