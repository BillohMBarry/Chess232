import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_ACCOUNT_DISPLAY_NAME,
  resolveAccountMenuIdentity,
} from "@/components/layout/accountMenuHelpers";

describe("HeaderAccountMenu identity and Clerk UI replacement", () => {
  it("resolves display name, secondary email, and initials from full profile data", () => {
    const resolvedIdentity = resolveAccountMenuIdentity({
      fullName: "Billoh Barrie",
      username: "bbarry",
      primaryEmailAddress: "billohbarrie02@gmail.com",
    });

    expect(resolvedIdentity).toEqual({
      displayName: "Billoh Barrie",
      secondaryLabel: "billohbarrie02@gmail.com",
      initials: "BB",
    });
  });

  it("falls back cleanly from first/last name to username, email local part, and default member label", () => {
    expect(
      resolveAccountMenuIdentity({
        firstName: "Aminata",
        lastName: "Kamara",
        username: "akamara",
      })
    ).toEqual({
      displayName: "Aminata Kamara",
      secondaryLabel: "@akamara",
      initials: "AK",
    });

    expect(
      resolveAccountMenuIdentity({
        username: "bbarry",
        primaryEmailAddress: "billohbarrie02@gmail.com",
      })
    ).toEqual({
      displayName: "bbarry",
      secondaryLabel: "billohbarrie02@gmail.com",
      initials: "BB",
    });

    expect(
      resolveAccountMenuIdentity({
        primaryEmailAddress: "player@example.com",
      })
    ).toEqual({
      displayName: "player",
      secondaryLabel: "player@example.com",
      initials: "PL",
    });

    expect(resolveAccountMenuIdentity({})).toEqual({
      displayName: DEFAULT_ACCOUNT_DISPLAY_NAME,
      secondaryLabel: null,
      initials: "C2",
    });
  });

  it("replaces Clerk UserButton in HeaderAuthControls with HeaderAccountMenu", () => {
    const headerAuthControlsPath = path.resolve(
      process.cwd(),
      "components/layout/HeaderAuthControls.tsx"
    );
    const headerAuthControlsSource = readFileSync(
      headerAuthControlsPath,
      "utf8"
    );

    expect(headerAuthControlsSource).not.toContain("UserButton");
    expect(headerAuthControlsSource).not.toContain("UserProfile");
    expect(headerAuthControlsSource).toContain("HeaderAccountMenu");
  });

  it("wires HeaderAccountMenu to /account and Clerk signOut without Clerk profile modal", () => {
    const headerAccountMenuPath = path.resolve(
      process.cwd(),
      "components/layout/HeaderAccountMenu.tsx"
    );
    const headerAccountMenuSource = readFileSync(headerAccountMenuPath, "utf8");

    expect(headerAccountMenuSource).toContain('href="/account"');
    expect(headerAccountMenuSource).toContain('signOut({ redirectUrl: "/" })');
    expect(headerAccountMenuSource).not.toContain("UserButton");
    expect(headerAccountMenuSource).not.toContain("UserProfile");
    expect(headerAccountMenuSource).not.toContain("popovertarget");
    expect(headerAccountMenuSource).not.toContain("popovertargetaction");
  });
});
