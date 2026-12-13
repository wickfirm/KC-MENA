import { Fragment, type ReactNode } from "react";
import ClientPageCss from "./ClientPageCss";
import { clientHeroBackground, type ClientPage } from "@/lib/client-css";
import { businessLegacyHidden, businessSections, type BusinessDetailContent } from "@/lib/business-detail-content";
import { visibleSections } from "@/lib/section-layout";
import type { PublicProject } from "@/lib/projects";
import ProjectsSection from "./ProjectsSection";
import SectionContact from "./SectionContact";
import BusinessCalloutBand from "./BusinessCalloutBand";
import { typeRules } from "@/lib/type-style";
import TypeScope from "@/components/site/TypeScope";

export default function BusinessDetailPageView({ content, projects = [], referenceOverviewWidth = false, page }: { page: ClientPage; content: BusinessDetailContent; projects?: PublicProject[]; referenceOverviewWidth?: boolean }) {
  // A hidden section leaves no gap: the ones after it take its place, so the panels keep alternating.
  const sectionsShown = content.sections.filter((section) => !section.hidden);
  const calloutsShown = (content.callouts ?? []).filter((callout) => !callout.hidden);
  const groups = visibleSections(businessSections(content), content.layout, (key) => businessLegacyHidden(content, key));

  function splitSection(section: BusinessDetailContent["sections"][number], index: number, position: number) {
    const reversed = position % 2 === 1;
    const scope = `cms-biz-${index}`;
    const sectionCss = typeRules(section.typeStyle, `.${scope}`);
    const panel = <div className="biz-panel"><div className="biz-panel-inner"><span className="eyebrow">{section.eyebrow}</span><h2>{section.heading}</h2><div className="rule" /><p>{section.body}</p>{section.action && !section.action.hidden && section.action.label && <a href={section.action.href} className="btn btn-outline-w" target={section.action.external ? "_blank" : undefined} rel={section.action.external ? "noreferrer" : undefined}>{section.action.label}</a>}</div></div>;
    const image = <div className="biz-photo" style={{ backgroundImage: `url('${section.image}')` }} />;
    return <section className={`biz-split${reversed ? " rev" : ""} ${scope}`} key={index}>{sectionCss ? <style>{sectionCss}</style> : null}{reversed ? <>{image}{panel}</> : <>{panel}{image}</>}</section>;
  }

  /** One part of the introduction band, as one box. The pages without the platform figures show the heading in the narrower `.head`. */
  function platformPart(key: string): ReactNode {
    if (key === "intro") return content.platformMetrics ? <div>
      {content.overview.eyebrow ? <span className="eyebrow">{content.overview.eyebrow}</span> : null}
      <h2 style={{ fontSize: "clamp(1.6rem,2.6vw,2.15rem)", maxWidth: "26ch", marginTop: content.overview.eyebrow ? 16 : undefined }}>{content.overview.heading}</h2>
      {content.overview.body && <p className="intro-reg" style={{ marginTop: 18 }}>{content.overview.body}</p>}
    </div> : <div className={`head${referenceOverviewWidth ? " business-detail-overview" : ""}`} style={{ marginBottom: 0 }}>
      <span className="eyebrow">{content.overview.eyebrow}</span>
      <h2>{content.overview.heading}</h2>
    </div>;
    if (!content.metrics?.length && !content.platformMetrics) return null;
    return <div>{content.platformMetrics ? <>
      <div className="numbers-platform" style={{ marginTop: 0 }}>
        <div className="hero-nums">{content.platformMetrics.primary.map((metric) => <div className="hero-num-block" key={metric.label}><div className="hero-num">{metric.value}</div><div className="hero-num-label">{metric.label} <sup>1</sup></div></div>)}</div>
        <div className="sec-list">{content.platformMetrics.sectors.map((metric) => <div className="sec-row" key={metric.label}><div className="sec-num">{metric.value}</div><div className="sec-label">{metric.label}<span>{metric.detail}</span></div></div>)}</div>
      </div>
      <div className="track-foot"><a href={content.platformMetrics.source.href} target="_blank" rel="noreferrer">"{content.platformMetrics.source.label}"</a></div>
    </> : <>
      <div className="stat-grid">{content.metrics?.map((metric) => <div className="stat-block" key={metric.label}><div className="stat-num">{metric.value}</div><div className="stat-label">{metric.label}</div></div>)}</div>
      {content.metricsSource && <div className="stat-foot"><a href={content.metricsSource.href} target="_blank" rel="noreferrer">"{content.metricsSource.label}"</a></div>}
    </>}</div>;
  }

  /** `wrapper` is the group the parts belong to (the introduction and the numbers share "platform");
   *  `next` is the key of the group that follows, if any. */
  function band(wrapper: string, keys: string[], next?: string): ReactNode {
    if (wrapper === "platform") {
      // The grid gap spaces the parts whichever comes first, so the numbers can sit above or below the text.
      const parts = keys.filter((key) => key === "intro" || content.metrics?.length || content.platformMetrics);
      if (!parts.length) return null;
      return <section className="section biz-platform"><div className="wrap" style={{ display: "grid", gap: 40 }}>{parts.map((key) => <Fragment key={key}>{platformPart(key)}</Fragment>)}</div></section>;
    }
    if (wrapper === "biz-band") return content.bizBand && <section className="biz-band" style={{ paddingTop: 36, paddingBottom: 0 }}>
      {/* The heading has no bottom padding because it sits directly on the first business section. Moved anywhere else, it is a band of its own. */}
      {!(next === "content" && sectionsShown.length > 0) && <style>{".biz-band{padding-bottom:var(--section-md) !important}"}</style>}
      <div className="wrap"><div className="head">
      {content.bizBand.eyebrow ? <span className="eyebrow">{content.bizBand.eyebrow}</span> : null}
      <h2>{content.bizBand.heading}</h2>
      {content.bizBand.body ? <p>{content.bizBand.body}</p> : null}
    </div></div></section>;
    if (wrapper === "content") return sectionsShown.map((section, position) => splitSection(section, content.sections.indexOf(section), position));
    if (wrapper === "callouts") return <BusinessCalloutBand callouts={calloutsShown} layout={content.calloutsLayout} locations={content.locations} />;
    if (wrapper === "projects") return content.projectsHeading && projects.length > 0 && <ProjectsSection projects={projects} eyebrow={content.projectsEyebrow} heading={content.projectsHeading} />;
    if (wrapper === "contact") return content.contact && <SectionContact
      eyebrow={content.contact.eyebrow}
      heading={content.contact.heading}
      officeTitle={content.contact.officeLabel}
      officeLines={content.contact.officeLines}
      mapUrl={content.contact.mapUrl}
      mapLabel={content.contact.mapLabel}
      contactTitle={content.contact.contactLabel}
      contactBody={content.contact.body}
      phone={content.contact.phone}
      email={content.contact.email}
      subjectLabel={content.contact.subjectLabel}
      subjectPlaceholder={content.contact.subjectPlaceholder}
      submitLabel={content.contact.submitLabel}
      successMessage={content.contact.successMessage}
      nameLabel={content.contact.nameLabel}
      emailLabel={content.contact.emailLabel}
      phoneLabel={content.contact.phoneLabel}
      messageLabel={content.contact.messageLabel}
      recipientEmail={content.contact.recipientEmail}
      emailSubject={content.contact.emailSubject}
      delivery={content.contact.delivery}
      errorMessage={content.contact.errorMessage}
    />;
    return null;
  }

  return (
    <>
    <ClientPageCss page={page} />
    <TypeScope scale={content.type} scope="cms-business"><main>
      {groups.map((defs, index) => {
        const keys = defs.map((def) => def.key);
        return keys[0] === "hero"
          ? <section className="hero-band" key="hero" style={clientHeroBackground(page, content.hero.image)}><div className="wrap"><h1>{content.hero.title}</h1></div></section>
          : <Fragment key={`${defs[0].group ?? defs[0].key}-${index}`}>{band(defs[0].group ?? defs[0].key, keys, groups[index + 1]?.[0].key)}</Fragment>;
      })}
    </main></TypeScope>
    </>
  );
}
