import { parseCirclePublication, parseCircleSite, type CircleMutation, type CircleWorkspace } from "./circle-publishing";

export interface CirclePublishingService {
  load(): Promise<CircleWorkspace>;
  mutate(mutation: CircleMutation): Promise<string>;
}

/** One unreadable record must not hide the others or block the review queue. */
export function parseCircleWorkspace(result: Record<string, unknown>): CircleWorkspace {
  if (!Array.isArray(result.sites) || !Array.isArray(result.reviewQueue)) throw new Error("Saved circles could not be read. Try refreshing.");
  const live = Array.isArray(result.published) ? result.published : [];
  const sites = result.sites.map(parseCircleSite).filter(site => site !== null);
  const reviewQueue = result.reviewQueue.map(parseCircleSite).filter(site => site !== null);
  const published = live.map(parseCirclePublication).filter(page => page !== null);
  return {
    authenticated: result.authenticated === true, ready: result.ready === true, canReview: result.canReview === true, sites, reviewQueue, published,
    unreadable: result.sites.length + result.reviewQueue.length + live.length - sites.length - reviewQueue.length - published.length,
  };
}

export const circlePublishingService: CirclePublishingService = {
  async load() {
    const response = await fetch("/api/circles", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Saved circles could not be loaded.");
    return parseCircleWorkspace(result);
  },
  async mutate(mutation) {
    const response = await fetch("/api/circles", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(mutation) });
    const result = await response.json();
    if (!response.ok || typeof result.id !== "string") throw new Error(result.error || "The circle could not be saved. Your local draft is still available.");
    return result.id;
  },
};
