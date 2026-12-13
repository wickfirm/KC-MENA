import Link from "next/link";
import type { BusinessCallout, BusinessDetailContent } from "@/lib/business-detail-content";

const ARROW = (
  <svg width="13" height="9" viewBox="0 0 14 10" fill="none" aria-hidden="true">
    <path d="M1 5H13M13 5L9 1M13 5L9 9" stroke="currentColor" strokeWidth="1.2" />
  </svg>
);

type Props = {
  callouts: BusinessCallout[];
  /** "side-by-side" (the default): distinct cards in one band. "stacked": each callout in its own band. */
  layout?: "side-by-side" | "stacked";
  locations?: BusinessDetailContent["locations"];
};

/**
 * The callouts of a business page (Global Business: the map and the investor-relations links).
 * Side by side they read as two different things: the first a dark card, the second a light one.
 */
export default function BusinessCalloutBand({ callouts, layout = "side-by-side", locations }: Props) {
  const shown = callouts.filter((callout) => !callout.hidden);
  if (!shown.length) return null;
  if (layout === "stacked") return <>{shown.map((callout, index) => <StackedCallout key={index} callout={callout} locations={locations} />)}</>;
  return (
    <section className="section callout-band">
      <div className="wrap">
        <div className={shown.length > 1 ? "callout-grid" : "callout-grid callout-grid-single"}>
          {shown.map((callout, index) => (
            <article className={index % 2 === 0 ? "callout-card callout-card-dark" : "callout-card"} key={index}>
              <span className="eyebrow">{callout.eyebrow}</span>
              <h2>{callout.heading}</h2>
              <p>{callout.body}</p>
              <Link href={callout.href} className="btn btn-solid" target="_blank" rel="noreferrer" style={index % 2 === 0 ? { background: "var(--white)", color: "var(--black)" } : undefined}>
                {callout.label} {ARROW}
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/** One callout in its own band, in the delivered layout of its variant:
 *  "map" (with the location strip), "ir" (text left, button right), or a plain text block. */
function StackedCallout({ callout, locations }: { callout: BusinessCallout; locations?: BusinessDetailContent["locations"] }) {
  if (callout.variant === "map") {
    return (
      <section className="section global-map-cta" style={{ paddingTop: 72, paddingBottom: 56 }}>
        <div className="wrap">
          <div className="head">
            <span className="eyebrow">{callout.eyebrow}</span>
            <h2>{callout.heading}</h2>
            <p className="intro-reg" style={{ marginTop: 16 }}>{callout.body}</p>
            {locations && locations.length > 0 && (
              <div className="global-location-strip" aria-label="Global business locations">
                {locations.map((location) => (
                  <div className="global-location-card" key={location.city}>
                    <div className="global-location-photo">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={location.image} alt={`${location.city}, ${location.country}`} loading="lazy" />
                    </div>
                    <span>{location.country}</span>
                    <strong>{location.city}</strong>
                    <p>{location.line}</p>
                    {location.mapLabel && <a href={location.mapUrl} target="_blank" rel="noopener">{location.mapLabel}</a>}
                  </div>
                ))}
              </div>
            )}
            <Link href={callout.href} className="btn btn-solid" style={{ marginTop: 26 }} target="_blank" rel="noreferrer">
              {callout.label} {ARROW}
            </Link>
          </div>
        </div>
      </section>
    );
  }
  if (callout.variant === "ir") {
    return (
      <section className="section ir-redirect" style={{ paddingTop: 40 }}>
        <div className="wrap">
          <div className="ir-grid">
            <div>
              <span className="eyebrow">{callout.eyebrow}</span>
              <h2 style={{ marginTop: 14 }}>{callout.heading}</h2>
              <p className="intro-reg" style={{ marginTop: 16 }}>{callout.body}</p>
            </div>
            <div className="ir-cta">
              <Link href={callout.href} className="btn btn-solid" target="_blank" rel="noreferrer">
                {callout.label} {ARROW}
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }
  return (
    <section className="section" style={{ background: "var(--grey-1)" }}>
      <div className="wrap">
        <span className="eyebrow">{callout.eyebrow}</span>
        <h2 style={{ marginTop: 12 }}>{callout.heading}</h2>
        <p style={{ maxWidth: 650, marginTop: 12 }}>{callout.body}</p>
        <Link href={callout.href} className="btn btn-outline" target="_blank" rel="noreferrer" style={{ marginTop: 22 }}>
          {callout.label}
        </Link>
      </div>
    </section>
  );
}
