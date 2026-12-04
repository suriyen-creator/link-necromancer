import type { ReactNode } from "react";

/**
 * The same sentence in both faces of the app. Both are rendered and CSS hides
 * the one that doesn't match <html data-theme>, so the right words are there
 * before hydration and screen readers only hear the visible one.
 */
export function Say({ day, night }: { day: ReactNode; night: ReactNode }) {
  return (
    <>
      <span className="day-only">{day}</span>
      <span className="night-only">{night}</span>
    </>
  );
}
