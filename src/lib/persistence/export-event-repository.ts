import type { ExportFormat, Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "@/lib/persistence/prisma-client";

export interface CreateExportEventInput {
  format: ExportFormat;
  filterContext: unknown;
  recordCount: number;
  actorId: string;
}

export interface ExportEventAuditRecord {
  id: string;
  generatedAt: string;
  format: ExportFormat;
  filterContext: Prisma.JsonValue;
  recordCount: number;
  actorId: string;
}

export interface ExportEventAuditFilter {
  actorId?: string;
  format?: ExportFormat;
}

export type ExportEventRepository = Pick<PrismaClient, "exportEvent">;

const toExportEventAuditRecord = (
  row: Prisma.ExportEventGetPayload<Record<string, never>>
): ExportEventAuditRecord => ({
  id: row.id,
  generatedAt: row.generatedAt.toISOString(),
  format: row.format,
  filterContext: row.filterContext,
  recordCount: row.recordCount,
  actorId: row.actorId
});

export async function recordExportEvent(
  input: CreateExportEventInput,
  repository: ExportEventRepository = prisma
): Promise<ExportEventAuditRecord> {
  const row = await repository.exportEvent.create({
    data: {
      format: input.format,
      filterContext: input.filterContext as Prisma.InputJsonValue,
      recordCount: input.recordCount,
      actorId: input.actorId
    }
  });

  return toExportEventAuditRecord(row);
}

export async function listExportEvents(
  filter: ExportEventAuditFilter = {},
  repository: ExportEventRepository = prisma
): Promise<ExportEventAuditRecord[]> {
  const rows = await repository.exportEvent.findMany({
    where: {
      actorId: filter.actorId,
      format: filter.format
    },
    orderBy: [{ generatedAt: "desc" }, { id: "desc" }]
  });

  return rows.map(toExportEventAuditRecord);
}
