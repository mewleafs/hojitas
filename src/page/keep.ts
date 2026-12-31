/** What this browser remembers. A page inside an app may not be allowed to keep anything. */
export const KEEP = 'hojita';
export const KEEP_WON = 'hojita-won';

export const kept = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
export const keep = (key: string, v: string) => {
  try {
    localStorage.setItem(key, v);
  } catch {
    // It works the same, only without remembering.
  }
};
