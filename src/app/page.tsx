import PublicDashboard from "@/components/public-dashboard";
import { getPublicDashboardData } from "@/lib/data/public-dashboard";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const data = await getPublicDashboardData();
  return <PublicDashboard data={data} activeSection="destaques" />;
}
