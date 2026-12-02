import Link from "next/link";
import { Globe, Scale, ShieldCheck, UserCheck } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import {
  ABOUT_COMMUNITY_CHARTER_ARTICLES,
  ABOUT_FREQUENTLY_ASKED_QUESTIONS,
  type AboutCharterArticle,
} from "@/features/about/components/aboutPageContent";

function renderCharterArticleIcon(
  iconName: AboutCharterArticle["iconName"]
) {
  switch (iconName) {
    case "shield-check":
      return <ShieldCheck className="size-5" aria-hidden="true" />;
    case "user-check":
      return <UserCheck className="size-5" aria-hidden="true" />;
    case "scale":
      return <Scale className="size-5" aria-hidden="true" />;
    case "globe":
      return <Globe className="size-5" aria-hidden="true" />;
  }
}

export function AboutGuidelinesAndFaqSection() {
  return (
    <section
      id="guidelines"
      aria-labelledby="about-guidelines-heading"
      className="about-section-block"
    >
      <PageContainer>
        <div className="about-section-header">
          <span className="about-section-kicker">04 · Community Charter</span>
          <h2 id="about-guidelines-heading" className="about-section-heading">
            Verification &amp; Community Guidelines
          </h2>
          <p className="about-section-description">
            Four plain-spoken standards keep Sierra Leone&apos;s national
            rankings trustworthy, fair, and welcoming for every player.
          </p>
        </div>

        <div className="about-charter-grid">
          {ABOUT_COMMUNITY_CHARTER_ARTICLES.map((charterArticle) => (
            <article
              key={charterArticle.articleNumber}
              className="about-charter-card"
            >
              <header className="about-charter-card-header">
                <span
                  className={
                    charterArticle.tone === "accent"
                      ? "about-charter-icon-tile about-charter-icon-tile-accent"
                      : "about-charter-icon-tile about-charter-icon-tile-primary"
                  }
                >
                  {renderCharterArticleIcon(charterArticle.iconName)}
                </span>
                <span className="about-charter-article-number">
                  {charterArticle.articleNumber}
                </span>
              </header>

              <h3 className="about-charter-card-title">
                {charterArticle.title}
              </h3>

              <p className="about-charter-card-description">
                {charterArticle.description}
              </p>
            </article>
          ))}
        </div>

        <div
          className="about-faq-region"
          aria-labelledby="about-faq-heading"
        >
          <div className="about-faq-header">
            <span className="about-section-kicker">Common Questions</span>
            <h3 id="about-faq-heading" className="about-faq-heading">
              Quick answers before you verify
            </h3>
          </div>

          <div className="about-faq-accordion">
            {ABOUT_FREQUENTLY_ASKED_QUESTIONS.map((faqItem) => (
              <details key={faqItem.identifier} className="about-faq-item">
                <summary className="about-faq-summary">
                  <span className="about-faq-summary-text">
                    {faqItem.question}
                  </span>
                </summary>
                <div className="about-faq-answer">
                  <p className="about-faq-answer-copy">{faqItem.answer}</p>
                  {faqItem.relatedLinkHref && faqItem.relatedLinkLabel ? (
                    <p className="about-faq-answer-link-row">
                      <Link
                        href={faqItem.relatedLinkHref}
                        className="about-text-link"
                      >
                        {faqItem.relatedLinkLabel}
                      </Link>
                    </p>
                  ) : null}
                </div>
              </details>
            ))}
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
