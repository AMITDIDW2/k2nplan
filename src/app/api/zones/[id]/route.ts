import { NextResponse } from "next/server";
import { jsonError, requireUser } from "@/lib/api";

type Params = { params: { id: string } };

export async function PUT(request: Request, { params }: Params) {
  const { supabase, errorResponse } = await requireUser();
  if (errorResponse) return errorResponse;

  const body = await request.json();
  const { data, error } = await supabase
    .from("zones")
    .update({
      zone_name: body.zone_name,
      purpose: body.purpose,
      description: body.description,
      area: body.area,
      height: body.height,
    })
    .eq("id", params.id)
    .select("*")
    .single();

  if (error) return jsonError(error.message, 500);
  return NextResponse.json(data);
}

export async function DELETE(_request: Request, { params }: Params) {
  const { supabase, errorResponse } = await requireUser();
  if (errorResponse) return errorResponse;

  const { error } = await supabase.from("zones").delete().eq("id", params.id);
  if (error) return jsonError(error.message, 500);
  return NextResponse.json({ ok: true });
}

export async function GET(_request: Request, { params }: Params) {
  const { supabase, errorResponse } = await requireUser();
  if (errorResponse) return errorResponse;

  const { data, error } = await supabase
    .from("zones")
    .select("*")
    .eq("id", params.id)
    .single();

  if (error) return jsonError(error.message, error.code === "PGRST116" ? 404 : 500);
  return NextResponse.json(data);
}
