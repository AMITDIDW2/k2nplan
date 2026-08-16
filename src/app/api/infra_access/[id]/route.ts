import { NextResponse } from "next/server";
import { jsonError, requireUser } from "@/lib/api";

type Params = { params: { id: string } };

export async function PUT(request: Request, { params }: Params) {
  const { supabase, errorResponse } = await requireUser();
  if (errorResponse) return errorResponse;

  const body = await request.json();
  if (!["viewer", "editor", "admin"].includes(body.role)) {
    return jsonError("role must be viewer, editor, or admin");
  }

  const { data, error } = await supabase
    .from("infra_access")
    .update({ role: body.role })
    .eq("id", params.id)
    .select("*, profiles(id, email, full_name)")
    .single();

  if (error) return jsonError(error.message, 500);
  return NextResponse.json(data);
}

export async function DELETE(_request: Request, { params }: Params) {
  const { supabase, errorResponse } = await requireUser();
  if (errorResponse) return errorResponse;

  const { error } = await supabase
    .from("infra_access")
    .delete()
    .eq("id", params.id);

  if (error) return jsonError(error.message, 500);
  return NextResponse.json({ ok: true });
}
