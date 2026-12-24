import Image from "next/image";

// Inline only the three existing local Premium SVGs. Their paths/colors and
// viewBox are unchanged; both mobile and desktop avoid a late network request.
const premiumIcons = {
  "/userDashboard/premium-chat.svg": (
    <>
      <path d="M13 12H7l-4 4V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2Z" />
      <path d="M18 9h1a2 2 0 0 1 2 2v10l-4-4h-5a2 2 0 0 1-2-2" />
    </>
  ),
  "/userDashboard/premium-headphones.svg": (
    <>
      <path d="M3 14v-3a9 9 0 0 1 18 0v3" />
      <rect x="3" y="12" width="5" height="9" rx="2" />
      <rect x="16" y="12" width="5" height="9" rx="2" />
    </>
  ),
  "/userDashboard/premium-mic.svg": (
    <>
      <rect x="9" y="2" width="6" height="13" rx="3" />
      <path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8" />
    </>
  ),
} as const;

export default function PremiumMenuIcon({ src, size }: { src: string; size: number }) {
  // Other MainDropdown callers keep their current image rendering.
  if (!Object.prototype.hasOwnProperty.call(premiumIcons, src)) {
    return <Image src={src} width={size} height={size} alt="Icon image" />;
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 45 45"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    >
      <rect x="0" y="0" width="45" height="45" rx="12" fill="#FFE933" />
      <g transform="translate(9 9) scale(1.125)" stroke="#162B6E" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        {premiumIcons[src as keyof typeof premiumIcons]}
      </g>
    </svg>
  );
}
