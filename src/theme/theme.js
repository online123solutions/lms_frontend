import { useCallback, useEffect, useState } from "react";

// Persisted preference: "light" | "dark" | "system".
export const THEME_KEY = "lms-theme";

const media = () => window.matchMedia("(prefers-color-scheme: dark)");

export function getThemePreference() {
  const v = localStorage.getItem(THEME_KEY);
  return v === "light" || v === "dark" || v === "system" ? v : "system";
}

export function resolveTheme(pref) {
  if (pref === "system") return media().matches ? "dark" : "light";
  return pref;
}

export function applyTheme(pref, { animate = false } = {}) {
  const root = document.documentElement;
  const resolved = resolveTheme(pref);
  if (animate) {
    root.classList.add("theme-switching");
    window.setTimeout(() => root.classList.remove("theme-switching"), 250);
  }
  root.dataset.theme = resolved;
  root.setAttribute("data-bs-theme", resolved);
  return resolved;
}

/** Theme preference hook: [preference, resolvedTheme, setPreference]. */
export function useTheme() {
  const [preference, setPref] = useState(getThemePreference);
  const [resolved, setResolved] = useState(() => resolveTheme(getThemePreference()));

  // Follow OS changes while on "system"; also re-sync if storage was cleared (e.g. logout).
  useEffect(() => {
    const mq = media();
    const sync = () => {
      const pref = getThemePreference();
      setPref(pref);
      setResolved(applyTheme(pref));
    };
    mq.addEventListener("change", sync);
    window.addEventListener("storage", sync);
    return () => {
      mq.removeEventListener("change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const setPreference = useCallback((pref) => {
    localStorage.setItem(THEME_KEY, pref);
    setPref(pref);
    setResolved(applyTheme(pref, { animate: true }));
  }, []);

  return [preference, resolved, setPreference];
}
