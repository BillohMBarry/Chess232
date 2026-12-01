const monthYearFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const shortDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

const chartAxisDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

const gmtTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "UTC",
});

export function formatJoinedMonthYear(isoTimestamp: string | null | undefined): string {
  if (!isoTimestamp) {
    return "Community member";
  }

  const parsedDate = new Date(isoTimestamp);
  if (Number.isNaN(parsedDate.getTime())) {
    return "Community member";
  }

  return `Joined ${monthYearFormatter.format(parsedDate)}`;
}

export function formatGameDateLabel(isoTimestamp: string): string {
  const parsedDate = new Date(isoTimestamp);
  if (Number.isNaN(parsedDate.getTime())) {
    return "Unknown date";
  }

  return shortDateFormatter.format(parsedDate);
}

export function formatChartAxisDate(isoDateOrTimestamp: string): string {
  const normalizedInput = isoDateOrTimestamp.includes("T")
    ? isoDateOrTimestamp
    : `${isoDateOrTimestamp}T00:00:00Z`;
  const parsedDate = new Date(normalizedInput);

  if (Number.isNaN(parsedDate.getTime())) {
    return isoDateOrTimestamp;
  }

  return chartAxisDateFormatter.format(parsedDate);
}

export function formatLastSyncedGmtLabel(isoTimestamp: string | null | undefined): string {
  if (!isoTimestamp) {
    return "Awaiting first sync";
  }

  const parsedDate = new Date(isoTimestamp);
  if (Number.isNaN(parsedDate.getTime())) {
    return "Synced recently";
  }

  return `Synced ${shortDateFormatter.format(parsedDate)}, ${gmtTimeFormatter.format(parsedDate)} GMT`;
}

export function formatRelativeSyncLabel(
  isoTimestamp: string | null | undefined,
  referenceNowMilliseconds?: number
): string {
  if (!isoTimestamp) {
    return "Awaiting sync";
  }

  const parsedDate = new Date(isoTimestamp);
  if (Number.isNaN(parsedDate.getTime())) {
    return "Synced recently";
  }

  if (referenceNowMilliseconds === undefined) {
    return `${chartAxisDateFormatter.format(parsedDate)}, ${gmtTimeFormatter.format(parsedDate)} GMT`;
  }

  const elapsedMinutes = Math.max(
    0,
    Math.floor((referenceNowMilliseconds - parsedDate.getTime()) / 60000)
  );

  if (elapsedMinutes < 1) {
    return "Synced just now";
  }

  if (elapsedMinutes < 60) {
    return `Synced ${elapsedMinutes} ${elapsedMinutes === 1 ? "min" : "mins"} ago`;
  }

  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) {
    return `Synced ${elapsedHours} ${elapsedHours === 1 ? "hour" : "hours"} ago`;
  }

  return `Synced ${chartAxisDateFormatter.format(parsedDate)}, ${gmtTimeFormatter.format(parsedDate)} GMT`;
}
