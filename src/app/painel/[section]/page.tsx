import { notFound, redirect } from "next/navigation";
import PublicDashboard, { type DashboardSection } from "@/components/public-dashboard";
import { getPublicDashboardData } from "@/lib/data/public-dashboard";
import { isDashboardSection } from "@/lib/data/dashboard-sections";

export const dynamic = "force-dynamic";

export default async function DemoDashboardSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  if (!isDashboardSection(section)) notFound();

  const data = await getPublicDashboardData();
  if (data.connectionMode === "live") redirect(`/bases/${encodeURIComponent(data.branchSlug)}/${section}`);
  return <PublicDashboard data={data} activeSection={section as DashboardSection} />;
}
