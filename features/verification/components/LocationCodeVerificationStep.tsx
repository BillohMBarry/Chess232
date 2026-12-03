"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import posthog from "posthog-js";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  LogIn,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";
import {
  useCountdownTimer,
  useDocumentVisibility,
  useServerClockOffsetMilliseconds,
} from "@/hooks/useCountdownTimer";
import {
  VERIFICATION_EXPIRING_SOON_THRESHOLD_SECONDS,
  VERIFICATION_MAX_ATTEMPTS_PER_CHALLENGE,
  VERIFICATION_MAX_AUTO_RETRY_ATTEMPTS,
  VERIFICATION_VERIFY_COOLDOWN_SECONDS,
  calculateNextAutoRetryDelaySeconds,
  formatAccessibleDurationText,
  type VerificationChallengeClientPayload,
  type VerificationOutcomeState,
} from "@/lib/verification/verificationTiming";
import type { VerificationProfileDraft } from "@/features/verification/components/ProfileDetailsStep";

interface LocationCodeVerificationStepProperties {
  challenge: VerificationChallengeClientPayload;
  profileDraft: VerificationProfileDraft;
  onChallengeUpdated: (
    updatedChallenge: VerificationChallengeClientPayload
  ) => void;
  onResetToStepOne: () => void;
}

type StepVerificationStatus =
  | "idle"
  | "checking"
  | "pending_propagation"
  | "verified"
  | "expired"
  | "attempts_exhausted"
  | "session_expired"
  | "error";

interface VerifyApiResponsePayload {
  success?: boolean;
  verified?: boolean;
  verificationState?: VerificationOutcomeState;
  error?: string;
  errorCode?: string;
  message?: string;
  retryAfterSeconds?: number;
  nextVerifyAvailableAt?: string | null;
  attemptCount?: number;
  maxAttempts?: number;
  currentObservedLocation?: string | null;
  serverNow?: string;
  redirectUrl?: string;
}

interface StartRegenerationResponsePayload {
  success?: boolean;
  error?: string;
  errorCode?: string;
  challengeId?: number;
  verificationCode?: string;
  createdAt?: string;
  expiresAt?: string;
  serverNow?: string;
  attemptCount?: number;
  maxAttempts?: number;
  nextVerifyAvailableAt?: string | null;
  lastObservedLocation?: string | null;
  chesscomProfilePreview?: {
    username: string;
    profileUrl: string;
  };
}

