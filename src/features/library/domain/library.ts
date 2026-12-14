// Prompts and skills published to the user (P:pages/user/UserLibraryPage.tsx).
export type LibraryKind = "prompts" | "skills";

export interface LibraryVersion { id: string; version_number: number; content: string; created_at: string }
export interface LibraryEntry {
  id: string;
  name: string;
  description: string;
  tags: string[];
  scope: "platform" | "customer";
  version_number: number;
  content: string;
  variables?: string[];
  updated_at: string;
  versions?: LibraryVersion[];
  source_url?: string | null;
  license?: string | null;
  author?: string | null;
}

// The page shown on /me/skills is the skills library, everything else the prompts library.
export function libraryKind(pathname: string): LibraryKind {
  return /\/me\/skills\/?$/.test(pathname) ? "skills" : "prompts";
}

// Case-insensitive match on name, description and tags; an empty needle keeps everything.
export function filterLibrary<T extends Pick<LibraryEntry, "name" | "description" | "tags">>(items: readonly T[], needle: string): T[] {
  const n = needle.trim().toLowerCase();
  return items.filter((i) => !n || `${i.name} ${i.description} ${i.tags.join(" ")}`.toLowerCase().includes(n));
}

export function slug(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "item";
}

// Download name of an entry: a skill is saved as its SKILL.md.
export function downloadName(kind: LibraryKind, name: string): string {
  return kind === "skills" ? `${slug(name)}-SKILL.md` : `${slug(name)}.md`;
}
