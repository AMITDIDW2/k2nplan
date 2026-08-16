import { NextResponse } from "next/server";
import { jsonError, requireUser } from "@/lib/api";
import { sumZoneCosts } from "@/lib/calculations";

export async function GET() {
  const { supabase, errorResponse } = await requireUser();
  if (errorResponse) return errorResponse;

  const { data: accessRows, error: accessError } = await supabase
    .from("infra_access")
    .select("infra_id, role");

  if (accessError) return jsonError(accessError.message, 500);

  const infraIds = (accessRows ?? []).map((row) => row.infra_id);
  if (infraIds.length === 0) {
    return NextResponse.json([]);
  }

  const roleByInfra = Object.fromEntries(
    (accessRows ?? []).map((row) => [row.infra_id, row.role]),
  );

  const { data: infras, error } = await supabase
    .from("infra")
    .select("*")
    .in("id", infraIds)
    .order("created_at", { ascending: false });

  if (error) return jsonError(error.message, 500);

  const enriched = await Promise.all(
    (infras ?? []).map(async (infra) => {
      const { data: zones } = await supabase
        .from("zones")
        .select("id")
        .eq("infra_id", infra.id);

      const zoneIds = (zones ?? []).map((z) => z.id);
      let totalCost = 0;

      if (zoneIds.length > 0) {
        const { data: subitems } = await supabase
          .from("zone_subitems")
          .select("cost, zone_id")
          .in("zone_id", zoneIds);

        const costByZone = new Map<string, number>();
        for (const item of subitems ?? []) {
          costByZone.set(
            item.zone_id,
            (costByZone.get(item.zone_id) ?? 0) + Number(item.cost ?? 0),
          );
        }
        totalCost = sumZoneCosts(
          Array.from(costByZone.values()).map((total_cost) => ({ total_cost })),
        );
      }

      const { count: taskCount } = await supabase
        .from("tasks")
        .select("*", { count: "exact", head: true })
        .eq("infra_id", infra.id);

      return {
        ...infra,
        role: roleByInfra[infra.id],
        total_cost: totalCost,
        zone_count: zoneIds.length,
        task_count: taskCount ?? 0,
      };
    }),
  );

  return NextResponse.json(enriched);
}

export async function POST(request: Request) {
  const { supabase, user, errorResponse } = await requireUser();
  if (errorResponse || !user) return errorResponse;

  const body = await request.json();
  const {
    name,
    purpose,
    description,
    site_area,
    height,
    construction_instruction,
    investment_allocation,
  } = body;

  if (!name || typeof name !== "string") {
    return jsonError("name is required");
  }

  const { data, error } = await supabase
    .from("infra")
    .insert({
      name: name.trim(),
      purpose: purpose ?? null,
      description: description ?? null,
      site_area: site_area ?? 0,
      height: height ?? 0,
      construction_instruction: construction_instruction ?? null,
      investment_allocation: investment_allocation ?? 0,
      created_by: user.id,
    })
    .select("*")
    .single();

  if (error) return jsonError(error.message, 500);
  return NextResponse.json(data, { status: 201 });
}
