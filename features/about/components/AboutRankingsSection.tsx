import Link from "next/link";
import { ArrowRight, Clock, Flame, Trophy, Zap } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { ABOUT_TIME_CONTROL_LADDERS } from "@/features/about/components/aboutPageContent";
import type { ChessTimeControl } from "@/types/chess";

function renderTimeControlIcon(timeControl: ChessTimeControl) {
  switch (timeControl) {
    case "rapid":
      return <Clock className="size-5" aria-hidden="true" />;
    case "blitz":
      return <Zap className="size-5" aria-hidden="true" />;
    case "bullet":
      return <Flame className="size-5" aria-hidden="true" />;
  }
}

export function AboutRankingsSection() {
  return (
    <section
      id="rankings"
      aria-labelledby="about-rankings-heading"
      className="about-section-block about-section-tinted"
    >
      <PageContainer>
        <div className="about-section-header">
          <span className="about-section-kicker">03 · Official Rankings</span>
          <h2 id="about-rankings-heading" className="about-section-heading">
            Official Chess.com ratings, separated by time control.
          </h2>
          <p className="about-section-description">
            Games are played on{" "}
            <strong className="font-semibold text-on-surface">Chess.com</strong>
            . Chess232 uses your official Rapid, Blitz, and Bullet ratings as
            the source of truth and calculates your national standing across
            verified Sierra Leonean players—so specialists in every cadence get
            recognized.
          </p>
        </div>

        <div className="about-ladder-list">
          {ABOUT_TIME_CONTROL_LADDERS.map((timeControlLadder) => (
            <article
              key={timeControlLadder.timeControl}
              className="about-ladder-card"
            >
              <header className="about-ladder-card-head">
                <div className="about-ladder-identity">
                  <span className="about-ladder-icon-tile">
                    {renderTimeControlIcon(timeControlLadder.timeControl)}
                  </span>
                  <div className="about-ladder-title-group">
                    <div className="about-ladder-label-row">
                      <span className="about-ladder-index">
                        {timeControlLadder.indexLabel}
                      </span>
                      <h3 className="about-ladder-title">
                        {timeControlLadder.label}
                      </h3>
                    </div>
                    <span className="about-ladder-cadence">
                      {timeControlLadder.cadenceSummary}
                    </span>
                  </div>
                </div>
              </header>

              <p className="about-ladder-description">
                {timeControlLadder.description}
              </p>

              <footer className="about-ladder-card-footer">
                <Link
                  href={timeControlLadder.href}
                  className="about-ladder-link"
                >
                  <span>
                    View {timeControlLadder.label}
                    <span className="sr-only"> leaderboard</span>
                  </span>
                  <ArrowRight
                    className="size-4 about-inline-link-arrow"
                    aria-hidden="true"
                  />
                </Link>
              </footer>
            </article>
          ))}
        </div>
          
        {/* <div className="about-phase-two-strip">
          <div className="about-phase-two-icon" aria-hidden="true">
            <Trophy className="size-4" />
          </div>
          <p className="about-phase-two-copy">
            <strong className="font-semibold text-on-surface">
              Coming in Phase 2:
            </strong>{" "}
            Sierra Leone online arenas, Swiss championships, and Players of the
            Month honors.{" "}
            <Link href="/tournaments" className="about-text-link">
              Preview Tournaments
            </Link>
          </p>
        </div> */}
      </PageContainer>
    </section>
  );
}
