"use client";

import { FormEvent, useState } from "react";
import MediaPicker from "@/components/admin/MediaPicker";
import { labelStyle, sectionHeading, sectionStyle, subHeading } from "@/components/admin/editor-styles";
import { MoveButtons, RemoveButton, RowHeading } from "@/components/admin/RowTools";
import SectionLayoutFields from "@/components/admin/SectionLayoutFields";
import TypeFields, { readTypeScale } from "@/components/admin/TypeFields";
import { initialRow, useRowIds } from "@/components/admin/row-ids";
import { businessLegacyHidden, businessSections, type BusinessDetailContent, type BusinessDetailSlug } from "@/lib/business-detail-content";
import { initialSectionLayout, type SectionLayout } from "@/lib/section-layout";

type Props = {
  slug: BusinessDetailSlug;
  content: BusinessDetailContent;
  status: "draft" | "published";
  seo: { title?: string; description?: string };
};

function Field({ label, name, defaultValue, multiline = false }: { label: string; name: string; defaultValue: string; multiline?: boolean }) {
  return <div style={{ marginBottom: 14 }}><label htmlFor={name} style={labelStyle}>{label}</label>{multiline ? <textarea id={name} name={name} defaultValue={defaultValue} rows={4} /> : <input id={name} name={name} defaultValue={defaultValue} />}</div>;
}

const checkStyle: React.CSSProperties = { ...labelStyle, display: "flex", alignItems: "center", gap: 6, marginBottom: 14 };

