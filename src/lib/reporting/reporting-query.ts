import type { Prisma, PrismaClient } from "@prisma/client";
import type { NormalizedOpsFilter, PilotApplicationRecord } from "@/lib/domain/pilot-application";
import { prisma } from "@/lib/persistence/prisma-client";

const DAY_START_SUFFIX = "T00:00:00.000Z";
const DAY_END_SUFFIX = "T23:59:59.999Z";

export type ReportingRepository = Pick<PrismaClient, "pilotApplication">;

const toPilotApplicationRecord = (
  row: Prisma.PilotApplicationGetPayload<Record<string, never>>
): PilotApplicationRecord => ({
  id: row.id,
  submittedAt: row.submittedAt.toISOString(),
  status: row.status,
  clinicName: row.clinicName,
  contactName: row.contactName,
  contactRole: row.contactRole,
  email: row.email,
  volume: row.phone.length > 0 ? row.phone : undefined,
  website: row.website ?? undefined,
  location: row.city ?? undefined,
  country: row.country ?? undefined,
  notes: row.notes ?? undefined
});

export function buildReportingWhereInput(filter: NormalizedOpsFilter): Prisma.PilotApplicationWhereInput {
  const where: Prisma.PilotApplicationWhereInput = {};

  if (filter.statuses && filter.statuses.length > 0) {
    where.status = { in: filter.statuses };
  }

  if (filter.from || filter.to) {
    where.submittedAt = {};
    if (filter.from) {
      where.submittedAt.gte = new Date(`${filter.from}${DAY_START_SUFFIX}`);
    }
    if (filter.to) {
      where.submittedAt.lte = new Date(`${filter.to}${DAY_END_SUFFIX}`);
    }
  }

  if (filter.q) {
    const q = filter.q;
    where.OR = [
      { clinicName: { contains: q, mode: "insensitive" } },
      { contactName: { contains: q, mode: "insensitive" } },
      { contactRole: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      // Canonical "volume" is persisted in the legacy phone column.
      { phone: { contains: q, mode: "insensitive" } },
      // Canonical "location" is persisted in the legacy city column.
      { city: { contains: q, mode: "insensitive" } },
      { country: { contains: q, mode: "insensitive" } }
    ];
  }

  return where;
}

export function buildReportingFindManyArgs(filter: NormalizedOpsFilter): Prisma.PilotApplicationFindManyArgs {
  return {
    where: buildReportingWhereInput(filter),
    orderBy: [{ submittedAt: "desc" }, { id: "desc" }]
  };
}

async function selectReportingRows(
  filter: NormalizedOpsFilter,
  repository: ReportingRepository
): Promise<PilotApplicationRecord[]> {
  const rows = await repository.pilotApplication.findMany(buildReportingFindManyArgs(filter));
  return rows.map(toPilotApplicationRecord);
}

export async function listReportingRowsForRetrieval(
  filter: NormalizedOpsFilter,
  repository: ReportingRepository = prisma
): Promise<PilotApplicationRecord[]> {
  return selectReportingRows(filter, repository);
}

export async function listReportingRowsForExport(
  filter: NormalizedOpsFilter,
  repository: ReportingRepository = prisma
): Promise<PilotApplicationRecord[]> {
  return selectReportingRows(filter, repository);
}
