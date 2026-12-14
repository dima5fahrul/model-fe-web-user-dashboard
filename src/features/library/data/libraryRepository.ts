// API paths of the prompts and skills libraries.
import { apiGet } from "../../../shared/data/apiClient";
import type { LibraryEntry, LibraryKind } from "../domain/library";

export const libraryPath = (kind: LibraryKind): string => `/api/v1/me/${kind}`;
export const libraryEntryPath = (kind: LibraryKind, id: string): string => `${libraryPath(kind)}/${id}`;

export const getLibraryEntry = (kind: LibraryKind, id: string): Promise<LibraryEntry> => apiGet<LibraryEntry>(libraryEntryPath(kind, id));
