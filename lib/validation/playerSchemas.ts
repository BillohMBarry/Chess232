import { z } from "zod";
import {
  sanitizeChesscomUsername,
  sanitizePlainText,
} from "@/lib/security/sanitizeInput";

export const chesscomUsernameSchema = z
  .string()
  .transform((rawValue) => sanitizeChesscomUsername(rawValue))
  .refine(
    (username) => username.length >= 3 && username.length <= 25,
    "Chess.com username must be between 3 and 25 characters."
  )
  .refine(
    (username) => /^[a-z0-9_-]+$/.test(username),
    "Chess.com username may only contain letters, numbers, underscores, and hyphens."
  );

export const playerFullNameSchema = z
  .string()
  .transform((rawValue) => sanitizePlainText(rawValue))
  .refine(
    (fullName) => fullName.length >= 2,
    "Full name must be at least 2 characters."
  )
  .refine(
    (fullName) => fullName.length <= 80,
    "Full name must be 80 characters or fewer."
  )
  .refine(
    (fullName) => /^[\p{L}\s.'-]+$/u.test(fullName),
    "Full name may only contain letters, spaces, periods, hyphens, and apostrophes."
  );

export const playerCitySchema = z
  .string()
  .transform((rawValue) => sanitizePlainText(rawValue))
  .refine((city) => city.length >= 2, "City must be at least 2 characters.")
  .refine((city) => city.length <= 80, "City must be 80 characters or fewer.")
  .refine(
    (city) => /^[\p{L}\s,.'-]+$/u.test(city),
    "City contains unsupported characters."
  );

export const playerRegionTypeSchema = z.enum(["sierra_leone", "diaspora"], {
  message: "Select whether you are based in Sierra Leone or the diaspora.",
});

export const startVerificationSchema = z.object({
  fullName: playerFullNameSchema,
  city: playerCitySchema,
  regionType: playerRegionTypeSchema,
  chesscomUsername: chesscomUsernameSchema,
  regenerateCode: z.boolean().optional().default(false),
});

export type StartVerificationInput = z.infer<typeof startVerificationSchema>;

export const completeVerificationSchema = z.object({
  challengeId: z.number().int().positive("A valid verification challenge ID is required."),
});

export type CompleteVerificationInput = z.infer<typeof completeVerificationSchema>;

export const updatePlayerProfileSchema = z.object({
  fullName: playerFullNameSchema,
  city: playerCitySchema,
  regionType: playerRegionTypeSchema,
});

export type UpdatePlayerProfileInput = z.infer<typeof updatePlayerProfileSchema>;

export function extractValidationFieldErrors(
  validationError: z.ZodError
): Record<string, string> {
  const fieldErrorMap: Record<string, string> = {};

  for (const issue of validationError.issues) {
    const fieldPath = issue.path.join(".") || "form";
    if (!fieldErrorMap[fieldPath]) {
      fieldErrorMap[fieldPath] = issue.message;
    }
  }

  return fieldErrorMap;
}

export function extractFirstValidationError(validationError: z.ZodError): string {
  return validationError.issues[0]?.message ?? "Please check the highlighted fields.";
}
