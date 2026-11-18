import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import {
  buildReportGenerationMetadata,
  buildReportGenerationTimestamp,
  listReportingRowsForExport,
  listReportingRowsForRetrieval
} from "@/lib/reporting";
import type { NormalizedOpsFilter } from "@/lib/domain/pilot-application";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL must be set for reporting parity integration tests.");
}

const client = new PrismaClient({
  adapter: new PrismaPg({ connectionString })
});

const seedApplications = async (): Promise<void> => {
  await client.pilotApplication.createMany({
    data: [
      {
        clinicName: "Alpha Dental",
        contactName: "Mina Fares",
        contactRole: "Manager",
        email: "mina@alpha.example",
        phone: "1-5",
        city: "Cairo",
        country: "Egypt",
        status: "submitted",
        submittedAt: new Date("2026-01-10T08:00:00.000Z")
      },
      {
        clinicName: "Beta Dental",
        contactName: "Laila Omar",
        contactRole: "Owner",
        email: "owner@beta.example",
        phone: "6-15",
        city: "Alexandria",
        country: "Egypt",
        status: "accepted",
        submittedAt: new Date("2026-01-12T08:00:00.000Z")
      },
      {
        clinicName: "Gamma Clinic",
        contactName: "Youssef Adel",
        contactRole: "Director",
        email: "director@gamma.example",
        phone: "30+",
        city: "Dubai",
        country: "UAE",
        status: "submitted",
        submittedAt: new Date("2026-02-01T08:00:00.000Z")
      }
    ]
  });
};

const expectIdenticalRowSet = async (filter: NormalizedOpsFilter): Promise<void> => {
  const retrievalRows = await listReportingRowsForRetrieval(filter, client);
  const exportRows = await listReportingRowsForExport(filter, client);

  expect(exportRows).toEqual(retrievalRows);
};

describe("reporting retrieval/export parity", () => {
  beforeAll(async () => {
    await client.$connect();
  });

  beforeEach(async () => {
    await client.exportEvent.deleteMany();
    await client.pilotApplication.deleteMany();
    await seedApplications();
  });

  afterAll(async () => {
    await client.$disconnect();
  });

  it("returns identical full row sets for retrieval and export", async () => {
    await expectIdenticalRowSet({});
  });

  it("returns identical filtered row sets for retrieval and export", async () => {
    const filter: NormalizedOpsFilter = {
      from: "2026-01-01",
      to: "2026-01-31",
      statuses: ["submitted"],
      q: "alpha"
    };

    await expectIdenticalRowSet(filter);
  });

  it("returns identical zero-result row sets for retrieval and export", async () => {
    const filter: NormalizedOpsFilter = {
      statuses: ["rejected"],
      q: "non-existent-clinic"
    };

    await expectIdenticalRowSet(filter);
  });

  it("builds generation metadata with explicit no-filter context", () => {
    const metadata = buildReportGenerationMetadata({}, new Date("2026-11-11T10:30:00.000Z"));

    expect(metadata.generatedAt).toBe("2026-11-11T10:30:00.000Z");
    expect(metadata.filterContext).toEqual({
      from: null,
      to: null,
      statuses: null,
      q: null,
      noFiltersApplied: true
    });
  });

  it("builds generation metadata with filter context", () => {
    const metadata = buildReportGenerationMetadata(
      {
        from: "2026-01-01",
        to: "2026-01-31",
        statuses: ["accepted"],
        q: "beta"
      },
      new Date("2026-11-11T10:30:00.000Z")
    );

    expect(metadata.filterContext).toEqual({
      from: "2026-01-01",
      to: "2026-01-31",
      statuses: ["accepted"],
      q: "beta",
      noFiltersApplied: false
    });
  });

  it("builds generation timestamp as ISO-8601", () => {
    expect(buildReportGenerationTimestamp(new Date("2026-11-11T10:30:00.000Z"))).toBe(
      "2026-11-11T10:30:00.000Z"
    );
  });
});
