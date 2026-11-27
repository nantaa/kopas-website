import type { ComputedTimelineStep } from "@/lib/timeline";

interface TimelineBarProps {
  steps: ComputedTimelineStep[];
  locale: "id" | "en";
  totalDays: number;
  /** When true, always show vertical stacked list (no horizontal grid). Use in narrow sidebars. */
  compact?: boolean;
}

const STEP_COLORS: Record<string, string> = {
  brief: "bg-[var(--color-ink)] text-white",
  design: "bg-[var(--color-cta)] text-[var(--color-ink)]",
  build: "bg-[var(--color-blue-link)] text-white",
  review: "bg-[var(--color-terracotta)] text-white",
  launch: "bg-[var(--color-ink)] text-white",
  onboarding: "bg-[var(--color-blue-link)] text-white",
};

export default function TimelineBar({ steps, locale, totalDays, compact = false }: TimelineBarProps) {
  if (steps.length === 0 || totalDays <= 0) return null;

  const isId = locale === "id";
  const dayUnit = (n: number) =>
    isId ? `${n} hari kerja` : n === 1 ? "1 working day" : `${n} working days`;

  return (
    <div className="space-y-3">
      {/* Desktop CSS Grid horizontal bar chart — hidden in compact mode */}
      {!compact && (
        <div
          className="hidden sm:grid gap-1.5"
          style={{
            gridTemplateColumns: steps.map((s) => `${Math.max(1, s.days)}fr`).join(" "),
          }}
          aria-hidden="true"
        >
          {steps.map((step) => {
            const label = isId ? step.label_id : step.label_en;
            const colorClass = STEP_COLORS[step.step_key] ?? "bg-[var(--color-ink)] text-white";
            return (
              <div key={step.step_key} className="min-w-0 space-y-1.5">
                <div
                  className={`flex h-9 items-center justify-between rounded-[8px] px-2.5 text-xs font-bold ${colorClass}`}
                >
                  <span className="truncate">{label}</span>
                  {step.addedDays > 0 && (
                    <span className="ml-1 shrink-0 rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-bold text-[var(--color-ink)]">
                      +{step.addedDays}
                    </span>
                  )}
                </div>
                <p className="text-xs font-medium text-[var(--color-ink-muted)] tabular-nums">
                  {label} · {dayUnit(step.days)}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Vertical list — always shown in compact mode, mobile-only otherwise */}
      <ul className={compact ? "space-y-2" : "space-y-2 sm:sr-only"}>
        {steps.map((step) => {
          const label = isId ? step.label_id : step.label_en;
          return (
            <li
              key={step.step_key}
              className="flex items-center justify-between rounded-[8px] border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm"
            >
              <span className="font-semibold text-[var(--color-ink)]">
                {label}
                {step.addedDays > 0 && (
                  <span className="ml-2 rounded bg-[var(--color-bg-warm)] px-1.5 py-0.5 text-xs font-bold text-[var(--color-ink)]">
                    +{step.addedDays}
                  </span>
                )}
              </span>
              <span className="font-semibold text-[var(--color-ink-muted)] tabular-nums">
                {dayUnit(step.days)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

