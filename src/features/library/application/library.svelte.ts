// Reads of the prompts and skills libraries.
import { createApiResource, type ApiResource } from "../../../shared/application/resource.svelte";
import { ApiError } from "../../../shared/data/apiClient";
import type { LibraryEntry, LibraryKind } from "../domain/library";
import { getLibraryEntry, libraryPath } from "../data/libraryRepository";

export const createLibrary = (kind: () => LibraryKind): ApiResource<LibraryEntry[] | null> =>
  createApiResource<LibraryEntry[] | null>(() => libraryPath(kind()));

// Error code of a failed read, shown through feedback() like the prototype (UNKNOWN_ERROR when not an API error).
export const errorCode = (err: unknown): string => (err instanceof ApiError ? err.code : "UNKNOWN_ERROR");

// Full entry (content and versions) of a card; on failure, the error code for feedback().
export async function loadLibraryEntry(kind: LibraryKind, id: string): Promise<{ ok: true; entry: LibraryEntry } | { ok: false; code: string }> {
  try {
    return { ok: true, entry: await getLibraryEntry(kind, id) };
  } catch (err) {
    return { ok: false, code: errorCode(err) };
  }
}
