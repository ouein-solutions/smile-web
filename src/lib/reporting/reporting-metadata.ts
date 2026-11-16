import type { NormalizedOpsFilter } from "@/lib/domain/pilot-application";

export interface ReportFilterContext {
  from: string | null;
  to: string | null;
  statuses: string[] | null;
  q: string | null;
  noFiltersApplied: boolean;
}

export interface ReportGenerationMetadata {
  generatedAt: string;
  filterContext: ReportFilterContext;
}

function normalizeStatuses(statuses: NormalizedOpsFilter["statuses"]): string[] | null {
  if (!statuses || statuses.length === 0) {
    return null;
  }

  return [...statuses];
}

function normalizeQuery(query: NormalizedOpsFilter["q"]): string | null {
  if (!query) {
    return null;
  }

  const trimmed = query.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function buildReportFilterContext(filter: NormalizedOpsFilter): ReportFilterContext {
  const statuses = normalizeStatuses(filter.statuses);
  const q = normalizeQuery(filter.q);

  return {
    from: filter.from ?? null,
    to: filter.to ?? null,
    statuses,
    q,
    noFiltersApplied: !filter.from && !filter.to && !statuses && !q
  };
}

export function buildReportGenerationTimestamp(generatedAt: Date = new Date()): string {
  return generatedAt.toISOString();
}

export function buildReportGenerationMetadata(
  filter: NormalizedOpsFilter,
  generatedAt: Date = new Date()
): ReportGenerationMetadata {
  return {
    generatedAt: buildReportGenerationTimestamp(generatedAt),
    filterContext: buildReportFilterContext(filter)
  };
}
