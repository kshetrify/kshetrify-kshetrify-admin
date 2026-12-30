import type { NotificationKind } from "@/api/types";

/** The kinds the app knows, and the screen each usually opens. */
export const KINDS: { id: NotificationKind; name: string; link: string }[] = [
  { id: "festival", name: "Festival", link: "/festivals" },
  { id: "panchang", name: "Panchangam", link: "/panchangam" },
  { id: "temple", name: "Temple", link: "" },
  { id: "sannidhi", name: "Sannidhi", link: "/sannidhi" },
  { id: "status", name: "Status", link: "/status" },
  { id: "app", name: "App news", link: "" },
];

export const SCREENS = [
  { path: "", name: "Nothing (just the message)" },
  { path: "/", name: "Home" },
  { path: "/festivals", name: "Festivals" },
  { path: "/panchangam", name: "Panchangam" },
  { path: "/sannidhi", name: "Sannidhi" },
  { path: "/status", name: "Status" },
  { path: "/gita", name: "Bhagavad Gita" },
];
