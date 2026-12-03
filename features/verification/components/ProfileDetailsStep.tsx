"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import posthog from "posthog-js";
import { AlertCircle, ArrowRight, Loader2, LogIn } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  extractValidationFieldErrors,
  startVerificationSchema,
} from "@/lib/validation/playerSchemas";
import {
  sanitizeChesscomUsername,
  sanitizePlainText,
} from "@/lib/security/sanitizeInput";
import {
  VERIFICATION_MAX_ATTEMPTS_PER_CHALLENGE,
  type VerificationChallengeClientPayload,
} from "@/lib/verification/verificationTiming";
import type { PlayerRegionType } from "@/types/chess";

export type VerificationChallengeStartedPayload =
  VerificationChallengeClientPayload;

export interface VerificationProfileDraft {
  fullName: string;
  city: string;
  regionType: PlayerRegionType;
  chesscomUsername: string;
}

interface ProfileDetailsStepProperties {
  initialFullName?: string;
  initialCity?: string;
  initialRegionType?: PlayerRegionType;
  initialChesscomUsername?: string;
  onChallengeStarted: (
    payload: VerificationChallengeClientPayload,
    submittedProfileDraft: VerificationProfileDraft
  ) => void;
}

type ProfileFieldKey = "fullName" | "city" | "regionType" | "chesscomUsername";

