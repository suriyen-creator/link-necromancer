"use client";

import { useEffect } from "react";
import { useTheme } from "./theme";

/** At night the sky is pitch black except where the pointer shines its light. */
export function Flashlight() {
  const theme = useTheme();

  useEffect(() => {
    if (theme !== "night") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    let frame = 0;
    let x = 0;
    let y = 0;
    function onMove(e: PointerEvent) {
      x = e.clientX;
      y = e.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        root.style.setProperty("--fx", `${x}px`);
        root.style.setProperty("--fy", `${y}px`);
      });
    }
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, [theme]);

  return null;
}
