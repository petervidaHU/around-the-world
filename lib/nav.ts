export type NavItem = {
  href: string;
  label: string;
  description: string;
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Overview", description: "Summary of your travels" },
  { href: "/map", label: "Map", description: "Interactive travel map" },
  { href: "/trips", label: "Trips", description: "Trips and their details" },
  { href: "/tags", label: "Tags", description: "Labels for your trips" },
  { href: "/timeline", label: "Timeline", description: "Chronological history" },
  { href: "/stats", label: "Statistics", description: "Derived travel statistics" },
];

export const APP_NAME = "Around the World";
