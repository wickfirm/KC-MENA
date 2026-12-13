import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import type { AboutContent } from "@/lib/about-content";
import { aboutSections } from "@/lib/about-content";
import { visibleSections } from "@/lib/section-layout";
import { typeStyle, type TypeScale } from "@/lib/type-style";
import TypeScope from "@/components/site/TypeScope";

const OVERVIEW = ["intro", "numbers", "lines"];

/** The words with or without the surrounding quotation marks; marks are shown unless switched off. */
export function quoted(text: string, show: boolean | undefined): string {
  return show === false ? text : `“${text}”`;
}

export default function AboutPageView({ content, siteType }: { content: AboutContent; siteType?: TypeScale }) {
  const look = (section: TypeScale | undefined, role: "title" | "heading" | "body" | "eyebrow" | "button") => typeStyle(siteType, content.type, section, role);
  const { overview, chairman } = content;
  const source = overview.source;
  const legacyHidden = (key: string) => (key === "hero" ? content.hero.hidden === true : OVERVIEW.includes(key) && overview.hidden === true);
  const groups = visibleSections(aboutSections(), content.layout, legacyHidden);
  const showButton = !overview.action.hidden && Boolean(overview.action.label);

  /** One part of the overview band, or null when it has nothing to show. */
  function overviewPart(key: string): ReactNode {
    if (key === "intro") return <><span className="eyebrow">{overview.eyebrow}</span><div className="eyebrow-rule" style={{ background: "var(--black)" }} /><p className="intro-bold">{overview.intro}</p></>;
    if (key === "numbers") return <><div className="about-stats" aria-label="Kasumigaseki MENA company overview">{overview.metrics.map((metric) => <div className="about-stat" key={metric.label}><strong>{metric.value}</strong><span>{metric.label}</span></div>)}</div>{source?.label && <div className="about-stat-source"><a href={source.href} target="_blank" rel="noopener">{source.label}</a></div>}</>;
    if (!overview.businessLines.length && !showButton) return null;
    return <div className="about-lines">
      {overview.businessLines.length > 0 && <div className="about-biz">{overview.businessLines.map((line, index) => <div className="biz-row" key={`${index}-${line.title}`}><div className="biz-num">{String(index + 1).padStart(2, "0")}</div><div><div className="biz-title">{line.title}</div><p className="biz-desc">{line.description}</p></div></div>)}</div>}
      {showButton && <div className="about-cta"><Link href={overview.action.href} className="btn btn-solid" style={look(overview.typeStyle, "button")}>{overview.action.label} <span aria-hidden="true">→</span></Link></div>}
    </div>;
  }

  return <TypeScope scale={content.type} scope="cms-about"><main>
    {groups.map((group, index) => {
      const wrapper = group[0].group ?? group[0].key;
      if (wrapper === "hero") return <section className="hero" key={`hero-${index}`} style={{ background: `linear-gradient(180deg, rgba(10,10,10,0.1) 0%, rgba(10,10,10,0.7) 100%), url('${content.hero.image.src}') center/cover no-repeat` }}><div className="hero-in"><h1 style={look(content.hero.typeStyle, "title")}>{content.hero.heading}</h1></div></section>;
      if (wrapper === "overview") {
        const parts = group.map((def) => ({ key: def.key, node: overviewPart(def.key) })).filter((part) => part.node);
        if (!parts.length) return null;
        return <section className="section" key={`overview-${index}`}><div className="wrap"><div className="about-parts">{parts.map((part) => <Fragment key={part.key}>{part.node}</Fragment>)}</div></div></section>;
      }
      if (wrapper === "chairman") return <section className="section ceo-section" key={`chairman-${index}`}><div className="wrap"><div className="ceo-grid"><div className="ceo-photo"><img src={chairman.image.src} alt={chairman.image.alt} loading="lazy" /></div><div className="ceo-body"><span className="eyebrow">{chairman.eyebrow}</span><div className="eyebrow-rule" style={{ background: "var(--black)" }} /><p className="ceo-lead">{quoted(chairman.quote, chairman.quotes)}</p><div className="ceo-text">{chairman.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</div><div className="ceo-sign"><div className="name">{chairman.name}</div><div className="title">{chairman.title}</div></div></div></div></div></section>;
      if (wrapper === "vision") return <section className="vm-dark" key={`vision-${index}`}><div className="wrap"><div className="vm-dark-grid">{content.visionMission.map((item) => <div className="vm-dark-col" key={item.eyebrow}><span className="eyebrow">{item.eyebrow}</span><div className="eyebrow-rule" /><p className="vm-quote">{quoted(item.quote, item.quotes)}</p>{item.attribution ? <cite className="vm-cite">— {item.attribution}</cite> : null}</div>)}</div></div></section>;
      if (wrapper === "philosophy") return <section className="phil-section" key={`philosophy-${index}`}><div className="wrap"><div className="phil-grid">{content.principles.map((item) => <div className="phil-col" key={item.eyebrow}><span className="eyebrow">{item.eyebrow}</span><div className="eyebrow-rule" /><div className="phil-title">{item.title}</div><p className="phil-text">{item.body}</p></div>)}</div></div></section>;
      return null;
    })}
  </main></TypeScope>;
}
