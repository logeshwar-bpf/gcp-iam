'use client';

import React, { useEffect, useState } from 'react';
import { Sun, Moon } from 'lucide-react';

export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('iam-theme');
      if (saved === 'dark') {
        document.documentElement.dataset.theme = 'dark';
        setDark(true);
      }
    } catch (e) {}
  }, []);

  const toggle = () => {
    const next = !dark;
    setDark(next);
    try {
      if (next) {
        document.documentElement.dataset.theme = 'dark';
        localStorage.setItem('iam-theme', 'dark');
      } else {
        delete document.documentElement.dataset.theme;
        localStorage.setItem('iam-theme', 'light');
      }
    } catch (e) {}
  };

  return (
    <button className="theme-toggle" onClick={toggle} type="button">
      {dark ? <Sun style={{ width: 16, height: 16 }} /> : <Moon style={{ width: 16, height: 16 }} />}
      <span>{dark ? 'Light mode' : 'Dark mode'}</span>
    </button>
  );
}
