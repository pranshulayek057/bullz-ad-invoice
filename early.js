// Applies the saved theme before the first paint.
try { const t = JSON.parse(localStorage.getItem('bullzad-invoice-theme')); if (['dark', 'light', 'blue', 'emerald', 'sunset', 'rose'].includes(t)) document.documentElement.dataset.theme = t; } catch { }
