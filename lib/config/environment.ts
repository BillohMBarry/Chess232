function isConfiguredSecretValue(rawValue: string | undefined): boolean {
  if (!rawValue) {
    return false;
  }

  const trimmedValue = rawValue.trim();
  if (trimmedValue.length === 0) {
    return false;
  }

  return (
    !trimmedValue.includes("replace_with") &&
    !trimmedValue.includes("your-project-ref")
  );
}

export function isClerkClientConfigured(): boolean {
  return isConfiguredSecretValue(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
}

export function isClerkServerConfigured(): boolean {
  return (
    isClerkClientConfigured() &&
    isConfiguredSecretValue(process.env.CLERK_SECRET_KEY)
  );
}

export function isSupabasePublicConfigured(): boolean {
  return (
    isConfiguredSecretValue(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    isConfiguredSecretValue(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY)
  );
}

export function isSupabaseAdminConfigured(): boolean {
  return (
    isConfiguredSecretValue(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    isConfiguredSecretValue(process.env.SUPABASE_SECRET_KEY)
  );
}

export function getChesscomUserAgentHeader(): string {
  const configuredUserAgent = process.env.CHESSCOM_USER_AGENT?.trim();
  return configuredUserAgent && configuredUserAgent.length > 0
    ? configuredUserAgent
    : "Chess232/1.0 (contact@chess232.sl)";
}

export function getAllowedApplicationOrigins(): string[] {
  const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const originList = ["http://localhost:3000", "http://127.0.0.1:3000"];

  if (configuredAppUrl) {
    try {
      const parsedOrigin = new URL(configuredAppUrl).origin;
      if (!originList.includes(parsedOrigin)) {
        originList.push(parsedOrigin);
      }
    } catch {
      // Ignore malformed NEXT_PUBLIC_APP_URL fallback
    }
  }

  return originList;
}
