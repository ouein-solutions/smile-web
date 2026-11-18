export const MAIN_NAV_SECTION_IDS = ["how", "pilot", "privacy", "faq", "apply"] as const;

export type MainNavSectionId = (typeof MAIN_NAV_SECTION_IDS)[number];

export type MainNavSectionAnchor = Readonly<{
  id: MainNavSectionId;
  href: `#${MainNavSectionId}`;
  label: string;
  emphasis?: boolean;
}>;

export const HOME_SECTION_ANCHOR = {
  id: "top",
  href: "#top",
  label: "Ouein home"
} as const;

export const MAIN_NAV_SECTION_ANCHORS: readonly MainNavSectionAnchor[] = [
  {
    id: "how",
    href: "#how",
    label: "How it works"
  },
  {
    id: "pilot",
    href: "#pilot",
    label: "Pilot"
  },
  {
    id: "privacy",
    href: "#privacy",
    label: "Privacy"
  },
  {
    id: "faq",
    href: "#faq",
    label: "FAQ"
  },
  {
    id: "apply",
    href: "#apply",
    label: "Apply for the pilot",
    emphasis: true
  }
];

const SECTION_HREF_LOOKUP: Readonly<Record<MainNavSectionId, `#${MainNavSectionId}`>> = {
  how: "#how",
  pilot: "#pilot",
  privacy: "#privacy",
  faq: "#faq",
  apply: "#apply"
};

const SECTION_ANCHOR_LOOKUP: Readonly<Record<MainNavSectionId, MainNavSectionAnchor>> = {
  how: MAIN_NAV_SECTION_ANCHORS[0],
  pilot: MAIN_NAV_SECTION_ANCHORS[1],
  privacy: MAIN_NAV_SECTION_ANCHORS[2],
  faq: MAIN_NAV_SECTION_ANCHORS[3],
  apply: MAIN_NAV_SECTION_ANCHORS[4]
};

export function isMainNavSectionId(value: string): value is MainNavSectionId {
  return MAIN_NAV_SECTION_IDS.includes(value as MainNavSectionId);
}

export function resolveSectionHref(sectionId: MainNavSectionId): `#${MainNavSectionId}` {
  return SECTION_HREF_LOOKUP[sectionId];
}

export function getSectionAnchor(sectionId: string): MainNavSectionAnchor | null {
  if (!isMainNavSectionId(sectionId)) {
    return null;
  }

  return SECTION_ANCHOR_LOOKUP[sectionId];
}
