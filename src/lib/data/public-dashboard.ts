import type { PublicDashboardData } from "@/lib/data/types";
import { demoDashboardData } from "@/lib/data/demo";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function todayInSaoPaulo() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const value = (type: string) => parts.find((part) => part.type === type)?.value || "";
  return value("year") + "-" + value("month") + "-" + value("day");
}

function daysSince(date: string | null) {
  if (!date) return null;
  const [year, month, day] = date.split("-").map(Number);
  const start = Date.UTC(year, month - 1, day);
  const [todayYear, todayMonth, todayDay] = todayInSaoPaulo().split("-").map(Number);
  const today = Date.UTC(todayYear, todayMonth - 1, todayDay);
  return Math.max(0, Math.floor((today - start) / 86_400_000));
}

export async function getPublicDashboardData(requestedBranchSlug?: string): Promise<PublicDashboardData> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return demoDashboardData;

  const branchSlug = requestedBranchSlug || process.env.NEXT_PUBLIC_CIPA_BRANCH_SLUG || "bonsucesso";
  const { data: branch, error: branchError } = await supabase
    .from("branches")
    .select("id, name, slug")
    .eq("slug", branchSlug)
    .eq("is_active", true)
    .maybeSingle();

  if (branchError || !branch) return demoDashboardData;

  const [highlightsResult, safetyResult, meetingsResult, plansResult, membersResult] = await Promise.all([
    supabase
      .from("highlights")
      .select("id, kind, title, description, image_path")
      .eq("branch_id", branch.id)
      .eq("is_public", true)
      .order("position", { ascending: true }),
    supabase
      .from("safety_metrics")
      .select("last_accident_date, record_days")
      .eq("branch_id", branch.id)
      .eq("is_public", true)
      .maybeSingle(),
    supabase
      .from("meetings")
      .select("id, meeting_date, topic, participants, minutes")
      .eq("branch_id", branch.id)
      .eq("is_public", true)
      .order("meeting_date", { ascending: false })
      .limit(12),
    supabase
      .from("action_plans")
      .select("id, description, owner_name, period_label, due_date, status")
      .eq("branch_id", branch.id)
      .eq("is_public", true)
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("members")
      .select("id, name, membership_type, representation, job_title, area, biography, photo_path")
      .eq("branch_id", branch.id)
      .eq("is_public", true)
      .order("name", { ascending: true })
      .limit(100),
  ]);

  const highlights = highlightsResult.data?.length ? highlightsResult.data.map((item: any) => {
    const imageUrl = item.image_path
      ? supabase.storage.from("cipa-public-media").getPublicUrl(item.image_path).data.publicUrl
      : null;
    return {
      id: String(item.id),
      kind: item.kind === "photo" ? "photo" as const : "banner" as const,
      title: String(item.title),
      description: String(item.description),
      imageUrl,
    };
  }) : demoDashboardData.highlights;

  const currentDays = daysSince(safetyResult.data?.last_accident_date || null);
  const configuredRecord = safetyResult.data?.record_days;
  const recordDays = configuredRecord === null || configuredRecord === undefined
    ? currentDays
    : Math.max(Number(configuredRecord), currentDays || 0);

  const meetings = (meetingsResult.data || []).map((item) => ({
    id: String(item.id),
    date: String(item.meeting_date),
    topic: String(item.topic),
    participants: Number(item.participants || 0),
    minutes: String(item.minutes || ""),
  }));
  const actionPlans = (plansResult.data || []).map((item) => ({
    id: String(item.id),
    description: String(item.description),
    owner: String(item.owner_name || ""),
    periodLabel: String(item.period_label || ""),
    dueDate: item.due_date ? String(item.due_date) : null,
    status: String(item.status),
  }));
  const members = (membersResult.data || []).map((item) => ({
    id: String(item.id),
    name: String(item.name),
    membershipType: String(item.membership_type),
    representation: String(item.representation || "Representação não informada"),
    jobTitle: String(item.job_title || ""),
    area: String(item.area || ""),
    biography: String(item.biography || ""),
    photoUrl: item.photo_path
      ? supabase.storage.from("cipa-public-media").getPublicUrl(String(item.photo_path)).data.publicUrl
      : null,
  }));

  return {
    branchName: String(branch.name),
    branchSlug: String(branch.slug),
    highlights,
    meetings,
    actionPlans,
    members,
    daysWithoutAccident: currentDays,
    recordDays,
    connectionMode: "live",
  };
}

