import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OpsApplicationsPage } from "@/components/ops";

const createApplicationsResponse = (applications: Array<Record<string, unknown>>) =>
  new Response(JSON.stringify({ applications }), {
    status: 200,
    headers: { "Content-Type": "application/json" }
  });

const sampleApplication = {
  id: "app-1",
  submittedAt: "2026-11-11T08:00:00.000Z",
  status: "submitted",
  clinicName: "Smile Dental Group",
  contactName: "Mina Fares",
  contactRole: "Practice Manager",
  email: "mina@smiledental.example",
  location: "Cairo",
  volume: "16-30"
};

describe("ops applications page states", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("renders the authorized list/table state with required fields", async () => {
    const fetchMock = vi.fn().mockResolvedValue(createApplicationsResponse([sampleApplication]));
    vi.stubGlobal("fetch", fetchMock);

    render(<OpsApplicationsPage />);

    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(screen.getByText("2026-11-11T08:00:00.000Z")).toBeInTheDocument();
    expect(screen.getByText("Smile Dental Group")).toBeInTheDocument();
    expect(
      screen.getByText(/Mina Fares \(Practice Manager\) • mina@smiledental\.example • Location: Cairo • Volume: 16-30/i)
    ).toBeInTheDocument();
    expect(screen.getByText("submitted")).toBeInTheDocument();
  });

  it("renders separate country, city, region, phone and consent status", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(createApplicationsResponse([{
      ...sampleApplication, location: "Toronto, Ontario", city: "Toronto", state: "Ontario", country: "CA",
      contactPhone: "+14165550123", marketingConsent: true, marketingConsentRecordedAt: "2026-11-11T08:00:00.000Z",
      marketingUnsubscribedAt: "2026-11-12T08:00:00.000Z"
    }])));
    render(<OpsApplicationsPage />);

    expect(await screen.findByText(/phone: \+14165550123.*country: canada.*city: toronto.*state \/ region: ontario.*volume: 16-30/i)).toBeInTheDocument();
    expect(screen.getByText("Withdrawn")).toBeInTheDocument();
  });

  it("renders the explicit empty state", async () => {
    const fetchMock = vi.fn().mockResolvedValue(createApplicationsResponse([]));
    vi.stubGlobal("fetch", fetchMock);

    render(<OpsApplicationsPage />);

    expect(await screen.findByText(/no pilot applications found yet/i)).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  it("renders error feedback and supports retry", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: "Temporary retrieval failure." }), {
          status: 503,
          headers: { "Content-Type": "application/json" }
        })
      )
      .mockResolvedValueOnce(createApplicationsResponse([sampleApplication]));
    vi.stubGlobal("fetch", fetchMock);

    render(<OpsApplicationsPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent(/temporary retrieval failure/i);
    fireEvent.click(screen.getByRole("button", { name: /retry/i }));

    await waitFor(() => {
      expect(screen.getByRole("table")).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("shows unauthorized protection state and does not expose records", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          applications: [
            {
              ...sampleApplication,
              clinicName: "Leaked Clinic Name"
            }
          ]
        }),
        {
          status: 403,
          headers: { "Content-Type": "application/json" }
        }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<OpsApplicationsPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent(/not authorized/i);
    expect(screen.queryByText("Leaked Clinic Name")).not.toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
