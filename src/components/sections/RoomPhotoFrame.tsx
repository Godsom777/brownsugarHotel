"use client";

import Image from "next/image";
import { useState } from "react";
import { Badge, Icon } from "@/components/ui";

export interface RoomPhotoFrameProps {
  roomName: string;
  plateNumber: string;
  images: readonly string[];
  isEven: boolean;
  isPlaceholder: boolean;
}

export function RoomPhotoFrame({
  roomName,
  plateNumber,
  images,
  isEven,
  isPlaceholder,
}: RoomPhotoFrameProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const count = images.length;
  const activeImage = count > 0 ? images[activeIndex % count] : undefined;

  const showPrev = () => setActiveIndex((prev) => (prev - 1 + count) % count);
  const showNext = () => setActiveIndex((prev) => (prev + 1) % count);

  return (
    <div className="group relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-border-strong)]/60 bg-[var(--color-bg-molasses)] text-[var(--color-ink-on-dark)]">
      {activeImage ? (
        <>
          <Image
            src={activeImage}
            alt={
              count > 1
                ? `${roomName} room at Brown Sugar Hotel — photo ${activeIndex + 1} of ${count}`
                : `${roomName} room at Brown Sugar Hotel`
            }
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            quality={90}
            className="object-cover transition-transform duration-[var(--duration-slow)] ease-[var(--ease-editorial)] group-hover:scale-[1.03]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#120c09]/55 via-transparent to-[#120c09]/25"
          />
        </>
      ) : (
        <div
          className="absolute inset-0 opacity-70"
          style={{
            background: isEven
              ? "linear-gradient(135deg, rgba(154,82,30,0.28) 0%, rgba(24,17,13,0.92) 72%)"
              : "linear-gradient(225deg, rgba(216,149,85,0.22) 0%, rgba(24,17,13,0.94) 76%)",
          }}
        />
      )}

      <div className="relative z-10 flex h-full flex-col justify-between p-[var(--space-3)]">
        <div className="flex items-center justify-between">
          <span className="tabular-price type-overline rounded-[var(--radius-xs)] bg-[var(--color-bg-espresso)]/75 px-[var(--space-1)] py-[var(--space-0-5)] text-[var(--color-accent-on-dark)] backdrop-blur-sm">
            {plateNumber}
          </span>
          {isPlaceholder ? <Badge tone="dark">Preview</Badge> : null}
        </div>

        {count > 1 ? (
          <div className="flex items-center justify-between gap-[var(--space-2)]">
            <span className="tabular-price type-caption rounded-[var(--radius-xs)] bg-[var(--color-bg-espresso)]/80 px-[var(--space-1)] py-[var(--space-0-5)] text-[var(--color-ink-on-dark)] backdrop-blur-sm">
              {activeIndex + 1} / {count}
            </span>
            <div className="flex items-center gap-[var(--space-1)]">
              <button
                type="button"
                onClick={showPrev}
                aria-label={`Previous ${roomName} photo`}
                className="inline-flex min-h-[var(--size-touch-min)] min-w-[var(--size-touch-min)] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] border border-[var(--color-border-on-dark)] bg-[var(--color-bg-espresso)]/80 text-[var(--color-ink-on-dark)] backdrop-blur-sm transition-colors duration-[var(--duration-fast)] hover:border-[var(--color-accent-on-dark)] hover:text-[var(--color-accent-on-dark)]"
              >
                <Icon name="chevron-left" />
              </button>
              <button
                type="button"
                onClick={showNext}
                aria-label={`Next ${roomName} photo`}
                className="inline-flex min-h-[var(--size-touch-min)] min-w-[var(--size-touch-min)] cursor-pointer items-center justify-center rounded-[var(--radius-xs)] border border-[var(--color-border-on-dark)] bg-[var(--color-bg-espresso)]/80 text-[var(--color-ink-on-dark)] backdrop-blur-sm transition-colors duration-[var(--duration-fast)] hover:border-[var(--color-accent-on-dark)] hover:text-[var(--color-accent-on-dark)]"
              >
                <Icon name="chevron-right" />
              </button>
            </div>
          </div>
        ) : !activeImage ? (
          <p className="type-caption text-[var(--color-ink-muted-on-dark)]">
            {roomName} photo coming soon
          </p>
        ) : null}
      </div>
    </div>
  );
}
