"use client";

import { FormEvent, useState } from "react";
import MediaPicker from "@/components/admin/MediaPicker";
import { labelStyle, sectionHeading, sectionStyle } from "@/components/admin/editor-styles";
import { MoveButtons, RemoveButton, RowHeading } from "@/components/admin/RowTools";
import SectionLayoutFields from "@/components/admin/SectionLayoutFields";
import TypeFields, { readTypeScale } from "@/components/admin/TypeFields";
import { initialRow, useRowIds } from "@/components/admin/row-ids";
import { localBusinessLegacyHidden, localBusinessSections, type LocalBusinessContent } from "@/lib/local-business-content";
import { initialSectionLayout, type SectionLayout } from "@/lib/section-layout";

type Props = { content: LocalBusinessContent; status: "draft" | "published"; seo: { title?: string; description?: string } };

function Field({ label, name, defaultValue, multiline = false }: { label: string; name: string; defaultValue: string; multiline?: boolean }) {
  return <div style={{ marginBottom: 14 }}><label htmlFor={name} style={labelStyle}>{label}</label>{multiline ? <textarea id={name} name={name} defaultValue={defaultValue} rows={4} /> : <input id={name} name={name} defaultValue={defaultValue} />}</div>;
}

const checkStyle: React.CSSProperties = { ...labelStyle, display: "flex", alignItems: "center", gap: 6, marginBottom: 14 };

