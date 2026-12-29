import Portfolio from "@/components/Portfolio";
import { createClient } from "@/lib/supabase/server";
import type { Project } from "@/lib/projects";
import { projects as fallbackProjects } from "@/data/projects";

export const revalidate = 0;

export default async function Home() {
  let projects: Project[] = fallbackProjects.map((p, i) => ({ ...p, n: p.n, id: `fallback-${i}` })) as Project[];
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const supabase = await createClient();
    const { data, error } = await supabase.from("projects").select("id, sort_order, code, name, type, year, tone, note, href, image_url, challenge, solution, stack").order("sort_order", { ascending: true });
    if (!error && data) projects = data.map((p) => ({ ...p, n: String(p.sort_order).padStart(2, "0") })) as Project[];
  }
  let resumeUrl: string | null = null;
  let availability = "available";
  let guestbook: { id: string; name: string; message: string; created_at: string }[] = [];
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    const supabase = await createClient();
    const { data } = await supabase.from("portfolio_assets").select("file_url").eq("id", "resume").maybeSingle();
    resumeUrl = data?.file_url ?? null;
    const { data: setting } = await supabase.from("portfolio_settings").select("value").eq("key", "availability").maybeSingle();
    availability = setting?.value || "available";
    const { data: entries } = await supabase.from("guestbook_entries").select("id, name, message, created_at").eq("status", "approved").order("created_at", { ascending: false }).limit(12);
    guestbook = entries || [];
  }
  return <Portfolio projects={projects} resumeUrl={resumeUrl} availability={availability} guestbook={guestbook} />;
}
