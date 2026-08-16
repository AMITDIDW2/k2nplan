import { NextResponse } from "next/server";
import { jsonError, requireUser } from "@/lib/api";

type Params = { params: { id: string } };

export async function PUT(request: Request, { params }: Params) {
  const { supabase, errorResponse } = await requireUser();
  if (errorResponse) return errorResponse;

  const body = await request.json();
  const { data, error } = await supabase
    .from("zone_subitems")
    .update({
      subitem_name: body.subitem_name,
      purpose: body.purpose,
      description: body.description,
      sub_area: body.sub_area,
      cost: body.cost,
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

  const { error } = await supabase
    .from("zone_subitems")
    .delete()
    .eq("id", params.id);

  if (error) return jsonError(error.message, 500);
  return NextResponse.json({ ok: true });
}
