"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const adminEmail = (process.env.ADMIN_EMAIL || "").toLowerCase();
async function requireAdmin() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user || !adminEmail || user.email?.toLowerCase() !== adminEmail) redirect("/admin/login");
  return supabase;
}

export async function loginAction(formData: FormData) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) redirect("/admin/login?error=setup");
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  if (!adminEmail || email !== adminEmail) redirect("/admin/login?error=credentials");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect("/admin/login?error=credentials");
  redirect("/admin");
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

export async function saveProjectAction(formData: FormData) {
  const supabase = await requireAdmin();
  const id = String(formData.get("id") || "");
  const payload = {
    name: String(formData.get("name") || "").trim(),
    code: String(formData.get("code") || "").trim().toUpperCase().slice(0, 8),
    type: String(formData.get("type") || "").trim(),
    year: String(formData.get("year") || "").trim(),
    tone: String(formData.get("tone") || "lime"),
    note: String(formData.get("note") || "").trim(),
    challenge: String(formData.get("challenge") || "").trim(),
    solution: String(formData.get("solution") || "").trim(),
    stack: String(formData.get("stack") || "").trim(),
    href: String(formData.get("href") || "#").trim() || "#",
    image_url: String(formData.get("existing_image_url") || "").trim() || null,
    sort_order: Number(formData.get("sort_order") || 1),
  };
  if (!payload.name || !payload.code || !payload.type || !payload.year || !["lime", "violet", "orange", "blue"].includes(payload.tone)) throw new Error("Please complete the required project fields.");
  const image = formData.get("image");
  if (image instanceof File && image.size > 0) {
    if (!image.type.startsWith("image/") || image.size > 5 * 1024 * 1024) throw new Error("Image must be an image file under 5 MB.");
    const ext = image.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${crypto.randomUUID()}.${ext}`;
    const { error: uploadError } = await supabase.storage.from("project-images").upload(path, image, { contentType: image.type, upsert: false });
    if (uploadError) throw new Error(uploadError.message);
    const { data: publicUrl } = supabase.storage.from("project-images").getPublicUrl(path);
    payload.image_url = publicUrl.publicUrl;
  }
  const result = id
    ? await supabase.from("projects").update(payload).eq("id", id)
    : await supabase.from("projects").insert(payload);
  if (result.error) throw new Error(result.error.message);
  revalidatePath("/");
  revalidatePath("/admin");
  redirect("/admin?saved=1");
}

export async function deleteProjectAction(formData: FormData) {
  const supabase = await requireAdmin();
  const id = String(formData.get("id") || "");
  if (!id) throw new Error("Missing project ID.");
  const { error } = await supabase.from("projects").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/");
  revalidatePath("/admin");
  redirect("/admin?deleted=1");
}

export async function sendContactMessageAction(formData: FormData) {
  const name = String(formData.get("name") || "").trim().slice(0, 100);
  const email = String(formData.get("email") || "").trim().slice(0, 200);
  const message = String(formData.get("message") || "").trim().slice(0, 4000);
  if (!name || !email || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) redirect("/?contact=invalid#contact");
  const supabase = await createClient();
  const { error } = await supabase.from("contact_messages").insert({ name, email, message });
  if (error) redirect("/?contact=error#contact");
  revalidatePath("/admin");
  redirect("/?contact=sent#contact");
}


export async function saveResumeAction(formData: FormData) {
  const supabase = await requireAdmin();
  const file = formData.get("resume");
  if (!(file instanceof File) || file.size === 0) throw new Error("Choose a PDF resume first.");
  if (file.type !== "application/pdf" || file.size > 10 * 1024 * 1024) throw new Error("Resume must be a PDF file under 10 MB.");
  const path = `resume/${crypto.randomUUID()}.pdf`;
  const { error: uploadError } = await supabase.storage.from("resume-files").upload(path, file, { contentType: "application/pdf", upsert: false });
  if (uploadError) throw new Error(uploadError.message);
  const { data } = supabase.storage.from("resume-files").getPublicUrl(path);
  const { error } = await supabase.from("portfolio_assets").upsert({ id: "resume", file_url: data.publicUrl, file_name: file.name }, { onConflict: "id" });
  if (error) throw new Error(error.message);
  revalidatePath("/");
  revalidatePath("/admin");
  redirect("/admin?resumeSaved=1");
}

export async function setAvailabilityAction(formData: FormData) {
  const supabase = await requireAdmin();
  const value = String(formData.get("availability") || "available");
  if (!["available", "busy"].includes(value)) throw new Error("Invalid availability status.");
  const { error } = await supabase.from("portfolio_settings").upsert({ key: "availability", value }, { onConflict: "key" });
  if (error) throw new Error(error.message);
  revalidatePath("/"); revalidatePath("/admin"); redirect("/admin?availabilitySaved=1#availability-editor");
}

export async function submitGuestbookAction(formData: FormData) {
  const name = String(formData.get("name") || "").trim().slice(0, 60);
  const message = String(formData.get("message") || "").trim().slice(0, 500);
  if (!name || !message) redirect("/?guestbook=invalid#guestbook");
  const supabase = await createClient();
  const { error } = await supabase.from("guestbook_entries").insert({ name, message, status: "pending" });
  if (error) redirect("/?guestbook=error#guestbook");
  redirect("/?guestbook=pending#guestbook");
}

export async function moderateGuestbookAction(formData: FormData) {
  const supabase = await requireAdmin();
  const id = String(formData.get("id") || "");
  const status = String(formData.get("status") || "");
  if (!id || !["approved", "rejected"].includes(status)) throw new Error("Invalid guestbook moderation request.");
  const { error } = await supabase.from("guestbook_entries").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/"); revalidatePath("/admin"); redirect("/admin?guestbookUpdated=1#guestbook-admin");
}

export async function deleteGuestbookAction(formData: FormData) {
  const supabase = await requireAdmin();
  const id = String(formData.get("id") || "");
  if (!id) throw new Error("Missing guestbook entry ID.");
  const { error } = await supabase.from("guestbook_entries").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/"); revalidatePath("/admin"); redirect("/admin?guestbookUpdated=1#guestbook-admin");
}
