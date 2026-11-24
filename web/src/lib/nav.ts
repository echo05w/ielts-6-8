export type NavItem = {
  href: string;
  label: string;
  /** Milestone when this section becomes functional. Undefined = available now. */
  availableIn?: string;
};

export type NavGroup = { title: string; items: NavItem[] };

export const NAV_GROUPS: NavGroup[] = [
  {
    title: "Learning",
    items: [
      { href: "/dashboard", label: "Dashboard" },
      { href: "/programme", label: "My Programme" },
      { href: "/listening", label: "Listening" },
      { href: "/reading", label: "Reading" },
      { href: "/writing", label: "Writing" },
      { href: "/speaking", label: "Speaking" },
      { href: "/vocabulary", label: "Vocabulary" },
      { href: "/shadowing", label: "Shadowing" },
      { href: "/review", label: "Review mistakes" },
      { href: "/mock", label: "Mock test" },
      { href: "/progress", label: "Progress" },
      { href: "/performance", label: "Performance" },
      { href: "/diagnostic", label: "Diagnostic" },
    ],
  },
  {
    title: "Community",
    items: [
      { href: "/friends", label: "Friends" },
      { href: "/messages", label: "Messages" },
      { href: "/speaking-rooms", label: "Speaking Rooms" },
      { href: "/leaderboard", label: "Leaderboard" },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/profile", label: "Profile" },
      { href: "/settings", label: "Settings" },
    ],
  },
];

/** Items shown in the mobile bottom bar (kept short for thumb reach). */
export const MOBILE_NAV: NavItem[] = [
  { href: "/dashboard", label: "Today" },
  { href: "/programme", label: "Programme" },
  { href: "/writing", label: "Writing" },
  { href: "/friends", label: "Friends" },
  { href: "/profile", label: "Profile" },
];
