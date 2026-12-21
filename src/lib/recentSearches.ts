/** The shopper's last few search terms, kept only in their browser (homepage recommendations). */
const KEY = 'recent_searches';
const MAX = 5;

export function readRecentSearches(): string[] {
    try {
        const list = JSON.parse(localStorage.getItem(KEY) || '[]');
        return Array.isArray(list) ? list.filter(s => typeof s === 'string') : [];
    } catch {
        return [];
    }
}

export function saveRecentSearch(term: string) {
    const clean = term.trim().slice(0, 60);
    if (clean.length < 2) return;
    try {
        const rest = readRecentSearches().filter(s => s.toLowerCase() !== clean.toLowerCase());
        localStorage.setItem(KEY, JSON.stringify([clean, ...rest].slice(0, MAX)));
    } catch { /* storage full or blocked */ }
}
