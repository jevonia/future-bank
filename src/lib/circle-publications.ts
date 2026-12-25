import { cache } from "react";
import { isSupabaseConfigured } from "./auth-config";
import { createClient } from "./supabase/server";
import { CIRCLE_SLUG, parseCirclePublication, type CirclePublication } from "./circle-publishing";

export type PublicationResult = { status: "ready" | "setup" | "unavailable"; publication: CirclePublication | null };

/** Request-scoped memoization only. Public reads cannot return drafts or reviewer identities. */
export const loadCirclePublication = cache(async (slug: string): Promise<PublicationResult> => {
  if (!CIRCLE_SLUG.test(slug) || slug.length > 60) return { status: "ready", publication: null };
  if (!isSupabaseConfigured()) return { status: "setup", publication: null };
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.from("circle_publications").select("site_id,slug,brand,revision,published_at").eq("slug", slug).maybeSingle();
    if (error) return { status: ["PGRST205", "42P01"].includes(error.code) ? "setup" : "unavailable", publication: null };
    const publication = data ? parseCirclePublication(data) : null;
    return { status: data && !publication ? "unavailable" : "ready", publication };
  } catch { return { status: "unavailable", publication: null }; }
});
