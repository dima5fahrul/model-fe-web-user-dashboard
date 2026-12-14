// Rules of the profile form (the gateway stays the authority: 2 to 80 characters).
export const nameTooShort = (name: string): boolean => name.trim().length < 2;
// Nothing to save: the trimmed draft is the saved name.
export const unchanged = (name: string, saved: string): boolean => name.trim() === saved;
