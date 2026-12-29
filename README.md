# RITIK — Portfolio + Admin Dashboard

A Next.js portfolio with a private Supabase-powered project manager. The public design stays editorial, dark and lime-accented; the admin area is available at `/admin`.

## 1. Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env.local` instead of `cp`.

## 2. Connect Supabase (one-time setup)

1. Create a free project at https://supabase.com/dashboard.
2. In **Project Settings → API**, copy the Project URL and the publishable/anon public key into `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Keep `ADMIN_EMAIL=ritikkumarshah117@gmail.com` as-is, unless you intend to use a different admin email.
4. Open **SQL Editor** in Supabase, paste all of `supabase/schema.sql`, and run it. This creates the projects table and row-level security rules. Public visitors can read projects; only the configured admin email can add, edit or delete.
5. Open **Authentication → Providers → Email** and keep Email provider enabled. Disable public sign-ups in **Authentication → Settings**.
6. In **Authentication → Users**, choose **Add user → Create new user**. Enter `ritikkumarshah117@gmail.com`, set a strong password and confirm/create the user. This is the private dashboard login; no password is stored in this codebase.
7. Restart `npm run dev` after saving `.env.local`.
8. Open `http://localhost:3000/admin` and sign in with that Supabase user.

## 3. Manage projects

From `/admin`, use **Add Project** or **Edit**. Fill the title, short code, type, year, order, preview colour, description, project URL and optional image upload (PNG/JPG/WebP/AVIF, max 5 MB). Save or delete as needed. The public project list reads from Supabase and is refreshed on the next page request; no source-code editing or redeploy is needed for project content changes.

## Security notes

- Never put a Supabase `service_role` key in `.env.local` or any `NEXT_PUBLIC_` variable. This app only needs the public/anon key and user session.
- The database policies enforce the admin email at the database layer as well as the dashboard route.
- Change the email in both `.env.local` (`ADMIN_EMAIL`) and the RLS policy statements in `supabase/schema.sql` if you later change the admin account.
- Set a strong unique password and keep Supabase public sign-ups disabled.

## Deploy later

When the local version looks right, deploy to Vercel and add the same three environment variables in the Vercel project settings. Run the SQL setup only once in the Supabase project. Configure your domain separately if you have one.

## 4. Contact messages and image uploads

The updated `supabase/schema.sql` adds the `project-images` public Storage bucket and a `contact_messages` table. Run the **entire updated SQL file** in Supabase SQL Editor. Existing projects are preserved; the script adds the `image_url` column if it is missing. Project images are uploaded from `/admin` and displayed in the selected-work preview. Visitor contact form submissions appear in the dashboard under **Contact Messages**.

## 5. Cinematic scroll background

The portfolio uses three online Batman/Gotham wallpaper frames that crossfade as the visitor scrolls down the page. These image URLs are remote wallpaper-host URLs, so the browser needs an internet connection to load them. Replace the three `background-image` URLs in `app/globals.css` if you have licensed images you prefer.


## Resume PDF
Run the updated `supabase/schema.sql` in Supabase SQL Editor. Sign in to `/admin`, scroll to **PUBLIC RESUME**, and upload a PDF (maximum 10 MB). The Contact section will show a public download link. Only the configured admin email can upload or replace the resume; visitors can only view/download it.

## Interactive portfolio modules

The portfolio now includes:

- Scroll-linked cinematic background frames and section reveals.
- Interactive developer terminal (`help`, `about`, `skills`, `projects`, `contact`, `resume`, `clear`).
- Project X-Ray panels. Add each project's Challenge, Solution and Technology Stack in Admin → Project Editor to populate its case study.
- Interactive Skill Constellation.
- Admin-controlled Available / Busy status.
- RITIK AI Guide: a lightweight, local portfolio Q&A helper based on the public project, skill and contact information. It does not call an external AI API or require an API key.
- Public Digital Guestbook. New notes are private/pending until approved by the admin in the dashboard.

### Supabase update for these modules

Run the complete `supabase/schema.sql` file in Supabase Dashboard → SQL Editor. The SQL uses `create table if not exists`, `add column if not exists`, and policy replacement statements so it can be re-run against the existing portfolio database. It adds project case-study fields, `portfolio_settings`, and `guestbook_entries` while preserving the existing projects, resume and contact-message tables.

After running SQL, restart the Next.js server. The availability selector and guestbook moderation controls are available in `/admin` after signing in.
