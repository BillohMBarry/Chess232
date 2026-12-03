"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import posthog from "posthog-js";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
  updatePlayerProfileSchema,
} from "@/lib/validation/playerSchemas";
import { sanitizePlainText } from "@/lib/security/sanitizeInput";
import type { PlayerRegionType } from "@/types/chess";
import type { PlayerIdentity } from "@/types/player";

interface AccountProfileFormProperties {
  player: PlayerIdentity;
}

export function AccountProfileForm({ player }: AccountProfileFormProperties) {
  const router = useRouter();
  const [fullName, setFullName] = useState(player.fullName);
  const [city, setCity] = useState(player.city);
  const [regionType, setRegionType] = useState<PlayerRegionType>(
    player.regionType
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveProfile = async (
    formEvent: React.FormEvent<HTMLFormElement>
  ) => {
    formEvent.preventDefault();
    setStatusMessage(null);

    const validationResult = updatePlayerProfileSchema.safeParse({
      fullName: sanitizePlainText(fullName),
      city: sanitizePlainText(city),
      regionType,
    });

    if (!validationResult.success) {
      setFieldErrors(extractValidationFieldErrors(validationResult.error));
      return;
    }

    setFieldErrors({});
    setIsSaving(true);

    try {
      const apiResponse = await fetch("/api/player/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validationResult.data),
      });

      const responsePayload = (await apiResponse.json()) as {
        success?: boolean;
        error?: string;
        fieldErrors?: Record<string, string>;
      };

      if (!apiResponse.ok || !responsePayload.success) {
        if (responsePayload.fieldErrors) {
          setFieldErrors(responsePayload.fieldErrors);
        }
        setStatusMessage({
          type: "error",
          text: responsePayload.error ?? "Could not save your profile changes.",
        });
        return;
      }

      setStatusMessage({
        type: "success",
        text: "Your Chess232 profile details have been updated.",
      });
      posthog.capture("profile_updated", {
        region_type: validationResult.data.regionType,
      });
      router.refresh();
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error while saving changes. Please retry.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card className="bg-surface-container border border-outline-variant rounded-[8px] shadow-none p-6 flex flex-col gap-5">
      <div>
        <h2 className="font-headline type-headline-md text-on-surface">
          Community Profile Details
        </h2>
        <p className="font-body type-body-sm text-on-surface-variant">
          Update how your name and location appear across Chess232 rankings.
        </p>
      </div>

      {statusMessage ? (
        <Alert
          className={
            statusMessage.type === "success"
              ? "bg-success-container border-success/30 text-on-success-container rounded-[6px]"
              : "bg-error-container border-error/30 text-on-error-container rounded-[6px]"
          }
        >
          {statusMessage.type === "success" ? (
            <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
          ) : (
            <AlertCircle className="size-4 text-error" aria-hidden="true" />
          )}
          <AlertDescription className="font-body type-body-sm">
            {statusMessage.text}
          </AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleSaveProfile} noValidate className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label
            htmlFor="account-full-name"
            className="font-label type-label-md text-on-surface"
          >
            Full Name
          </Label>
          <Input
            id="account-full-name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            aria-invalid={Boolean(fieldErrors.fullName)}
            className="h-10 rounded-[6px] border-outline-variant bg-surface-container shadow-none"
          />
          {fieldErrors.fullName ? (
            <p className="font-body type-body-sm text-error">
              {fieldErrors.fullName}
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <Label
              htmlFor="account-region"
              className="font-label type-label-md text-on-surface"
            >
              Region
            </Label>
            <Select
              value={regionType}
              onValueChange={(nextRegion) =>
                setRegionType(nextRegion as PlayerRegionType)
              }
            >
              <SelectTrigger
                id="account-region"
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
              htmlFor="account-city"
              className="font-label type-label-md text-on-surface"
            >
              City
            </Label>
            <Input
              id="account-city"
              value={city}
              onChange={(event) => setCity(event.target.value)}
              aria-invalid={Boolean(fieldErrors.city)}
              className="h-10 rounded-[6px] border-outline-variant bg-surface-container shadow-none"
            />
            {fieldErrors.city ? (
              <p className="font-body type-body-sm text-error">
                {fieldErrors.city}
              </p>
            ) : null}
          </div>
        </div>

        <div className="pt-2">
          <Button
            type="submit"
            disabled={isSaving}
            className="h-10 px-5 rounded-[6px] bg-primary text-on-primary hover:bg-secondary font-label type-label-lg"
          >
            {isSaving ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                <span>Saving...</span>
              </>
            ) : (
              <span>Save Changes</span>
            )}
          </Button>
        </div>
      </form>
    </Card>
  );
}
