"use client";

import { useCallback, useMemo, useState } from "react";

type ExportFormat = "csv" | "xlsx";

interface ExportControlsProps {
  endpoint?: string;
  fetchImpl?: typeof fetch;
}

type ExportStatus = "idle" | "in-progress" | "failure" | "success";

const DEFAULT_EXPORT_ENDPOINT = "/api/ops/applications/export";
const OPS_FILTER_QUERY_KEYS = ["from", "to", "status", "q"] as const;
const DEFAULT_FAILURE_MESSAGE = "We could not generate the export. Please try again.";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function buildExportEndpoint(endpoint: string, format: ExportFormat, search: string): string {
  const inputParams = new URLSearchParams(search);
  const requestParams = new URLSearchParams();

  requestParams.set("format", format);

  for (const key of OPS_FILTER_QUERY_KEYS) {
    const values = inputParams.getAll(key).map((value) => value.trim()).filter((value) => value.length > 0);

    for (const value of values) {
      requestParams.append(key, value);
    }
  }

  const separator = endpoint.includes("?") ? "&" : "?";
  return `${endpoint}${separator}${requestParams.toString()}`;
}

function parseFilename(contentDisposition: string | null, format: ExportFormat): string {
  if (!contentDisposition) {
    return `pilot-applications-export.${format}`;
  }

  const match = contentDisposition.match(/filename="?(?<filename>[^";]+)"?/i);
  const filename = match?.groups?.filename?.trim();

  if (!filename) {
    return `pilot-applications-export.${format}`;
  }

  return filename;
}

async function startBrowserDownload(response: Response, format: ExportFormat): Promise<void> {
  if (typeof window === "undefined") {
    return;
  }

  const urlApi = window.URL as typeof URL & {
    createObjectURL?: (object: Blob) => string;
    revokeObjectURL?: (url: string) => void;
  };

  if (typeof urlApi.createObjectURL !== "function") {
    return;
  }

  const blob = await response.blob();
  const objectUrl = urlApi.createObjectURL(blob);
  const filename = parseFilename(response.headers.get("content-disposition"), format);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  link.rel = "noopener";
  link.style.display = "none";

  try {
    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    if (typeof urlApi.revokeObjectURL === "function") {
      urlApi.revokeObjectURL(objectUrl);
    }
  }
}

async function buildFailureMessage(response: Response): Promise<string> {
  let body: unknown = null;

  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (isRecord(body) && typeof body.message === "string" && body.message.trim().length > 0) {
    return `${body.message.trim()} Please try again.`;
  }

  return DEFAULT_FAILURE_MESSAGE;
}

export function ExportControls({
  endpoint = DEFAULT_EXPORT_ENDPOINT,
  fetchImpl = fetch
}: Readonly<ExportControlsProps>) {
  const [status, setStatus] = useState<ExportStatus>("idle");
  const [failureMessage, setFailureMessage] = useState(DEFAULT_FAILURE_MESSAGE);
  const [completionMessage, setCompletionMessage] = useState("");
  const [lastRequestedFormat, setLastRequestedFormat] = useState<ExportFormat | null>(null);

  const isInProgress = status === "in-progress";
  const canRetry = status === "failure" && lastRequestedFormat !== null && !isInProgress;

  const runExport = useCallback(async (format: ExportFormat) => {
    setStatus("in-progress");
    setCompletionMessage("");
    setFailureMessage(DEFAULT_FAILURE_MESSAGE);
    setLastRequestedFormat(format);

    const search = typeof window === "undefined" ? "" : window.location.search;

    try {
      const response = await fetchImpl(buildExportEndpoint(endpoint, format, search), { method: "POST" });

      if (!response.ok) {
        setFailureMessage(await buildFailureMessage(response));
        setStatus("failure");
        return;
      }

      await startBrowserDownload(response, format);
      setCompletionMessage(`${format.toUpperCase()} export is ready.`);
      setStatus("success");
    } catch {
      setFailureMessage(DEFAULT_FAILURE_MESSAGE);
      setStatus("failure");
    }
  }, [endpoint, fetchImpl]);

  const headingDescription = useMemo(
    () => "Export full or filtered pilot applications in CSV or XLSX format.",
    []
  );

  return (
    <section className="rounded-2xl border border-[#d9e1d6] bg-white p-4 sm:p-5" aria-labelledby="export-controls-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 id="export-controls-title" className="text-base font-semibold text-[#16232b]">
            Export reports
          </h2>
          <p className="text-sm text-[#4b5b62]">{headingDescription}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              void runExport("csv");
            }}
            disabled={isInProgress}
            className="inline-flex min-h-[44px] items-center rounded-full border border-[#16232b] px-4 py-2 text-sm font-semibold text-[#16232b] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => {
              void runExport("xlsx");
            }}
            disabled={isInProgress}
            className="inline-flex min-h-[44px] items-center rounded-full bg-[#16232b] px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            Export XLSX
          </button>
        </div>
      </div>

      {isInProgress ? (
        <p role="status" className="mt-3 text-sm text-[#364349]">
          Generating export...
        </p>
      ) : null}

      {status === "failure" ? (
        <div className="mt-3 space-y-3">
          <p role="alert" className="rounded-xl border border-[#f0d5c9] bg-[#fff2ec] px-4 py-3 text-sm text-[#8b2f12]">
            {failureMessage}
          </p>
          <button
            type="button"
            disabled={!canRetry}
            onClick={() => {
              if (lastRequestedFormat) {
                void runExport(lastRequestedFormat);
              }
            }}
            className="inline-flex min-h-[44px] items-center rounded-full border border-[#16232b] px-4 py-2 text-sm font-semibold text-[#16232b] disabled:cursor-not-allowed disabled:opacity-60"
          >
            Retry export
          </button>
        </div>
      ) : null}

      {status === "success" ? (
        <p role="status" className="mt-3 text-sm font-medium text-[#1f5a3a]">
          {completionMessage}
        </p>
      ) : null}
    </section>
  );
}

export default ExportControls;
