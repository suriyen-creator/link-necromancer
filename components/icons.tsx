import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

/** Heartbeat line: Still Breathing */
export function PulseIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 48 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M1 13h10l3-7 5 14 5-17 4 10h19"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Cross with RIP: Lost Soul */
export function CrossIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 32 40" fill="none" aria-hidden="true" {...props}>
      <path d="M16 3v34M7 13h18" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

/** Candle with a flame: Restless Spirit */
export function CandleIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 40" fill="none" aria-hidden="true" {...props}>
      <path className="flicker" d="M12 3c3 4 4 6 4 8a4 4 0 0 1-8 0c0-2 1-4 4-8Z" fill="currentColor" />
      <rect x="7" y="17" width="10" height="20" rx="2" fill="#e8e4d8" opacity="0.85" />
      <path d="M12 15v3" stroke="#e8e4d8" strokeWidth="1.5" />
    </svg>
  );
}

/** Question mark on a broken stone: Unmarked Grave */
export function QuestionIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 32 40" fill="none" aria-hidden="true" {...props}>
      <path
        d="M10 13a6 6 0 1 1 9 5c-2 1-3 2-3 5"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="16" cy="31" r="2.4" fill="currentColor" />
    </svg>
  );
}

/** Shovel: Digging (pending) */
export function ShovelIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 32 40" fill="none" aria-hidden="true" {...props}>
      <path d="M16 3v20" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <path d="M10 22h12l-1 9a5 5 0 0 1-10 0l-1-9Z" fill="currentColor" />
      <path d="M12 3h8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
