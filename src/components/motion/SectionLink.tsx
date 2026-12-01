"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from "react";
import { useMotion } from "./SmoothScrollProvider";

export const SELECT_ROOM_EVENT = "brownsugar:select-room";

export interface SectionLinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href: string;
  children: ReactNode;
}

/**
 * Responsive anchor-aware link:
 * - When clicking a same-page `#section` (or `/?room=...#contact`) link whose target exists
 *   in the current DOM, intercepts immediately (0ms, zero server round-trip), scrolls smoothly
 *   via Lenis (or native instant scroll under reduced motion), works repeatedly on 2nd/3rd clicks,
 *   and notifies `EnquiryForm` if a `?room=` parameter was requested.
 * - Falls back cleanly to standard Next.js routing across different pages.
 */
export function SectionLink({ href, onClick, children, ...props }: SectionLinkProps) {
  const pathname = usePathname();
  const { lenis, reducedMotion } = useMotion();

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    let parsed: URL;
    try {
      parsed = new URL(href, window.location.origin);
    } catch {
      return;
    }

    const hashId = parsed.hash.replace(/^#/, "");
    if (!hashId) {
      return;
    }

    const targetEl = document.getElementById(hashId);
    const sameRoute =
      parsed.pathname === pathname ||
      (parsed.pathname === "/" &&
        targetEl !== null &&
        pathname === "/rooms" &&
        hashId === "contact");

    if (sameRoute && targetEl) {
      event.preventDefault();

      const requestedRoom = parsed.searchParams.get("room");
      if (requestedRoom) {
        window.dispatchEvent(
          new CustomEvent(SELECT_ROOM_EVENT, { detail: { roomSlug: requestedRoom } }),
        );
      }

      const nextUrl = `${pathname}${parsed.search}${parsed.hash}`;
      window.history.replaceState(null, "", nextUrl);

      if (lenis && !reducedMotion) {
        lenis.scrollTo(targetEl, { offset: -76, duration: 0.9 });
      } else {
        targetEl.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
      }
    }
  };

  return (
    <Link href={href} onClick={handleClick} {...props}>
      {children}
    </Link>
  );
}
