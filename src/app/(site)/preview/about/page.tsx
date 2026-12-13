import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getPageBySlug } from "@/lib/pages";
import { loadDraft } from "@/lib/preview-drafts";
import { isAboutContent } from "@/lib/about-content";
import { getSiteSettings } from "@/lib/settings";
import ClientPageCss from "@/components/site/ClientPageCss";
import AboutPageView from "@/components/site/AboutPageView";
import PreviewBanner from "@/components/site/PreviewBanner";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };

export default async function AboutDraftPreview({ searchParams }: { searchParams: Promise<{ draft?: string }> }) {
  if (!await getSession()) redirect("/admin/login");
  const draft = (await searchParams).draft ? ((await loadDraft("page:about")) as { content?: unknown } | null) : null;
  const source = draft ? draft.content : (await getPageBySlug("about-us", false))?.content;
  if (!isAboutContent(source)) notFound();
  // The page stylesheet and the site-wide type, as the public About page loads them, so the preview looks like the site.
  const settings = await getSiteSettings();
  return <><PreviewBanner unsaved={Boolean(draft)} editHref="/admin/site/about" /><ClientPageCss page="about-us" /><AboutPageView content={source} siteType={settings.type} /></>;
}
