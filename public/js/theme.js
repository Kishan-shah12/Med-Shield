/**
 * @file Theme persistence and accessible aria-pressed toggle controller.
 * @author Kishan Sah (Owner)
 */

/**
 * Applies light or dark theme and updates toggle button aria-pressed.
 * @param {Document} doc
 * @param {HTMLButtonElement} toggleBtn
 * @param {'light' | 'dark'} theme
 */
export function applyTheme(doc, toggleBtn, theme) {
  doc.documentElement.setAttribute('data-theme', theme);
  const isDark = theme === 'dark';
  toggleBtn.setAttribute('aria-pressed', String(isDark));
  toggleBtn.textContent = isDark ? 'Light Theme' : 'Dark Theme';
  try {
    doc.defaultView?.localStorage.setItem('medshield-theme', theme);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

/**
 * Wires the theme toggle button with saved preference restoration.
 * @param {Document} doc
 * @param {HTMLButtonElement} toggleBtn
 */
export function initThemeToggle(doc, toggleBtn) {
  let saved = 'light';
  try {
    if (doc.defaultView?.localStorage.getItem('medshield-theme') === 'dark') {
      saved = 'dark';
    }
  } catch {
    saved = 'light';
  }
  applyTheme(doc, toggleBtn, saved === 'dark' ? 'dark' : 'light');
  toggleBtn.addEventListener('click', () => {
    const current = doc.documentElement.getAttribute('data-theme');
    applyTheme(doc, toggleBtn, current === 'dark' ? 'light' : 'dark');
  });
}
