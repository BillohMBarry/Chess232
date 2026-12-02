"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import Link from "next/link";
import { useClerk, useUser } from "@clerk/nextjs";
import { LogOut, User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { resolveAccountMenuIdentity } from "@/components/layout/accountMenuHelpers";
import "./HeaderAccountMenu.css";

interface PopoverToggleEvent extends Event {
  newState: "open" | "closed";
  oldState: "open" | "closed";
}

function getEnabledMenuItems(containerElement: HTMLElement): HTMLElement[] {
  return Array.from(
    containerElement.querySelectorAll<HTMLElement>("a[href], button")
  ).filter((menuItemElement) => {
    const isDisabledButton =
      menuItemElement instanceof HTMLButtonElement && menuItemElement.disabled;
    const isAriaDisabled =
      menuItemElement.getAttribute("aria-disabled") === "true";

    return !isDisabledButton && !isAriaDisabled;
  });
}

function supportsNativePopover(): boolean {
  return typeof HTMLElement !== "undefined" && "popover" in HTMLElement.prototype;
}

function supportsInvokerCommands(): boolean {
  return (
    typeof HTMLButtonElement !== "undefined" &&
    "commandForElement" in HTMLButtonElement.prototype
  );
}

function supportsCssPositionArea(): boolean {
  return typeof CSS !== "undefined" && CSS.supports("position-area: block-end");
}

function supportsImplicitToggleSourceAnchor(): boolean {
  return (
    supportsInvokerCommands() &&
    typeof ToggleEvent !== "undefined" &&
    "source" in ToggleEvent.prototype
  );
}

export function HeaderAccountMenu() {
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();

  const generatedIdentifier = useId().replace(/:/g, "");
  const triggerElementId = `header-account-menu-trigger-${generatedIdentifier}`;
  const popoverElementId = `header-account-menu-popover-${generatedIdentifier}`;

  const triggerReference = useRef<HTMLButtonElement | null>(null);
  const popoverReference = useRef<HTMLDivElement | null>(null);
  const menuGroupReference = useRef<HTMLDivElement | null>(null);
  const pointerTriggeredOpenReference = useRef<boolean>(false);
  const shouldEnterMenuOnOpenReference = useRef<boolean>(false);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);

  const resolvedIdentity = resolveAccountMenuIdentity({
    fullName: user?.fullName,
    firstName: user?.firstName,
    lastName: user?.lastName,
    username: user?.username,
    primaryEmailAddress: user?.primaryEmailAddress?.emailAddress,
  });

  const avatarImageUrl = user?.hasImage ? user.imageUrl : null;

  const positionPopoverWithFallbackCoordinates = useCallback(() => {
    const triggerElement = triggerReference.current;
    const popoverElement = popoverReference.current;

    if (!triggerElement || !popoverElement || supportsCssPositionArea()) {
      return;
    }

    const viewportEdgePaddingPixels = 8;
    const triggerOffsetPixels = 8;
    const triggerBounds = triggerElement.getBoundingClientRect();
    const popoverBounds = popoverElement.getBoundingClientRect();
    const popoverWidth = popoverBounds.width || 240;
    const popoverHeight = popoverBounds.height || 160;

    let computedLeft = triggerBounds.right - popoverWidth;
    const maximumLeft =
      window.innerWidth - popoverWidth - viewportEdgePaddingPixels;
    computedLeft = Math.min(
      Math.max(viewportEdgePaddingPixels, computedLeft),
      Math.max(viewportEdgePaddingPixels, maximumLeft)
    );

    const spaceBelow = window.innerHeight - triggerBounds.bottom;
    const shouldPlaceAbove =
      spaceBelow < popoverHeight + triggerOffsetPixels &&
      triggerBounds.top > popoverHeight + triggerOffsetPixels;

    const computedTop = shouldPlaceAbove
      ? Math.max(
          viewportEdgePaddingPixels,
          triggerBounds.top - popoverHeight - triggerOffsetPixels
        )
      : Math.min(
          window.innerHeight - popoverHeight - viewportEdgePaddingPixels,
          triggerBounds.bottom + triggerOffsetPixels
        );

    popoverElement.style.left = `${Math.round(computedLeft)}px`;
    popoverElement.style.top = `${Math.round(computedTop)}px`;
  }, []);

  const focusFirstEnabledMenuItem = useCallback(() => {
    const menuGroupElement = menuGroupReference.current;
    if (!menuGroupElement) {
      return;
    }

    const enabledMenuItems = getEnabledMenuItems(menuGroupElement);
    if (enabledMenuItems.length > 0) {
      enabledMenuItems[0].focus({ preventScroll: true });
    }
  }, []);

  const closeAccountMenu = useCallback(
    (shouldRestoreFocusToTrigger: boolean) => {
      const popoverElement = popoverReference.current;
      const triggerElement = triggerReference.current;

      if (supportsNativePopover() && popoverElement) {
        if (popoverElement.matches(":popover-open")) {
          popoverElement.hidePopover();
        }
      } else {
        setIsMenuOpen(false);
      }

      if (shouldRestoreFocusToTrigger && triggerElement) {
        triggerElement.focus({ preventScroll: true });
      }
    },
    []
  );

  // Explicit anchor pairing only when position-area exists without implicit ToggleEvent source support
  useEffect(() => {
    const triggerElement = triggerReference.current;
    const popoverElement = popoverReference.current;

    if (
      !triggerElement ||
      !popoverElement ||
      !supportsCssPositionArea() ||
      supportsImplicitToggleSourceAnchor()
    ) {
      return;
    }

    const explicitAnchorName = `--header-account-anchor-${generatedIdentifier}`;
    triggerElement.style.setProperty("anchor-name", explicitAnchorName);
    popoverElement.style.setProperty("position-anchor", explicitAnchorName);

    return () => {
      triggerElement.style.removeProperty("anchor-name");
      popoverElement.style.removeProperty("position-anchor");
    };
  }, [generatedIdentifier]);

  // Synchronize aria-expanded, fallback positioning, and keyboard focus entry on native popover toggle
  useEffect(() => {
    const popoverElement = popoverReference.current;
    if (!popoverElement || !supportsNativePopover()) {
      return;
    }

    const handlePopoverToggle = (event: Event) => {
      const toggleEvent = event as PopoverToggleEvent;
      const isNowOpen = toggleEvent.newState === "open";
      setIsMenuOpen(isNowOpen);

      if (isNowOpen) {
        positionPopoverWithFallbackCoordinates();
        const shouldEnterMenu =
          shouldEnterMenuOnOpenReference.current ||
          !pointerTriggeredOpenReference.current;

        shouldEnterMenuOnOpenReference.current = false;
        pointerTriggeredOpenReference.current = false;

        if (shouldEnterMenu) {
          focusFirstEnabledMenuItem();
        }
      } else {
        shouldEnterMenuOnOpenReference.current = false;
        pointerTriggeredOpenReference.current = false;
      }
    };

    popoverElement.addEventListener("toggle", handlePopoverToggle);
    return () => {
      popoverElement.removeEventListener("toggle", handlePopoverToggle);
    };
  }, [focusFirstEnabledMenuItem, positionPopoverWithFallbackCoordinates]);

  // Fallback focusgroup behavior (ARIA menu roles and arrow/Home/End navigation) when native focusgroup is unsupported
  useEffect(() => {
    const menuGroupElement = menuGroupReference.current;
    if (!menuGroupElement || "focusGroup" in HTMLElement.prototype) {
      return;
    }

    menuGroupElement.setAttribute("role", "menu");
    const interactiveItems = menuGroupElement.querySelectorAll<HTMLElement>(
      "a[href]:not([role]), button:not([role])"
    );
    interactiveItems.forEach((menuItemElement) => {
      menuItemElement.setAttribute("role", "menuitem");
    });

    const handleFallbackArrowNavigation = (event: globalThis.KeyboardEvent) => {
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
        return;
      }

      const enabledItems = getEnabledMenuItems(menuGroupElement);
      if (enabledItems.length === 0) {
        return;
      }

      const activeElement = document.activeElement as HTMLElement | null;
      const currentIndex = activeElement
        ? enabledItems.indexOf(activeElement)
        : -1;

      if (currentIndex < 0) {
        return;
      }

      let nextIndex = 0;
      if (event.key === "Home") {
        nextIndex = 0;
      } else if (event.key === "End") {
        nextIndex = enabledItems.length - 1;
      } else if (event.key === "ArrowUp") {
        nextIndex = (currentIndex - 1 + enabledItems.length) % enabledItems.length;
      } else {
        nextIndex = (currentIndex + 1) % enabledItems.length;
      }

      event.preventDefault();
      event.stopImmediatePropagation();
      enabledItems[nextIndex].focus({ preventScroll: true });
    };

    menuGroupElement.addEventListener(
      "keydown",
      handleFallbackArrowNavigation,
      true
    );

    return () => {
      menuGroupElement.removeEventListener(
        "keydown",
        handleFallbackArrowNavigation,
        true
      );
    };
  }, []);

  // Keep menu closed when focus leaves the menu system, and reposition on viewport changes if using coordinate fallback
  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    positionPopoverWithFallbackCoordinates();

    const handleDocumentFocusIn = (event: FocusEvent) => {
      const targetNode = event.target as Node | null;
      const triggerElement = triggerReference.current;
      const popoverElement = popoverReference.current;

      if (
        targetNode &&
        !popoverElement?.contains(targetNode) &&
        !triggerElement?.contains(targetNode)
      ) {
        closeAccountMenu(false);
      }
    };

    const handleFallbackOutsidePointerDown = (
      event: globalThis.PointerEvent
    ) => {
      if (supportsNativePopover()) {
        return;
      }

      const targetNode = event.target as Node | null;
      const triggerElement = triggerReference.current;
      const popoverElement = popoverReference.current;

      if (
        targetNode &&
        !popoverElement?.contains(targetNode) &&
        !triggerElement?.contains(targetNode)
      ) {
        closeAccountMenu(false);
      }
    };

    const handleViewportGeometryChange = () => {
      positionPopoverWithFallbackCoordinates();
    };

    document.addEventListener("focusin", handleDocumentFocusIn);
    document.addEventListener("pointerdown", handleFallbackOutsidePointerDown);
    window.addEventListener("resize", handleViewportGeometryChange);
    window.addEventListener("scroll", handleViewportGeometryChange, true);

    return () => {
      document.removeEventListener("focusin", handleDocumentFocusIn);
      document.removeEventListener(
        "pointerdown",
        handleFallbackOutsidePointerDown
      );
      window.removeEventListener("resize", handleViewportGeometryChange);
      window.removeEventListener("scroll", handleViewportGeometryChange, true);
    };
  }, [
    closeAccountMenu,
    isMenuOpen,
    positionPopoverWithFallbackCoordinates,
  ]);

  const handleTriggerPointerDown = () => {
    pointerTriggeredOpenReference.current = true;
  };

  const handleTriggerClick = () => {
    if (supportsInvokerCommands()) {
      return;
    }

    const popoverElement = popoverReference.current;
    const triggerElement = triggerReference.current;

    if (supportsNativePopover() && popoverElement) {
      if (popoverElement.matches(":popover-open")) {
        popoverElement.hidePopover();
      } else {
        try {
          (
            popoverElement as HTMLElement & {
              showPopover: (options?: { source?: HTMLElement }) => void;
            }
          ).showPopover(
            triggerElement ? { source: triggerElement } : undefined
          );
        } catch {
          popoverElement.showPopover();
        }
      }
      return;
    }

    const nextOpenState = !isMenuOpen;
    setIsMenuOpen(nextOpenState);
    if (nextOpenState) {
      const shouldEnterMenu =
        shouldEnterMenuOnOpenReference.current ||
        !pointerTriggeredOpenReference.current;
      shouldEnterMenuOnOpenReference.current = false;
      pointerTriggeredOpenReference.current = false;

      if (shouldEnterMenu) {
        requestAnimationFrame(() => {
          focusFirstEnabledMenuItem();
        });
      }
    }
  };

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      pointerTriggeredOpenReference.current = false;
      shouldEnterMenuOnOpenReference.current = true;

      if (isMenuOpen) {
        focusFirstEnabledMenuItem();
      } else {
        triggerReference.current?.click();
      }
    } else if (event.key === "Escape" && isMenuOpen) {
      event.preventDefault();
      closeAccountMenu(true);
    }
  };

  const handleMenuGroupKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeAccountMenu(true);
    } else if (event.key === "Tab") {
      closeAccountMenu(false);
    }
  };

  const handleMenuItemPointerMove = (event: PointerEvent<HTMLElement>) => {
    const hoveredElement = event.currentTarget;
    if (document.activeElement !== hoveredElement) {
      hoveredElement.focus({ preventScroll: true });
    }
  };

  const handleAccountLinkClick = () => {
    closeAccountMenu(false);
  };

  const handleSignOutClick = async () => {
    if (isSigningOut) {
      return;
    }

    setIsSigningOut(true);
    closeAccountMenu(false);

    try {
      await signOut({ redirectUrl: "/" });
    } finally {
      setIsSigningOut(false);
    }
  };

  const triggerCommandAttributes = {
    commandfor: popoverElementId,
    command: "toggle-popover",
  } as Record<string, string>;

  const popoverNativeAttributes = {
    popover: "auto",
  } as Record<string, string>;

  const menuFocusgroupAttributes = {
    focusgroup: "menu nomemory",
  } as Record<string, string>;

  const accessibleTriggerLabel = isLoaded
    ? `Open account menu for ${resolvedIdentity.displayName}`
    : "Open account menu";

  return (
    <div className="header-account-menu-root">
      <button
        ref={triggerReference}
        id={triggerElementId}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isMenuOpen}
        aria-label={accessibleTriggerLabel}
        onPointerDown={handleTriggerPointerDown}
        onClick={handleTriggerClick}
        onKeyDown={handleTriggerKeyDown}
        className="header-account-menu-trigger"
        {...triggerCommandAttributes}
      >
        <Avatar className="size-full rounded-full after:hidden">
          {avatarImageUrl ? (
            <AvatarImage
              src={avatarImageUrl}
              alt=""
              className="object-cover"
            />
          ) : null}
          <AvatarFallback className="bg-primary text-on-primary font-label type-label-sm font-bold">
            {resolvedIdentity.initials}
          </AvatarFallback>
        </Avatar>
      </button>

      <div
        ref={popoverReference}
        id={popoverElementId}
        data-fallback-open={isMenuOpen ? "true" : "false"}
        className="header-account-menu-popover"
        {...popoverNativeAttributes}
      >
        <div className="header-account-menu-identity">
          <Avatar className="size-9 rounded-full border border-outline-variant shrink-0 after:hidden">
            {avatarImageUrl ? (
              <AvatarImage
                src={avatarImageUrl}
                alt=""
                className="object-cover"
              />
            ) : null}
            <AvatarFallback className="bg-primary text-on-primary font-label type-label-sm font-bold">
              {resolvedIdentity.initials}
            </AvatarFallback>
          </Avatar>
          <div className="header-account-menu-identity-text">
            <span className="header-account-menu-name">
              {resolvedIdentity.displayName}
            </span>
            {resolvedIdentity.secondaryLabel ? (
              <span className="header-account-menu-secondary">
                {resolvedIdentity.secondaryLabel}
              </span>
            ) : null}
          </div>
        </div>

        <hr className="header-account-menu-separator" />

        <div
          ref={menuGroupReference}
          aria-labelledby={triggerElementId}
          onKeyDown={handleMenuGroupKeyDown}
          className="header-account-menu-list"
          {...menuFocusgroupAttributes}
        >
          <Link
            href="/account"
            onClick={handleAccountLinkClick}
            onPointerMove={handleMenuItemPointerMove}
            className="header-account-menu-item"
          >
            <span className="header-account-menu-item-icon" aria-hidden="true">
              <User className="size-4" />
            </span>
            <span>My account</span>
          </Link>

          <hr className="header-account-menu-separator" />

          <button
            type="button"
            disabled={isSigningOut}
            onClick={handleSignOutClick}
            onPointerMove={handleMenuItemPointerMove}
            className="header-account-menu-item header-account-menu-item-signout"
          >
            <span className="header-account-menu-item-icon" aria-hidden="true">
              <LogOut className="size-4" />
            </span>
            <span>{isSigningOut ? "Signing out..." : "Sign out"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
