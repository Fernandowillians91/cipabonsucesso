export const dashboardSections = ["visao-geral", "reunioes", "planos-de-acao", "membros", "creditos"] as const;

export type DashboardSection = (typeof dashboardSections)[number];

export function isDashboardSection(value: string): value is DashboardSection {
  return dashboardSections.some((section) => section === value);
}

