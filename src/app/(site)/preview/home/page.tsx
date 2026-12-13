import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import ClientPageCss from "@/components/site/ClientPageCss";
import HomePageView from "@/components/site/HomePageView";
import PreviewBanner from "@/components/site/PreviewBanner";
import { getSession } from "@/lib/auth";
import { getPageBySlug } from "@/lib/pages";
import { loadDraft } from "@/lib/preview-drafts";
import { readHomeContent } from "@/lib/home-content";
import { getSiteSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Home preview", robots: { index: false, follow: false } };

export default async function HomePreviewPage({ searchParams }: { searchParams: Promise<{ draft?: string }> }) {
  if (!await getSession()) redirect("/admin/login?next=/preview/home");
  const draft = (await searchParams).draft ? ((await loadDraft("page:home")) as { content?: unknown } | null) : null;
  const page = draft ? null : await getPageBySlug("home", false);
  const source = draft ? draft.content : page?.content;
  const document = readHomeContent(source);
  if (!document) notFound();
  // The page stylesheet and the site-wide type, as the public Home page loads them, so the preview looks like the site.
  const settings = await getSiteSettings();
  return <><PreviewBanner unsaved={Boolean(draft)} editHref="/admin/site/home" /><ClientPageCss page="home" /><HomePageView document={document} siteType={settings.type} /></>;
}
