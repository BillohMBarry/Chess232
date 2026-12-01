import { describe, expect, it } from "vitest";
import {
  BASE_FOOTER_COPYRIGHT_YEAR,
  FOOTER_PRIMARY_ITEMS,
  FOOTER_UTILITY_ITEMS,
  resolveFooterCopyrightYear,
} from "@/components/layout/footerItems";
import { PRIMARY_NAVIGATION_ITEMS } from "@/components/layout/navigationItems";

describe("SiteFooter configuration and helpers", () => {
  it("resolves copyright year safely from valid, missing, and invalid timestamps", () => {
    expect(resolveFooterCopyrightYear(null)).toBe(BASE_FOOTER_COPYRIGHT_YEAR);
    expect(resolveFooterCopyrightYear(undefined)).toBe(
      BASE_FOOTER_COPYRIGHT_YEAR
    );
    expect(resolveFooterCopyrightYear("not-a-date")).toBe(
      BASE_FOOTER_COPYRIGHT_YEAR
    );
    expect(resolveFooterCopyrightYear("2024-05-01T00:00:00Z")).toBe(
      BASE_FOOTER_COPYRIGHT_YEAR
    );
    expect(resolveFooterCopyrightYear("2028-03-14T12:00:00Z")).toBe(2028);
  });

  it("keeps all footer primary and utility href destinations unique", () => {
    const combinedFooterHrefs = [
      ...FOOTER_PRIMARY_ITEMS.map((navigationItem) => navigationItem.href),
      ...FOOTER_UTILITY_ITEMS.map((utilityItem) => utilityItem.href),
      "/join",
    ];
    const uniqueFooterHrefSet = new Set(combinedFooterHrefs);

    expect(uniqueFooterHrefSet.size).toBe(combinedFooterHrefs.length);
  });

  it("matches primary header link labels for shared routes", () => {
    const primaryHeaderLabelByHref = new Map(
      PRIMARY_NAVIGATION_ITEMS.map((navigationItem) => [
        navigationItem.href,
        navigationItem.label,
      ])
    );

    for (const footerNavigationItem of FOOTER_PRIMARY_ITEMS) {
      const matchingHeaderLabel = primaryHeaderLabelByHref.get(
        footerNavigationItem.href
      );
      if (matchingHeaderLabel !== undefined) {
        expect(footerNavigationItem.label).toBe(matchingHeaderLabel);
      }
    }
  });
});
