import { CATEGORIES, type Offer } from "./types";

export type Area = { name: string; offers: number; requests: number };
type Listing = Pick<Offer, "category" | "user_id" | "active">;

// Only summarize the same active listings the member can already browse.
// null means an incomplete read. [] means there is no group to show yet.
export function communityAreas(
  offers: Listing[],
  requests: Listing[],
  offerCount: number | null,
  requestCount: number | null,
): Area[] | null {
  if (offerCount !== offers.length || requestCount !== requests.length)
    return null;
  const areas: Area[] = [];
  for (const name of CATEGORIES) {
    const inCategory = (item: Listing) => item.active && item.category === name;
    const giving = offers.filter(inCategory);
    const asking = requests.filter(inCategory);
    if (!giving.length && !asking.length) continue;
    // Keep a lone neighbor's post (or several posts by one person) off the map.
    const small = (items: Listing[]) =>
      items.length > 0 && new Set(items.map((item) => item.user_id)).size < 3;
    if (small(giving) || small(asking)) continue;
    areas.push({ name, offers: giving.length, requests: asking.length });
  }
  return areas.sort((a, b) => difference(b) - difference(a));
}

export function difference(area: Area) {
  return area.requests - area.offers;
}

export function balanceLabel(area: Area) {
  const gap = difference(area);
  if (!gap) return "Even";
  const count = Math.abs(gap);
  return `${count} more ${gap > 0 ? "request" : "offer"}${count === 1 ? "" : "s"}`;
}

export type Example = Area & {
  why: string;
  offer: string;
  group: string;
  outcome: string;
};

export const examples: Example[] = [
  {
    name: "Rides",
    requests: 11,
    offers: 5,
    why: "One grocery run could get a neighbor to the store and give a regular driver a break.",
    offer: "Offer a ride",
    group: "Start a carpool",
    outcome: "Imagine three drivers each offered one trip.",
  },
  {
    name: "Mending",
    requests: 9,
    offers: 6,
    why: "A neighbor who learns to sew on a button might offer to fix someone else’s coat.",
    offer: "Offer a repair",
    group: "Host a workshop",
    outcome: "Imagine three people each offered a repair after the workshop.",
  },
  {
    name: "Tech help",
    requests: 8,
    offers: 8,
    why: "Even with the same number of offers and requests, people’s schedules may differ. A drop-in hour gives them another choice.",
    offer: "Offer phone help",
    group: "Teach phone setup",
    outcome: "Imagine three learners each offered to help set up a phone.",
  },
  {
    name: "Conversation",
    requests: 6,
    offers: 7,
    why: "A little extra time gives someone new to the neighborhood a choice of when to meet for coffee.",
    offer: "Offer a chat",
    group: "Host a coffee hour",
    outcome: "Imagine three neighbors each offered to meet for coffee again.",
  },
  {
    name: "Meals",
    requests: 7,
    offers: 11,
    why: "With cooks ready to help, this could be a good week to ask for a meal or learn a favorite recipe.",
    offer: "Offer a meal",
    group: "Teach a recipe",
    outcome: "Imagine three new cooks each offered to bring a meal.",
  },
  {
    name: "Gardening",
    requests: 6,
    offers: 12,
    why: "There are plenty of offers. Someone starting a garden could ask for help planting their first tomatoes.",
    offer: "Offer garden help",
    group: "Teach planting",
    outcome: "Imagine three learners each offered to help with a garden.",
  },
];

export function previewArea(area: Area, extra: 0 | 1 | 3): Area {
  return { ...area, offers: area.offers + extra };
}