export default function LocalBusinessEditor({ content, status, seo }: Props) {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const sections = localBusinessSections();
  const [layout, setLayout] = useState<SectionLayout>(() => initialSectionLayout(sections, content.layout, (key) => localBusinessLegacyHidden(content, key)));
  const panelRows = useRowIds(content.panels.length);
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setMessage("");
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? "").trim();
    const off = (key: string) => layout.hidden?.includes(key) === true;
    const next: LocalBusinessContent = {
      version: 1,
      hero: { title: value("heroTitle"), image: value("heroImage") },
      type: readTypeScale(value, "page"),
      layout: Object.keys(layout).length ? layout : undefined,
      intro: {
        ...content.intro,
        eyebrow: value("introEyebrow"),
        heading: value("introHeading"),
        body: value("introBody"),
        metrics: content.intro.metrics.map((metric, index) => ({ value: value(`metric-${index}-value`), label: value(`metric-${index}-label`) })),
        footnote: value("footnote-label") && value("footnote-href") ? { label: value("footnote-label"), href: value("footnote-href") } : undefined,
      },
      panels: panelRows.ids.map((id) => { const panel = initialRow(id, content.panels); return {
        ...panel,
        eyebrow: value(`panel-${id}-eyebrow`), heading: value(`panel-${id}-heading`), body: value(`panel-${id}-body`), href: value(`panel-${id}-href`), linkLabel: value(`panel-${id}-link-label`), linkHidden: data.get(`panel-${id}-link-hidden`) === "on", hidden: data.get(`panel-${id}-hidden`) === "on",
        image: value(`panel-${id}-image`) || panel?.image || "",
      }; }),
      // The projects band needs a heading to show; an empty one falls back to the standard wording unless the band is switched off.
      projectsHeading: value("projectsHeading") || (off("projects") ? undefined : "Projects"),
      projectsEyebrow: value("projectsEyebrow") || undefined,
      contact: {
        ...content.contact,
        eyebrow: value("contact-eyebrow"), heading: value("contact-heading"), officeLabel: value("contact-office-label"), address: value("contact-address"), mapUrl: value("contact-map-url"), mapLabel: value("contact-map-label"), contactLabel: value("contact-label"), body: value("contact-body"), phone: value("contact-phone"), email: value("contact-email"), subjectLabel: value("contact-subject-label"), subjectPlaceholder: value("contact-subject-placeholder"), submitLabel: value("contact-submit-label"), successMessage: value("contact-success-message"), nameLabel: value("contact-name-label"), emailLabel: value("contact-email-label"), phoneLabel: value("contact-phone-label"), messageLabel: value("contact-message-label"),
        hidden: off("contact"),
      },
    };
    const response = await fetch("/api/site-pages/local-business", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: value("status"), seo: { title: value("seoTitle"), description: value("seoDescription") }, content: next }) });
    const result = await response.json().catch(() => ({}));
    setSaving(false); setMessage(
      response.ok
        ? String(data.get("status")) === "published"
          ? "Saved and published — the change is live on the public site."
          : "Saved as a DRAFT — the public page is unchanged. Set Status to Published and save again to go live."
        : result.error || "Could not save changes."
    );
  }
  return <form onSubmit={save} className="card" style={{ maxWidth: 900 }}>
    <div style={{ width: 160 }}><label htmlFor="status" style={labelStyle}>Status</label><select id="status" name="status" defaultValue={status}><option value="draft">Draft</option><option value="published">Published</option></select></div>
    <section style={sectionStyle}><h2 style={sectionHeading}>Sections</h2><SectionLayoutFields sections={sections} value={layout} onChange={setLayout} /></section>
    <TypeFields prefix="page" value={content.type} legend="This page — overrides the site-wide type" />
    <section style={sectionStyle}><h2 style={sectionHeading}>Hero and introduction</h2><Field label="Page title" name="heroTitle" defaultValue={content.hero.title} /><MediaPicker name="heroImage" label="Hero image" initialUrl={content.hero.image} /><Field label="Introduction label" name="introEyebrow" defaultValue={content.intro.eyebrow ?? ""} /><Field label="Introduction heading" name="introHeading" defaultValue={content.intro.heading} multiline /><Field label="Introduction body" name="introBody" defaultValue={content.intro.body ?? ""} multiline /><Field label="Projects label" name="projectsEyebrow" defaultValue={content.projectsEyebrow ?? ""} /><Field label="Projects heading" name="projectsHeading" defaultValue={content.projectsHeading ?? ""} /></section>
    <section style={sectionStyle}><h2 style={sectionHeading}>Key metrics</h2>{content.intro.metrics.map((metric, index) => <div key={index} style={{ display: "grid", gridTemplateColumns: "minmax(120px, .35fr) 1fr", gap: 12 }}><Field label="Value" name={`metric-${index}-value`} defaultValue={metric.value} /><Field label="Label" name={`metric-${index}-label`} defaultValue={metric.label} /></div>)}<Field label="Source label" name="footnote-label" defaultValue={content.intro.footnote?.label ?? ""} /><Field label="Source URL" name="footnote-href" defaultValue={content.intro.footnote?.href ?? ""} /><p style={{ color: "var(--grey-5)", fontSize: ".8rem" }}>To put the numbers above the text, move <strong>Numbers</strong> in Sections above. To take them off the page, switch <strong>Numbers</strong> off there.</p></section>
    <section style={sectionStyle}>
      <h2 style={sectionHeading}>Business lines</h2>
      {panelRows.ids.map((id, index) => { const panel = initialRow(id, content.panels); return <div key={id} style={sectionStyle}>
        <RowHeading title={`Business line ${index + 1}`}><MoveButtons label={`business line ${index + 1}`} onMove={(delta) => panelRows.move(id, delta)} canUp={index > 0} canDown={index < panelRows.ids.length - 1} /><RemoveButton label={`business line ${index + 1}`} onRemove={() => panelRows.remove(id)} /></RowHeading>
        <label style={checkStyle}><input type="checkbox" name={`panel-${id}-hidden`} defaultChecked={panel?.hidden === true} /> Hide this panel</label>
        <Field label="Label" name={`panel-${id}-eyebrow`} defaultValue={panel?.eyebrow ?? ""} /><Field label="Heading" name={`panel-${id}-heading`} defaultValue={panel?.heading ?? ""} multiline /><Field label="Body" name={`panel-${id}-body`} defaultValue={panel?.body ?? ""} multiline /><Field label="Button label" name={`panel-${id}-link-label`} defaultValue={panel?.linkLabel ?? "Know More"} /><Field label="Destination URL" name={`panel-${id}-href`} defaultValue={panel?.href ?? ""} /><MediaPicker name={`panel-${id}-image`} label="Image" initialUrl={panel?.image} /><label style={checkStyle}><input type="checkbox" name={`panel-${id}-link-hidden`} defaultChecked={panel?.linkHidden === true} /> Hide the button</label>
      </div>; })}
      {panelRows.ids.length === 0 && <p style={{ color: "var(--grey-5)", fontSize: ".8rem", marginBottom: 10 }}>There are no business-line panels on the page. Add one to bring them back.</p>}
      <div className="cms-rowadd"><button type="button" className="btn" onClick={panelRows.add}>Add a business line</button></div>
    </section>
    <section style={sectionStyle}><h2 style={sectionHeading}>Contact section</h2><Field label="Section label" name="contact-eyebrow" defaultValue={content.contact.eyebrow} /><Field label="Heading" name="contact-heading" defaultValue={content.contact.heading} /><Field label="Office label" name="contact-office-label" defaultValue={content.contact.officeLabel} /><Field label="Office address" name="contact-address" defaultValue={content.contact.address} multiline /><Field label="Map URL" name="contact-map-url" defaultValue={content.contact.mapUrl} /><Field label="Map link label" name="contact-map-label" defaultValue={content.contact.mapLabel} /><Field label="Contact label" name="contact-label" defaultValue={content.contact.contactLabel} /><Field label="Contact copy" name="contact-body" defaultValue={content.contact.body} multiline /><Field label="Phone" name="contact-phone" defaultValue={content.contact.phone} /><Field label="Email" name="contact-email" defaultValue={content.contact.email} /><Field label="Enquiry type label" name="contact-subject-label" defaultValue={content.contact.subjectLabel ?? "Enquiry Type"} /><Field label="Enquiry type placeholder" name="contact-subject-placeholder" defaultValue={content.contact.subjectPlaceholder ?? "Development, Investment, F&B..."} /><Field label="Submit label" name="contact-submit-label" defaultValue={content.contact.submitLabel} /><Field label="Success message" name="contact-success-message" defaultValue={content.contact.successMessage} multiline /><Field label="Name label" name="contact-name-label" defaultValue={content.contact.nameLabel ?? "Full Name"} /><Field label="Email label" name="contact-email-label" defaultValue={content.contact.emailLabel ?? "Email"} /><Field label="Phone label" name="contact-phone-label" defaultValue={content.contact.phoneLabel ?? "Phone"} /><Field label="Message label" name="contact-message-label" defaultValue={content.contact.messageLabel ?? "Message"} /></section>
    <section style={sectionStyle}><h2 style={sectionHeading}>Search appearance</h2><Field label="SEO title" name="seoTitle" defaultValue={seo.title ?? ""} /><Field label="SEO description" name="seoDescription" defaultValue={seo.description ?? ""} multiline /></section>
    <div style={{ display: "flex", gap: 10, marginTop: 26 }}><button className="btn btn-dark" type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button><a className="btn" href="/preview/local-business" target="_blank">Preview draft</a></div>
    {message && <p className={message.startsWith("Saved") ? "success-msg" : "error-msg"}>{message}</p>}
  </form>;
}
