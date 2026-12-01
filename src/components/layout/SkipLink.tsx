export function SkipLink() {
  return (
    <a
      href="#main-content"
      className="type-small sr-only focus:not-sr-only focus:fixed focus:top-[var(--space-2)] focus:left-[var(--space-2)] focus:z-[var(--z-skip)] focus:inline-flex focus:min-h-[var(--size-touch-min)] focus:items-center focus:rounded-[var(--radius-xs)] focus:bg-[var(--color-bg-espresso)] focus:px-[var(--space-3)] focus:text-[var(--color-ink-on-dark)]"
    >
      Skip to main content
    </a>
  );
}
