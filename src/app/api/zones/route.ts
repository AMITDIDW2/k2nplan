import { NextResponse } from "next/server";
import { jsonError, requireUser } from "@/lib/api";
import { sumSubitemArea, sumSubitemCost } from "@/lib/calculations";

export async function GET(request: Request) {
  const { supabase, errorResponse } = await requireUser();
  if (errorResponse) return errorResponse;

  const infraId = new URL(request.url).searchParams.get("infra_id");
  if (!infraId) return jsonError("infra_id is required");

  const { data: zones, error } = await supabase
    .from("zones")
    .select("*")
    .eq("infra_id", infraId)
    .order("created_at", { ascending: true });

  if (error) return jsonError(error.message, 500);

  const zoneIds = (zones ?? []).map((z) => z.id);
  const { data: subitems } =
    zoneIds.length > 0
      ? await supabase.from("zone_subitems").select("*").in("zone_id", zoneIds)
      : { data: [] as { zone_id: string; cost: number; sub_area: number }[] };

  const enriched = (zones ?? []).map((zone) => {
    const items = (subitems ?? []).filter((s) => s.zone_id === zone.id);
    return {
      ...zone,
      total_cost: sumSubitemCost(items),
      total_area: sumSubitemArea(items),
      subitem_count: items.length,
    };
  });

  return NextResponse.json(enriched);
}

export async function POST(request: Request) {
  const { supabase, errorResponse } = await requireUser();
  if (errorResponse) return errorResponse;

  const body = await request.json();
  if (!body.infra_id || !body.zone_name) {
    return jsonError("infra_id and zone_name are required");
  }

  const { data, error } = await supabase
    .from("zones")
    .insert({
      infra_id: body.infra_id,
      zone_name: String(body.zone_name).trim(),
      purpose: body.purpose ?? null,
      description: body.description ?? null,
      area: body.area ?? 0,
      height: body.height ?? 0,
    })
    .select("*")
    .single();

  if (error) return jsonError(error.message, 500);
  return NextResponse.json(data, { status: 201 });
}
