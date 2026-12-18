-- authenticated cannot read auth.mfa_factors directly on this project, so the 2FA rule
-- lives in a security-definer helper inside the (non-API) private schema.
create or replace function private.mfa_satisfied() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
      or not exists (
        select 1 from auth.mfa_factors f
        where f.user_id = auth.uid() and f.status = 'verified');
$$;

revoke execute on all functions in schema private from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.mfa_satisfied() to authenticated;

do $$
declare t text;
begin
  foreach t in array array['clients', 'contracts', 'documents', 'push_subscriptions'] loop
    execute format('drop policy %I on public.%I', t || '_mfa', t);
    execute format(
      'create policy %I on public.%I as restrictive for all to authenticated
         using ((select private.mfa_satisfied()))',
      t || '_mfa', t);
  end loop;
end $$;

drop policy storage_mfa on storage.objects;
create policy storage_mfa on storage.objects as restrictive for all to authenticated
  using ((select private.mfa_satisfied()));
