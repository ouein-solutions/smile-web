import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { Client } from "pg";
import {
  createPilotApplication,
  getPilotApplicationById,
  listPilotApplications
} from "@/lib/persistence/pilot-application-repository";
import { listExportEvents, recordExportEvent } from "@/lib/persistence/export-event-repository";
import { assertIsolatedTestDatabaseUrl } from "../../../scripts/test-db/lifecycle";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL must be set for persistence integration tests.");
}
assertIsolatedTestDatabaseUrl(connectionString);

const client = new PrismaClient({
  adapter: new PrismaPg({ connectionString })
});

describe("persistence repositories", () => {
  beforeAll(async () => {
    await client.$connect();
  });

  beforeEach(async () => {
    await client.exportEvent.deleteMany();
    await client.pilotApplication.deleteMany();
  });

  afterAll(async () => {
    await client.$disconnect();
  });

  it("creates and retrieves pilot applications", async () => {
    const created = await createPilotApplication(
      {
        practice: "Bright Smile Clinic",
        name: "Dr. Sara Ahmed",
        role: "owner",
        email: "owner@brightsmile.example",
        volume: "6-15",
        country: "US",
        city: "Austin",
        marketingConsent: false,
        state: "TX",
        phone: "+12025550123",
        notes: "Interested in pilot launch timing."
      },
      client
    );

    const found = await getPilotApplicationById(created.id, client);

    expect(found).not.toBeNull();
    expect(found).toMatchObject({
      id: created.id,
      clinicName: "Bright Smile Clinic",
      contactName: "Dr. Sara Ahmed",
      contactRole: "owner",
      email: "owner@brightsmile.example",
      volume: "6-15",
      location: "Austin, TX",
      city: "Austin",
      state: "TX",
      contactPhone: "+12025550123",
      status: "submitted"
    });
  });

  it("preserves a row inserted before the contact-field migration", async () => {
    const database = new Client({ connectionString });
    await database.connect();
    try {
      await database.query("BEGIN");
      await database.query("CREATE SCHEMA feature_004_migration_test");
      await database.query("SET LOCAL search_path TO feature_004_migration_test");
      await database.query(await readFile("prisma/migrations/20261110120308_init_pilot_intake/migration.sql", "utf8"));
      await database.query(
        'INSERT INTO "PilotApplication" ("id", "clinicName", "contactName", "contactRole", "email", "phone", "city", "updatedAt") ' +
        'VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)',
        ["legacy-004", "Synthetic Clinic", "Synthetic Contact", "owner", "legacy@clinic.example", "16-30", "Old location text,  preserved"]
      );
      await database.query(await readFile("prisma/migrations/20261217223000_add_pilot_contact_fields/migration.sql", "utf8"));
      await database.query(await readFile("prisma/migrations/20261229144925_add_pilot_marketing_consent/migration.sql", "utf8"));
      const { rows } = await database.query('SELECT "city", "phone", "practiceCity", "state", "contactPhone", "marketingConsent", "marketingConsentRecordedAt", "marketingUnsubscribedAt" FROM "PilotApplication" WHERE "id" = $1', ["legacy-004"]);
      expect(rows).toEqual([{
        city: "Old location text,  preserved", phone: "16-30", practiceCity: null, state: null, contactPhone: null,
        marketingConsent: false, marketingConsentRecordedAt: null, marketingUnsubscribedAt: null
      }]);
    } finally {
      await database.end();
    }
  });

  it("filters pilot applications by status, date range, and query", async () => {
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

    const filtered = await listPilotApplications(
      {
        from: "2026-01-01",
        to: "2026-01-31",
        statuses: ["submitted"],
        q: "alpha"
      },
      client
    );

    expect(filtered).toHaveLength(1);
    expect(filtered[0]).toMatchObject({
      clinicName: "Alpha Dental",
      status: "submitted"
    });
  });

  it("records export events and retrieves audit history", async () => {
    const firstEvent = await recordExportEvent(
      {
        format: "csv",
        filterContext: {
          from: "2026-01-01",
          to: "2026-01-31",
          statuses: ["submitted"]
        },
        recordCount: 3,
        actorId: "ops-reader-1"
      },
      client
    );

    await recordExportEvent(
      {
        format: "xlsx",
        filterContext: {
          statuses: ["accepted"]
        },
        recordCount: 1,
        actorId: "ops-admin-1"
      },
      client
    );

    const actorEvents = await listExportEvents({ actorId: "ops-reader-1" }, client);
    const csvEvents = await listExportEvents({ format: "csv" }, client);

    expect(actorEvents).toHaveLength(1);
    expect(actorEvents[0]).toMatchObject({
      id: firstEvent.id,
      format: "csv",
      actorId: "ops-reader-1",
      recordCount: 3
    });

    expect(csvEvents).toHaveLength(1);
    expect(csvEvents[0].filterContext).toEqual({
      from: "2026-01-01",
      to: "2026-01-31",
      statuses: ["submitted"]
    });
  });
});
