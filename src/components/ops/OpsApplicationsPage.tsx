"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getMarketingConsentStatus, type PilotApplicationRecord } from "@/lib/domain/pilot-application";
import { isApplicationStatus } from "@/lib/domain/application-status";

type LoadState = "loading" | "ready" | "empty" | "error" | "unauthorized";

interface OpsApplicationsPayload {
  applications: PilotApplicationRecord[];
}

interface OpsApplicationsPageProps {
  endpoint?: string;
  fetchImpl?: typeof fetch;
}

const DEFAULT_ERROR_MESSAGE = "We could not load pilot applications. Please try again.";
const UNAUTHORIZED_MESSAGE = "You are not authorized to view pilot applications.";
const OPS_FILTER_QUERY_KEYS = ["from", "to", "status", "q"] as const;
const COUNTRY_NAMES = new Intl.DisplayNames("en", { type: "region" });
const CONSENT_LABELS = {
  opted_in: "Opted in",
  not_opted_in: "Not opted in",
  withdrawn: "Withdrawn",
  not_recorded: "Not recorded"
} as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function normalizeApplication(value: unknown): PilotApplicationRecord | null {
  if (!isRecord(value)) {
    return null;
  }

  const requiredFields: Array<keyof PilotApplicationRecord> = [
    "id",
    "submittedAt",
    "clinicName",
    "contactName",
    "contactRole",
    "email"
  ];

  if (requiredFields.some((field) => typeof value[field] !== "string")) {
    return null;
  }

  if (!isApplicationStatus(value.status)) {
    return null;
  }

  return {
    id: value.id as string,
    submittedAt: value.submittedAt as string,
    status: value.status,
    clinicName: value.clinicName as string,
    contactName: value.contactName as string,
    contactRole: value.contactRole as string,
    email: value.email as string,
    volume: typeof value.volume === "string" ? value.volume : undefined,
    website: typeof value.website === "string" ? value.website : undefined,
    location: typeof value.location === "string" ? value.location : undefined,
    city: typeof value.city === "string" ? value.city : undefined,
    state: typeof value.state === "string" ? value.state : undefined,
    contactPhone: typeof value.contactPhone === "string" ? value.contactPhone : undefined,
    country: typeof value.country === "string" ? value.country : undefined,
    notes: typeof value.notes === "string" ? value.notes : undefined,
    marketingConsent: value.marketingConsent === true,
    marketingConsentRecordedAt: typeof value.marketingConsentRecordedAt === "string" ? value.marketingConsentRecordedAt : undefined,
    marketingUnsubscribedAt: typeof value.marketingUnsubscribedAt === "string" ? value.marketingUnsubscribedAt : undefined
  };
}

function toPayload(value: unknown): OpsApplicationsPayload {
  if (Array.isArray(value)) {
    return {
      applications: value.map(normalizeApplication).filter((row): row is PilotApplicationRecord => row !== null)
    };
  }

  if (!isRecord(value) || !Array.isArray(value.applications)) {
    return { applications: [] };
  }

  return {
    applications: value.applications
      .map(normalizeApplication)
      .filter((row): row is PilotApplicationRecord => row !== null)
  };
}

function buildErrorMessage(responseBody: unknown): string {
  if (isRecord(responseBody) && typeof responseBody.message === "string" && responseBody.message.trim().length > 0) {
    return `${responseBody.message.trim()} Please try again.`;
  }

  return DEFAULT_ERROR_MESSAGE;
}

function formatSubmittedAt(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString();
}

function formatContactDetails(application: PilotApplicationRecord): string {
  const details = [`${application.contactName} (${application.contactRole})`, application.email];

  if (application.contactPhone) {
    details.push(`Phone: ${application.contactPhone}`);
  }

  if (application.country) {
    const country = /^[A-Z]{2}$/.test(application.country) ? COUNTRY_NAMES.of(application.country) : application.country;
    details.push(`Country: ${country ?? application.country}`);
  }
  if (application.city) details.push(`City: ${application.city}`);
  else if (application.location) details.push(`Location: ${application.location}`);
  if (application.state) details.push(`State / region: ${application.state}`);

  if (application.volume) {
    details.push(`Volume: ${application.volume}`);
  }

  return details.join(" • ");
}

