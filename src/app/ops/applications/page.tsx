import { OpsApplicationsPage } from "@/components/ops";
import { ExportControls } from "@/components/ops/ExportControls";

export default function OpsApplicationsRoutePage() {
  return (
    <main className="min-h-screen bg-[#fafbf9] px-6 py-10 text-[#16232b] sm:px-10">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header className="space-y-2">
          <h1 className="text-3xl font-semibold leading-tight sm:text-4xl">Pilot applications</h1>
          <p className="text-sm text-[#4b5b62]">
            Authorized OUEIN operations users can review submitted clinic applications here.
          </p>
        </header>

        <ExportControls />
        <OpsApplicationsPage />
      </div>
    </main>
  );
}
