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
      { href: "/listening", label: "Listening", availableIn: "Milestone 3" },
      { href: "/reading", label: "Reading", availableIn: "Milestone 3" },
      { href: "/writing", label: "Writing" },
      { href: "/speaking", label: "Speaking" },
      { href: "/vocabulary", label: "Vocabulary", availableIn: "Milestone 3" },
      { href: "/progress", label: "Progress", availableIn: "Milestone 4" },
    ],
  },
  {
    title: "Community",
    items: [
      { href: "/friends", label: "Friends", availableIn: "Milestone 5" },
      { href: "/messages", label: "Messages", availableIn: "Milestone 5" },
      { href: "/speaking-rooms", label: "Speaking Rooms", availableIn: "Milestone 6" },
      { href: "/leaderboard", label: "Leaderboard", availableIn: "Milestone 5" },
    ],
  },
  {
    title: "Account",
    items: [
      { href: "/profile", label: "Profile" },
      { href: "/settings", label: "Settings", availableIn: "Milestone 5" },
    ],
  },
];

/** Items shown in the mobile bottom bar (kept short for thumb reach). */
export const MOBILE_NAV: NavItem[] = [
  { href: "/dashboard", label: "Today" },
  { href: "/programme", label: "Programme" },
  { href: "/writing", label: "Writing" },
  { href: "/friends", label: "Friends", availableIn: "Milestone 5" },
  { href: "/profile", label: "Profile" },
];
