import type { Metadata } from "next";
import { UnsubscribeForm } from "@/components/form/UnsubscribeForm";
import { localePath } from "@/lib/content/locale";
import { marketingCopy } from "@/lib/content/marketing";
import { requestLocale } from "@/lib/content/marketing/request-locale";

export async function generateMetadata(): Promise<Metadata> {
  const { unsubscribe } = marketingCopy(await requestLocale());
  return { title: unsubscribe.title, robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export default async function UnsubscribePage() {
  const locale = await requestLocale();
  const { unsubscribe } = marketingCopy(locale);
  return <main className="ou-sheet">
    <a className="ou-text-link" href={localePath(locale)}>{unsubscribe.home}</a>
    <h1>{unsubscribe.title}</h1>
    <p>{unsubscribe.body}</p>
    <UnsubscribeForm copy={unsubscribe} />
  </main>;
}