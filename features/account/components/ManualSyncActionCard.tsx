"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import posthog from "posthog-js";
import { AlertCircle, CheckCircle2, Loader2, RefreshCw } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatLastSyncedGmtLabel } from "@/lib/format/formatDates";

interface ManualSyncActionCardProperties {
  chesscomDisplayUsername: string;
  lastSyncedAt: string | null;
}

export function ManualSyncActionCard({
  chesscomDisplayUsername,
  lastSyncedAt,
}: ManualSyncActionCardProperties) {
  const router = useRouter();
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const handleManualSyncClick = async () => {
    setSyncFeedback(null);
    setIsSyncing(true);

    try {
      const apiResponse = await fetch("/api/player/sync", {
        method: "POST",
      });
      const responsePayload = (await apiResponse.json()) as {
        success?: boolean;
        error?: string;
        gamesImportedCount?: number;
      };

      if (!apiResponse.ok || !responsePayload.success) {
        setSyncFeedback({
          type: "error",
          text:
            responsePayload.error ??
            "Could not refresh your Chess.com ratings right now.",
        });
        return;
      }

      setSyncFeedback({
        type: "success",
        text: `Synced @${chesscomDisplayUsername} successfully (${responsePayload.gamesImportedCount ?? 0} recent games processed).`,
      });
      posthog.capture("manual_sync_completed", {
        games_imported_count: responsePayload.gamesImportedCount ?? 0,
      });
      router.refresh();
    } catch {
      setSyncFeedback({
        type: "error",
        text: "Network error while syncing with Chess.com.",
      });
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <Card className="bg-surface-container border border-outline-variant rounded-[8px] shadow-none p-6 flex flex-col gap-4">
      <div>
        <h2 className="font-headline type-headline-md text-on-surface">
          Chess.com Synchronization
        </h2>
        <p className="font-body type-body-sm text-on-surface-variant mt-1">
          Your Rapid, Blitz, and Bullet ratings synchronize automatically in the
          background. You may also request an on-demand refresh up to once per
          hour.
        </p>
      </div>

      <div className="rounded-[6px] bg-surface-container-low border border-outline-variant px-4 py-3 flex items-center justify-between gap-4">
        <span className="font-mono type-mono-md text-on-surface">
          @{chesscomDisplayUsername}
        </span>
        <span className="font-mono type-mono-sm text-on-surface-variant">
          {formatLastSyncedGmtLabel(lastSyncedAt)}
        </span>
      </div>

      {syncFeedback ? (
        <Alert
          className={
            syncFeedback.type === "success"
              ? "bg-success-container border-success/30 text-on-success-container rounded-[6px]"
              : "bg-error-container border-error/30 text-on-error-container rounded-[6px]"
          }
        >
          {syncFeedback.type === "success" ? (
            <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
          ) : (
            <AlertCircle className="size-4 text-error" aria-hidden="true" />
          )}
          <AlertDescription className="font-body type-body-sm">
            {syncFeedback.text}
          </AlertDescription>
        </Alert>
      ) : null}

      <div>
        <Button
          type="button"
          variant="outline"
          disabled={isSyncing}
          onClick={handleManualSyncClick}
          className="h-10 px-5 rounded-[6px] border-outline-variant bg-surface-container text-primary hover:bg-surface-container-high font-label type-label-md shadow-none"
        >
          {isSyncing ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              <span>Syncing from Chess.com...</span>
            </>
          ) : (
            <>
              <RefreshCw className="size-4" aria-hidden="true" />
              <span>Sync My Chess.com Stats Now</span>
            </>
          )}
        </Button>
      </div>
    </Card>
  );
}
