import { NextResponse } from "next/server";
import { jsonError, requireUser } from "@/lib/api";
import { sumSubitemCost, sumZoneCosts } from "@/lib/calculations";

type Params = { params: { id: string } };

export async function GET(_request: Request, { params }: Params) {
  const { supabase, user, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse;

  const { data: infra, error } = await supabase
    .from("infra")
    .select("*")
    .eq("id", params.id)
    .single();

  if (error) return jsonError(error.message, error.code === "PGRST116" ? 404 : 500);

  const { data: access } = await supabase
    .from("infra_access")
    .select("role")
    .eq("infra_id", params.id)
    .eq("user_id", user.id)
    .maybeSingle();

  const { data: zones } = await supabase
    .from("zones")
    .select("*")
    .eq("infra_id", params.id)
    .order("created_at", { ascending: true });

  const zoneIds = (zones ?? []).map((z) => z.id);
  const { data: subitems } =
    zoneIds.length > 0
      ? await supabase
          .from("zone_subitems")
          .select("*")
          .in("zone_id", zoneIds)
      : { data: [] as { zone_id: string; cost: number; sub_area: number }[] };

  const zonesWithTotals = (zones ?? []).map((zone) => {
    const zoneItems = (subitems ?? []).filter((s) => s.zone_id === zone.id);
    return {
      ...zone,
      total_cost: sumSubitemCost(zoneItems),
      total_area: zoneItems.reduce((s, i) => s + Number(i.sub_area ?? 0), 0),
      subitem_count: zoneItems.length,
    };
  });

  const { data: tasks } = await supabase
    .from("tasks")
    .select("*")
    .eq("infra_id", params.id)
    .order("created_at", { ascending: false });

  const { data: accessList } = await supabase
    .from("infra_access")
    .select("*, profiles(id, email, full_name)")
    .eq("infra_id", params.id);

  return NextResponse.json({
    ...infra,
    role: access?.role ?? null,
    total_cost: sumZoneCosts(zonesWithTotals),
    zones: zonesWithTotals,
    tasks: tasks ?? [],
    access: accessList ?? [],
  });
}

export async function PUT(request: Request, { params }: Params) {
  const { supabase, errorResponse } = await requireUser();
  if (errorResponse) return errorResponse;

  const body = await request.json();
  const payload = {
    name: body.name,
    purpose: body.purpose,
    description: body.description,
    site_area: body.site_area,
    height: body.height,
    construction_instruction: body.construction_instruction,
    investment_allocation: body.investment_allocation,
  };

  const { data, error } = await supabase
    .from("infra")
    .update(payload)
    .eq("id", params.id)
    .select("*")
    .single();

  if (error) return jsonError(error.message, 500);
  return NextResponse.json(data);
}

export async function DELETE(_request: Request, { params }: Params) {
  const { supabase, errorResponse } = await requireUser();
  if (errorResponse) return errorResponse;

  const { error } = await supabase.from("infra").delete().eq("id", params.id);
  if (error) return jsonError(error.message, 500);
  return NextResponse.json({ ok: true });
}
