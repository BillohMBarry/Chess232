import { PageContainer } from "@/components/layout/PageContainer";
import {
  ABOUT_MANIFESTO_PILLARS,
  ABOUT_SIERRA_LEONE_REGIONS,
} from "@/features/about/components/aboutPageContent";

export function AboutManifestoBand() {
  return (
    <section
      id="manifesto"
      aria-labelledby="about-manifesto-heading"
      className="about-manifesto-band"
    >
      <PageContainer>
        <div className="about-manifesto-grid">
          <div className="about-manifesto-story">
            <span className="about-section-kicker about-section-kicker-on-dark">
              01 · Why Chess232
            </span>

            <h2 id="about-manifesto-heading" className="about-manifesto-heading">
              Play on Chess.com. Stand for Sierra Leone.
            </h2>

            <p className="about-manifesto-copy">
              Named after Sierra Leone&apos;s{" "}
              <span className="about-manifesto-code-inline">+232</span>{" "}
              international calling code, Chess232 gives Salone chess players a
              shared home where every rated game carries national pride. Strong
              players are already grinding Rapid, Blitz, and Bullet every day on
              Chess.com—we bring those scattered boards together onto one
              credible, verified ladder.
            </p>

            <div className="about-manifesto-regions">
              <span className="about-manifesto-regions-label">
                Representing
              </span>
              <ul className="about-manifesto-region-list">
                {ABOUT_SIERRA_LEONE_REGIONS.map((regionName) => (
                  <li key={regionName} className="about-manifesto-region-chip">
                    {regionName}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <ol className="about-manifesto-pillar-list">
            {ABOUT_MANIFESTO_PILLARS.map((manifestoPillar) => (
              <li
                key={manifestoPillar.indexLabel}
                className="about-manifesto-pillar-item"
              >
                <span
                  className="about-manifesto-pillar-index"
                  aria-hidden="true"
                >
                  {manifestoPillar.indexLabel}
                </span>
                <div className="about-manifesto-pillar-copy">
                  <h3 className="about-manifesto-pillar-title">
                    {manifestoPillar.title}
                  </h3>
                  <p className="about-manifesto-pillar-description">
                    {manifestoPillar.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </PageContainer>
    </section>
  );
}
