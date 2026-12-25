import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/auth-config";
import { CircleInputError, circleMutationRpc, validateCircleMutation } from "@/lib/circle-publishing";

const EMPTY_WORKSPACE = { authenticated: false, ready: false, canReview: false, sites: [], reviewQueue: [], published: [] };
const headers = { "Cache-Control": "private, no-store", "Vary": "Cookie" };
function json(body: unknown, status = 200) { return NextResponse.json(body, { status, headers }); }
function setupError(code: string) { return ["PGRST202", "PGRST205", "42883", "42P01"].includes(code); }

export async function GET() {
  if (!isSupabaseConfigured()) return json(EMPTY_WORKSPACE);
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return json(EMPTY_WORKSPACE);
    if (!user.email_confirmed_at) return json({ error: "Confirm your email before saving a circle." }, 403);
    const { data, error: workspaceError } = await supabase.rpc("bank_circle_workspace");
    if (workspaceError) {
      if (setupError(workspaceError.code)) return json({ ...EMPTY_WORKSPACE, authenticated: true });
      return json({ error: "Your saved circles could not be loaded. Try again shortly." }, 503);
    }
    return json({ ...data, authenticated: true, ready: true });
  } catch { return json({ error: "The circle connection is temporarily unavailable." }, 503); }
}

export async function POST(request: Request) {
  if (process.env.NODE_ENV === "development" && process.env.BANK_QA_FIXTURE === "1") return json({ error: "This interface preview does not write to the bank." }, 403);
  if (request.headers.get("origin") !== new URL(request.url).origin) return json({ error: "Submit circle changes from this site." }, 403);
  if (!isSupabaseConfigured()) return json({ error: "Circle saving is not configured yet. You can keep a local draft." }, 503);
  try {
    if (Number(request.headers.get("content-length")) > 50000) return json({ error: "That circle draft is too large." }, 413);
    const text = await request.text();
    if (new TextEncoder().encode(text).byteLength > 50000) return json({ error: "That circle draft is too large." }, 413);
    let body: unknown;
    try { body = JSON.parse(text); } catch { throw new CircleInputError("That circle request could not be read."); }
    const mutation = validateCircleMutation(body);
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return json({ error: "Sign in before saving a circle." }, 401);
    if (!user.email_confirmed_at) return json({ error: "Confirm your email before saving a circle." }, 403);
    const { rpc, args } = circleMutationRpc(mutation);
    const { data, error } = await supabase.rpc(rpc, args);
    if (error) {
      if (setupError(error.code)) return json({ error: "Saved circles are not enabled on this bank yet. Your local draft is still available." }, 503);
      if (error.code === "PT409") return json({ error: error.message }, 409);
      if (error.code === "23505") return json({ error: "That circle address is already in use. Open your saved draft or choose another name." }, 409);
      if (error.code === "42501" || error.code === "28000") return json({ error: "You do not have permission for this circle action." }, 403);
      if (error.code === "P0001") return json({ error: error.message }, 400);
      return json({ error: "The circle could not be saved. Your local draft is still available." }, 503);
    }
    return json({ id: data });
  } catch (error) { return json({ error: error instanceof CircleInputError ? error.message : "The circle connection is temporarily unavailable." }, error instanceof CircleInputError ? 400 : 503); }
}
