export type Role = "viewer" | "editor" | "admin";
export type TaskStatus = "pending" | "in-progress" | "completed";

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  created_at: string;
}

export interface Infra {
  id: string;
  name: string;
  purpose: string | null;
  description: string | null;
  site_area: number | null;
  height: number | null;
  construction_instruction: string | null;
  investment_allocation: number | null;
  created_by: string;
  created_at: string;
}

export interface Zone {
  id: string;
  infra_id: string;
  zone_name: string;
  purpose: string | null;
  description: string | null;
  area: number | null;
  height: number | null;
  created_at: string;
}

export interface ZoneSubitem {
  id: string;
  zone_id: string;
  subitem_name: string;
  purpose: string | null;
  description: string | null;
  sub_area: number | null;
  cost: number | null;
  created_at: string;
}

export interface Task {
  id: string;
  infra_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  assigned_to: string | null;
  created_at: string;
  updated_at: string;
}

export interface InfraAccess {
  id: string;
  infra_id: string;
  user_id: string;
  role: Role;
  created_at: string;
}

export interface InfraAccessWithProfile extends InfraAccess {
  profiles?: Profile | null;
}

export interface TaskWithAssignee extends Task {
  assignee?: Profile | null;
}

export interface ZoneWithTotals extends Zone {
  total_cost: number;
  total_area: number;
  subitem_count: number;
}

export interface InfraWithMeta extends Infra {
  role?: Role;
  total_cost?: number;
  zone_count?: number;
  task_count?: number;
}

export function canEdit(role?: Role | null): boolean {
  return role === "editor" || role === "admin";
}

export function isAdmin(role?: Role | null): boolean {
  return role === "admin";
}
