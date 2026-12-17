import type { Prisma, PrismaClient } from "@prisma/client";
import type {
  NormalizedOpsFilter,
  PilotApplicationRecord
} from "@/lib/domain/pilot-application";
import { prisma } from "@/lib/persistence/prisma-client";
import type { PilotApplicationContractInput } from "@/lib/validation/pilot-application-contract";

const DAY_START_SUFFIX = "T00:00:00.000Z";
const DAY_END_SUFFIX = "T23:59:59.999Z";

export type PilotApplicationRepository = Pick<PrismaClient, "pilotApplication">;

export const toPilotApplicationRecord = (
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
  city: row.practiceCity ?? undefined,
  state: row.state ?? undefined,
  contactPhone: row.contactPhone ?? undefined,
  country: row.country ?? undefined,
  notes: row.notes ?? undefined
});

const buildWhereInput = (filter: NormalizedOpsFilter): Prisma.PilotApplicationWhereInput => {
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
};

export async function createPilotApplication(
  input: PilotApplicationContractInput,
  repository: PilotApplicationRepository = prisma
): Promise<PilotApplicationRecord> {
  const row = await repository.pilotApplication.create({
    data: {
      clinicName: input.practice,
      contactName: input.name,
      contactRole: input.role,
      email: input.email,
      phone: input.volume ?? "",
      website: input.website,
      city: `${input.city}, ${input.state}`,
      practiceCity: input.city,
      state: input.state,
      contactPhone: input.phone,
      country: null,
      notes: input.notes
    }
  });

  return toPilotApplicationRecord(row);
}

export async function getPilotApplicationById(
  id: string,
  repository: PilotApplicationRepository = prisma
): Promise<PilotApplicationRecord | null> {
  const row = await repository.pilotApplication.findUnique({ where: { id } });
  return row ? toPilotApplicationRecord(row) : null;
}

export async function listPilotApplications(
  filter: NormalizedOpsFilter,
  repository: PilotApplicationRepository = prisma
): Promise<PilotApplicationRecord[]> {
  const rows = await repository.pilotApplication.findMany({
    where: buildWhereInput(filter),
    orderBy: [{ submittedAt: "desc" }, { id: "desc" }]
  });

  return rows.map(toPilotApplicationRecord);
}
