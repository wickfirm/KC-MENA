import { Fragment, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import type { ContentModule, ModuleDocument } from "@/lib/content-modules";
import { showLink } from "@/lib/content-modules";
import { homeSections } from "@/lib/home-content";
import { visibleSections } from "@/lib/section-layout";
import HomeLeadForm from "@/components/site/HomeLeadForm";
import HomeVideoCard from "@/components/site/HomeVideoCard";
import { typeStyle, type TypeRole, type TypeScale } from "@/lib/type-style";
import TypeScope from "@/components/site/TypeScope";

type ModuleOf<T extends ContentModule["type"]> = Extract<ContentModule, { type: T }>;

function findModule<T extends ContentModule["type"]>(document: ModuleDocument, id: string, type: T): ModuleOf<T> | null {
  const module = document.modules.find((candidate) => candidate.id === id && candidate.type === type);
  return (module as ModuleOf<T> | undefined) ?? null;
}

function SectionHeading({ eyebrow, heading, body, look }: { eyebrow?: string; heading: string; body?: string; look: (role: TypeRole) => CSSProperties | undefined }) {
  return <div className="section-head">{eyebrow && <span className="eyebrow" style={look("eyebrow")}>{eyebrow}</span>}<h2 style={look("heading")}>{heading}</h2>{body && <p style={look("body")}>{body}</p>}</div>;
}

/** The delivered markup sets a trailing footnote marker as <sup>; the CMS stores it as a superscript digit. */
function StatLabel({ text = "" }: { text?: string }) {
  const m = text.match(/^(.*?)\s*([¹²³])$/);
  if (!m) return <>{text}</>;
  return <>{m[1]} <sup>{"¹²³".indexOf(m[2]) + 1}</sup></>;
}

/** Sections on the page's black background. Two of them in a row are split by a hairline (site.css). */
const DARK_SECTIONS = new Set(["local-businesses", "global-businesses", "news-updates"]);

export default function HomePageView({ document, siteType }: { document: ModuleDocument; siteType?: TypeScale }) {
  const hero = findModule(document, "hero", "hero");
  const about = findModule(document, "about", "rich-text");
  const metrics = findModule(document, "group-metrics", "metrics");
  const local = findModule(document, "local-businesses", "feature-grid");
  const locations = findModule(document, "locations", "location-grid");
  const global = findModule(document, "global-businesses", "feature-grid");
  const newsUpdates = findModule(document, "news-updates", "media-grid");
  const contact = findModule(document, "contact", "call-to-action");
  const look = (section: TypeScale | undefined, role: TypeRole) => typeStyle(siteType, document.type, section, role);

  const moduleHidden = (id: string) => document.modules.some((module) => module.id === id && module.hidden === true);
  const sections = homeSections(document);
  const groups = visibleSections(sections, document.layout, moduleHidden).map((defs) => defs.map((def) => def.key));
  const wrapperOf = (keys: string[]) => sections.find((section) => section.key === keys[0])?.group ?? keys[0];
  const isDark = (keys: string[]) => DARK_SECTIONS.has(keys[0]);

  function band(keys: string[], followsDark: boolean, precedesDark: boolean): ReactNode {
    const divider = !isDark(keys) ? "" : followsDark ? " dark-after-dark" + (precedesDark ? " dark-before-dark" : "") : precedesDark ? " dark-before-dark" : "";
    switch (wrapperOf(keys)) {
      case "hero":
        return hero && <section className="hero">
          {hero.videoSrc && <video className="hero-video" autoPlay muted loop playsInline preload="metadata" poster={hero.image?.src} aria-hidden="true"><source src={hero.videoSrc} type="video/mp4" /></video>}
          <div className="hero-content"><h1 style={look(hero.typeStyle, "title")}>{hero.heading}</h1>{hero.body && <p className="hero-sub" style={look(hero.typeStyle, "body")}>{hero.body}</p>}</div>{hero.scrollLabel && <div className="scroll-hint">{hero.scrollLabel}</div>}
        </section>;
      case "about":
        return aboutBand(keys);
      case "local-businesses":
        return local && <section className={"section" + divider} id="local"><div className="wrap"><SectionHeading eyebrow={local.eyebrow} heading={local.heading} body={local.body} look={(role) => look(local.typeStyle, role)} /><div className="biz-grid">{local.items.map((item, index) => <article className="biz-card" key={item.title}><div className="biz-photo" style={{ backgroundImage: item.image ? `url('${item.image.src}')` : undefined }} /><div className="biz-body"><span className="num">{String(index + 1).padStart(2, "0")}</span><h3 style={look(local.typeStyle, "heading")}>{item.title}</h3>{item.body && <p style={look(local.typeStyle, "body")}>{item.body}</p>}{showLink(item.link) && <Link href={item.link!.href} className="go" style={look(local.typeStyle, "button")}>{item.link!.label} <span aria-hidden="true">→</span></Link>}</div></article>)}</div></div></section>;
      case "locations":
        return locations && <section className={"section locations" + divider} id="locations"><div className="wrap"><SectionHeading eyebrow={locations.eyebrow} heading={locations.heading} body={locations.body} look={(role) => look(locations.typeStyle, role)} /><div className="loc-grid">{locations.locations.map((location) => <article className="loc-card" key={location.city}><div className="loc-photo"><img src={location.image.src} alt={location.image.alt} loading="lazy" /></div><div className="loc-body"><span className="tag">{location.label}</span><div className="city">{location.city}</div><p className="addr">{location.address}</p>{showLink(location.mapLink) && <a className="loc-maplink" href={location.mapLink!.href} target={location.mapLink!.external ? "_blank" : undefined} rel={location.mapLink!.external ? "noopener" : undefined} style={look(locations.typeStyle, "button")}>{location.mapLink!.label} <span aria-hidden="true">↗</span></a>}</div></article>)}</div></div></section>;
      case "global-businesses":
        return global && <section className={"section global-band" + divider} id="global"><div className="wrap"><span className="eyebrow eyebrow-on-black">{global.eyebrow}</span><h2 style={{ color: "var(--white)", fontSize: "1.6rem", marginTop: 16, maxWidth: "32ch" }}>{global.heading}</h2>{global.body ? <p className="home-global-intro">{global.body}</p> : null}<div className="principles-grid">{global.items.map((item) => <article className="principle" key={item.title}><div className="global-photo-sm" style={{ backgroundImage: item.image ? `url('${item.image.src}')` : undefined }} /><h4>{item.title}</h4>{item.body && <p>{item.body}</p>}{item.tags && <div className="chips">{item.tags.map((tag) => <span className="chip" key={tag}>{tag}</span>)}</div>}</article>)}</div></div></section>;
      case "news-updates":
        return newsUpdates && <section className={"section global-band" + divider} id="news-updates"><div className="wrap"><span className="eyebrow eyebrow-on-black">{newsUpdates.eyebrow}</span><div className="principles-grid">{newsUpdates.items.map((item) => <article className="principle" key={item.title}>{item.videoSrc ? <HomeVideoCard videoSrc={item.videoSrc} poster={item.image?.src} alt={item.image?.alt ?? item.title} /> : <div className="global-photo-sm" style={{ backgroundImage: item.image ? `url('${item.image.src}')` : undefined }} />}{item.link ? <h4><a href={item.link.href} target={item.link.external ? "_blank" : undefined} rel={item.link.external ? "noopener" : undefined}>{item.title}</a></h4> : <h4>{item.title}</h4>}{item.body && <p>{item.body}</p>}{item.tags && <div className="chips">{item.tags.map((tag) => <span className="chip" key={tag}>{tag}</span>)}</div>}</article>)}</div></div></section>;
      case "contact":
        return contact && !contact.form?.hidden && <section className="section lead" id="lead"><div className="wrap"><div className="lead-grid"><div><span className="eyebrow" style={look(contact.typeStyle, "eyebrow")}>{contact.eyebrow}</span><h2 style={look(contact.typeStyle, "heading")}>{contact.heading}</h2>{contact.body && <p style={look(contact.typeStyle, "body")}>{contact.body}</p>}</div><HomeLeadForm form={contact.form} /></div></div></section>;
      default:
        return null;
    }
  }

  /** The white band under the hero: the company text and the numbers as a table, in the saved order
   *  (the text first puts it on the left, the numbers first on the left). */
  function aboutBand(keys: string[]): ReactNode {
    const showText = keys.includes("about");
    const rows = keys.includes("group-metrics") ? (metrics?.items ?? []).filter((item) => !item.hidden && (item.value || item.label)) : [];
    const numbers = rows.length > 0;
    if (!showText && !numbers) return null;
    const knowMore = metrics && showLink(metrics.action)
      ? <a className="stat-know-more" href={metrics.action!.href} target="_blank" rel="noopener" style={look(metrics.typeStyle, "button")}>{metrics.action!.label} <span aria-hidden="true">→</span></a>
      : null;
    const text = showText ? <div className="about-left" key="about"><span className="eyebrow" style={look(about?.typeStyle, "eyebrow")}>{about?.eyebrow}</span><div className="eyebrow-rule" />{about?.heading ? <h2 style={look(about.typeStyle, "heading")}>{about.heading}</h2> : <h2 style={look(about?.typeStyle, "heading")}>{about?.body}</h2>}{about?.heading && about.body ? <p style={look(about.typeStyle, "body")}>{about.body}</p> : null}{numbers && knowMore && <div className="about-link">{knowMore}</div>}</div> : null;
    const table = numbers ? <div className="about-right" key="group-metrics"><div className="stat-table">{rows.map((item, index) => <div className={index === 0 ? "stat-row stat-row-lead" : "stat-row"} key={`${item.value}-${item.label}-${index}`}><div className="stat-label"><StatLabel text={item.label} /></div><div className="stat-value">{item.value}</div></div>)}</div>{metrics!.source && !metrics!.source.hidden && <div className="stat-footnote"><a href={metrics!.source.href} target="_blank" rel="noopener">{metrics!.source.label}</a></div>}{!showText && knowMore}</div> : null;
    return <section className="about" id="about"><div className="wrap"><div className={`about-platform${showText && numbers ? "" : " about-platform-single"}`}>
      {keys.map((key) => key === "about" ? text : table)}
    </div></div></section>;
  }

  return <TypeScope scale={document.type} scope="cms-home"><main className="page-home">
    {groups.map((keys, index) => <Fragment key={`${wrapperOf(keys)}-${index}`}>{band(keys, index > 0 && isDark(groups[index - 1]), index < groups.length - 1 && isDark(groups[index + 1]))}</Fragment>)}
  </main></TypeScope>;
}
