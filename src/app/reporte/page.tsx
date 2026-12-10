import Link from "next/link";
import ReportForm from "@/components/report-form";
import ThemeToggle from "@/components/theme-toggle";
import QrCodeButton from "@/components/qr-code-button";

export default async function ReportPage({ searchParams }: { searchParams: Promise<{ base?: string }> }) {
  const { base } = await searchParams;
  const branchSlug = base || process.env.NEXT_PUBLIC_CIPA_BRANCH_SLUG || "bonsucesso";
  const panelHref = process.env.NEXT_PUBLIC_SUPABASE_URL ? `/bases/${encodeURIComponent(branchSlug)}` : "/";
  return (
    <main className="narrow-page">
      <div className="narrow-toolbar"><Link className="back-link" href={panelHref}>← Voltar ao painel</Link><QrCodeButton href={`/reporte?base=${encodeURIComponent(branchSlug)}`} /><ThemeToggle /></div>
      <div className="page-heading">
        <div className="eyebrow">Canal da CIPA</div>
        <h1>Reporte e sugestões</h1>
        <p>Envie uma condição de insegurança ou uma ideia de melhoria.</p>
      </div>
      <ReportForm branchSlug={branchSlug} />
    </main>
  );
}

