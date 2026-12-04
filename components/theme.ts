"use client";

import { useSyncExternalStore } from "react";

/**
 * Two faces of the same app. "day" is a polite, corporate link checker;
 * "night" is the graveyard. The theme lives on <html data-theme>, so CSS
 * can restyle everything from one place, and in localStorage so it sticks.
 */
export type Theme = "day" | "night";

const KEY = "necromancer-theme";
const EVENT = "necromancer-theme";

export function readTheme(): Theme {
  if (typeof document === "undefined") return "day";
  return document.documentElement.dataset.theme === "night" ? "night" : "day";
}

export function setTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // private mode: the theme just won't persist
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void): () => void {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, readTheme, () => "day");
}

/** Pick the copy for the current theme. */
export function useCopy() {
  const night = useTheme() === "night";
  return <T,>(day: T, nightCopy: T): T => (night ? nightCopy : day);
}
