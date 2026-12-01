export const VERIFICATION_CODE_EXPIRY_MINUTES = 30;
export const VERIFICATION_VERIFY_COOLDOWN_SECONDS = 20;
export const VERIFICATION_MAX_ATTEMPTS_PER_CHALLENGE = 20;
export const VERIFICATION_AUTO_RETRY_SCHEDULE_SECONDS = [20, 30, 45, 60] as const;
export const VERIFICATION_MAX_AUTO_RETRY_ATTEMPTS = 8;
export const VERIFICATION_START_COOLDOWN_SECONDS = 30;
export const VERIFICATION_START_MAX_CHALLENGES_PER_HOUR = 6;
export const VERIFICATION_EXPIRING_SOON_THRESHOLD_SECONDS = 300;

export type VerificationOutcomeState =
  | "verified"
  | "pending_propagation"
  | "cooldown_active"
  | "attempts_exhausted"
  | "expired"
  | "session_expired";

export interface VerificationChallengeClientPayload {
  challengeId: number;
  verificationCode: string;
  createdAt: string;
  expiresAt: string;
  serverNow: string;
  chesscomUsername: string;
  displayUsername: string;
  profileUrl: string;
  attemptCount: number;
  maxAttempts: number;
  nextVerifyAvailableAt: string | null;
  lastObservedLocation: string | null;
}

interface DurationFormatInput {
  minutes?: number;
  seconds?: number;
}

interface DurationFormatInstance {
  format: (duration: DurationFormatInput) => string;
}

interface DurationFormatConstructor {
  new (
    locales?: string | string[],
    options?: {
      style?: "long" | "short" | "narrow" | "digital";
      secondsDisplay?: "auto" | "always";
    }
  ): DurationFormatInstance;
}

function getRuntimeDurationFormatConstructor(): DurationFormatConstructor | null {
  const intlWithOptionalDurationFormat = Intl as typeof Intl & {
    DurationFormat?: DurationFormatConstructor;
  };

  return typeof intlWithOptionalDurationFormat.DurationFormat === "function"
    ? intlWithOptionalDurationFormat.DurationFormat
    : null;
}

export function calculateServerClockOffsetMilliseconds(
  serverNowIsoTimestamp: string | null | undefined,
  clientNowMilliseconds = Date.now()
): number {
  if (!serverNowIsoTimestamp) {
    return 0;
  }

  const parsedServerMilliseconds = Date.parse(serverNowIsoTimestamp);
  if (Number.isNaN(parsedServerMilliseconds)) {
    return 0;
  }

  return parsedServerMilliseconds - clientNowMilliseconds;
}

export function calculateRemainingSecondsFromIso(
  targetIsoTimestamp: string | null | undefined,
  referenceNowMilliseconds = Date.now()
): number {
  if (!targetIsoTimestamp) {
    return 0;
  }

  const targetMilliseconds = Date.parse(targetIsoTimestamp);
  if (Number.isNaN(targetMilliseconds)) {
    return 0;
  }

  const remainingMilliseconds = targetMilliseconds - referenceNowMilliseconds;
  if (remainingMilliseconds <= 0) {
    return 0;
  }

  return Math.ceil(remainingMilliseconds / 1000);
}

export function calculateNextVerifyAvailableAtIso(
  lastAttemptAtIsoTimestamp: string | null | undefined,
  cooldownSeconds = VERIFICATION_VERIFY_COOLDOWN_SECONDS,
  referenceNowMilliseconds = Date.now()
): string | null {
  if (!lastAttemptAtIsoTimestamp) {
    return null;
  }

  const lastAttemptMilliseconds = Date.parse(lastAttemptAtIsoTimestamp);
  if (Number.isNaN(lastAttemptMilliseconds)) {
    return null;
  }

  const nextAvailableMilliseconds =
    lastAttemptMilliseconds + cooldownSeconds * 1000;
  if (nextAvailableMilliseconds <= referenceNowMilliseconds) {
    return null;
  }

  return new Date(nextAvailableMilliseconds).toISOString();
}

export function calculateNextAutoRetryDelaySeconds(
  autoRetryAttemptNumber: number,
  minimumServerRetrySeconds = VERIFICATION_VERIFY_COOLDOWN_SECONDS
): number {
  const clampedScheduleIndex = Math.max(
    0,
    Math.min(
      autoRetryAttemptNumber - 1,
      VERIFICATION_AUTO_RETRY_SCHEDULE_SECONDS.length - 1
    )
  );
  const scheduledDelaySeconds =
    VERIFICATION_AUTO_RETRY_SCHEDULE_SECONDS[clampedScheduleIndex];
  const safeMinimumServerSeconds = Math.max(
    VERIFICATION_VERIFY_COOLDOWN_SECONDS,
    Math.ceil(minimumServerRetrySeconds)
  );

  return Math.max(scheduledDelaySeconds, safeMinimumServerSeconds);
}

export function formatCountdownMinutesAndSeconds(
  remainingSeconds: number
): string {
  const safeRemainingSeconds = Math.max(0, Math.floor(remainingSeconds));
  const wholeMinutes = Math.floor(safeRemainingSeconds / 60);
  const remainderSeconds = safeRemainingSeconds % 60;

  return `${String(wholeMinutes).padStart(2, "0")}:${String(
    remainderSeconds
  ).padStart(2, "0")}`;
}

export function formatIsoDurationSeconds(remainingSeconds: number): string {
  const safeRemainingSeconds = Math.max(0, Math.floor(remainingSeconds));
  const wholeMinutes = Math.floor(safeRemainingSeconds / 60);
  const remainderSeconds = safeRemainingSeconds % 60;

  if (wholeMinutes > 0 && remainderSeconds > 0) {
    return `PT${wholeMinutes}M${remainderSeconds}S`;
  }

  if (wholeMinutes > 0) {
    return `PT${wholeMinutes}M`;
  }

  return `PT${remainderSeconds}S`;
}

export function formatAccessibleDurationText(remainingSeconds: number): string {
  const safeRemainingSeconds = Math.max(0, Math.floor(remainingSeconds));
  const wholeMinutes = Math.floor(safeRemainingSeconds / 60);
  const remainderSeconds = safeRemainingSeconds % 60;

  const DurationFormatConstructor = getRuntimeDurationFormatConstructor();
  if (DurationFormatConstructor) {
    const durationFormatInstance = new DurationFormatConstructor("en-US", {
      style: "long",
      secondsDisplay: wholeMinutes === 0 && remainderSeconds === 0 ? "always" : "auto",
    });

    const durationParts: DurationFormatInput =
      wholeMinutes > 0
        ? remainderSeconds > 0
          ? { minutes: wholeMinutes, seconds: remainderSeconds }
          : { minutes: wholeMinutes }
        : { seconds: remainderSeconds };

    const formattedDurationText = durationFormatInstance.format(durationParts);
    if (formattedDurationText.length > 0) {
      return formattedDurationText;
    }
  }

  const minuteSegment =
    wholeMinutes > 0
      ? `${wholeMinutes} ${wholeMinutes === 1 ? "minute" : "minutes"}`
      : "";
  const secondSegment =
    remainderSeconds > 0 || wholeMinutes === 0
      ? `${remainderSeconds} ${remainderSeconds === 1 ? "second" : "seconds"}`
      : "";

  if (minuteSegment && secondSegment) {
    return `${minuteSegment}, ${secondSegment}`;
  }

  return minuteSegment || secondSegment;
}