export function ProfileDetailsStep({
  initialFullName = "",
  initialCity = "",
  initialRegionType = "sierra_leone",
  initialChesscomUsername = "",
  onChallengeStarted,
}: ProfileDetailsStepProperties) {
  const [fullName, setFullName] = useState(initialFullName);
  const [city, setCity] = useState(initialCity);
  const [regionType, setRegionType] =
    useState<PlayerRegionType>(initialRegionType);
  const [chesscomUsername, setChesscomUsername] = useState(
    initialChesscomUsername
  );

  const [touchedFields, setTouchedFields] = useState<
    Partial<Record<ProfileFieldKey, boolean>>
  >({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverErrorMessage, setServerErrorMessage] = useState<string | null>(
    null
  );
  const [isSessionExpired, setIsSessionExpired] = useState(false);
  const [liveErrorAnnouncement, setLiveErrorAnnouncement] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fullNameInputReference = useRef<HTMLInputElement>(null);
  const cityInputReference = useRef<HTMLInputElement>(null);
  const usernameInputReference = useRef<HTMLInputElement>(null);

  const validateSingleField = (
    fieldName: ProfileFieldKey,
    fieldValue: string
  ) => {
    const fieldSchema = startVerificationSchema.shape[fieldName];
    const parseResult = fieldSchema.safeParse(fieldValue);

    setFieldErrors((previousErrors) => {
      const updatedErrors = { ...previousErrors };
      if (!parseResult.success) {
        const message =
          parseResult.error.issues[0]?.message ?? "Invalid value.";
        updatedErrors[fieldName] = message;
        setLiveErrorAnnouncement(message);
      } else {
        delete updatedErrors[fieldName];
      }
      return updatedErrors;
    });
  };

  const handleFieldBlur = (fieldName: ProfileFieldKey, fieldValue: string) => {
    setTouchedFields((previousTouched) => ({
      ...previousTouched,
      [fieldName]: true,
    }));
    validateSingleField(fieldName, fieldValue);
  };

  const handleStartVerificationSubmit = async (
    formEvent: React.FormEvent<HTMLFormElement>
  ) => {
    formEvent.preventDefault();
    setServerErrorMessage(null);
    setIsSessionExpired(false);
    setTouchedFields({
      fullName: true,
      city: true,
      regionType: true,
      chesscomUsername: true,
    });

    const sanitizedPayload = {
      fullName: sanitizePlainText(fullName),
      city: sanitizePlainText(city),
      regionType,
      chesscomUsername: sanitizeChesscomUsername(chesscomUsername),
    };

    const validationResult = startVerificationSchema.safeParse(sanitizedPayload);
    if (!validationResult.success) {
      const extractedErrors = extractValidationFieldErrors(
        validationResult.error
      );
      setFieldErrors(extractedErrors);
      setLiveErrorAnnouncement(
        Object.values(extractedErrors)[0] ??
          "Please fix the highlighted fields."
      );

      if (extractedErrors.fullName) {
        fullNameInputReference.current?.focus();
      } else if (extractedErrors.city) {
        cityInputReference.current?.focus();
      } else if (extractedErrors.chesscomUsername) {
        usernameInputReference.current?.focus();
      }
      return;
    }

    setIsSubmitting(true);
    try {
      const apiResponse = await fetch("/api/verification/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validationResult.data),
      });

      const responsePayload = (await apiResponse.json()) as {
        success?: boolean;
        error?: string;
        errorCode?: string;
        fieldErrors?: Record<string, string>;
        challengeId?: number;
        verificationCode?: string;
        createdAt?: string;
        expiresAt?: string;
        serverNow?: string;
        attemptCount?: number;
        maxAttempts?: number;
        nextVerifyAvailableAt?: string | null;
        lastObservedLocation?: string | null;
        reusedExistingChallenge?: boolean;
        chesscomProfilePreview?: {
          username: string;
          profileUrl: string;
        };
      };

      if (
        apiResponse.status === 401 ||
        responsePayload.errorCode === "SESSION_EXPIRED"
      ) {
        const sessionExpiredText =
          responsePayload.error ??
          "Your sign-in session has expired. Please sign in again to continue.";
        setIsSessionExpired(true);
        setServerErrorMessage(sessionExpiredText);
        setLiveErrorAnnouncement(sessionExpiredText);
        return;
      }

      if (!apiResponse.ok || !responsePayload.success) {
        if (responsePayload.fieldErrors) {
          setFieldErrors(responsePayload.fieldErrors);
        }
        const errorText =
          responsePayload.error ??
          "Could not start verification. Please check your details and try again.";
        setServerErrorMessage(errorText);
        setLiveErrorAnnouncement(errorText);
        return;
      }

      const fallbackServerNow = new Date().toISOString();
      const submittedProfileDraft: VerificationProfileDraft = {
        fullName: validationResult.data.fullName,
        city: validationResult.data.city,
        regionType: validationResult.data.regionType,
        chesscomUsername: validationResult.data.chesscomUsername,
      };

      posthog.capture("verification_challenge_started", {
        region_type: validationResult.data.regionType,
        reused_existing_challenge: responsePayload.reusedExistingChallenge ?? false,
      });

      onChallengeStarted(
        {
          challengeId: responsePayload.challengeId!,
          verificationCode: responsePayload.verificationCode!,
          createdAt: responsePayload.createdAt ?? fallbackServerNow,
          expiresAt: responsePayload.expiresAt!,
          serverNow: responsePayload.serverNow ?? fallbackServerNow,
          chesscomUsername: validationResult.data.chesscomUsername,
          displayUsername:
            responsePayload.chesscomProfilePreview?.username ??
            validationResult.data.chesscomUsername,
          profileUrl:
            responsePayload.chesscomProfilePreview?.profileUrl ??
            `https://www.chess.com/member/${validationResult.data.chesscomUsername}`,
          attemptCount: responsePayload.attemptCount ?? 0,
          maxAttempts:
            responsePayload.maxAttempts ??
            VERIFICATION_MAX_ATTEMPTS_PER_CHALLENGE,
          nextVerifyAvailableAt: responsePayload.nextVerifyAvailableAt ?? null,
          lastObservedLocation: responsePayload.lastObservedLocation ?? null,
        },
        submittedProfileDraft
      );
    } catch {
      const networkError =
        "Network error while contacting Chess232. Please retry in a moment.";
      setServerErrorMessage(networkError);
      setLiveErrorAnnouncement(networkError);
    } finally {
      setIsSubmitting(false);
    }
  };

  const fullNameError = touchedFields.fullName ? fieldErrors.fullName : undefined;
  const cityError = touchedFields.city ? fieldErrors.city : undefined;
  const usernameError = touchedFields.chesscomUsername
    ? fieldErrors.chesscomUsername
    : undefined;

  return (
    <form
      onSubmit={handleStartVerificationSubmit}
      noValidate
      className="flex flex-col gap-5"
    >
      <div aria-live="polite" className="sr-only">
        {liveErrorAnnouncement}
      </div>

      {serverErrorMessage ? (
        <Alert
          role="alert"
          className="bg-error-container border-error/30 text-on-error-container rounded-[6px]"
        >
          <AlertCircle className="size-4 text-error" aria-hidden="true" />
          <AlertDescription className="font-body type-body-sm text-on-error-container flex flex-col gap-3">
            <span>{serverErrorMessage}</span>
            {isSessionExpired ? (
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
            ) : null}
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="join-full-name"
          className="font-label type-label-md text-on-surface"
        >
          Full Name
        </Label>
        <span
          id="join-full-name-hint"
          className="font-body type-body-sm text-on-surface-variant"
        >
          Shown publicly on the national leaderboard (e.g., Ansumana Kamara).
        </span>
        <Input
          ref={fullNameInputReference}
          id="join-full-name"
          name="fullName"
          type="text"
          autoComplete="name"
          required
          value={fullName}
          onChange={(event) => {
            setFullName(event.target.value);
            if (touchedFields.fullName) {
              validateSingleField("fullName", event.target.value);
            }
          }}
          onBlur={() => handleFieldBlur("fullName", fullName)}
          aria-invalid={Boolean(fullNameError)}
          aria-describedby={
            fullNameError
              ? "join-full-name-hint join-full-name-error"
              : "join-full-name-hint"
          }
          placeholder="Ansumana Kamara"
          className="h-10 rounded-[6px] border-outline-variant bg-surface-container shadow-none"
        />
        {fullNameError ? (
          <p
            id="join-full-name-error"
            className="font-body type-body-sm text-error flex items-center gap-1.5"
          >
            <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{fullNameError}</span>
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="join-region-type"
            className="font-label type-label-md text-on-surface"
          >
            Community Location
          </Label>
          <span
            id="join-region-hint"
            className="font-body type-body-sm text-on-surface-variant"
          >
            Local resident or diaspora.
          </span>
          <Select
            value={regionType}
            onValueChange={(nextValue) =>
              setRegionType(nextValue as PlayerRegionType)
            }
          >
            <SelectTrigger
              id="join-region-type"
              aria-describedby="join-region-hint"
              className="h-10 rounded-[6px] border-outline-variant bg-surface-container shadow-none"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-surface-container border-outline-variant">
              <SelectItem value="sierra_leone">Sierra Leone</SelectItem>
              <SelectItem value="diaspora">Diaspora</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="join-city"
            className="font-label type-label-md text-on-surface"
          >
            City
          </Label>
          <span
            id="join-city-hint"
            className="font-body type-body-sm text-on-surface-variant"
          >
            {regionType === "sierra_leone"
              ? "e.g., Freetown, Bo, Kenema, Makeni"
              : "e.g., London, Washington, Toronto"}
          </span>
          <Input
            ref={cityInputReference}
            id="join-city"
            name="city"
            type="text"
            autoComplete="address-level2"
            required
            value={city}
            onChange={(event) => {
              setCity(event.target.value);
              if (touchedFields.city) {
                validateSingleField("city", event.target.value);
              }
            }}
            onBlur={() => handleFieldBlur("city", city)}
            aria-invalid={Boolean(cityError)}
            aria-describedby={
              cityError ? "join-city-hint join-city-error" : "join-city-hint"
            }
            placeholder={regionType === "sierra_leone" ? "Freetown" : "London"}
            className="h-10 rounded-[6px] border-outline-variant bg-surface-container shadow-none"
          />
          {cityError ? (
            <p
              id="join-city-error"
              className="font-body type-body-sm text-error flex items-center gap-1.5"
            >
              <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
              <span>{cityError}</span>
            </p>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label
          htmlFor="join-chesscom-username"
          className="font-label type-label-md text-on-surface"
        >
          Chess.com Username
        </Label>
        <span
          id="join-username-hint"
          className="font-body type-body-sm text-on-surface-variant"
        >
          Enter your public Chess.com handle (3–25 characters, letters, numbers,
          hyphens, or underscores).
        </span>
        <Input
          ref={usernameInputReference}
          id="join-chesscom-username"
          name="chesscomUsername"
          type="text"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
          value={chesscomUsername}
          onChange={(event) => {
            setChesscomUsername(event.target.value);
            if (touchedFields.chesscomUsername) {
              validateSingleField("chesscomUsername", event.target.value);
            }
          }}
          onBlur={() => handleFieldBlur("chesscomUsername", chesscomUsername)}
          aria-invalid={Boolean(usernameError)}
          aria-describedby={
            usernameError
              ? "join-username-hint join-username-error"
              : "join-username-hint"
          }
          placeholder="saloneking"
          className="h-10 rounded-[6px] border-outline-variant bg-surface-container font-mono type-mono-md shadow-none"
        />
        {usernameError ? (
          <p
            id="join-username-error"
            className="font-body type-body-sm text-error flex items-center gap-1.5"
          >
            <AlertCircle className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{usernameError}</span>
          </p>
        ) : null}
      </div>

      <div className="pt-2">
        <Button
          type="submit"
          aria-disabled={isSubmitting}
          aria-busy={isSubmitting}
          onClick={(clickEvent) => {
            if (isSubmitting) {
              clickEvent.preventDefault();
            }
          }}
          className={`w-full sm:w-auto h-11 px-6 rounded-[6px] bg-primary text-on-primary hover:bg-secondary font-label type-label-lg ${
            isSubmitting ? "opacity-70 cursor-not-allowed" : ""
          }`}
        >
          {isSubmitting ? (
            <>
              <Loader2
                className="size-4 motion-safe:animate-spin"
                aria-hidden="true"
              />
              <span>Checking Chess.com account...</span>
            </>
          ) : (
            <>
              <span>Generate Verification Code</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
