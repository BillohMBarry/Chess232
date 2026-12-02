import { formatPlayerInitials } from "@/lib/format/formatPlayerDisplay";

export interface AccountMenuIdentityInput {
  fullName?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  username?: string | null;
  primaryEmailAddress?: string | null;
}

export interface ResolvedAccountMenuIdentity {
  displayName: string;
  secondaryLabel: string | null;
  initials: string;
}

export const DEFAULT_ACCOUNT_DISPLAY_NAME = "Chess232 Member";

function normalizeOptionalText(value: string | null | undefined): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmedValue = value.trim();
  return trimmedValue.length > 0 ? trimmedValue : null;
}

export function resolveAccountMenuIdentity(
  identityInput: AccountMenuIdentityInput
): ResolvedAccountMenuIdentity {
  const normalizedFullName = normalizeOptionalText(identityInput.fullName);
  const normalizedFirstName = normalizeOptionalText(identityInput.firstName);
  const normalizedLastName = normalizeOptionalText(identityInput.lastName);
  const normalizedUsername = normalizeOptionalText(identityInput.username);
  const normalizedEmailAddress = normalizeOptionalText(
    identityInput.primaryEmailAddress
  );

  const combinedFirstAndLastName = [normalizedFirstName, normalizedLastName]
    .filter((namePart): namePart is string => namePart !== null)
    .join(" ");

  const emailLocalPart = normalizedEmailAddress
    ? normalizeOptionalText(normalizedEmailAddress.split("@")[0])
    : null;

  const displayName =
    normalizedFullName ??
    (combinedFirstAndLastName.length > 0 ? combinedFirstAndLastName : null) ??
    normalizedUsername ??
    emailLocalPart ??
    DEFAULT_ACCOUNT_DISPLAY_NAME;

  let secondaryLabel: string | null = null;
  if (
    normalizedEmailAddress !== null &&
    normalizedEmailAddress.toLowerCase() !== displayName.toLowerCase()
  ) {
    secondaryLabel = normalizedEmailAddress;
  } else if (
    normalizedUsername !== null &&
    normalizedUsername.toLowerCase() !== displayName.toLowerCase()
  ) {
    secondaryLabel = `@${normalizedUsername}`;
  }

  const initials =
    displayName === DEFAULT_ACCOUNT_DISPLAY_NAME
      ? "C2"
      : formatPlayerInitials(displayName);

  return {
    displayName,
    secondaryLabel,
    initials,
  };
}
