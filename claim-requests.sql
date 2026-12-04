-- Profile claiming: LinkedIn sign-in, exact-name auto-claim, otherwise "send for approval" to the owner.
-- Owner = priyanzcocompany@gmail.com (same account the admin_* RLS policies use).

create table if not exists public.claim_requests (
  id               uuid default gen_random_uuid() primary key,
  profile_id       uuid not null references public.profiles(id) on delete cascade,
  user_id          uuid not null references auth.users(id) on delete cascade,
  requester_name   text,
  requester_email  text,
  requester_avatar text,
  status           text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at       timestamptz default now(),
  decided_at       timestamptz,
  unique (profile_id, user_id)
);

alter table public.claim_requests enable row level security;

-- a user can see their own requests; the owner sees and manages all of them
drop policy if exists claim_requests_select on public.claim_requests;
create policy claim_requests_select on public.claim_requests for select
  using (user_id = auth.uid() or auth.email() = 'priyanzcocompany@gmail.com');
drop policy if exists claim_requests_admin on public.claim_requests;
create policy claim_requests_admin on public.claim_requests for all
  using (auth.email() = 'priyanzcocompany@gmail.com')
  with check (auth.email() = 'priyanzcocompany@gmail.com');
-- (no insert policy: requests are only created through claim_profile() below)

-- Claim a specific seeded profile.
--   exact (normalised) name match with the LinkedIn name  -> linked immediately
--   mismatch + p_submit=false                              -> {status:'mismatch'} so the UI can ask first
--   mismatch + p_submit=true                               -> request stored for manual approval
create or replace function public.claim_profile(p_profile_id uuid, p_submit boolean default false)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'auth'
as $$
declare
  uid uuid := auth.uid();
  nm text; nm_norm text; target record; mine record;
begin
  if uid is null then return jsonb_build_object('status','auth'); end if;
  if not exists (select 1 from auth.identities where user_id = uid and provider in ('linkedin_oidc','linkedin')) then
    return jsonb_build_object('status','need_linkedin');
  end if;

  select * into target from profiles where id = p_profile_id;
  if not found then return jsonb_build_object('status','error'); end if;
  if target.auth_id is not null then
    if target.auth_id = uid then return jsonb_build_object('status','claimed'); end if;
    return jsonb_build_object('status','taken');
  end if;

  select coalesce(raw_user_meta_data->>'full_name', raw_user_meta_data->>'name') into nm from auth.users where id = uid;
  nm_norm := regexp_replace(lower(coalesce(nm,'')), '[^a-z0-9]', '', 'g');

  if length(nm_norm) >= 4 and nm_norm = regexp_replace(lower(target.name), '[^a-z0-9]', '', 'g') then
    select * into mine from profiles where auth_id = uid;
    if found then
      if mine.role is not null
         or exists (select 1 from posts where profile_id = mine.id)
         or exists (select 1 from reactions where profile_id = mine.id)
         or exists (select 1 from comments where profile_id = mine.id) then
        return jsonb_build_object('status','has_profile');
      end if;
      delete from profiles where id = mine.id;      -- the blank one auto-created at sign-in
    end if;
    update profiles set auth_id = uid where id = target.id and auth_id is null;
    return jsonb_build_object('status','claimed');
  end if;

  if not p_submit then
    return jsonb_build_object('status','mismatch','your_name',nm,'profile_name',target.name);
  end if;

  insert into claim_requests (profile_id, user_id, requester_name, requester_email, requester_avatar, status)
  select target.id, uid, nm, u.email, coalesce(u.raw_user_meta_data->>'avatar_url', u.raw_user_meta_data->>'picture'), 'pending'
  from auth.users u where u.id = uid
  on conflict (profile_id, user_id) do update
    set status = 'pending', created_at = now(), decided_at = null,
        requester_name = excluded.requester_name, requester_email = excluded.requester_email,
        requester_avatar = excluded.requester_avatar;
  return jsonb_build_object('status','pending','your_name',nm,'profile_name',target.name);
end;
$$;

-- Owner approves a request: links the profile to the requester's account.
create or replace function public.approve_claim(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'auth'
as $$
declare r record; target record; mine record;
begin
  if auth.email() is distinct from 'priyanzcocompany@gmail.com' then raise exception 'not allowed'; end if;
  select * into r from claim_requests where id = p_request_id and status = 'pending';
  if not found then raise exception 'request not found or already decided'; end if;
  select * into target from profiles where id = r.profile_id;
  if target.auth_id is not null then raise exception 'profile already claimed'; end if;

  select * into mine from profiles where auth_id = r.user_id;
  if found then
    if mine.role is not null
       or exists (select 1 from posts where profile_id = mine.id)
       or exists (select 1 from reactions where profile_id = mine.id)
       or exists (select 1 from comments where profile_id = mine.id) then
      raise exception 'this user already has a set-up profile; resolve manually';
    end if;
    delete from profiles where id = mine.id;
  end if;

  update profiles set auth_id = r.user_id where id = r.profile_id and auth_id is null;
  update claim_requests set status = 'approved', decided_at = now() where id = r.id;
  update claim_requests set status = 'rejected', decided_at = now()
    where profile_id = r.profile_id and status = 'pending' and id <> r.id;
  return jsonb_build_object('status','approved');
end;
$$;

create or replace function public.reject_claim(p_request_id uuid)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'auth'
as $$
begin
  if auth.email() is distinct from 'priyanzcocompany@gmail.com' then raise exception 'not allowed'; end if;
  update claim_requests set status = 'rejected', decided_at = now() where id = p_request_id and status = 'pending';
  return jsonb_build_object('status','rejected');
end;
$$;

revoke all on function public.claim_profile(uuid, boolean) from public;
revoke all on function public.approve_claim(uuid) from public;
revoke all on function public.reject_claim(uuid) from public;
grant execute on function public.claim_profile(uuid, boolean) to authenticated;
grant execute on function public.approve_claim(uuid) to authenticated;
grant execute on function public.reject_claim(uuid) to authenticated;

revoke execute on function public.claim_profile(uuid, boolean) from anon;
revoke execute on function public.approve_claim(uuid) from anon;
revoke execute on function public.reject_claim(uuid) from anon;


-- ── Update: approval-only (applied as migration "claim_approval_only") ─────────────
-- A matching display name proves nothing, so claim_profile() no longer links instantly:
-- every claim files a pending request for the owner. claim_profile_by_name() is a no-op.
-- (See the live function definitions in Supabase; they supersede the instant-link branch above.)
