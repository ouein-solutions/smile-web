const toSvgDataUri = (svg: string): string => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

const BEFORE_VISUAL_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 720" role="img" aria-label="Before consultation smile visual">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F1F3EF" />
      <stop offset="100%" stop-color="#E7ECE6" />
    </linearGradient>
  </defs>
  <rect width="960" height="720" fill="url(#bg)" />
  <circle cx="480" cy="280" r="136" fill="#F8D9C4" />
  <ellipse cx="430" cy="265" rx="14" ry="10" fill="#16232B" />
  <ellipse cx="530" cy="265" rx="14" ry="10" fill="#16232B" />
  <path d="M400 336c28 24 62 36 80 36s52-12 80-36" fill="none" stroke="#5E8B76" stroke-width="16" stroke-linecap="round" />
  <rect x="308" y="472" width="344" height="140" rx="22" fill="#FFFFFF" stroke="#C7D3CC" stroke-width="4" />
  <text x="480" y="548" fill="#4B5B62" font-family="Inter, Arial, sans-serif" font-size="38" text-anchor="middle">Before consult</text>
</svg>
`;

const AFTER_VISUAL_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 720" role="img" aria-label="After simulation smile visual">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#EDF7F2" />
      <stop offset="100%" stop-color="#D8E9E0" />
    </linearGradient>
  </defs>
  <rect width="960" height="720" fill="url(#bg)" />
  <circle cx="480" cy="280" r="136" fill="#F8D9C4" />
  <ellipse cx="430" cy="265" rx="14" ry="10" fill="#16232B" />
  <ellipse cx="530" cy="265" rx="14" ry="10" fill="#16232B" />
  <path d="M396 332c30 30 66 44 84 44s54-14 84-44" fill="none" stroke="#3F6455" stroke-width="18" stroke-linecap="round" />
  <rect x="308" y="472" width="344" height="140" rx="22" fill="#FFFFFF" stroke="#8FB39F" stroke-width="4" />
  <text x="480" y="548" fill="#3F6455" font-family="Inter, Arial, sans-serif" font-size="38" text-anchor="middle">After simulation</text>
</svg>
`;

export const LAUNCH_CONTACT_EMAIL = "founders@ouein.com";
export const LAUNCH_CONTACT_EMAIL_MAILTO = `mailto:${LAUNCH_CONTACT_EMAIL}`;

export const PILOT_TERMS_COPY =
  "Pilot terms are shared in writing during application review before onboarding begins.";

export const POST_PILOT_TERMS_COPY =
  "After the pilot window, participating practices receive first-access commercial terms and transition guidance in writing.";

export const BEFORE_AFTER_MEDIA = {
  before: {
    src: toSvgDataUri(BEFORE_VISUAL_SVG),
    alt: "Before placeholder illustration in a dashed prototype frame (no patient photo).",
    caption: "Current smile placeholder illustration (dashed prototype frame).",
  },
  after: {
    src: toSvgDataUri(AFTER_VISUAL_SVG),
    alt: "After placeholder illustration in a dashed prototype frame (no patient photo).",
    caption: "OUEIN simulation placeholder illustration (dashed prototype frame).",
  },
} as const;
