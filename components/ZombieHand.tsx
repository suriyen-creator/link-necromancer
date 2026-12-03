/**
 * A zombie hand bursting out of the dirt. Pure SVG + CSS (`.hand-burst`),
 * so prefers-reduced-motion shows it already risen, without movement.
 */
export function ZombieHand({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 84"
      className={`hand-burst ${className}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="zh-skin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b6e8b4" />
          <stop offset="1" stopColor="#6f9f74" />
        </linearGradient>
      </defs>
      <g stroke="#2d4632" strokeWidth="2" strokeLinejoin="round" fill="url(#zh-skin)">
        {/* forearm with torn sleeve */}
        <path d="M22 84V52h20v32Z" />
        <path d="M19 66l4-4 4 5 4-4 4 5 4-4 4 4 2 16H18Z" fill="#3b3346" />
        {/* palm */}
        <path d="M18 54c-2-8 0-16 4-20h20c4 4 5 12 3 20-2 4-7 6-13 6s-12-2-14-6Z" />
        {/* fingers */}
        <rect x="20" y="10" width="7" height="28" rx="3.5" transform="rotate(-8 23 24)" />
        <rect x="28" y="4" width="7" height="32" rx="3.5" />
        <rect x="36" y="8" width="7" height="29" rx="3.5" transform="rotate(7 39 22)" />
        <rect x="43" y="17" width="6.5" height="22" rx="3.25" transform="rotate(16 46 28)" />
        {/* thumb */}
        <rect x="9" y="34" width="7" height="20" rx="3.5" transform="rotate(-48 12 44)" />
      </g>
      {/* rot spots and knuckles */}
      <g fill="#4f7a55" opacity="0.7">
        <circle cx="31" cy="46" r="2.5" />
        <circle cx="37" cy="51" r="1.6" />
        <circle cx="25" cy="49" r="1.3" />
        <circle cx="31.5" cy="14" r="1.2" />
      </g>
    </svg>
  );
}
