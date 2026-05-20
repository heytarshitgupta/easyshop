// EasyShop Theme Manager — shared across all pages
(function () {
    const THEME_KEY = 'easyshop-theme';

    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem(THEME_KEY, theme);
        const btn = document.getElementById('themeToggleBtn');
        if (btn) btn.textContent = theme === 'dark' ? '☀️' : '🌙';
    }

    function getTheme() {
        return localStorage.getItem(THEME_KEY) || 'dark';
    }

    function toggleTheme() {
        const current = document.documentElement.getAttribute('data-theme') || 'dark';
        applyTheme(current === 'dark' ? 'light' : 'dark');
    }

    // Apply on load immediately (prevents flash)
    applyTheme(getTheme());

    // Expose globally
    window.toggleTheme = toggleTheme;
    window.applyTheme = applyTheme;

    // Auto-apply when DOM is ready
    document.addEventListener('DOMContentLoaded', () => applyTheme(getTheme()));
})();
