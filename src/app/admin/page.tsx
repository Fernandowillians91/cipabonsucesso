import Link from "next/link";
import { redirect } from "next/navigation";
import AdminDashboard from "@/components/admin-dashboard";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!getSupabaseConfig()) {
    return (
      <main className="narrow-page">
        <Link className="back-link" href="/">← Voltar ao site</Link>
        <div className="setup-card">
          <div className="eyebrow">Configuração necessária</div>
          <h1>Área administrativa</h1>
          <p>Conecte o projeto Supabase e aplique a migração SQL para ativar o login e as permissões por base.</p>
          <Link className="button button-primary" href="/">Ver área pública</Link>
        </div>
      </main>
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/admin/login");

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { data: memberships } = await supabase
    .from("branch_memberships")
    .select("branch_id, role, branches(name, slug)")
    .eq("user_id", user.id);

  const branches = (memberships || []).map((membership: any) => {
    const branch = Array.isArray(membership.branches) ? membership.branches[0] : membership.branches;
    return {
      id: membership.branch_id as string,
      name: (branch?.name || "Base") as string,
      slug: (branch?.slug || "") as string,
      role: membership.role as string,
    };
  });

  return <AdminDashboard email={user.email || ""} branches={branches} />;
}