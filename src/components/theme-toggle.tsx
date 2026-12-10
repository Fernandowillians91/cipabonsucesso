"use client";

import { useEffect, useState } from "react";

type Theme = "light" | "dark";

const storageKey = "cipa-theme";

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    const current = document.documentElement.dataset.theme;
    if (current === "light" || current === "dark") setTheme(current);
  }, []);

  function toggleTheme() {
    const nextTheme: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = nextTheme;
    try {
      window.localStorage.setItem(storageKey, nextTheme);
    } catch {
      // Keep the selected theme for the current page even if storage is unavailable.
    }
    setTheme(nextTheme);
  }

  const nextLabel = theme === "dark" ? "claro" : "escuro";
  return (
    <button
      className="theme-toggle"
      type="button"
      onClick={toggleTheme}
      aria-label={`Ativar modo ${nextLabel}`}
      aria-pressed={theme === "dark"}
      title={`Ativar modo ${nextLabel}`}
    >
      <span aria-hidden="true">{theme === "dark" ? "☀" : "☾"}</span>
      <span className="theme-toggle-label">{theme === "dark" ? "Claro" : "Escuro"}</span>
    </button>
  );
}

