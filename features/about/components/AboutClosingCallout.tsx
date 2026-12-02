import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";

export function AboutClosingCallout() {
  return (
    <section
      aria-labelledby="about-closing-callout-heading"
      className="about-closing-section"
    >
      <PageContainer>
        <div className="about-closing-card">
          <div className="about-closing-checker-corner" aria-hidden="true" />

          <div className="about-closing-content-grid">
            <div className="about-closing-copy-column">
              <h2
                id="about-closing-callout-heading"
                className="about-closing-heading"
              >
                Ready to take your seat at the board?
              </h2>
              <p className="about-closing-description">
                Verify your Chess.com username in under a minute, sync your
                Rapid, Blitz, and Bullet history, and represent Sierra Leone on
                the national leaderboard.
              </p>
            </div>

            <div className="about-closing-action-column">
              <Link href="/join" className="about-primary-pill-cta">
                <span className="about-cta-label">Join the Community</span>
                <ArrowRight
                  className="size-4 about-cta-arrow"
                  aria-hidden="true"
                />
              </Link>
              <Link href="/leaderboard" className="about-secondary-pill-cta">
                <span className="about-cta-label">Explore Leaderboard</span>
              </Link>
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
