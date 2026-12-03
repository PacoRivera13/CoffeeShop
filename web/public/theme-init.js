// Applies a saved theme before the first paint so a reload does not flash the system scheme.
// Mirrors THEME_STORAGE_KEY in src/app/core/theme/theme.service.ts.
try {
  var theme = localStorage.getItem('roastery.theme');
  if (theme === 'light' || theme === 'dark') document.documentElement.setAttribute('data-theme', theme);
} catch (e) {}
