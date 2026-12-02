import { CheckCircle2 } from "lucide-react";
import { PageContainer } from "@/components/layout/PageContainer";
import { ABOUT_WORKFLOW_STEPS } from "@/features/about/components/aboutPageContent";

export function AboutWorkflowSection() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="about-workflow-heading"
      className="about-section-block"
    >
      <PageContainer>
        <div className="about-section-header">
          <h2 id="about-workflow-heading" className="about-section-heading">
            From your first move to the national ladder.
          </h2>
          <p className="about-section-description">
            Joining Chess232 takes under a minute. You keep playing on Chess.com
            while our automated sync translates your public ratings into Sierra
            Leone&apos;s unified standings.
          </p>
        </div>

        <div className="about-workflow-stage">
          <ol role="list" className="about-workflow-grid">
            {ABOUT_WORKFLOW_STEPS.map((workflowStep) => (
              <li key={workflowStep.stepNumber} className="about-workflow-item">
                <article className="about-workflow-card">
                  <header className="about-workflow-card-header">
                    <div className="about-workflow-meta-row" aria-hidden="true">
                      <span className="about-workflow-step-number">
                        {workflowStep.stepNumber}
                      </span>
                      <span className="about-workflow-coordinate">
                        {workflowStep.coordinateLabel}
                      </span>
                    </div>
                    <h3 className="about-workflow-card-title">
                      {workflowStep.title}
                    </h3>
                  </header>

                  <p className="about-workflow-card-description">
                    {workflowStep.description}
                  </p>

                  <footer className="about-workflow-card-footer">
                    {workflowStep.verificationCodePreview ? (
                      <div className="about-verification-code-preview">
                        <span className="sr-only">
                          Example verification code:{" "}
                        </span>
                        <code className="about-verification-code-token">
                          {workflowStep.verificationCodePreview}
                        </code>
                        <span className="about-verification-code-status">
                          <CheckCircle2
                            className="size-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span>Verified</span>
                        </span>
                      </div>
                    ) : (
                      <span className="about-workflow-card-badge">
                        {workflowStep.badgeLabel}
                      </span>
                    )}
                  </footer>
                </article>
              </li>
            ))}
          </ol>
        </div>
      </PageContainer>
    </section>
  );
}
