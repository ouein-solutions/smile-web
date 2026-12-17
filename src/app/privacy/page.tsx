import type { Metadata } from "next";
import { LAUNCH_CONTACT_EMAIL, LAUNCH_CONTACT_EMAIL_MAILTO } from "@/lib/content/launch-content";

export const metadata: Metadata = {
  title: "Privacy policy | OUEIN",
  description:
    "Privacy policy for OUEIN pilot applications, including data boundaries and patient-data exclusion.",
};

const LAST_UPDATED = "November 13, 2026";

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#fafbf9] text-[#16232b]">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-6 py-16 sm:py-20">
        <header className="space-y-3">
          <p className="text-sm font-medium text-[#3f6455]">OUEIN policy</p>
          <h1 className="text-4xl font-semibold leading-tight sm:text-5xl">Privacy policy</h1>
          <p className="text-sm text-[#4b5b62]">Last updated: {LAST_UPDATED}</p>
        </header>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">What this page covers</h2>
          <p>
            This policy applies to the OUEIN marketing site and founding-pilot application form.
            It explains what business contact data we collect, how we use it, and how we protect it.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">What we collect</h2>
          <p>
            We collect practice and contact information submitted through the pilot application flow
            (for example contact name, practice name, role, work email, practice city and state,
            consult volume, optional business phone number, and optional notes).
          </p>
          <p>
            We do <strong>not</strong> request patient photos or patient clinical data on this site.
            Please do not submit patient information in any field.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">How we use information</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>Review pilot fit and follow up with practices using the business contact details they provide.</li>
            <li>Operate internal pilot-intake reporting for authorized OUEIN operations users.</li>
            <li>Maintain security and anti-spam protections for the application flow.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">Access and protection</h2>
          <p>
            Pilot-application records are stored in protected systems and are accessible only to
            authorized OUEIN operations users. We apply technical and process controls to reduce
            unauthorized access risk.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-2xl font-semibold">Contact</h2>
          <p>
            Questions about this policy can be sent to{" "}
            <a className="font-medium text-[#3f6455] underline underline-offset-2" href={LAUNCH_CONTACT_EMAIL_MAILTO}>
              {LAUNCH_CONTACT_EMAIL}
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
