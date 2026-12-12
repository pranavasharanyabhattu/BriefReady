const STORAGE_KEY = 'briefready_workspace_v1';
const THEME_KEY = 'briefready_theme_v1';
export function clearWorkspaceState() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {}
}
export function loadThemePreference() {
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {}
  return 'light';
}
export function saveThemePreference(theme) {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {}
}
