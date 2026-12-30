"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import type { MarketingCopy } from "@/lib/content/marketing/en";

function subscribeToFragment(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

const readToken = () => new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "";
const emptyToken = () => "";

export function UnsubscribeForm({ copy }: { copy: MarketingCopy["unsubscribe"] }) {
  const token = useSyncExternalStore(subscribeToFragment, readToken, emptyToken);
  const [state, setState] = useState<"ready" | "pending" | "done" | "invalid" | "error">("ready");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token || state === "pending") return;
    setState("pending");
    try {
      const response = await fetch("/api/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token })
      });
      if (response.status === 204) {
        window.history.replaceState(null, "", window.location.pathname);
        setState("done");
      } else {
        setState(response.status === 400 ? "invalid" : "error");
      }
    } catch {
      setState("error");
    }
  }

  if (state === "done") return <p className="ou-patient-note" role="status">{copy.done}</p>;
  if (!token || state === "invalid") return <p className="ou-muted" role="status">{copy.invalid}</p>;
  return <form className="ou-form" onSubmit={submit}>
    {state === "error" && <p className="ou-field-error" role="alert">{copy.retry}</p>}
    <button className="ou-button ou-button-primary" type="submit" disabled={state === "pending"}>
      {state === "pending" ? copy.working : copy.action}
    </button>
  </form>;
}