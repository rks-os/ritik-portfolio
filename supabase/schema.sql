-- Run this entire file in Supabase Dashboard -> SQL Editor.
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  sort_order integer not null default 1,
  code text not null,
  name text not null,
  type text not null,
  year text not null,
  tone text not null default 'lime' check (tone in ('lime', 'violet', 'orange', 'blue')),
  note text not null default '',
  href text not null default '#',
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.projects add column if not exists image_url text;
alter table public.projects add column if not exists challenge text not null default '';
alter table public.projects add column if not exists solution text not null default '';
alter table public.projects add column if not exists stack text not null default '';
alter table public.projects enable row level security;

drop policy if exists "Public can read projects" on public.projects;
create policy "Public can read projects" on public.projects for select using (true);

drop policy if exists "Only portfolio admin can insert projects" on public.projects;
create policy "Only portfolio admin can insert projects" on public.projects for insert to authenticated
with check (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('ritikkumarshah117@gmail.com'));

drop policy if exists "Only portfolio admin can update projects" on public.projects;
create policy "Only portfolio admin can update projects" on public.projects for update to authenticated
using (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('ritikkumarshah117@gmail.com'))
with check (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('ritikkumarshah117@gmail.com'));

drop policy if exists "Only portfolio admin can delete projects" on public.projects;
create policy "Only portfolio admin can delete projects" on public.projects for delete to authenticated
using (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('ritikkumarshah117@gmail.com'));

-- Starter entries matching the current portfolio. Safe to run once on a fresh table.
insert into public.projects (sort_order, code, name, type, year, tone, note, href)
select * from (values
  (1, 'API', 'Project One', 'Backend / API', '2026', 'lime', 'Replace with your strongest project', '#'),
  (2, 'DB', 'Project Two', 'Database / Systems', '2026', 'violet', 'Replace with your second project', '#'),
  (3, 'WEB', 'Project Three', 'Full-stack / Product', '2025', 'orange', 'Replace with your third project', '#'),
  (4, 'LAB', 'Project Four', 'Experiments / Tools', '2025', 'blue', 'Replace with another build', '#')
) as starter(sort_order, code, name, type, year, tone, note, href)
where not exists (select 1 from public.projects);

grant select on public.projects to anon, authenticated;
grant insert, update, delete on public.projects to authenticated;


-- Public project image uploads (create a public bucket with a 5 MB limit).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('project-images', 'project-images', true, 5242880, array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update set public = true, file_size_limit = 5242880;

drop policy if exists "Admin can upload project images" on storage.objects;
create policy "Admin can upload project images" on storage.objects for insert to authenticated
with check (bucket_id = 'project-images' and lower(coalesce(auth.jwt() ->> 'email', '')) = lower('ritikkumarshah117@gmail.com'));

drop policy if exists "Public can view project images" on storage.objects;
create policy "Public can view project images" on storage.objects for select using (bucket_id = 'project-images');

-- Contact form: visitors can submit; only the configured admin can read messages.
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  created_at timestamptz not null default now()
);
alter table public.contact_messages enable row level security;
drop policy if exists "Anyone can send contact messages" on public.contact_messages;
create policy "Anyone can send contact messages" on public.contact_messages for insert to anon, authenticated
with check (length(trim(name)) between 1 and 100 and length(trim(email)) between 3 and 200 and length(trim(message)) between 1 and 4000);
drop policy if exists "Only admin can read contact messages" on public.contact_messages;
create policy "Only admin can read contact messages" on public.contact_messages for select to authenticated
using (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('ritikkumarshah117@gmail.com'));
grant select on public.contact_messages to authenticated;
grant insert on public.contact_messages to anon, authenticated;


-- Public resume metadata. Public can read the download URL; only the admin can publish/replace it.
create table if not exists public.portfolio_assets (
  id text primary key check (id = 'resume'),
  file_url text not null,
  file_name text not null,
  updated_at timestamptz not null default now()
);
alter table public.portfolio_assets enable row level security;
drop policy if exists "Public can read portfolio assets" on public.portfolio_assets;
create policy "Public can read portfolio assets" on public.portfolio_assets for select using (true);
drop policy if exists "Only admin can publish resume" on public.portfolio_assets;
create policy "Only admin can publish resume" on public.portfolio_assets for insert to authenticated
with check (id = 'resume' and lower(coalesce(auth.jwt() ->> 'email', '')) = lower('ritikkumarshah117@gmail.com'));
drop policy if exists "Only admin can update resume" on public.portfolio_assets;
create policy "Only admin can update resume" on public.portfolio_assets for update to authenticated
using (id = 'resume' and lower(coalesce(auth.jwt() ->> 'email', '')) = lower('ritikkumarshah117@gmail.com'))
with check (id = 'resume' and lower(coalesce(auth.jwt() ->> 'email', '')) = lower('ritikkumarshah117@gmail.com'));
grant select on public.portfolio_assets to anon, authenticated;
grant insert, update on public.portfolio_assets to authenticated;

-- Public PDF storage bucket; upload permission is restricted to the configured admin email.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resume-files', 'resume-files', true, 10485760, array['application/pdf'])
on conflict (id) do update set public = true, file_size_limit = 10485760, allowed_mime_types = array['application/pdf'];
drop policy if exists "Admin can upload resume PDFs" on storage.objects;
create policy "Admin can upload resume PDFs" on storage.objects for insert to authenticated
with check (bucket_id = 'resume-files' and lower(coalesce(auth.jwt() ->> 'email', '')) = lower('ritikkumarshah117@gmail.com'));
drop policy if exists "Public can view resume PDFs" on storage.objects;
create policy "Public can view resume PDFs" on storage.objects for select using (bucket_id = 'resume-files');

-- Portfolio availability is controlled by the authenticated portfolio admin.
create table if not exists public.portfolio_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
insert into public.portfolio_settings (key, value) values ('availability', 'available') on conflict (key) do nothing;
alter table public.portfolio_settings enable row level security;
drop policy if exists "Public can read portfolio settings" on public.portfolio_settings;
create policy "Public can read portfolio settings" on public.portfolio_settings for select using (true);
drop policy if exists "Admin can update portfolio settings" on public.portfolio_settings;
create policy "Admin can update portfolio settings" on public.portfolio_settings for all to authenticated
using (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('ritikkumarshah117@gmail.com'))
with check (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('ritikkumarshah117@gmail.com'));
grant select on public.portfolio_settings to anon, authenticated;
grant insert, update, delete on public.portfolio_settings to authenticated;

-- Guestbook submissions are private until the admin approves them.
create table if not exists public.guestbook_entries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 60),
  message text not null check (length(trim(message)) between 1 and 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);
alter table public.guestbook_entries enable row level security;
drop policy if exists "Public can read approved guestbook entries" on public.guestbook_entries;
create policy "Public can read approved guestbook entries" on public.guestbook_entries for select using (status = 'approved');
drop policy if exists "Anyone can submit guestbook entries" on public.guestbook_entries;
create policy "Anyone can submit guestbook entries" on public.guestbook_entries for insert to anon, authenticated
with check (status = 'pending' and length(trim(name)) between 1 and 60 and length(trim(message)) between 1 and 500);
drop policy if exists "Admin can manage guestbook entries" on public.guestbook_entries;
create policy "Admin can manage guestbook entries" on public.guestbook_entries for all to authenticated
using (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('ritikkumarshah117@gmail.com'))
with check (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('ritikkumarshah117@gmail.com'));
grant select, insert on public.guestbook_entries to anon, authenticated;
grant update, delete on public.guestbook_entries to authenticated;
