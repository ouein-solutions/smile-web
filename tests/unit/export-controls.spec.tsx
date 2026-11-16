import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ExportControls } from "@/components/ops/ExportControls";

function createSuccessfulExportResponse(filename: string): Response {
  return new Response("id,clinicName\r\n1,Alpha Dental\r\n", {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`
    }
  });
}

function createFailedExportResponse(message: string): Response {
  return new Response(JSON.stringify({ message }), {
    status: 503,
    headers: {
      "Content-Type": "application/json"
    }
  });
}

function createDeferred<T>() {
  let resolvePromise: ((value: T) => void) | null = null;
  let rejectPromise: ((reason?: unknown) => void) | null = null;

  const promise = new Promise<T>((resolve, reject) => {
    resolvePromise = resolve;
    rejectPromise = reject;
  });

  return {
    promise,
    resolve: (value: T) => {
      resolvePromise?.(value);
    },
    reject: (reason?: unknown) => {
      rejectPromise?.(reason);
    }
  };
}

describe("export controls", () => {
  afterEach(() => {
    window.history.replaceState({}, "", "/ops/applications");
    vi.restoreAllMocks();
  });

  it("submits CSV and XLSX exports using current filters", async () => {
    window.history.replaceState(
      {},
      "",
      "/ops/applications?from=2026-01-01&to=2026-01-31&status=submitted&status=accepted&q=alpha"
    );

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(createSuccessfulExportResponse("report.csv"))
      .mockResolvedValueOnce(createSuccessfulExportResponse("report.xlsx"));

    render(<ExportControls fetchImpl={fetchMock} />);

    fireEvent.click(screen.getByRole("button", { name: /export csv/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "/api/ops/applications/export?format=csv&from=2026-01-01&to=2026-01-31&status=submitted&status=accepted&q=alpha",
      { method: "POST" }
    );
    expect(await screen.findByRole("status")).toHaveTextContent(/csv export is ready/i);

    fireEvent.click(screen.getByRole("button", { name: /export xlsx/i }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/ops/applications/export?format=xlsx&from=2026-01-01&to=2026-01-31&status=submitted&status=accepted&q=alpha",
      { method: "POST" }
    );
    expect(await screen.findByRole("status")).toHaveTextContent(/xlsx export is ready/i);
  });

  it("shows in-progress status and disables controls while exporting", async () => {
    const deferred = createDeferred<Response>();
    const fetchMock = vi.fn().mockReturnValue(deferred.promise);

    render(<ExportControls fetchImpl={fetchMock} />);

    fireEvent.click(screen.getByRole("button", { name: /export csv/i }));

    expect(screen.getByRole("status")).toHaveTextContent(/generating export/i);
    expect(screen.getByRole("button", { name: /export csv/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /export xlsx/i })).toBeDisabled();

    deferred.resolve(createSuccessfulExportResponse("report.csv"));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /export csv/i })).toBeEnabled();
      expect(screen.getByRole("button", { name: /export xlsx/i })).toBeEnabled();
    });
  });

  it("shows failure feedback and retries the same format", async () => {
    window.history.replaceState({}, "", "/ops/applications?status=submitted");

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(createFailedExportResponse("Temporary export failure."))
      .mockResolvedValueOnce(createSuccessfulExportResponse("report.xlsx"));

    render(<ExportControls fetchImpl={fetchMock} />);

    fireEvent.click(screen.getByRole("button", { name: /export xlsx/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/temporary export failure/i);
    expect(screen.getByRole("button", { name: /retry export/i })).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: /retry export/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "/api/ops/applications/export?format=xlsx&status=submitted",
      { method: "POST" }
    );
    expect(await screen.findByRole("status")).toHaveTextContent(/xlsx export is ready/i);
  });
});
