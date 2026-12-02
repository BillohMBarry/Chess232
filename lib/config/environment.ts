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

const DEFAULT_LOCAL_APPLICATION_URL = "http://localhost:3000";

function parseNormalizedApplicationUrl(
  rawUrlValue: string | undefined,
  defaultProtocol: "http" | "https" = "https"
): URL | null {
  if (!rawUrlValue) {
    return null;
  }

  const trimmedUrlValue = rawUrlValue.trim();
  if (trimmedUrlValue.length === 0) {
    return null;
  }

  const candidateUrlString = /^https?:\/\//i.test(trimmedUrlValue)
    ? trimmedUrlValue
    : `${defaultProtocol}://${trimmedUrlValue}`;

  try {
    const parsedUrl = new URL(candidateUrlString);
    if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
      return null;
    }

    return new URL(parsedUrl.origin);
  } catch {
    return null;
  }
}

export function getApplicationMetadataBaseUrl(): URL {
  const configuredPublicAppUrl = parseNormalizedApplicationUrl(
    process.env.NEXT_PUBLIC_APP_URL
  );
  if (configuredPublicAppUrl) {
    return configuredPublicAppUrl;
  }

  const vercelProductionUrl = parseNormalizedApplicationUrl(
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    "https"
  );
  if (vercelProductionUrl) {
    return vercelProductionUrl;
  }

  const vercelDeploymentUrl = parseNormalizedApplicationUrl(
    process.env.VERCEL_URL,
    "https"
  );
  if (vercelDeploymentUrl) {
    return vercelDeploymentUrl;
  }

  return new URL(DEFAULT_LOCAL_APPLICATION_URL);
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
