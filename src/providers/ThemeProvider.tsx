/**
 * London's Imports - Theme Provider
 * Manages dark/light mode with localStorage persistence
 */
'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Theme = 'light' | 'dark';

interface ThemeContextType {
    theme: Theme;
    toggleTheme: () => void;
    setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | null>(null);

export function useTheme() {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within ThemeProvider');
    }
    return context;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [theme, setThemeState] = useState<Theme>('light');
    const [mounted, setMounted] = useState(false);

    // Initialize theme safely with fallback
    useEffect(() => {
        setMounted(true);
        // Light is the default on every device. Dark mode is only used when the
        // visitor picked it with the theme toggle (stored under 'theme-choice').
        // The old 'theme' key was written automatically from the phone setting,
        // so it is discarded rather than trusted.
        try {
            localStorage.removeItem('theme');
            if (localStorage.getItem('theme-choice') === 'dark') setThemeState('dark');
        } catch {
            console.debug('[ThemeProvider] Storage access restricted');
        }
    }, []);

    // Apply theme to document
    useEffect(() => {
        if (!mounted) return;

        const root = document.documentElement;
        const bodyWithThemeClass = document.body;

        // Force both html/body to be purgeable
        if (theme === 'dark') {
            root.classList.add('dark');
            root.setAttribute('data-theme', 'dark');
            root.style.colorScheme = 'dark';
            bodyWithThemeClass.classList.add('dark');
        } else {
            root.classList.remove('dark');
            root.setAttribute('data-theme', 'light');
            root.style.colorScheme = 'light';
            bodyWithThemeClass.classList.remove('dark');
        }
    }, [theme, mounted]);

    const setTheme = (newTheme: Theme) => {
        setThemeState(newTheme);
        try {
            localStorage.setItem('theme-choice', newTheme);
        } catch {
            console.debug('[ThemeProvider] Unable to persist theme');
        }
    };

    const toggleTheme = () => setTheme(theme === 'light' ? 'dark' : 'light');

    return (
        <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}
