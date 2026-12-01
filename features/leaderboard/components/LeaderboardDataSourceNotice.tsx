import { Info } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface LeaderboardDataSourceNoticeProperties {
  isSampleData: boolean;
}

export function LeaderboardDataSourceNotice({
  isSampleData,
}: LeaderboardDataSourceNoticeProperties) {
  return (
    <Alert className="bg-surface-container-high border-outline-variant rounded-[8px] px-4 py-3.5">
      <Info className="size-4 text-primary" aria-hidden="true" />
      <AlertDescription className="font-body type-body-sm text-on-surface-variant">
        Rankings are synchronized from players&apos; official Chess.com Rapid,
        Blitz, and Bullet ratings. Synchronization runs automatically in serial
        batches and may have a short delay due to Chess.com&apos;s public API
        caching.
        {isSampleData
          ? " Illustrative community sample players are currently displayed until Supabase environment credentials are configured."
          : ""}
      </AlertDescription>
    </Alert>
  );
}
