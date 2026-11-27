export function BrandHorizonDivider({ label }: { label?: string }) {
  return (
    <div
      data-testid="brand-horizon-crest"
      aria-hidden={!label}
      className="mx-auto flex max-w-[1120px] items-center gap-4 px-4 py-4 md:px-6"
    >
      <span
        aria-hidden="true"
        className="h-px flex-1 bg-gradient-to-r from-transparent via-[var(--color-border-strong)] to-[var(--color-ink)]/35"
      />
      <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3.5 py-1.5 shadow-[0_1px_2px_rgba(23,37,54,0.05)]">
        <svg width="14" height="14" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <path d="M12 12H48L12 48V12Z" fill="#172536" />
          <path d="M52 16V52H16L52 16Z" fill="#BD3E22" />
        </svg>
        {label ? (
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--color-ink)]">
            {label}
          </span>
        ) : (
          <span aria-hidden="true" className="inline-flex items-center gap-1">
            <span className="h-1.5 w-3 rounded-full bg-[var(--color-cta)]" />
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-ink)]" />
            <span className="h-1.5 w-3 rounded-full bg-[var(--color-terracotta)]" />
          </span>
        )}
      </div>
      <span
        aria-hidden="true"
        className="h-px flex-1 bg-gradient-to-l from-transparent via-[var(--color-border-strong)] to-[var(--color-ink)]/35"
      />
    </div>
  );
}

export default function BrandGeometry() {
  return (
    <div
      aria-hidden="true"
      className="kps-hero-triad grid grid-cols-3 gap-3 sm:gap-4 rounded-[20px] border border-[var(--color-border-strong)] bg-[var(--color-bg)] p-4 sm:p-5 shadow-[0_1px_2px_rgba(23,37,54,0.06)]"
    >
      {/* 1. Spark primitive */}
      <div className="kps-triad-tile kps-triad-tile-1 flex aspect-[4/3] items-center justify-center rounded-[12px] bg-[var(--color-bg-warm)]">
        <svg
          width="48"
          height="48"
          viewBox="0 0 64 64"
          fill="none"
          className="kps-spark-svg"
        >
          <path
            d="M32 6C33.4 20.5 43.5 30.6 58 32C43.5 33.4 33.4 43.5 32 58C30.6 43.5 20.5 33.4 6 32C20.5 30.6 30.6 20.5 32 6Z"
            fill="#7F8287"
          />
        </svg>
      </div>

      {/* 2. Core Diagonal Split emblem */}
      <div className="kps-triad-tile kps-triad-tile-2 flex aspect-[4/3] items-center justify-center rounded-[12px] bg-[#F5F6F7]">
        <svg width="48" height="48" viewBox="0 0 64 64" fill="none">
          <path d="M12 12H48L12 48V12Z" fill="#172536" />
          <path d="M52 16V52H16L52 16Z" fill="#BD3E22" />
        </svg>
      </div>

      {/* 3. Sunrise Horizon primitive */}
      <div className="kps-triad-tile kps-triad-tile-3 flex aspect-[4/3] items-center justify-center rounded-[12px] bg-[var(--color-bg-warm)]">
        <svg width="56" height="48" viewBox="0 0 64 48" fill="none">
          <rect x="6" y="21" width="16" height="6" rx="2" fill="#FD9653" />
          <circle cx="32" cy="24" r="5" fill="#172536" />
          <rect x="42" y="21" width="16" height="6" rx="2" fill="#FD9653" />
        </svg>
      </div>
    </div>
  );
}
