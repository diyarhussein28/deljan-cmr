-- Deljan CRM: core schema (clients, contracts, documents, push subscriptions)

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ---------------------------------------------------------------- tables
create table public.clients (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  full_name   text not null check (length(btrim(full_name)) > 0),
  client_type text not null check (client_type in ('privat', 'selbststaendig')),
  phone       text not null,
  email       text,
  address     text,
  notes       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.contracts (
  id                    uuid primary key default gen_random_uuid(),
  user_id               uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id             uuid not null references public.clients(id) on delete cascade,
  category              text not null check (category in (
                          'strom', 'gas', 'kfz', 'krankenversicherung', 'invest', 'haftpflicht_glas_sonstige')),
  sub_category          text,
  status                text not null default 'offen' check (status in ('offen', 'abgeschlossen')),
  provider_name         text,
  contract_number       text,
  premium_amount        numeric(12, 2),
  commission            numeric(12, 2),
  follow_up_at          timestamptz,
  follow_up_done        boolean not null default false,
  follow_up_notified_at timestamptz,
  notes                 text,
  closed_at             timestamptz,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);

create table public.documents (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users(id) on delete cascade,
  client_id    uuid not null references public.clients(id) on delete cascade,
  contract_id  uuid references public.contracts(id) on delete set null,
  storage_path text not null unique,
  file_name    text not null,
  mime_type    text,
  size_bytes   bigint,
  created_at   timestamptz not null default now()
);

create table public.push_subscriptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint   text not null unique,
  p256dh     text not null,
  auth       text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

create index clients_user_idx on public.clients (user_id);
create index contracts_user_idx on public.contracts (user_id);
create index contracts_client_idx on public.contracts (client_id);
create index contracts_due_idx on public.contracts (follow_up_at)
  where follow_up_done = false and status = 'offen' and follow_up_notified_at is null;
create index documents_client_idx on public.documents (client_id);
create index documents_contract_idx on public.documents (contract_id);
create index documents_user_idx on public.documents (user_id);
create index push_user_idx on public.push_subscriptions (user_id);

-- -------------------------------------------------------------- triggers
create or replace function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- closed_at follows status; a new follow-up time re-arms the push reminder
create or replace function private.contracts_before_write() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.status = 'abgeschlossen' then
    if tg_op = 'INSERT' or old.status is distinct from 'abgeschlossen' then
      new.closed_at := coalesce(new.closed_at, now());
    elsif new.closed_at is null then
      new.closed_at := old.closed_at;
    end if;
  else
    new.closed_at := null;
  end if;

  if tg_op = 'UPDATE' and new.follow_up_at is distinct from old.follow_up_at then
    new.follow_up_notified_at := null;
  end if;
  return new;
end $$;

create trigger clients_updated_at before update on public.clients
  for each row execute function private.set_updated_at();
create trigger contracts_updated_at before update on public.contracts
  for each row execute function private.set_updated_at();
create trigger contracts_before_write before insert or update on public.contracts
  for each row execute function private.contracts_before_write();

-- Personal app: exactly one account may ever exist.
create or replace function private.enforce_single_owner() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from auth.users) then
    raise exception 'signups_disabled' using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger enforce_single_owner before insert on auth.users
  for each row execute function private.enforce_single_owner();

-- Lets the login screen decide between "create account" and "sign in".
create or replace function public.app_has_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users);
$$;
revoke all on function public.app_has_owner() from public;
grant execute on function public.app_has_owner() to anon, authenticated;

-- ------------------------------------------------------------------ RLS
-- Owner-only access, plus: once a 2FA factor is verified, every request must be aal2.
do $$
declare t text;
begin
  foreach t in array array['clients', 'contracts', 'documents', 'push_subscriptions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format(
      'create policy %I on public.%I for all to authenticated
         using ((select auth.uid()) = user_id)
         with check ((select auth.uid()) = user_id)',
      t || '_owner', t);
    execute format(
      'create policy %I on public.%I as restrictive for all to authenticated
         using (
           array[(select auth.jwt() ->> ''aal'')] <@ (
             select case when count(id) > 0 then array[''aal2''] else array[''aal1'', ''aal2''] end
             from auth.mfa_factors
             where (select auth.uid()) = user_id and status = ''verified''))',
      t || '_mfa', t);
  end loop;
end $$;

-- Contracts and documents may only point at the owner's own client.
create policy contracts_client_owner on public.contracts as restrictive for all to authenticated
  using (true)
  with check (exists (select 1 from public.clients c where c.id = client_id and c.user_id = (select auth.uid())));
create policy documents_client_owner on public.documents as restrictive for all to authenticated
  using (true)
  with check (exists (select 1 from public.clients c where c.id = client_id and c.user_id = (select auth.uid())));
