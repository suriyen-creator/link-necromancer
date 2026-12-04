"use client";

import { useEffect, useRef, useState } from "react";
import { setTheme, useTheme } from "./theme";

const FLASH_MS = 900;

/**
 * The switch that turns a polite link checker into a graveyard. Going dark
 * fires a lightning flash and swaps the theme while the screen is white;
 * coming back is a plain, quick fade.
 */
export function LightSwitch() {
  const theme = useTheme();
  const [flash, setFlash] = useState<"none" | "lightning" | "dawn">("none");
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  function flip() {
    const next = theme === "night" ? "day" : "night";
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setTheme(next);
      return;
    }
    setFlash(next === "night" ? "lightning" : "dawn");
    timers.current.push(window.setTimeout(() => setTheme(next), next === "night" ? 260 : 180));
    timers.current.push(window.setTimeout(() => setFlash("none"), FLASH_MS));
  }

  const night = theme === "night";

  return (
    <>
      <button
        type="button"
        onClick={flip}
        aria-pressed={night}
        className={`light-switch fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-full border px-4 py-3 text-sm font-medium shadow-lg sm:right-6 sm:bottom-6 ${
          night
            ? "border-stone bg-crypt text-bone hover:border-mist"
            : "border-stone bg-crypt text-bone hover:border-mist switch-beckon"
        }`}
      >
        <span aria-hidden="true" className="text-lg leading-none">{night ? "☀️" : "🌙"}</span>
        <span>{night ? "Turn the lights back on" : "Turn off the lights"}</span>
      </button>
      {flash !== "none" && <div className={`flash flash-${flash}`} aria-hidden="true" />}
    </>
  );
}