function buildRetrievalEndpoint(endpoint: string, search: string): string {
  const inputParams = new URLSearchParams(search);
  const filterParams = new URLSearchParams();

  for (const key of OPS_FILTER_QUERY_KEYS) {
    const values = inputParams.getAll(key).map((value) => value.trim()).filter((value) => value.length > 0);

    for (const value of values) {
      filterParams.append(key, value);
    }
  }

  const query = filterParams.toString();
  if (query.length === 0) {
    return endpoint;
  }

  const separator = endpoint.includes("?") ? "&" : "?";
  return `${endpoint}${separator}${query}`;
}

export function OpsApplicationsPage({
  endpoint = "/api/ops/applications",
  fetchImpl = fetch
}: Readonly<OpsApplicationsPageProps>) {
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [applications, setApplications] = useState<PilotApplicationRecord[]>([]);
  const [errorMessage, setErrorMessage] = useState(DEFAULT_ERROR_MESSAGE);

  const loadApplications = useCallback(async () => {
    setLoadState("loading");
    setErrorMessage(DEFAULT_ERROR_MESSAGE);

    try {
      const search = typeof window === "undefined" ? "" : window.location.search;
      const response = await fetchImpl(buildRetrievalEndpoint(endpoint, search), { method: "GET" });

      if (response.status === 401 || response.status === 403) {
        setApplications([]);
        setLoadState("unauthorized");
        return;
      }

      let body: unknown = null;
      try {
        body = await response.json();
      } catch {
        body = null;
      }

      if (!response.ok) {
        setApplications([]);
        setErrorMessage(buildErrorMessage(body));
        setLoadState("error");
        return;
      }

      const payload = toPayload(body);
      setApplications(payload.applications);
      setLoadState(payload.applications.length === 0 ? "empty" : "ready");
    } catch {
      setApplications([]);
      setErrorMessage(DEFAULT_ERROR_MESSAGE);
      setLoadState("error");
    }
  }, [endpoint, fetchImpl]);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  const rows = useMemo(
    () =>
      applications.map((application) => (
        <tr key={application.id} className="border-b border-[#d9e1d6] align-top">
          <td className="px-4 py-3 text-sm text-[#16232b]">{formatSubmittedAt(application.submittedAt)}</td>
          <td className="px-4 py-3 text-sm font-medium text-[#16232b]">{application.clinicName}</td>
          <td className="px-4 py-3 text-sm text-[#364349]">{formatContactDetails(application)}</td>
          <td className="px-4 py-3 text-sm text-[#16232b]">{application.status}</td>
          <td className="px-4 py-3 text-sm text-[#16232b]">{CONSENT_LABELS[getMarketingConsentStatus(application)]}</td>
        </tr>
      )),
    [applications]
  );

  if (loadState === "loading") {
    return (
      <p role="status" className="text-sm text-[#364349]">
        Loading pilot applications...
      </p>
    );
  }

  if (loadState === "unauthorized") {
    return (
      <p role="alert" className="rounded-xl border border-[#f0d5c9] bg-[#fff2ec] px-4 py-3 text-sm text-[#8b2f12]">
        {UNAUTHORIZED_MESSAGE}
      </p>
    );
  }

  if (loadState === "error") {
    return (
      <div className="space-y-3">
        <p role="alert" className="rounded-xl border border-[#f0d5c9] bg-[#fff2ec] px-4 py-3 text-sm text-[#8b2f12]">
          {errorMessage}
        </p>
        <button
          type="button"
          onClick={() => {
            void loadApplications();
          }}
          className="inline-flex min-h-[44px] items-center rounded-full border border-[#16232b] px-4 py-2 text-sm font-semibold text-[#16232b]"
        >
          Retry
        </button>
      </div>
    );
  }

  if (loadState === "empty") {
    return (
      <p role="status" className="rounded-xl border border-dashed border-[#b8c2b3] bg-[#f5f8f3] px-4 py-6 text-sm text-[#364349]">
        No pilot applications found yet.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-[#d9e1d6] bg-white">
      <table className="min-w-full border-collapse">
        <caption className="sr-only">Pilot applications list for operations users</caption>
        <thead className="bg-[#f5f8f3] text-left">
          <tr>
            <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#364349]">
              Submitted At
            </th>
            <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#364349]">
              Practice
            </th>
            <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#364349]">
              Contact Details
            </th>
            <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#364349]">
              Status
            </th>
            <th scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[#364349]">
              Marketing updates
            </th>
          </tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  );
}

export default OpsApplicationsPage;
