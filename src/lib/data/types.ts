export type Highlight = {
  id: string;
  kind: "banner" | "photo";
  title: string;
  description: string;
  imageUrl: string | null;
  illustrative?: boolean;
  sourceName?: string;
  sourceUrl?: string;
};

export type PublicMeeting = {
  id: string;
  date: string;
  topic: string;
  participants: number;
  minutes: string;
};

export type PublicActionPlan = {
  id: string;
  description: string;
  owner: string;
  periodLabel: string;
  dueDate: string | null;
  status: string;
};

export type PublicMember = {
  id: string;
  name: string;
  membershipType: string;
  representation: string;
  jobTitle: string;
  area: string;
  biography: string;
  photoUrl: string | null;
};

export type PublicDashboardData = {
  branchName: string;
  branchSlug: string;
  highlights: Highlight[];
  meetings: PublicMeeting[];
  actionPlans: PublicActionPlan[];
  members: PublicMember[];
  daysWithoutAccident: number | null;
  recordDays: number | null;
  connectionMode: "demo" | "live";
};
