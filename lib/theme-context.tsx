'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { ThemeMode } from '@/types';

interface ThemeContextType {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>('white');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Check localStorage or default to 'white' (matching screenshot 1)
    const savedTheme = localStorage.getItem('aurora-school-theme') as ThemeMode;
    if (savedTheme && ['white', 'aurora', 'ocean'].includes(savedTheme)) {
      setThemeState(savedTheme);
      applyTheme(savedTheme);
    } else {
      applyTheme('white');
    }
    setMounted(true);
  }, []);

  const applyTheme = (t: ThemeMode) => {
    const root = document.documentElement;
    root.classList.remove('theme-white', 'theme-aurora', 'theme-ocean', 'dark');
    
    if (t === 'white') {
      root.classList.add('theme-white');
    } else if (t === 'aurora') {
      root.classList.add('theme-aurora', 'dark');
    } else if (t === 'ocean') {
      root.classList.add('theme-ocean', 'dark');
    }
    root.setAttribute('data-theme', t);
  };

  const setTheme = (newTheme: ThemeMode) => {
    setThemeState(newTheme);
    localStorage.setItem('aurora-school-theme', newTheme);
    applyTheme(newTheme);
  };

  const toggleTheme = () => {
    // Cycle between White -> Hybrid Aurora -> Ocean
    const nextTheme: Record<ThemeMode, ThemeMode> = {
      white: 'aurora',
      aurora: 'ocean',
      ocean: 'white',
    };
    setTheme(nextTheme[theme]);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      <div className={`min-h-screen transition-colors duration-300 ${mounted ? '' : 'invisible'}`}>
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