export function LocationCodeVerificationStep({
  challenge,
  profileDraft,
  onChallengeUpdated,
  onResetToStepOne,
}: LocationCodeVerificationStepProperties) {
  const router = useRouter();
  const { hasCopiedText, copyTextToClipboard } = useCopyToClipboard();

  const [latestServerNowIso, setLatestServerNowIso] = useState(
    challenge.serverNow
  );
  const [verificationStatus, setVerificationStatus] =
    useState<StepVerificationStatus>(() => {
      if (challenge.attemptCount >= challenge.maxAttempts) {
        return "attempts_exhausted";
      }
      if (challenge.attemptCount > 0 && challenge.nextVerifyAvailableAt) {
        return "pending_propagation";
      }
      return "idle";
    });
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [observedLocation, setObservedLocation] = useState<string | null>(
    challenge.lastObservedLocation
  );
  const [attemptCount, setAttemptCount] = useState<number>(
    challenge.attemptCount
  );
  const [cooldownTargetIso, setCooldownTargetIso] = useState<string | null>(
    challenge.nextVerifyAvailableAt
  );
  const [autoRetryTargetIso, setAutoRetryTargetIso] = useState<string | null>(
    null
  );
  const [autoRetryAttemptCount, setAutoRetryAttemptCount] = useState<number>(0);
  const [isAutoRetryPaused, setIsAutoRetryPaused] = useState<boolean>(false);
  const [isRegeneratingCode, setIsRegeneratingCode] = useState<boolean>(false);
  const [statusLiveAnnouncement, setStatusLiveAnnouncement] =
    useState<string>("");

  const isCheckInFlightReference = useRef<boolean>(false);

  const serverClockOffsetMilliseconds =
    useServerClockOffsetMilliseconds(latestServerNowIso);
  const isDocumentVisible = useDocumentVisibility();

  const codeCountdown = useCountdownTimer(
    challenge.expiresAt,
    serverClockOffsetMilliseconds,
    latestServerNowIso
  );

  const cooldownCountdown = useCountdownTimer(
    cooldownTargetIso,
    serverClockOffsetMilliseconds,
    latestServerNowIso
  );

  const autoRetryCountdown = useCountdownTimer(
    autoRetryTargetIso,
    serverClockOffsetMilliseconds,
    latestServerNowIso
  );

  const isCodeExpired =
    verificationStatus !== "verified" &&
    (codeCountdown.isExpired || verificationStatus === "expired");
  const isAttemptsExhausted =
    verificationStatus === "attempts_exhausted" ||
    attemptCount >= challenge.maxAttempts;
  const isChecking = verificationStatus === "checking";
  const isCooldownActive =
    Boolean(cooldownTargetIso) && cooldownCountdown.remainingSeconds > 0;
  const isExpiringSoon =
    !isCodeExpired &&
    codeCountdown.remainingSeconds <=
      VERIFICATION_EXPIRING_SOON_THRESHOLD_SECONDS;

  // Derived milestone text changes at most 3 times across 30 minutes so screen readers are never spammed every second
  const countdownMilestoneAnnouncement = isCodeExpired
    ? "Your verification code has expired. Generate a new verification code to continue."
    : codeCountdown.remainingSeconds <= 60
      ? `Your verification code expires in ${formatAccessibleDurationText(60)}.`
      : codeCountdown.remainingSeconds <=
          VERIFICATION_EXPIRING_SOON_THRESHOLD_SECONDS
        ? `Your verification code expires in ${formatAccessibleDurationText(300)}.`
        : "";

  const executeVerificationCheck = useCallback(
    async (triggerMode: "manual" | "automatic") => {
      if (isCheckInFlightReference.current || isCodeExpired) {
        return;
      }

      isCheckInFlightReference.current = true;
      setAutoRetryTargetIso(null);
      setVerificationStatus("checking");
      setStatusMessage(null);

      try {
        const apiResponse = await fetch("/api/verification/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ challengeId: challenge.challengeId }),
        });

        const responsePayload =
          (await apiResponse.json()) as VerifyApiResponsePayload;

        if (responsePayload.serverNow) {
          setLatestServerNowIso(responsePayload.serverNow);
        }

        if (typeof responsePayload.attemptCount === "number") {
          setAttemptCount(responsePayload.attemptCount);
        }

        if (responsePayload.currentObservedLocation !== undefined) {
          setObservedLocation(responsePayload.currentObservedLocation);
        }

        if (
          apiResponse.status === 401 ||
          responsePayload.errorCode === "SESSION_EXPIRED" ||
          responsePayload.verificationState === "session_expired"
        ) {
          const sessionMessage =
            responsePayload.error ??
            "Your sign-in session has expired. Please sign in again to continue.";
          setVerificationStatus("session_expired");
          setStatusMessage(sessionMessage);
          setAutoRetryTargetIso(null);
          return;
        }

        if (
          apiResponse.status === 410 ||
          responsePayload.verificationState === "expired"
        ) {
          setVerificationStatus("expired");
          setStatusMessage(
            responsePayload.error ??
              "Your verification code has expired. Generate a fresh code to continue."
          );
          setAutoRetryTargetIso(null);
          return;
        }

        if (responsePayload.verificationState === "attempts_exhausted") {
          setVerificationStatus("attempts_exhausted");
          setStatusMessage(
            responsePayload.error ??
              "Maximum verification checks reached for this code. Please generate a fresh verification code."
          );
          setAutoRetryTargetIso(null);
          return;
        }

        if (
          apiResponse.ok &&
          responsePayload.success &&
          (responsePayload.verified ||
            responsePayload.verificationState === "verified")
        ) {
          setVerificationStatus("verified");
          setStatusMessage(
            "Chess.com account verified! Redirecting to your public profile..."
          );
          setStatusLiveAnnouncement(
            "Chess.com account verified. Redirecting to your public profile."
          );
          posthog.capture("account_verified", {
            verification_trigger: triggerMode,
            verification_attempts: responsePayload.attemptCount ?? attemptCount,
          });
          router.push(
            responsePayload.redirectUrl ??
              `/players/${challenge.chesscomUsername}`
          );
          router.refresh();
          return;
        }

        if (
          responsePayload.verificationState === "pending_propagation" ||
          responsePayload.verificationState === "cooldown_active"
        ) {
          const serverReferenceMilliseconds = responsePayload.serverNow
            ? Date.parse(responsePayload.serverNow)
            : Date.now() + serverClockOffsetMilliseconds;
          const safeReferenceMilliseconds = Number.isNaN(
            serverReferenceMilliseconds
          )
            ? Date.now() + serverClockOffsetMilliseconds
            : serverReferenceMilliseconds;

          const serverCooldownSeconds =
            responsePayload.retryAfterSeconds ??
            VERIFICATION_VERIFY_COOLDOWN_SECONDS;
          const resolvedCooldownIso =
            responsePayload.nextVerifyAvailableAt ??
            new Date(
              safeReferenceMilliseconds + serverCooldownSeconds * 1000
            ).toISOString();

          setCooldownTargetIso(resolvedCooldownIso);
          setVerificationStatus("pending_propagation");
          setStatusMessage(
            responsePayload.message ??
              responsePayload.error ??
              "Chess.com has not shown the code in your public Location field yet."
          );

          const nextAutoRetryCount =
            triggerMode === "automatic"
              ? autoRetryAttemptCount + 1
              : autoRetryAttemptCount;
          if (triggerMode === "automatic") {
            setAutoRetryAttemptCount(nextAutoRetryCount);
          }

          const updatedAttemptTotal =
            responsePayload.attemptCount ?? attemptCount;
          const canScheduleNextAutoRetry =
            !isAutoRetryPaused &&
            nextAutoRetryCount < VERIFICATION_MAX_AUTO_RETRY_ATTEMPTS &&
            updatedAttemptTotal < challenge.maxAttempts;

          if (canScheduleNextAutoRetry) {
            const nextDelaySeconds = calculateNextAutoRetryDelaySeconds(
              nextAutoRetryCount + 1,
              serverCooldownSeconds
            );
            const nextAutoRetryIso = new Date(
              safeReferenceMilliseconds + nextDelaySeconds * 1000
            ).toISOString();
            setAutoRetryTargetIso(nextAutoRetryIso);

            if (triggerMode === "manual") {
              setStatusLiveAnnouncement(
                `Verification code is not visible on Chess.com yet. Automatic re-check scheduled in ${formatAccessibleDurationText(nextDelaySeconds)}.`
              );
            }
          } else {
            setAutoRetryTargetIso(null);
            if (nextAutoRetryCount >= VERIFICATION_MAX_AUTO_RETRY_ATTEMPTS) {
              setStatusLiveAnnouncement(
                "Automatic re-checks paused after reaching the auto-check limit. You can still click Check Again manually."
              );
            }
          }
          return;
        }

        // Genuine failure (Chess.com 429, 502, 503, 404, or unexpected error)
        if (responsePayload.retryAfterSeconds) {
          const retryTargetIso = new Date(
            Date.now() +
              serverClockOffsetMilliseconds +
              responsePayload.retryAfterSeconds * 1000
          ).toISOString();
          setCooldownTargetIso(retryTargetIso);
        }

        setVerificationStatus("error");
        setStatusMessage(
          responsePayload.error ??
            "Could not contact Chess.com right now. Please try again in a moment."
        );
      } catch {
        setVerificationStatus("error");
        setStatusMessage(
          "Network error while contacting Chess.com. Please try again in a moment."
        );
      } finally {
        isCheckInFlightReference.current = false;
      }
    },
    [
      attemptCount,
      autoRetryAttemptCount,
      challenge.challengeId,
      challenge.chesscomUsername,
      challenge.maxAttempts,
      isAutoRetryPaused,
      isCodeExpired,
      router,
      serverClockOffsetMilliseconds,
    ]
  );

  // Schedule bounded automatic retries only when waiting for Chess.com cache refresh and tab is active
  useEffect(() => {
    const shouldScheduleAutoRetry =
      verificationStatus === "pending_propagation" &&
      Boolean(autoRetryTargetIso) &&
      !isAutoRetryPaused &&
      isDocumentVisible &&
      !isCodeExpired &&
      !isAttemptsExhausted &&
      autoRetryAttemptCount < VERIFICATION_MAX_AUTO_RETRY_ATTEMPTS;

    if (!shouldScheduleAutoRetry || !autoRetryTargetIso) {
      return;
    }

    const adjustedNowMilliseconds = Date.now() + serverClockOffsetMilliseconds;
    const autoRetryTargetMilliseconds = Date.parse(autoRetryTargetIso);
    const cooldownTargetMilliseconds = cooldownTargetIso
      ? Date.parse(cooldownTargetIso)
      : 0;
    const effectiveTargetMilliseconds = Math.max(
      Number.isNaN(autoRetryTargetMilliseconds)
        ? adjustedNowMilliseconds
        : autoRetryTargetMilliseconds,
      Number.isNaN(cooldownTargetMilliseconds) ? 0 : cooldownTargetMilliseconds
    );
    const delayMilliseconds = Math.max(
      250,
      effectiveTargetMilliseconds - adjustedNowMilliseconds
    );

    const retryTimerIdentifier = window.setTimeout(() => {
      void executeVerificationCheck("automatic");
    }, delayMilliseconds);

    return () => {
      window.clearTimeout(retryTimerIdentifier);
    };
  }, [
    autoRetryAttemptCount,
    autoRetryTargetIso,
    cooldownTargetIso,
    executeVerificationCheck,
    isAttemptsExhausted,
    isAutoRetryPaused,
    isCodeExpired,
    isDocumentVisible,
    serverClockOffsetMilliseconds,
    verificationStatus,
  ]);

  const handleManualVerifyClick = () => {
    if (
      isChecking ||
      isCooldownActive ||
      isCodeExpired ||
      isAttemptsExhausted ||
      verificationStatus === "verified"
    ) {
      return;
    }

    void executeVerificationCheck("manual");
  };

  const handleToggleAutoRetry = () => {
    if (isAutoRetryPaused) {
      setIsAutoRetryPaused(false);
      if (
        verificationStatus === "pending_propagation" &&
        autoRetryAttemptCount < VERIFICATION_MAX_AUTO_RETRY_ATTEMPTS &&
        !isCodeExpired &&
        !isAttemptsExhausted
      ) {
        const nextDelaySeconds = calculateNextAutoRetryDelaySeconds(
          autoRetryAttemptCount + 1,
          Math.max(
            cooldownCountdown.remainingSeconds,
            VERIFICATION_VERIFY_COOLDOWN_SECONDS
          )
        );
        const resumedTargetIso = new Date(
          Date.now() + serverClockOffsetMilliseconds + nextDelaySeconds * 1000
        ).toISOString();
        setAutoRetryTargetIso(resumedTargetIso);
        setStatusLiveAnnouncement(
          `Automatic checks resumed. Next check in ${formatAccessibleDurationText(nextDelaySeconds)}.`
        );
      }
      return;
    }

    setIsAutoRetryPaused(true);
    setAutoRetryTargetIso(null);
    setStatusLiveAnnouncement(
      "Automatic checks paused. Click Check Again whenever you are ready."
    );
  };

  const handleRegenerateVerificationCode = async () => {
    if (isRegeneratingCode) {
      return;
    }

    const canRegenerateInPlace =
      profileDraft.fullName.trim().length >= 2 &&
      profileDraft.city.trim().length >= 2 &&
      (profileDraft.chesscomUsername.trim().length >= 3 ||
        challenge.chesscomUsername.trim().length >= 3);

    if (!canRegenerateInPlace) {
      onResetToStepOne();
      return;
    }

    setIsRegeneratingCode(true);
    setStatusMessage(null);

    try {
      const apiResponse = await fetch("/api/verification/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: profileDraft.fullName,
          city: profileDraft.city,
          regionType: profileDraft.regionType,
          chesscomUsername:
            profileDraft.chesscomUsername.trim() || challenge.chesscomUsername,
          regenerateCode: true,
        }),
      });

      const responsePayload =
        (await apiResponse.json()) as StartRegenerationResponsePayload;

      if (
        apiResponse.status === 401 ||
        responsePayload.errorCode === "SESSION_EXPIRED"
      ) {
        setVerificationStatus("session_expired");
        setStatusMessage(
          responsePayload.error ??
            "Your sign-in session has expired. Please sign in again to generate a fresh code."
        );
        return;
      }

      if (
        !apiResponse.ok ||
        !responsePayload.success ||
        !responsePayload.challengeId ||
        !responsePayload.verificationCode ||
        !responsePayload.expiresAt
      ) {
        setVerificationStatus("error");
        setStatusMessage(
          responsePayload.error ??
            "Could not generate a fresh verification code right now. Please try again."
        );
        return;
      }

      const fallbackServerNow = new Date().toISOString();
      posthog.capture("verification_code_regenerated");
      onChallengeUpdated({
        challengeId: responsePayload.challengeId,
        verificationCode: responsePayload.verificationCode,
        createdAt: responsePayload.createdAt ?? fallbackServerNow,
        expiresAt: responsePayload.expiresAt,
        serverNow: responsePayload.serverNow ?? fallbackServerNow,
        chesscomUsername: challenge.chesscomUsername,
        displayUsername:
          responsePayload.chesscomProfilePreview?.username ??
          challenge.displayUsername,
        profileUrl:
          responsePayload.chesscomProfilePreview?.profileUrl ??
          challenge.profileUrl,
        attemptCount: responsePayload.attemptCount ?? 0,
        maxAttempts:
          responsePayload.maxAttempts ??
          VERIFICATION_MAX_ATTEMPTS_PER_CHALLENGE,
        nextVerifyAvailableAt: responsePayload.nextVerifyAvailableAt ?? null,
        lastObservedLocation: responsePayload.lastObservedLocation ?? null,
      });
    } catch {
      setVerificationStatus("error");
      setStatusMessage(
        "Network error while generating a new verification code. Please retry."
      );
    } finally {
      setIsRegeneratingCode(false);
    }
  };

  const requiresNewCode = isCodeExpired || isAttemptsExhausted;
  const isVerifyActionTemporarilyBlocked =
    isChecking || isCooldownActive || verificationStatus === "verified";
  const hasReachedAutoRetryCap =
    autoRetryAttemptCount >= VERIFICATION_MAX_AUTO_RETRY_ATTEMPTS;

  const verifyButtonStatusDescription = isChecking
    ? "Checking your public Chess.com profile for the verification code."
    : isCooldownActive
      ? `Waiting ${formatAccessibleDurationText(cooldownCountdown.remainingSeconds)} before the next check to respect Chess.com rate limits.`
      : undefined;

  return (
    <div className="flex flex-col gap-6">
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {countdownMilestoneAnnouncement}
      </div>
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {statusLiveAnnouncement}
      </div>

      <div className="rounded-[8px] border border-outline-variant bg-surface-container-low p-5 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-label type-label-sm uppercase tracking-wider text-on-surface-variant">
            Your Temporary Verification Code
          </span>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border font-mono type-mono-sm ${
              isCodeExpired
                ? "bg-error-container border-error/30 text-on-error-container"
                : isExpiringSoon
                  ? "bg-accent-container border-accent/40 text-on-accent-container"
                  : "bg-surface-container-high border-outline-variant text-on-surface-variant"
            }`}
          >
            <Clock className="size-3.5 shrink-0" aria-hidden="true" />
            {isCodeExpired ? (
              <span>Code expired</span>
            ) : (
              <span>
                Expires in{" "}
                <time dateTime={codeCountdown.isoDuration}>
                  {codeCountdown.formattedTimeRemaining}
                </time>
              </span>
            )}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <code
            className={`font-mono type-mono-lg tracking-wide select-all ${
              isCodeExpired
                ? "text-on-surface-variant line-through"
                : "text-primary"
            }`}
          >
            {challenge.verificationCode}
          </code>
          <Button
            type="button"
            variant="outline"
            aria-disabled={isCodeExpired}
            onClick={() => {
              if (!isCodeExpired) {
                void copyTextToClipboard(challenge.verificationCode);
                posthog.capture("verification_code_copied");
              }
            }}
            className={`h-9 px-4 rounded-[6px] border-outline-variant bg-surface-container text-on-surface hover:bg-surface-container-high font-label type-label-md shadow-none ${
              isCodeExpired ? "opacity-50 cursor-not-allowed" : ""
            }`}
          >
            {hasCopiedText ? (
              <>
                <Check className="size-4 text-success" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="size-4" aria-hidden="true" />
                <span>Copy Code</span>
              </>
            )}
          </Button>
        </div>

        <p className="font-body type-body-sm text-on-surface-variant">
          Claiming Chess.com account{" "}
          <span className="font-mono text-on-surface">
            @{challenge.displayUsername}
          </span>
          {attemptCount > 0 ? (
            <>
              {" "}
              · Checks used:{" "}
              <span className="font-mono text-on-surface">
                {attemptCount}/{challenge.maxAttempts}
              </span>
            </>
          ) : null}
          .
        </p>
      </div>

      <ol className="flex flex-col gap-3 font-body type-body-md text-on-surface list-decimal list-inside">
        <li>
          Open your{" "}
          <a
            href="https://www.chess.com/settings"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-label text-primary underline underline-offset-4 hover:text-secondary"
          >
            <span>Chess.com Profile Settings</span>
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
          .
        </li>
        <li>
          Paste{" "}
          <code className="px-1.5 py-0.5 rounded-[4px] bg-surface-container-high font-mono type-mono-sm text-on-surface">
            {challenge.verificationCode}
          </code>{" "}
          into your <strong>Location</strong> field and click{" "}
          <strong>Save</strong>.
        </li>
        <li>
          Return here and click{" "}
          <strong>Verify My Chess.com Account</strong>. If Chess.com&apos;s
          public cache is still refreshing, we&apos;ll automatically re-check
          until it appears.
        </li>
      </ol>

      {verificationStatus === "pending_propagation" && !requiresNewCode ? (
        <div className="rounded-[6px] border border-accent/40 bg-accent-container/60 p-4 text-on-accent-container flex flex-col gap-3">
          <div className="flex items-start gap-2.5">
            <Clock className="size-4 mt-0.5 shrink-0" aria-hidden="true" />
            <div className="flex flex-col gap-1">
              <p className="font-label type-label-md">
                Waiting for Chess.com to refresh your public profile
              </p>
              <p className="font-body type-body-sm">
                {statusMessage ??
                  "Chess.com has not reflected your Location update yet. Public profile edits typically propagate within 30 seconds to a few minutes."}
              </p>
              <p className="font-body type-body-sm">
                Currently observed on Chess.com:{" "}
                <span className="font-mono type-mono-sm">
                  {observedLocation && observedLocation.trim().length > 0
                    ? `"${observedLocation}"`
                    : "(empty)"}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-accent/25">
            <span className="font-body type-body-sm">
              {hasReachedAutoRetryCap ? (
                "Automatic checks paused after 8 tries. Click Check Again anytime while your code is active."
              ) : isAutoRetryPaused ? (
                "Automatic re-checks paused. You can resume or click Check Again manually."
              ) : !isDocumentVisible ? (
                "Automatic re-checks paused while this tab is in the background."
              ) : autoRetryTargetIso && autoRetryCountdown.remainingSeconds > 0 ? (
                <>
                  Next automatic check in{" "}
                  <time
                    dateTime={autoRetryCountdown.isoDuration}
                    className="font-mono type-mono-sm"
                  >
                    {autoRetryCountdown.formattedTimeRemaining}
                  </time>{" "}
                  (auto-check {autoRetryAttemptCount + 1} of{" "}
                  {VERIFICATION_MAX_AUTO_RETRY_ATTEMPTS})
                </>
              ) : (
                "Preparing next automatic check..."
              )}
            </span>

            {!hasReachedAutoRetryCap ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleToggleAutoRetry}
                className="h-8 px-3 rounded-[4px] border-accent/40 bg-surface-container text-on-surface hover:bg-surface-container-high font-label type-label-sm shadow-none"
              >
                {isAutoRetryPaused ? (
                  <>
                    <Play className="size-3.5" aria-hidden="true" />
                    <span>Resume auto-check</span>
                  </>
                ) : (
                  <>
                    <Pause className="size-3.5" aria-hidden="true" />
                    <span>Pause auto-check</span>
                  </>
                )}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {verificationStatus === "verified" ? (
        <Alert className="bg-success-container border-success/30 text-on-success-container rounded-[6px]">
          <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
          <AlertDescription className="font-body type-body-sm text-on-success-container">
            {statusMessage ??
              "Chess.com account verified! Redirecting to your public profile..."}
          </AlertDescription>
        </Alert>
      ) : null}

      {requiresNewCode ? (
        <Alert
          role="alert"
          className="bg-error-container border-error/30 text-on-error-container rounded-[6px]"
        >
          <AlertCircle className="size-4 text-error" aria-hidden="true" />
          <AlertDescription className="font-body type-body-sm text-on-error-container">
            {isCodeExpired
              ? "This verification code expired after 30 minutes. Generate a fresh code below without re-entering your profile details."
              : statusMessage ??
                "You have reached the maximum verification checks for this code. Generate a fresh code below to continue."}
          </AlertDescription>
        </Alert>
      ) : null}

      {verificationStatus === "session_expired" ? (
        <Alert
          role="alert"
          className="bg-error-container border-error/30 text-on-error-container rounded-[6px]"
        >
          <AlertCircle className="size-4 text-error" aria-hidden="true" />
          <AlertDescription className="font-body type-body-sm text-on-error-container flex flex-col gap-3">
            <span>
              {statusMessage ??
                "Your sign-in session has expired. Please sign in again to continue."}
            </span>
            <div>
              <Button
                asChild
                size="sm"
                className="h-9 px-4 rounded-[6px] bg-primary text-on-primary hover:bg-secondary font-label type-label-md"
              >
                <Link href="/sign-in?redirect_url=/join">
                  <LogIn className="size-4" aria-hidden="true" />
                  <span>Sign in to continue</span>
                </Link>
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      ) : null}

      {verificationStatus === "error" && statusMessage && !requiresNewCode ? (
        <Alert
          role="alert"
          className="bg-error-container border-error/30 text-on-error-container rounded-[6px]"
        >
          <AlertCircle className="size-4 text-error" aria-hidden="true" />
          <AlertDescription className="font-body type-body-sm text-on-error-container">
            {statusMessage}
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-col gap-2 pt-1">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {requiresNewCode ? (
            <Button
              type="button"
              aria-disabled={isRegeneratingCode}
              aria-busy={isRegeneratingCode}
              onClick={handleRegenerateVerificationCode}
              className={`h-11 px-6 rounded-[6px] bg-primary text-on-primary hover:bg-secondary font-label type-label-lg ${
                isRegeneratingCode ? "opacity-70 cursor-not-allowed" : ""
              }`}
            >
              {isRegeneratingCode ? (
                <>
                  <Loader2
                    className="size-4 motion-safe:animate-spin"
                    aria-hidden="true"
                  />
                  <span>Generating fresh code...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="size-4" aria-hidden="true" />
                  <span>Generate New Verification Code</span>
                </>
              )}
            </Button>
          ) : (
            <Button
              type="button"
              aria-disabled={isVerifyActionTemporarilyBlocked}
              aria-busy={isChecking}
              aria-describedby={
                verifyButtonStatusDescription
                  ? "verify-action-status-description"
                  : undefined
              }
              onClick={handleManualVerifyClick}
              className={`h-11 px-6 rounded-[6px] bg-primary text-on-primary hover:bg-secondary font-label type-label-lg ${
                isVerifyActionTemporarilyBlocked
                  ? "opacity-65 cursor-not-allowed hover:bg-primary"
                  : ""
              }`}
            >
              {isChecking ? (
                <>
                  <Loader2
                    className="size-4 motion-safe:animate-spin"
                    aria-hidden="true"
                  />
                  <span>Checking Chess.com profile...</span>
                </>
              ) : isCooldownActive ? (
                <>
                  <Clock className="size-4" aria-hidden="true" />
                  <span>
                    Check Again in {cooldownCountdown.formattedTimeRemaining}
                  </span>
                </>
              ) : verificationStatus === "pending_propagation" ? (
                <>
                  <RefreshCw className="size-4" aria-hidden="true" />
                  <span>Check Again Now</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="size-4" aria-hidden="true" />
                  <span>Verify My Chess.com Account</span>
                </>
              )}
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            disabled={isChecking || isRegeneratingCode}
            onClick={onResetToStepOne}
            className="h-11 px-5 rounded-[6px] border-outline-variant bg-surface-container text-on-surface hover:bg-surface-container-high font-label type-label-md shadow-none"
          >
            Change Chess.com Username
          </Button>
        </div>

        {verifyButtonStatusDescription ? (
          <p
            id="verify-action-status-description"
            className="font-body type-body-sm text-on-surface-variant"
          >
            {verifyButtonStatusDescription}
          </p>
        ) : null}
      </div>
    </div>
  );
}
