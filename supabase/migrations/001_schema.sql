-- Infrastructure Planning & Task Management
-- Supabase schema + RLS (free tier compatible)

-- Extensions
create extension if not exists "pgcrypto";

-- Profiles (for email lookup when inviting users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text unique,
  full_name text,
  created_at timestamptz not null default now()
);

-- Infra
create table if not exists public.infra (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  purpose text,
  description text,
  site_area numeric default 0,
  height numeric default 0,
  construction_instruction text,
  investment_allocation numeric default 0,
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Zones
create table if not exists public.zones (
  id uuid primary key default gen_random_uuid(),
  infra_id uuid not null references public.infra (id) on delete cascade,
  zone_name text not null,
  purpose text,
  description text,
  area numeric default 0,
  height numeric default 0,
  created_at timestamptz not null default now()
);

-- Zone sub-items
create table if not exists public.zone_subitems (
  id uuid primary key default gen_random_uuid(),
  zone_id uuid not null references public.zones (id) on delete cascade,
  subitem_name text not null,
  purpose text,
  description text,
  sub_area numeric default 0,
  cost numeric default 0,
  created_at timestamptz not null default now()
);

-- Tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  infra_id uuid not null references public.infra (id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'pending'
    check (status in ('pending', 'in-progress', 'completed')),
  assigned_to uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Infra access (roles)
create table if not exists public.infra_access (
  id uuid primary key default gen_random_uuid(),
  infra_id uuid not null references public.infra (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null check (role in ('viewer', 'editor', 'admin')),
  created_at timestamptz not null default now(),
  unique (infra_id, user_id)
);

-- Indexes
create index if not exists idx_zones_infra_id on public.zones (infra_id);
create index if not exists idx_zone_subitems_zone_id on public.zone_subitems (zone_id);
create index if not exists idx_tasks_infra_id on public.tasks (infra_id);
create index if not exists idx_tasks_assigned_to on public.tasks (assigned_to);
create index if not exists idx_infra_access_infra_id on public.infra_access (infra_id);
create index if not exists idx_infra_access_user_id on public.infra_access (user_id);
create index if not exists idx_profiles_email on public.profiles (email);

-- Keep profiles in sync with auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(excluded.full_name, public.profiles.full_name);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Auto-grant admin access to infra creator
create or replace function public.handle_infra_created()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.infra_access (infra_id, user_id, role)
  values (new.id, new.created_by, 'admin')
  on conflict (infra_id, user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_infra_created on public.infra;
create trigger on_infra_created
  after insert on public.infra
  for each row execute function public.handle_infra_created();

-- Auto-update tasks.updated_at
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists on_tasks_updated on public.tasks;
create trigger on_tasks_updated
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- Recalculate zone.area from sub-items (stored area mirrors sum of sub_area)
create or replace function public.recalc_zone_area()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target_zone uuid;
begin
  target_zone := coalesce(new.zone_id, old.zone_id);
  update public.zones z
  set area = coalesce((
    select sum(s.sub_area) from public.zone_subitems s where s.zone_id = target_zone
  ), 0)
  where z.id = target_zone;
  return coalesce(new, old);
end;
$$;

drop trigger if exists on_subitem_change_recalc_zone on public.zone_subitems;
create trigger on_subitem_change_recalc_zone
  after insert or update or delete on public.zone_subitems
  for each row execute function public.recalc_zone_area();

-- Helper: current user's role on an infra
create or replace function public.user_infra_role(p_infra_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.infra_access
  where infra_id = p_infra_id
    and user_id = auth.uid()
  limit 1;
$$;

create or replace function public.has_infra_access(p_infra_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.infra_access
    where infra_id = p_infra_id and user_id = auth.uid()
  );
$$;

create or replace function public.can_edit_infra(p_infra_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.infra_access
    where infra_id = p_infra_id
      and user_id = auth.uid()
      and role in ('editor', 'admin')
  );
$$;

create or replace function public.is_infra_admin(p_infra_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.infra_access
    where infra_id = p_infra_id
      and user_id = auth.uid()
      and role = 'admin'
  );
$$;

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.infra enable row level security;
alter table public.zones enable row level security;
alter table public.zone_subitems enable row level security;
alter table public.tasks enable row level security;
alter table public.infra_access enable row level security;

-- Profiles policies
drop policy if exists "Users can read profiles" on public.profiles;
create policy "Users can read profiles"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Infra policies
-- Read: user in infra_access
drop policy if exists "Infra read for members" on public.infra;
create policy "Infra read for members"
  on public.infra for select
  to authenticated
  using (public.has_infra_access(id));

-- Insert: any authenticated user (becomes admin via trigger)
drop policy if exists "Infra create by authenticated" on public.infra;
create policy "Infra create by authenticated"
  on public.infra for insert
  to authenticated
  with check (created_by = auth.uid());

-- Update/Delete: admin only
drop policy if exists "Infra write by admin" on public.infra;
create policy "Infra write by admin"
  on public.infra for update
  to authenticated
  using (public.is_infra_admin(id))
  with check (public.is_infra_admin(id));

drop policy if exists "Infra delete by admin" on public.infra;
create policy "Infra delete by admin"
  on public.infra for delete
  to authenticated
  using (public.is_infra_admin(id));

-- Zones policies (parent infra access; editors/admins write)
drop policy if exists "Zones read for members" on public.zones;
create policy "Zones read for members"
  on public.zones for select
  to authenticated
  using (public.has_infra_access(infra_id));

drop policy if exists "Zones write for editors" on public.zones;
create policy "Zones write for editors"
  on public.zones for insert
  to authenticated
  with check (public.can_edit_infra(infra_id));

drop policy if exists "Zones update for editors" on public.zones;
create policy "Zones update for editors"
  on public.zones for update
  to authenticated
  using (public.can_edit_infra(infra_id))
  with check (public.can_edit_infra(infra_id));

drop policy if exists "Zones delete for editors" on public.zones;
create policy "Zones delete for editors"
  on public.zones for delete
  to authenticated
  using (public.can_edit_infra(infra_id));

-- Zone subitems policies
drop policy if exists "Subitems read for members" on public.zone_subitems;
create policy "Subitems read for members"
  on public.zone_subitems for select
  to authenticated
  using (
    exists (
      select 1 from public.zones z
      where z.id = zone_id and public.has_infra_access(z.infra_id)
    )
  );

drop policy if exists "Subitems insert for editors" on public.zone_subitems;
create policy "Subitems insert for editors"
  on public.zone_subitems for insert
  to authenticated
  with check (
    exists (
      select 1 from public.zones z
      where z.id = zone_id and public.can_edit_infra(z.infra_id)
    )
  );

drop policy if exists "Subitems update for editors" on public.zone_subitems;
create policy "Subitems update for editors"
  on public.zone_subitems for update
  to authenticated
  using (
    exists (
      select 1 from public.zones z
      where z.id = zone_id and public.can_edit_infra(z.infra_id)
    )
  )
  with check (
    exists (
      select 1 from public.zones z
      where z.id = zone_id and public.can_edit_infra(z.infra_id)
    )
  );

drop policy if exists "Subitems delete for editors" on public.zone_subitems;
create policy "Subitems delete for editors"
  on public.zone_subitems for delete
  to authenticated
  using (
    exists (
      select 1 from public.zones z
      where z.id = zone_id and public.can_edit_infra(z.infra_id)
    )
  );

-- Tasks policies
drop policy if exists "Tasks read for members" on public.tasks;
create policy "Tasks read for members"
  on public.tasks for select
  to authenticated
  using (public.has_infra_access(infra_id));

drop policy if exists "Tasks insert for editors" on public.tasks;
create policy "Tasks insert for editors"
  on public.tasks for insert
  to authenticated
  with check (public.can_edit_infra(infra_id));

drop policy if exists "Tasks update for editors" on public.tasks;
create policy "Tasks update for editors"
  on public.tasks for update
  to authenticated
  using (public.can_edit_infra(infra_id))
  with check (public.can_edit_infra(infra_id));

drop policy if exists "Tasks delete for editors" on public.tasks;
create policy "Tasks delete for editors"
  on public.tasks for delete
  to authenticated
  using (public.can_edit_infra(infra_id));

-- Infra access policies
-- Members can see who has access; only admins manage access
drop policy if exists "Access read for members" on public.infra_access;
create policy "Access read for members"
  on public.infra_access for select
  to authenticated
  using (public.has_infra_access(infra_id));

drop policy if exists "Access insert by admin" on public.infra_access;
create policy "Access insert by admin"
  on public.infra_access for insert
  to authenticated
  with check (public.is_infra_admin(infra_id));

drop policy if exists "Access update by admin" on public.infra_access;
create policy "Access update by admin"
  on public.infra_access for update
  to authenticated
  using (public.is_infra_admin(infra_id))
  with check (public.is_infra_admin(infra_id));

drop policy if exists "Access delete by admin" on public.infra_access;
create policy "Access delete by admin"
  on public.infra_access for delete
  to authenticated
  using (public.is_infra_admin(infra_id));

-- Allow creator's own access row insert via trigger (security definer already),
-- and allow users to see their own access rows even before join (for listing)
drop policy if exists "Access read own rows" on public.infra_access;
create policy "Access read own rows"
  on public.infra_access for select
  to authenticated
  using (user_id = auth.uid());
