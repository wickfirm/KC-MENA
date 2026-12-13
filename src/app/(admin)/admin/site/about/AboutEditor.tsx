"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import type { AboutContent } from "@/lib/about-content";
import { aboutSections } from "@/lib/about-content";
import { initialSectionLayout, type SectionLayout } from "@/lib/section-layout";
import MediaPicker from "@/components/admin/MediaPicker";
import { MoveButtons, RemoveButton, RowHeading } from "@/components/admin/RowTools";
import SectionLayoutFields from "@/components/admin/SectionLayoutFields";
import TypeFields, { readTypeScale } from "@/components/admin/TypeFields";
import { initialRow, useRowIds } from "@/components/admin/row-ids";
import { labelStyle, sectionHeading, sectionStyle } from "@/components/admin/editor-styles";

const OVERVIEW = ["intro", "numbers", "lines"];
const checkStyle = { ...labelStyle, display: "flex", alignItems: "center", gap: 6, marginBottom: 14 } as React.CSSProperties;

function Field({ label, name, defaultValue, multiline = false }: { label: string; name: string; defaultValue?: string; multiline?: boolean }) {
  return <div style={{ marginBottom: 14 }}><label htmlFor={name} style={labelStyle}>{label}</label>{multiline ? <textarea id={name} name={name} rows={3} defaultValue={defaultValue ?? ""} /> : <input id={name} name={name} defaultValue={defaultValue ?? ""} />}</div>;
}

