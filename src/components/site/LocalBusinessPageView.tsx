import { Fragment, type ReactNode } from "react";
import ClientPageCss from "./ClientPageCss";
import { clientHeroBackground, type ClientPage } from "@/lib/client-css";
import Link from "next/link";
import { localBusinessLegacyHidden, localBusinessSections, type LocalBusinessContent } from "@/lib/local-business-content";
import { visibleSections } from "@/lib/section-layout";
import type { PublicProject } from "@/lib/projects";
import ProjectsSection from "@/components/site/ProjectsSection";
import SectionContact from "@/components/site/SectionContact";
import TypeScope from "@/components/site/TypeScope";

export default function LocalBusinessPageView({ content, projects = [], page = "local-business" }: { page?: ClientPage; content: LocalBusinessContent; projects?: PublicProject[] }) {
  const c = content.contact;
  // A hidden panel leaves no gap: the ones after it take its place, so the image side keeps alternating.
  const panels = content.panels.filter((panel) => !panel.hidden);
  const groups = visibleSections(localBusinessSections(), content.layout, (key) => localBusinessLegacyHidden(content, key));

  /** `wrapper` is the group the parts belong to (the introduction and the numbers share "intro"). */
  function band(wrapper: string, keys: string[]): ReactNode {
    if (wrapper === "intro") {
      // The grid gap spaces the parts whichever comes first, so the numbers can sit above or below the text.
      const parts = keys
        .filter((key) => key === "intro" || content.intro.metrics.length > 0)
        .map((key) => key === "intro"
          ? <div className="head local-business-overview" style={{ marginBottom: 0 }} key="intro">{content.intro.eyebrow && <span className="eyebrow">{content.intro.eyebrow}</span>}<h2>{content.intro.heading}</h2>{content.intro.body && <p className="intro-reg" style={{ marginTop: 18 }}>{content.intro.body}</p>}</div>
          : <div key="numbers">
            <div className="stat-grid">{content.intro.metrics.map((x) => <div className="stat-block" key={x.label}><div className="stat-num">{x.value}</div><div className="stat-label">{x.label}</div></div>)}</div>
            {content.intro.footnote && <div className="stat-foot"><a href={content.intro.footnote.href} target="_blank" rel="noopener">{content.intro.footnote.label}</a></div>}
          </div>);
      return parts.length ? <section className="section"><div className="wrap" style={{ display: "grid", gap: 40 }}>{parts}</div></section> : null;
    }
    if (wrapper === "panels") return panels.map((x, position) => {
      const panel = <div className="biz-panel">
        <div className="biz-panel-inner">
          <span className="eyebrow">{x.eyebrow}</span>
          <h2>{x.heading}</h2>
          <div className="rule" />
          <p>{x.body}</p>
          {x.linkLabel && !x.linkHidden && <Link href={x.href} className="btn btn-outline-w">{x.linkLabel}</Link>}
        </div>
      </div>;
      const image = <div className="biz-photo" style={{ backgroundImage: `url('${x.image}')` }} />;
      return <section className={`biz-split${position % 2 === 1 ? " rev" : ""}`} key={position}>{position % 2 === 1 ? <>{image}{panel}</> : <>{panel}{image}</>}</section>;
    });
    if (wrapper === "projects") return content.projectsHeading && projects.length > 0 && <ProjectsSection projects={projects} eyebrow={content.projectsEyebrow} heading={content.projectsHeading} />;
    if (wrapper === "contact") return <SectionContact
      eyebrow={c.eyebrow}
      heading={c.heading}
      officeTitle={c.officeLabel}
      officeLines={c.address.split("\n")}
      mapUrl={c.mapUrl}
      mapLabel={c.mapLabel}
      contactTitle={c.contactLabel}
      contactBody={c.body}
      phone={c.phone}
      email={c.email}
      subjectLabel={c.subjectLabel}
      subjectPlaceholder={c.subjectPlaceholder}
      submitLabel={c.submitLabel}
      successMessage={c.successMessage}
      nameLabel={c.nameLabel}
      emailLabel={c.emailLabel}
      phoneLabel={c.phoneLabel}
      messageLabel={c.messageLabel}
      recipientEmail={c.recipientEmail}
      emailSubject={c.emailSubject}
      delivery={c.delivery}
      errorMessage={c.errorMessage}
    />;
    return null;
  }

  return (
    <>
    <ClientPageCss page={page} />
    <TypeScope scale={content.type} scope="cms-local"><main>
      {groups.map((defs, index) => {
        const keys = defs.map((def) => def.key);
        return keys[0] === "hero"
          ? <section className="hero-band" key="hero" style={clientHeroBackground(page, content.hero.image)}><div className="wrap"><h1>{content.hero.title}</h1></div></section>
          : <Fragment key={`${defs[0].group ?? defs[0].key}-${index}`}>{band(defs[0].group ?? defs[0].key, keys)}</Fragment>;
      })}
    </main></TypeScope>
    </>
  );
}
