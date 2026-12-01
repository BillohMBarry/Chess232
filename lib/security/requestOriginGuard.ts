import { getAllowedApplicationOrigins } from "@/lib/config/environment";

export function isRequestOriginAllowed(originHeader: string | null): boolean {
  if (!originHeader) {
    return true;
  }

  const allowedOrigins = getAllowedApplicationOrigins();
  return allowedOrigins.includes(originHeader);
}

export function buildCorsHeadersForRequest(
  originHeader: string | null,
  allowedMethods = "POST, PATCH, OPTIONS"
): Record<string, string> {
  const responseHeaders: Record<string, string> = {
    "Access-Control-Allow-Methods": allowedMethods,
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    Vary: "Origin",
  };

  if (originHeader && getAllowedApplicationOrigins().includes(originHeader)) {
    responseHeaders["Access-Control-Allow-Origin"] = originHeader;
    responseHeaders["Access-Control-Allow-Credentials"] = "true";
  }

  return responseHeaders;
}
