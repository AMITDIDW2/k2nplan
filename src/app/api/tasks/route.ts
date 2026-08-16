import { NextResponse } from "next/server";
import { jsonError, requireUser } from "@/lib/api";

export async function GET(request: Request) {
  const { supabase, errorResponse } = await requireUser();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const infraId = searchParams.get("infra_id");
  const status = searchParams.get("status");
  const assignedTo = searchParams.get("assigned_to");

  let query = supabase
    .from("tasks")
    .select("*, assignee:profiles!assigned_to(id, email, full_name)")
    .order("created_at", { ascending: false });

  if (infraId) query = query.eq("infra_id", infraId);
  if (status) query = query.eq("status", status);
  if (assignedTo) query = query.eq("assigned_to", assignedTo);

  const { data, error } = await query;
  if (error) return jsonError(error.message, 500);
  return NextResponse.json(data ?? []);
}

export async function POST(request: Request) {
  const { supabase, errorResponse } = await requireUser();
  if (errorResponse) return errorResponse;

  const body = await request.json();
  if (!body.infra_id || !body.title) {
    return jsonError("infra_id and title are required");
  }

  const status = body.status ?? "pending";
  if (!["pending", "in-progress", "completed"].includes(status)) {
    return jsonError("invalid status");
  }

  const { data, error } = await supabase
    .from("tasks")
    .insert({
      infra_id: body.infra_id,
      title: String(body.title).trim(),
      description: body.description ?? null,
      status,
      assigned_to: body.assigned_to ?? null,
    })
    .select("*")
    .single();

  if (error) return jsonError(error.message, 500);
  return NextResponse.json(data, { status: 201 });
}
