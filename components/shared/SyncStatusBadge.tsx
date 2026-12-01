import { formatLastSyncedGmtLabel } from "@/lib/format/formatDates";
import { cn } from "@/lib/utils";

interface SyncStatusBadgeProperties {
  lastSyncedAt: string | null;
  className?: string;
}

export function SyncStatusBadge({
  lastSyncedAt,
  className,
}: SyncStatusBadgeProperties) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 px-3 py-1.5 rounded-[6px] bg-surface-container border border-outline-variant",
        className
      )}
    >
      <span
        className="w-2 h-2 rounded-full bg-success shrink-0"
        aria-hidden="true"
      />
      <span className="font-mono type-mono-sm text-on-surface-variant">
        {formatLastSyncedGmtLabel(lastSyncedAt)}
      </span>
    </div>
  );
}
