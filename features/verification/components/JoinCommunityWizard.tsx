"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, BadgeCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  ProfileDetailsStep,
  type VerificationProfileDraft,
} from "@/features/verification/components/ProfileDetailsStep";
import { LocationCodeVerificationStep } from "@/features/verification/components/LocationCodeVerificationStep";
import type { VerificationChallengeClientPayload } from "@/lib/verification/verificationTiming";
import type { PlayerIdentity } from "@/types/player";

interface JoinCommunityWizardProperties {
  existingPlayer: PlayerIdentity | null;
  initialActiveChallenge: VerificationChallengeClientPayload | null;
}

export function JoinCommunityWizard({
  existingPlayer,
  initialActiveChallenge,
}: JoinCommunityWizardProperties) {
  const [activeChallenge, setActiveChallenge] =
    useState<VerificationChallengeClientPayload | null>(initialActiveChallenge);

  const [profileDraft, setProfileDraft] = useState<VerificationProfileDraft>({
    fullName: existingPlayer?.fullName ?? "",
    city: existingPlayer?.city ?? "",
    regionType: existingPlayer?.regionType ?? "sierra_leone",
    chesscomUsername:
      existingPlayer?.chesscomDisplayUsername ??
      initialActiveChallenge?.chesscomUsername ??
      "",
  });

  if (existingPlayer?.accountStatus === "verified") {
    return (
      <Card className="bg-surface-container border border-outline-variant rounded-[8px] shadow-none p-6 md:p-8 flex flex-col gap-4">
        <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-[4px] bg-primary-container text-on-primary-container font-label type-label-sm">
          <BadgeCheck className="size-4" aria-hidden="true" />
          <span>Verified Chess232 Member</span>
        </div>
        <h2 className="font-headline type-headline-md text-on-surface">
          Your Chess.com account is already linked
        </h2>
        <p className="font-body type-body-md text-on-surface-variant">
          You are verified as{" "}
          <span className="font-mono text-on-surface">
            @{existingPlayer.chesscomDisplayUsername}
          </span>{" "}
          ({existingPlayer.fullName}). Your Rapid, Blitz, and Bullet ratings are
          live on the Sierra Leone national leaderboard.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button
            asChild
            className="h-10 px-5 rounded-[6px] bg-primary text-on-primary hover:bg-secondary font-label type-label-lg"
          >
            <Link href={`/players/${existingPlayer.chesscomUsername}`}>
              <span>View My Public Profile</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-10 px-5 rounded-[6px] border-outline-variant bg-surface-container text-on-surface shadow-none"
          >
            <Link href="/account">Manage Account Settings</Link>
          </Button>
        </div>
      </Card>
    );
  }

  return (
    <Card className="bg-surface-container border border-outline-variant rounded-[8px] shadow-none p-6 md:p-8 flex flex-col gap-6">
      <div className="flex items-center gap-3 pb-4 border-b border-outline-variant">
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-[4px] bg-primary text-on-primary font-mono type-mono-sm font-semibold">
          {activeChallenge ? "2" : "1"}
        </span>
        <div>
          <h2 className="font-headline type-headline-sm md:type-headline-md text-on-surface">
            {activeChallenge
              ? "Confirm Ownership on Chess.com"
              : "Claim Your Chess.com Account"}
          </h2>
          <p className="font-body type-body-sm text-on-surface-variant">
            {activeChallenge
              ? "Step 2 of 2 · Add the temporary code to your Chess.com Location field."
              : "Step 1 of 2 · Enter your community details and public Chess.com handle."}
          </p>
        </div>
      </div>

      {activeChallenge ? (
        <LocationCodeVerificationStep
          key={activeChallenge.challengeId}
          challenge={activeChallenge}
          profileDraft={profileDraft}
          onChallengeUpdated={(updatedChallenge) =>
            setActiveChallenge(updatedChallenge)
          }
          onResetToStepOne={() => setActiveChallenge(null)}
        />
      ) : (
        <ProfileDetailsStep
          initialFullName={profileDraft.fullName}
          initialCity={profileDraft.city}
          initialRegionType={profileDraft.regionType}
          initialChesscomUsername={profileDraft.chesscomUsername}
          onChallengeStarted={(startedChallenge, submittedProfileDraft) => {
            setProfileDraft(submittedProfileDraft);
            setActiveChallenge(startedChallenge);
          }}
        />
      )}
    </Card>
  );
}
