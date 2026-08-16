import { NextResponse } from "next/server";
import { jsonError, requireUser } from "@/lib/api";

export async function GET(request: Request) {
  const { supabase, errorResponse } = await requireUser();
  if (errorResponse) return errorResponse;

  const infraId = new URL(request.url).searchParams.get("infra_id");
  if (!infraId) return jsonError("infra_id is required");

  const { data, error } = await supabase
    .from("infra_access")
    .select("*, profiles(id, email, full_name)")
    .eq("infra_id", infraId)
    .order("created_at", { ascending: true });

  if (error) return jsonError(error.message, 500);
  return NextResponse.json(data ?? []);
}

export async function POST(request: Request) {
  const { supabase, errorResponse } = await requireUser();
  if (errorResponse) return errorResponse;

  const body = await request.json();
  const { infra_id, email, role, user_id } = body;

  if (!infra_id) return jsonError("infra_id is required");
  if (!["viewer", "editor", "admin"].includes(role)) {
    return jsonError("role must be viewer, editor, or admin");
  }

  let targetUserId = user_id as string | undefined;

  if (!targetUserId) {
    if (!email) return jsonError("email or user_id is required");
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, email")
      .ilike("email", String(email).trim())
      .maybeSingle();

    if (profileError) return jsonError(profileError.message, 500);
    if (!profile) {
      return jsonError(
        "No user found with that email. They must sign up first.",
        404,
      );
    }
    targetUserId = profile.id;
  }

  const { data, error } = await supabase
    .from("infra_access")
    .insert({
      infra_id,
      user_id: targetUserId,
      role,
    })
    .select("*, profiles(id, email, full_name)")
    .single();

  if (error) {
    if (error.code === "23505") {
      return jsonError("User already has access to this infrastructure", 409);
    }
    return jsonError(error.message, 500);
  }

  return NextResponse.json(data, { status: 201 });
}
