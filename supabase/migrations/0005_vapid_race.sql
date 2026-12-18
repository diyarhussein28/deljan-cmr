-- Two job runs may generate keys at the same moment; the second one must quietly keep the first.
create or replace function public.cron_set_vapid(keys jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from vault.secrets where name = 'vapid_keys') then
    return;
  end if;
  perform vault.create_secret(keys::text, 'vapid_keys', 'Web Push VAPID key pair');
exception when unique_violation then
  null;
end $$;
