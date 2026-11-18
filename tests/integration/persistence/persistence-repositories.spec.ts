import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import {
  createPilotApplication,
  getPilotApplicationById,
  listPilotApplications
} from "@/lib/persistence/pilot-application-repository";
import { listExportEvents, recordExportEvent } from "@/lib/persistence/export-event-repository";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL must be set for persistence integration tests.");
}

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
        location: "Cairo",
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
      location: "Cairo",
      status: "submitted"
    });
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