export default function AboutEditor({ content, status, seo }: { content: AboutContent; status: "draft" | "published"; seo: { title?: string; description?: string } }) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const sections = aboutSections();
  const [layout, setLayout] = useState<SectionLayout>(() => initialSectionLayout(sections, content.layout, (key) => (key === "hero" ? content.hero.hidden === true : OVERVIEW.includes(key) && content.overview.hidden === true)));
  const lineRows = useRowIds(content.overview.businessLines.length);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError("");
    const f = new FormData(event.currentTarget);
    const v = (name: string) => String(f.get(name) ?? "").trim();
    const on = (name: string) => f.get(name) === "on";
    const next = structuredClone(content);
    const off = (key: string) => layout.hidden?.includes(key) === true;
    next.type = readTypeScale(v, "page");
    next.layout = Object.keys(layout).length ? layout : undefined;
    // Keep the old section flags in step with the Sections panel for anything that still reads them.
    next.hero.hidden = off("hero");
    next.overview.hidden = off("intro") && off("numbers") && off("lines");
    next.hero.heading = v("hero-heading");
    next.hero.image = { src: v("hero-image"), alt: v("hero-alt") };
    next.overview.eyebrow = v("overview-eyebrow"); next.overview.intro = v("intro");
    next.overview.source = { label: v("source-label"), href: v("source-href") };
    next.overview.action = { label: v("overview-action-label"), href: v("overview-action-href"), hidden: on("overview-action-hidden") };
    next.overview.typeStyle = readTypeScale(v, "overview");
    next.hero.typeStyle = readTypeScale(v, "hero");
    next.overview.metrics = next.overview.metrics.map((x, i) => ({ ...x, value: v(`metric-v-${i}`), label: v(`metric-l-${i}`) }));
    next.overview.businessLines = lineRows.ids.map((id) => ({ title: v(`line-t-${id}`), description: v(`line-d-${id}`) }));
    next.chairman.eyebrow = v("chair-eyebrow"); next.chairman.quote = v("chair-quote"); next.chairman.quotes = on("chair-quotes");
    next.chairman.paragraphs = [v("chair-p-0"), v("chair-p-1")];
    next.chairman.name = v("chair-name"); next.chairman.title = v("chair-title");
    next.chairman.image = { src: v("chair-image"), alt: v("chair-alt") };
    next.visionMission = next.visionMission.map((x, i) => ({ ...x, eyebrow: v(`vm-e-${i}`), quote: v(`vm-q-${i}`), attribution: v(`vm-a-${i}`), quotes: on(`vm-quotes-${i}`) }));
    next.principles = next.principles.map((x, i) => ({ ...x, eyebrow: v(`principle-e-${i}`), title: v(`principle-t-${i}`), body: v(`principle-b-${i}`) }));
    try {
      const res = await fetch("/api/site-pages/about", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: v("status"), seo: { title: v("seo-title"), description: v("seo-description") }, content: next }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      router.refresh();
      setNotice(v("status") === "published" ? "Saved and published — the change is live on the public site." : "Saved as a DRAFT — the public page is unchanged. Set Status to Published and save again to go live.");
    } catch (x) { setError(x instanceof Error ? x.message : "Save failed"); }
    finally { setSaving(false); }
  }

  return <form onSubmit={save} className="card" style={{ maxWidth: 960 }}>
    <div style={{ display: "grid", gridTemplateColumns: "160px 1fr", gap: 16 }}><div><label style={labelStyle}>Status</label><select name="status" defaultValue={status}><option value="draft">Draft</option><option value="published">Published</option></select></div><Field name="seo-title" label="SEO title" defaultValue={seo.title} /></div>
    <Field name="seo-description" label="SEO description" defaultValue={seo.description} multiline />
    <section style={sectionStyle}><h2 style={sectionHeading}>Sections</h2><SectionLayoutFields sections={sections} value={layout} onChange={setLayout} /></section>
    <TypeFields prefix="page" value={content.type} legend="This page — overrides the site-wide type" />
    <section style={sectionStyle}>
      <h2 style={sectionHeading}>Hero &amp; overview</h2>
      <Field name="hero-heading" label="Hero heading" defaultValue={content.hero.heading} />
      <MediaPicker name="hero-image" label="Hero image" initialUrl={content.hero.image.src} />
      <Field name="hero-alt" label="Hero image alt text" defaultValue={content.hero.image.alt} />
      <Field name="overview-eyebrow" label="Overview label" defaultValue={content.overview.eyebrow} />
      <Field name="intro" label="Company overview" defaultValue={content.overview.intro} multiline />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}><Field name="source-label" label="Source label" defaultValue={content.overview.source?.label ?? ""} /><Field name="source-href" label="Source URL" defaultValue={content.overview.source?.href ?? ""} /></div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}><Field name="overview-action-label" label="Button label" defaultValue={content.overview.action.label} /><Field name="overview-action-href" label="Button URL" defaultValue={content.overview.action.href} /></div>
      <label style={checkStyle}><input type="checkbox" name="overview-action-hidden" defaultChecked={content.overview.action.hidden === true} /> Hide the button under the business lines</label>
    </section>
    <section style={sectionStyle}>
      <h2 style={sectionHeading}>Numbers</h2>
      {content.overview.metrics.map((x, i) => <div key={i} style={{ display: "grid", gridTemplateColumns: "180px 1fr", gap: 16 }}><Field name={`metric-v-${i}`} label="Metric" defaultValue={x.value} /><Field name={`metric-l-${i}`} label="Label" defaultValue={x.label} /></div>)}
      <p style={{ color: "var(--grey-5)", fontSize: ".8rem" }}>To put the numbers above the text or below the business lines, move <strong>Numbers</strong> in Sections above.</p>
    </section>
    <section style={sectionStyle}>
      <h2 style={sectionHeading}>Business lines</h2>
      {lineRows.ids.map((id, index) => { const line = initialRow(id, content.overview.businessLines); return <div key={id} style={sectionStyle}>
        <RowHeading title={`Business line ${index + 1}`}><MoveButtons label={`business line ${index + 1}`} onMove={(delta) => lineRows.move(id, delta)} canUp={index > 0} canDown={index < lineRows.ids.length - 1} /><RemoveButton label={`business line ${index + 1}`} onRemove={() => lineRows.remove(id)} /></RowHeading>
        <Field name={`line-t-${id}`} label="Title" defaultValue={line?.title} />
        <Field name={`line-d-${id}`} label="Description" defaultValue={line?.description} multiline />
      </div>; })}
      {lineRows.ids.length === 0 && <p style={{ color: "var(--grey-5)", fontSize: ".8rem", marginBottom: 10 }}>There are no business lines on the page. Add one to bring the list back.</p>}
      <div className="cms-rowadd"><button type="button" className="btn" onClick={lineRows.add}>Add a business line</button></div>
    </section>
    <section style={sectionStyle}>
      <h2 style={sectionHeading}>Chairman message</h2>
      <Field name="chair-eyebrow" label="Label" defaultValue={content.chairman.eyebrow} />
      <MediaPicker name="chair-image" label="Chairman portrait" initialUrl={content.chairman.image.src} />
      <Field name="chair-alt" label="Portrait alt text" defaultValue={content.chairman.image.alt} />
      <Field name="chair-quote" label="Quote" defaultValue={content.chairman.quote} multiline />
      <label style={checkStyle}><input type="checkbox" name="chair-quotes" defaultChecked={content.chairman.quotes !== false} /> Show quotation marks around the quote</label>
      <Field name="chair-p-0" label="Message paragraph 1" defaultValue={content.chairman.paragraphs[0]} multiline />
      <Field name="chair-p-1" label="Message paragraph 2" defaultValue={content.chairman.paragraphs[1]} multiline />
      <Field name="chair-name" label="Name" defaultValue={content.chairman.name} />
      <Field name="chair-title" label="Title" defaultValue={content.chairman.title} />
    </section>
    <section style={sectionStyle}>
      <h2 style={sectionHeading}>Vision &amp; mission</h2>
      {content.visionMission.map((x, i) => <div key={i} style={sectionStyle}>
        <Field name={`vm-e-${i}`} label="Label" defaultValue={x.eyebrow} />
        <Field name={`vm-q-${i}`} label="Quote" defaultValue={x.quote} multiline />
        <label style={checkStyle}><input type="checkbox" name={`vm-quotes-${i}`} defaultChecked={x.quotes !== false} /> Show quotation marks</label>
        <Field name={`vm-a-${i}`} label="Attribution" defaultValue={x.attribution} />
      </div>)}
    </section>
    <section style={sectionStyle}>
      <h2 style={sectionHeading}>Philosophy &amp; guiding principle</h2>
      {content.principles.map((x, i) => <div key={i} style={sectionStyle}>
        <Field name={`principle-e-${i}`} label="Label" defaultValue={x.eyebrow} />
        <Field name={`principle-t-${i}`} label="Title" defaultValue={x.title} />
        <Field name={`principle-b-${i}`} label="Text" defaultValue={x.body} multiline />
      </div>)}
    </section>
    <div style={{ display: "flex", gap: 10, marginTop: 26 }}><button className="btn btn-dark" disabled={saving}>{saving ? "Saving…" : "Save About Us"}</button><a className="btn" target="_blank" href="/preview/about">Preview draft</a></div>
    {error && <p className="error-msg">{error}</p>}{notice && <p className="success-msg" aria-live="polite">{notice}</p>}
  </form>;
}