export default function BusinessDetailEditor({ slug, content, status, seo }: Props) {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const sections = businessSections(content);
  const [layout, setLayout] = useState<SectionLayout>(() => initialSectionLayout(sections, content.layout, (key) => businessLegacyHidden(content, key)));
  const sectionRows = useRowIds(content.sections.length);
  const callouts = content.callouts ?? [];
  const calloutRows = useRowIds(callouts.length);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setMessage("");
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? "").trim();
    const on = (name: string) => form.get(name) === "on";
    const off = (key: string) => layout.hidden?.includes(key) === true;
    const next: BusinessDetailContent = {
      version: 1,
      type: readTypeScale(value, "page"),
      layout: Object.keys(layout).length ? layout : undefined,
      calloutsLayout: value("calloutsLayout") === "stacked" ? "stacked" : "side-by-side",
      hero: { title: value("heroTitle"), image: value("heroImage") },
      overview: { eyebrow: value("overviewEyebrow"), heading: value("overviewHeading"), body: value("overviewBody") || undefined },
      platformMetrics: content.platformMetrics ? {
        primary: content.platformMetrics.primary.map((metric, index) => ({ value: value(`platform-primary-${index}-value`), label: value(`platform-primary-${index}-label`) })),
        sectors: content.platformMetrics.sectors.map((metric, index) => ({ value: value(`platform-sector-${index}-value`), label: value(`platform-sector-${index}-label`), detail: value(`platform-sector-${index}-detail`) })),
        source: { label: value("platform-source-label"), href: value("platform-source-href") },
      } : undefined,
      metrics: content.metrics?.map((metric, index) => ({ value: value(`metric-${index}-value`), label: value(`metric-${index}-label`) })),
      metricsSource: content.metricsSource ? { label: value("metrics-source-label"), href: value("metrics-source-href") } : undefined,
      contact: content.contact ? {
        eyebrow: value("contact-eyebrow"), heading: value("contact-heading"), officeLabel: value("contact-office-label"), officeLines: value("contact-office-lines").split(/\r?\n/).map((line) => line.trim()).filter(Boolean), mapUrl: value("contact-map-url"), mapLabel: value("contact-map-label"), contactLabel: value("contact-label"), body: value("contact-body"), phone: value("contact-phone"), email: value("contact-email"), subjectLabel: value("contact-subject-label"), subjectPlaceholder: value("contact-subject-placeholder"), submitLabel: value("contact-submit-label"), successMessage: value("contact-success-message"), recipientEmail: value("contact-recipient"), emailSubject: value("contact-email-subject"), delivery: (value("contact-delivery") || "both") as "inbox" | "email" | "both", errorMessage: value("contact-error"), hidden: off("contact"), nameLabel: value("contact-name-label"), emailLabel: value("contact-email-label"), phoneLabel: value("contact-phone-label"), messageLabel: value("contact-message-label"),
      } : undefined,
      bizBand: content.bizBand ? { eyebrow: value("biz-band-eyebrow"), heading: value("biz-band-heading"), body: value("biz-band-body") } : undefined,
      locations: content.locations?.map((location, index) => ({ country: value(`location-${index}-country`), city: value(`location-${index}-city`), line: value(`location-${index}-line`), image: value(`location-${index}-image`) || location.image, mapUrl: value(`location-${index}-map-url`), mapLabel: value(`location-${index}-map-label`) })),
      callouts: content.callouts ? calloutRows.ids.map((id) => ({
        eyebrow: value(`callout-${id}-eyebrow`), heading: value(`callout-${id}-heading`), body: value(`callout-${id}-body`), href: value(`callout-${id}-href`), label: value(`callout-${id}-label`), variant: initialRow(id, callouts)?.variant, hidden: on(`callout-${id}-hidden`),
      })) : undefined,
      // The projects band needs a heading to show; an empty one falls back to the standard wording unless the band is switched off.
      projectsHeading: value("projectsHeading") || (off("projects") ? undefined : "Selected projects"),
      projectsEyebrow: value("projectsEyebrow") || undefined,
      sections: sectionRows.ids.map((id) => {
        const actionLabel = value(`section-${id}-action-label`);
        const actionHref = value(`section-${id}-action-href`);
        return {
          eyebrow: value(`section-${id}-eyebrow`),
          heading: value(`section-${id}-heading`),
          body: value(`section-${id}-body`),
          image: value(`section-${id}-image`) || initialRow(id, content.sections)?.image || "",
          action: actionLabel && actionHref ? { label: actionLabel, href: actionHref, external: initialRow(id, content.sections)?.action?.external, hidden: on(`section-${id}-action-hidden`) } : undefined,
          hidden: on(`section-${id}-hidden`),
          typeStyle: readTypeScale(value, `section-${id}`),
        };
      }),
    };
    const response = await fetch(`/api/site-pages/business/${slug}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: value("status"), seo: { title: value("seoTitle"), description: value("seoDescription") }, content: next }),
    });
    const data = await response.json().catch(() => ({}));
    setSaving(false);
    setMessage(
      response.ok
        ? String(form.get("status")) === "published"
          ? "Saved and published — the change is live on the public site."
          : "Saved as a DRAFT — the public page is unchanged. Set Status to Published and save again to go live."
        : data.error || "Could not save changes."
    );
  }

  return <form onSubmit={save} className="card" style={{ maxWidth: 900 }}>
    <div style={{ width: 160 }}><label htmlFor="status" style={labelStyle}>Status</label><select id="status" name="status" defaultValue={status}><option value="draft">Draft</option><option value="published">Published</option></select></div>
    <section style={sectionStyle}>
      <h2 style={sectionHeading}>Sections</h2>
      <SectionLayoutFields sections={sections} value={layout} onChange={setLayout} />
    </section>
    <TypeFields prefix="page" value={content.type} legend="This page — overrides the site-wide type" />
    <section style={sectionStyle}>
      <h2 style={sectionHeading}>Hero and introduction</h2>
      <Field label="Page title" name="heroTitle" defaultValue={content.hero.title} />
      <MediaPicker name="heroImage" label="Hero image" initialUrl={content.hero.image} />
      <Field label="Introduction label" name="overviewEyebrow" defaultValue={content.overview.eyebrow} />
      <Field label="Introduction heading" name="overviewHeading" defaultValue={content.overview.heading} multiline />
      <Field label="Introduction body" name="overviewBody" defaultValue={content.overview.body ?? ""} multiline />
    </section>
    {content.platformMetrics && <section style={sectionStyle}>
      <h2 style={sectionHeading}>Global platform metrics</h2>
      <h3 style={subHeading}>Headline metrics</h3>
      {content.platformMetrics.primary.map((metric, index) => <div key={index} style={{ display: "grid", gridTemplateColumns: "minmax(120px, .35fr) 1fr", gap: 12 }}><Field label="Value" name={`platform-primary-${index}-value`} defaultValue={metric.value} /><Field label="Label" name={`platform-primary-${index}-label`} defaultValue={metric.label} /></div>)}
      <h3 style={{ ...subHeading, marginTop: 16 }}>Sector breakdown</h3>
      {content.platformMetrics.sectors.map((metric, index) => <div key={index} style={{ display: "grid", gridTemplateColumns: "minmax(120px, .35fr) 1fr 1fr", gap: 12 }}><Field label="Value" name={`platform-sector-${index}-value`} defaultValue={metric.value} /><Field label="Sector" name={`platform-sector-${index}-label`} defaultValue={metric.label} /><Field label="Detail" name={`platform-sector-${index}-detail`} defaultValue={metric.detail} /></div>)}
      <Field label="Source label" name="platform-source-label" defaultValue={content.platformMetrics.source.label} /><Field label="Source URL" name="platform-source-href" defaultValue={content.platformMetrics.source.href} />
    </section>}
    {content.metrics && <section style={sectionStyle}><h2 style={sectionHeading}>Key metrics</h2>{content.metrics.map((metric, index) => <div key={index} style={{ display: "grid", gridTemplateColumns: "minmax(120px, .35fr) 1fr", gap: 12 }}><Field label="Value" name={`metric-${index}-value`} defaultValue={metric.value} /><Field label="Label" name={`metric-${index}-label`} defaultValue={metric.label} /></div>)}</section>}
    {content.metricsSource && <section style={sectionStyle}><Field label="Metrics source label" name="metrics-source-label" defaultValue={content.metricsSource.label} /><Field label="Metrics source URL" name="metrics-source-href" defaultValue={content.metricsSource.href} /></section>}
    {content.bizBand && <section style={sectionStyle}><h2 style={sectionHeading}>Business platform band</h2><Field label="Label" name="biz-band-eyebrow" defaultValue={content.bizBand.eyebrow} /><Field label="Heading" name="biz-band-heading" defaultValue={content.bizBand.heading} /><Field label="Body" name="biz-band-body" defaultValue={content.bizBand.body} multiline /></section>}
    {content.callouts && <section style={sectionStyle}>
      <h2 style={sectionHeading}>Callouts</h2>
      <div style={{ marginBottom: 14 }}><label htmlFor="calloutsLayout" style={labelStyle}>Layout</label>
        <select id="calloutsLayout" name="calloutsLayout" defaultValue={content.calloutsLayout ?? "side-by-side"}>
          <option value="side-by-side">Side by side — distinct cards in one band</option>
          <option value="stacked">One above the other</option>
        </select></div>
      {calloutRows.ids.map((id, index) => { const callout = initialRow(id, callouts); return <div key={id} style={sectionStyle}>
        <RowHeading title={`Callout ${index + 1}`}><MoveButtons label={`callout ${index + 1}`} onMove={(delta) => calloutRows.move(id, delta)} canUp={index > 0} canDown={index < calloutRows.ids.length - 1} /><RemoveButton label={`callout ${index + 1}`} onRemove={() => calloutRows.remove(id)} disabled={calloutRows.ids.length === 1} /></RowHeading>
        <label style={checkStyle}><input type="checkbox" name={`callout-${id}-hidden`} defaultChecked={callout?.hidden === true} /> Hide this callout</label>
        <Field label="Label" name={`callout-${id}-eyebrow`} defaultValue={callout?.eyebrow ?? ""} /><Field label="Heading" name={`callout-${id}-heading`} defaultValue={callout?.heading ?? ""} multiline /><Field label="Body" name={`callout-${id}-body`} defaultValue={callout?.body ?? ""} multiline /><Field label="Link URL" name={`callout-${id}-href`} defaultValue={callout?.href ?? ""} /><Field label="Link label" name={`callout-${id}-label`} defaultValue={callout?.label ?? ""} />
      </div>; })}
      <div className="cms-rowadd"><button type="button" className="btn" onClick={calloutRows.add}>Add a callout</button></div>
      <p style={{ color: "var(--grey-5)", fontSize: ".8rem", marginTop: 8 }}>Side by side, the first callout shown is the dark card on the left.</p>
    </section>}
    {content.locations && <section style={sectionStyle}><h2 style={sectionHeading}>Map locations</h2>{content.locations.map((location, index) => <div key={index} style={{ borderTop: index ? "1px solid var(--line)" : undefined, paddingTop: index ? 16 : 0, marginTop: index ? 16 : 0 }}><Field label="Country" name={`location-${index}-country`} defaultValue={location.country} /><Field label="City" name={`location-${index}-city`} defaultValue={location.city} /><Field label="Address line" name={`location-${index}-line`} defaultValue={location.line} /><MediaPicker name={`location-${index}-image`} label="Image" initialUrl={location.image} /><Field label="Map link label" name={`location-${index}-map-label`} defaultValue={location.mapLabel ?? "View on map ↗"} /><Field label="Map URL" name={`location-${index}-map-url`} defaultValue={location.mapUrl} /></div>)}</section>}
    <section style={sectionStyle}>
      <h2 style={sectionHeading}>Projects band</h2>
      <p style={{ color: "var(--grey-5)", fontSize: ".82rem", marginBottom: 14 }}>
        Published projects assigned to this sector (Projects in the sidebar) appear in a band above the footer.
        Switch <strong>Projects</strong> off in Sections to hide the band. Leave the heading empty to use the standard wording.
      </p>
      <Field label="Projects label" name="projectsEyebrow" defaultValue={content.projectsEyebrow ?? ""} />
      <Field label="Projects heading" name="projectsHeading" defaultValue={content.projectsHeading ?? ""} />
    </section>
    {sectionRows.ids.map((id, index) => { const section = initialRow(id, content.sections); return <section key={id} style={sectionStyle}>
      <RowHeading title={`Content section ${index + 1}`}><MoveButtons label={`content section ${index + 1}`} onMove={(delta) => sectionRows.move(id, delta)} canUp={index > 0} canDown={index < sectionRows.ids.length - 1} /><RemoveButton label={`content section ${index + 1}`} onRemove={() => sectionRows.remove(id)} disabled={sectionRows.ids.length === 1} /></RowHeading>
      <Field label="Label" name={`section-${id}-eyebrow`} defaultValue={section?.eyebrow ?? ""} />
      <Field label="Heading" name={`section-${id}-heading`} defaultValue={section?.heading ?? ""} multiline />
      <Field label="Body" name={`section-${id}-body`} defaultValue={section?.body ?? ""} multiline />
      <MediaPicker name={`section-${id}-image`} label="Image" initialUrl={section?.image} />
      <label style={checkStyle}><input type="checkbox" name={`section-${id}-hidden`} defaultChecked={section?.hidden === true} /> Hide this section</label><TypeFields prefix={`section-${id}`} value={section?.typeStyle} legend="This section — overrides the page" />
      <Field label="CTA label" name={`section-${id}-action-label`} defaultValue={section?.action?.label ?? ""} /><Field label="CTA URL" name={`section-${id}-action-href`} defaultValue={section?.action?.href ?? ""} /><label style={checkStyle}><input type="checkbox" name={`section-${id}-action-hidden`} defaultChecked={section?.action?.hidden === true} /> Hide button</label>
    </section>; })}
    <div className="cms-rowadd" style={{ marginTop: 26 }}><button type="button" className="btn" onClick={sectionRows.add}>Add a content section</button></div>
    <section style={sectionStyle}>
      <h2 style={sectionHeading}>Search appearance</h2>
      <Field label="SEO title" name="seoTitle" defaultValue={seo.title ?? ""} />
      <Field label="SEO description" name="seoDescription" defaultValue={seo.description ?? ""} multiline />
    </section>
    {content.contact && <section style={sectionStyle}><h2 style={sectionHeading}>Contact section</h2><Field label="Section label" name="contact-eyebrow" defaultValue={content.contact.eyebrow} /><Field label="Heading" name="contact-heading" defaultValue={content.contact.heading} /><Field label="Office label" name="contact-office-label" defaultValue={content.contact.officeLabel} /><Field label="Office address (one line per row)" name="contact-office-lines" defaultValue={content.contact.officeLines.join("\n")} multiline /><Field label="Map URL" name="contact-map-url" defaultValue={content.contact.mapUrl} /><Field label="Map link label" name="contact-map-label" defaultValue={content.contact.mapLabel} /><Field label="Contact label" name="contact-label" defaultValue={content.contact.contactLabel} /><Field label="Contact copy" name="contact-body" defaultValue={content.contact.body} multiline /><Field label="Phone" name="contact-phone" defaultValue={content.contact.phone} /><Field label="Email" name="contact-email" defaultValue={content.contact.email} /><Field label="Enquiry type label" name="contact-subject-label" defaultValue={content.contact.subjectLabel} /><Field label="Enquiry type placeholder" name="contact-subject-placeholder" defaultValue={content.contact.subjectPlaceholder} /><Field label="Submit label" name="contact-submit-label" defaultValue={content.contact.submitLabel} /><Field label="Success message" name="contact-success-message" defaultValue={content.contact.successMessage} multiline /><Field label="Recipient email" name="contact-recipient" defaultValue={content.contact.recipientEmail ?? ""} /><Field label="Email subject" name="contact-email-subject" defaultValue={content.contact.emailSubject ?? ""} /><label style={labelStyle}>Delivery<select name="contact-delivery" defaultValue={content.contact.delivery ?? "both"}><option value="both">Save and email</option><option value="inbox">Inbox only</option><option value="email">Email only</option></select></label><Field label="Name label" name="contact-name-label" defaultValue={content.contact.nameLabel ?? "Full Name"} /><Field label="Email label" name="contact-email-label" defaultValue={content.contact.emailLabel ?? "Email"} /><Field label="Phone label" name="contact-phone-label" defaultValue={content.contact.phoneLabel ?? "Phone"} /><Field label="Message label" name="contact-message-label" defaultValue={content.contact.messageLabel ?? "Message"} /></section>}
    <div style={{ display: "flex", gap: 10, marginTop: 26 }}><button className="btn btn-dark" type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button><a className="btn" href={`/preview/business/${slug}`} target="_blank">Preview draft</a></div>
    {message && <p className={message.startsWith("Saved") ? "success-msg" : "error-msg"}>{message}</p>}
  </form>;
}
