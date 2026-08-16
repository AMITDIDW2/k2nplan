import { NextResponse } from "next/server";
import { jsonError, requireUser } from "@/lib/api";
import { sumSubitemArea, sumSubitemCost } from "@/lib/calculations";

export async function GET(request: Request) {
  const { supabase, errorResponse } = await requireUser();
  if (errorResponse) return errorResponse;

  const zoneId = new URL(request.url).searchParams.get("zone_id");
  if (!zoneId) return jsonError("zone_id is required");

  const { data, error } = await supabase
    .from("zone_subitems")
    .select("*")
    .eq("zone_id", zoneId)
    .order("created_at", { ascending: true });

  if (error) return jsonError(error.message, 500);

  return NextResponse.json({
    items: data ?? [],
    total_cost: sumSubitemCost(data ?? []),
    total_area: sumSubitemArea(data ?? []),
  });
}

export async function POST(request: Request) {
  const { supabase, errorResponse } = await requireUser();
  if (errorResponse) return errorResponse;

  const body = await request.json();
  if (!body.zone_id || !body.subitem_name) {
    return jsonError("zone_id and subitem_name are required");
  }

  const { data, error } = await supabase
    .from("zone_subitems")
    .insert({
      zone_id: body.zone_id,
      subitem_name: String(body.subitem_name).trim(),
      purpose: body.purpose ?? null,
      description: body.description ?? null,
      sub_area: body.sub_area ?? 0,
      cost: body.cost ?? 0,
    })
    .select("*")
    .single();

  if (error) return jsonError(error.message, 500);
  return NextResponse.json(data, { status: 201 });
}
