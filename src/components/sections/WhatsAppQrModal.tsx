"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { encode } from "uqr";
import { Badge, Button, Heading, Icon, Text } from "@/components/ui";
import { cn } from "@/lib/utils/format";

export interface WhatsAppQrModalProps {
  open: boolean;
  onClose: () => void;
  referenceCode: string;
  displayPhoneNumber: string;
  /** Full pre-filled WhatsApp URL (used for WhatsApp Web link). */
  whatsAppWebUrl: string;
  /** QR-optimized WhatsApp URL (may trim extra-long notes for reliable scanning). */
  qrWhatsAppUrl: string;
  /** Full formatted message (shown in preview & copied to clipboard). */
  fullMessage: string;
  /** Whether the Notes field was trimmed in the QR payload for scan reliability. */
  notesTruncatedInQr?: boolean;
}

interface QrSvgGeometry {
  size: number;
  pathData: string;
}

function buildQrSvgGeometry(payload: string): QrSvgGeometry {
  let encoded;
  try {
    encoded = encode(payload, { ecc: "M", border: 4 });
  } catch {
    encoded = encode(payload, { ecc: "L", border: 4 });
  }

  const { size, data } = encoded;
  const commands: string[] = [];

  for (let y = 0; y < size; y += 1) {
    const row = data[y];
    if (!row) continue;

    let x = 0;
    while (x < size) {
      if (!row[x]) {
        x += 1;
        continue;
      }

      const startX = x;
      while (x < size && row[x]) {
        x += 1;
      }
      const runLength = x - startX;
      commands.push(`M${startX} ${y}h${runLength}v1h-${runLength}z`);
    }
  }

  return {
    size,
    pathData: commands.join(""),
  };
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selector = [
    "a[href]",
    "button:not([disabled])",
    "summary",
    "input:not([disabled])",
    "select:not([disabled])",
    "textarea:not([disabled])",
    '[tabindex]:not([tabindex="-1"])',
  ].join(",");

  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => !el.hasAttribute("aria-hidden") && el.offsetParent !== null,
  );
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to textarea fallback
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function WhatsAppQrModal({
  open,
  onClose,
  referenceCode,
  displayPhoneNumber,
  whatsAppWebUrl,
  qrWhatsAppUrl,
  fullMessage,
  notesTruncatedInQr = false,
}: WhatsAppQrModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const [copied, setCopied] = useState(false);

  const qrGeometry = useMemo(() => buildQrSvgGeometry(qrWhatsAppUrl), [qrWhatsAppUrl]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }

    const previousActive =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Move keyboard focus into the dialog
    const frameId = window.requestAnimationFrame(() => {
      closeButtonRef.current?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        if (copyTimerRef.current !== null) {
          window.clearTimeout(copyTimerRef.current);
          copyTimerRef.current = null;
        }
        setCopied(false);
        onClose();
        return;
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusable = getFocusableElements(dialogRef.current);
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frameId);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previousActive?.focus();
    };
  }, [open, onClose]);

  const handleClose = () => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
    setCopied(false);
    onClose();
  };

  const handleCopyMessage = async () => {
    const ok = await copyTextToClipboard(fullMessage);
    if (ok) {
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 2500);
    }
  };

  if (!open || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center bg-[#18110d]/70 p-[var(--space-2)] backdrop-blur-[2px] sm:p-[var(--space-3)]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          handleClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="max-h-[92vh] w-full max-w-[34rem] overflow-y-auto rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-paper)] p-[var(--space-4)] shadow-[var(--shadow-subtle)] sm:p-[var(--space-5)]"
      >
        <div className="flex items-start justify-between gap-[var(--space-2)]">
          <div className="flex flex-wrap items-center gap-[var(--space-1)]">
            <Badge tone="sage">
              <Icon name="check" />
              <span>Enquiry Recorded</span>
            </Badge>
            <span className="tabular-price type-caption font-medium text-[var(--color-ink-secondary)]">
              Ref: {referenceCode}
            </span>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={handleClose}
            aria-label="Close WhatsApp QR modal"
            className="inline-flex min-h-[var(--size-touch-min)] min-w-[var(--size-touch-min)] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] border border-transparent text-[var(--color-ink-secondary)] transition-colors duration-[var(--duration-fast)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink-primary)]"
          >
            <Icon name="close" />
          </button>
        </div>

        <div className="mt-[var(--space-2)]">
          <Heading as="h3" level="h3" id={titleId}>
            Scan to Send on WhatsApp
          </Heading>
          <p
            id={descriptionId}
            className="type-small mt-[var(--space-1)] text-[var(--color-ink-secondary)]"
          >
            Point your phone camera at this QR code to open WhatsApp with your details pre-filled
            for{" "}
            <span className="tabular-price font-medium text-[var(--color-ink-primary)]">
              {displayPhoneNumber}
            </span>
            .
          </p>
        </div>

        {/* High-contrast onsite SVG QR code */}
        <div className="mt-[var(--space-3)] flex flex-col items-center rounded-[var(--radius-sm)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] p-[var(--space-3)]">
          <div className="w-full max-w-[15rem] rounded-[var(--radius-xs)] border border-[var(--color-border-subtle)] bg-[#ffffff] p-[var(--space-1)]">
            <svg
              viewBox={`0 0 ${qrGeometry.size} ${qrGeometry.size}`}
              role="img"
              aria-label={`WhatsApp QR code for reservation reference ${referenceCode} to ${displayPhoneNumber}`}
              shapeRendering="crispEdges"
              className="block h-auto w-full"
            >
              <rect width={qrGeometry.size} height={qrGeometry.size} fill="#ffffff" />
              <path d={qrGeometry.pathData} fill="#1e1510" />
            </svg>
          </div>

          <Text variant="caption" tone="secondary" className="mt-[var(--space-2)] text-center">
            Generated directly in your browser — scan with your camera app or WhatsApp scanner.
          </Text>

          {notesTruncatedInQr ? (
            <Text variant="caption" tone="secondary" className="mt-[var(--space-1)] text-center">
              Long notes were shortened in the QR code for faster scanning; your full note is saved
              under{" "}
              <span className="font-medium text-[var(--color-ink-primary)]">{referenceCode}</span>{" "}
              and included in WhatsApp Web and Copy Message.
            </Text>
          ) : null}
        </div>

        {/* Collapsible message preview */}
        <details className="mt-[var(--space-3)] rounded-[var(--radius-xs)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)]">
          <summary className="type-small flex min-h-[var(--size-touch-min)] cursor-pointer list-none items-center justify-between gap-[var(--space-2)] px-[var(--space-2)] font-medium text-[var(--color-ink-primary)] select-none">
            <span>Preview formatted WhatsApp message</span>
            <Icon name="chevron-down" className="text-[var(--color-ink-secondary)]" />
          </summary>
          <div className="border-t border-[var(--color-border-subtle)] px-[var(--space-2)] py-[var(--space-2)]">
            <pre className="type-caption max-h-[12rem] overflow-y-auto whitespace-pre-wrap break-words font-sans text-[var(--color-ink-secondary)]">
              {fullMessage}
            </pre>
          </div>
        </details>

        {/* Secondary desktop actions */}
        <div className="mt-[var(--space-4)] flex flex-col gap-[var(--space-2)] sm:flex-row sm:flex-wrap sm:items-center">
          <a
            href={whatsAppWebUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "inline-flex min-h-[var(--size-touch-min)] flex-1 items-center justify-center gap-[var(--space-1)] rounded-[var(--radius-xs)] border border-transparent bg-[var(--color-accent-primary)] px-[var(--space-3)] py-[var(--space-1)] type-small font-medium tracking-[0.01em] text-[var(--color-bg-paper)] transition-[background-color,transform] duration-[var(--duration-fast)] ease-[var(--ease-standard)] hover:bg-[var(--color-accent-hover)] active:translate-y-[1px]",
            )}
          >
            <Icon name="whatsapp" />
            <span>Open WhatsApp Web</span>
            <Icon name="arrow-external" />
          </a>

          <Button variant="secondary" onClick={handleCopyMessage} className="w-full sm:w-auto">
            <Icon name={copied ? "check" : "copy"} />
            <span>{copied ? "Copied" : "Copy Message"}</span>
          </Button>
        </div>

        <div className="mt-[var(--space-2)] flex justify-end">
          <Button variant="ghost" onClick={handleClose}>
            View Booking Summary
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
