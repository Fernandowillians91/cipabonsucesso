export const dashboardSections = ["visao-geral", "reunioes", "planos-de-acao", "membros"] as const;

export type DashboardSection = (typeof dashboardSections)[number];

export function isDashboardSection(value: string): value is DashboardSection {
  return dashboardSections.some((section) => section === value);
}
