alter table public.branch_memberships
  drop constraint if exists branch_memberships_role_check;

alter table public.branch_memberships
  add constraint branch_memberships_role_check
  check (role in ('admin', 'editor', 'viewer'));

create or replace function private.is_branch_editor(target_branch_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.branch_memberships as membership
    where membership.branch_id = target_branch_id
      and membership.user_id = (select auth.uid())
      and membership.role in ('admin', 'editor')
  );
$$;

revoke all on function private.is_branch_editor(uuid) from public, anon;
grant execute on function private.is_branch_editor(uuid) to authenticated;

create policy "Branch editors manage meetings"
on public.meetings for all to authenticated
using (private.is_branch_editor(branch_id))
with check (private.is_branch_editor(branch_id));

create policy "Branch editors manage members"
on public.members for all to authenticated
using (private.is_branch_editor(branch_id))
with check (private.is_branch_editor(branch_id));

create policy "Branch editors manage action plans"
on public.action_plans for all to authenticated
using (private.is_branch_editor(branch_id))
with check (private.is_branch_editor(branch_id));

create policy "Branch editors manage highlights"
on public.highlights for all to authenticated
using (private.is_branch_editor(branch_id))
with check (private.is_branch_editor(branch_id));

create policy "Branch editors manage safety metrics"
on public.safety_metrics for all to authenticated
using (private.is_branch_editor(branch_id))
with check (private.is_branch_editor(branch_id));

create policy "Branch editors read and manage reports"
on public.reports for all to authenticated
using (private.is_branch_editor(branch_id))
with check (private.is_branch_editor(branch_id));

create policy "Branch editors upload CIPA media"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'cipa-public-media'
  and private.is_branch_editor(((storage.foldername(name))[1])::uuid)
);

create policy "Branch editors update CIPA media"
on storage.objects for update to authenticated
using (
  bucket_id = 'cipa-public-media'
  and private.is_branch_editor(((storage.foldername(name))[1])::uuid)
)
with check (
  bucket_id = 'cipa-public-media'
  and private.is_branch_editor(((storage.foldername(name))[1])::uuid)
);

create policy "Branch editors delete CIPA media"
on storage.objects for delete to authenticated
using (
  bucket_id = 'cipa-public-media'
  and private.is_branch_editor(((storage.foldername(name))[1])::uuid)
);

