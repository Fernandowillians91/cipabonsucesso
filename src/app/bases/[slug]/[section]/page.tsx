import { notFound } from "next/navigation";
import PublicDashboard, { type DashboardSection } from "@/components/public-dashboard";
import { getPublicDashboardData } from "@/lib/data/public-dashboard";
import { isDashboardSection } from "@/lib/data/dashboard-sections";

export const dynamic = "force-dynamic";

export default async function BranchDashboardSectionPage({ params }: { params: Promise<{ slug: string; section: string }> }) {
  const { slug, section } = await params;
  if (!isDashboardSection(section)) notFound();

  const data = await getPublicDashboardData(slug);
  if (data.connectionMode !== "live" || data.branchSlug !== slug) notFound();
  return <PublicDashboard data={data} activeSection={section as DashboardSection} />;
}
