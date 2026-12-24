begin;
create table if not exists public.flowdesk_tickets (
 id integer generated always as identity primary key,
 data jsonb not null check (jsonb_typeof(data) = 'object'),
 version integer not null default 1,
 created_by uuid not null default auth.uid()
);
create table if not exists public.flowdesk_settings (
 id integer primary key check (id = 1),
 hours integer[] not null default array[4,8,24,48],
 close_days integer not null default 7 check (close_days between 0 and 365)
);
insert into public.flowdesk_settings(id) values (1) on conflict do nothing;
alter table public.flowdesk_tickets enable row level security;
alter table public.flowdesk_settings enable row level security;
revoke all on public.flowdesk_tickets, public.flowdesk_settings from public, anon, authenticated;
grant select,insert,update on public.flowdesk_tickets to service_role;
grant select,update on public.flowdesk_settings to service_role;
grant usage,select on sequence public.flowdesk_tickets_id_seq to service_role;
do $$
begin
 if not exists (select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='flowdesk_tickets') then
  alter publication supabase_realtime add table public.flowdesk_tickets;
 end if;
 if not exists (select from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='flowdesk_settings') then
  alter publication supabase_realtime add table public.flowdesk_settings;
 end if;
end $$;
commit;
select relname,relrowsecurity,has_table_privilege('anon',oid,'SELECT') as anon_read,has_table_privilege('service_role',oid,'SELECT') as server_read from pg_class where relnamespace='public'::regnamespace and relname in ('flowdesk_settings','flowdesk_tickets');
