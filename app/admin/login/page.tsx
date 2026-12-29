import { loginAction } from "@/app/admin/actions";
import Link from "next/link";

export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  return <main className="admin-shell"><section className="admin-login"><Link href="/" className="admin-back">← BACK TO PORTFOLIO</Link><p className="admin-eyebrow">RITIK / PRIVATE AREA</p><h1>Admin<br/><em>access.</em></h1><p className="admin-muted">Sign in to manage the selected work on your portfolio.</p>
    {params.error === "setup" ? <p className="admin-error">Supabase setup is incomplete. Configure .env.local first.</p> : params.error && <p className="admin-error">Email or password is incorrect.</p>}
    <form action={loginAction} className="admin-form"><label>Email address<input name="email" type="email" autoComplete="username" required placeholder="Your admin email"/></label><label>Password<input name="password" type="password" autoComplete="current-password" required placeholder="Your password"/></label><button type="submit" className="admin-primary">SIGN IN <span>↗</span></button></form>
    <p className="admin-hint">Access is restricted to the admin email configured for this project.</p></section></main>;
}
