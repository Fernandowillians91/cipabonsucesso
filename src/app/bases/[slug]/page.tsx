import { notFound } from "next/navigation";
import PublicDashboard from "@/components/public-dashboard";
import { getPublicDashboardData } from "@/lib/data/public-dashboard";

export const dynamic = "force-dynamic";

export default async function BranchHomePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getPublicDashboardData(slug);
  if (data.connectionMode !== "live" || data.branchSlug !== slug) notFound();
  return <PublicDashboard data={data} activeSection="destaques" />;
}
