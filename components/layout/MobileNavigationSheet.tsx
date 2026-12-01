"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { ChessKnightMark } from "@/components/shared/ChessKnightMark";
import {
  isNavigationItemActive,
  PRIMARY_NAVIGATION_ITEMS,
} from "@/components/layout/navigationItems";
import { cn } from "@/lib/utils";

export function MobileNavigationSheet() {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const currentPathname = usePathname();

  return (
    <Sheet open={isDrawerOpen} onOpenChange={setIsDrawerOpen}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon-lg"
          aria-label="Open navigation menu"
          className="lg:hidden rounded-[8px] border-outline-variant bg-surface-container-low text-on-surface hover:bg-surface-container-high"
        >
          <Menu className="size-5" aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="right"
        className="w-[300px] bg-surface-container border-l border-outline-variant p-0"
      >
        <SheetHeader className="px-5 py-4 border-b border-outline-variant text-left">
          <SheetTitle className="flex items-center gap-2.5">
            <ChessKnightMark size="sm" />
            <span className="font-headline type-headline-sm text-on-surface">
              Chess232
            </span>
          </SheetTitle>
          <SheetDescription className="font-body type-body-sm text-on-surface-variant">
            The Home of Sierra Leone Chess
          </SheetDescription>
        </SheetHeader>

        <nav aria-label="Mobile navigation" className="flex flex-col px-4 py-4">
          {PRIMARY_NAVIGATION_ITEMS.map((navigationItem) => {
            const isActiveLink = isNavigationItemActive(
              currentPathname,
              navigationItem.href
            );

            return (
              <Link
                key={navigationItem.href}
                href={navigationItem.href}
                aria-current={isActiveLink ? "page" : undefined}
                onClick={() => setIsDrawerOpen(false)}
                className={cn(
                  "py-2.5 px-3 rounded-[8px] font-label type-label-lg transition-colors duration-state-change",
                  isActiveLink
                    ? "bg-success-container text-primary border-l-2 border-primary"
                    : "text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
                )}
              >
                {navigationItem.label}
              </Link>
            );
          })}

          <Separator className="my-3 bg-outline-variant" />

          <Link
            href="/account"
            onClick={() => setIsDrawerOpen(false)}
            className="py-2.5 px-3 rounded-[8px] font-label type-label-lg text-on-surface hover:bg-surface-container-high"
          >
            My account
          </Link>
          <Link
            href="/sign-in"
            onClick={() => setIsDrawerOpen(false)}
            className="py-2.5 px-3 rounded-[8px] font-label type-label-lg text-on-surface hover:bg-surface-container-high"
          >
            Sign in
          </Link>

          <div className="pt-3 px-1">
            <Button
              asChild
              className="w-full h-10 rounded-[8px] bg-primary text-on-primary hover:bg-secondary font-label type-label-lg"
            >
              <Link href="/join" onClick={() => setIsDrawerOpen(false)}>
                Join community
              </Link>
            </Button>
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
