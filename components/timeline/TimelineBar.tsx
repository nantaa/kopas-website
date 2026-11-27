"use client";

import { useState } from "react";
import type { ComputedTimelineStep } from "@/lib/timeline";

interface TimelineBarProps {
  steps: ComputedTimelineStep[];
  locale: "id" | "en";
  totalDays: number;
  /** When true, force compact vertical ledger rows even in wider containers. */
  compact?: boolean;
}

const SEGMENT_STYLES: Record<string, string> = {
  brief: "bg-[#FFFDFB] border-[1.5px] border-[#172536]",
  design: "bg-[#346AC2]",
  build: "bg-[#172536]",
  review: "bg-[#FD9653] border-[1.5px] border-[#172536]",
  launch: "bg-[#BD3E22]",
  onboarding: "bg-[#346AC2]",
};

export default function TimelineBar({
  steps,
  locale,
  totalDays,
  compact = false,
}: TimelineBarProps) {
  const [activeKey, setActiveKey] = useState<string | null>(null);

  if (steps.length === 0 || totalDays <= 0) return null;

  const isId = locale === "id";
  const dayUnit = (n: number) =>
    isId ? `${n} hari kerja` : n === 1 ? "1 working day" : `${n} working days`;
  const dayPrefix = isId ? "H" : "D";

  // Precompute cumulative day ranges (e.g., D1–D6) purely without mutating render locals
  const enriched = steps.reduce<
    Array<
      ComputedTimelineStep & {
        startDay: number;
        endDay: number;
        rangeText: string;
        styleClass: string;
      }
    >
  >((acc, step) => {
    const start = acc.length === 0 ? 1 : acc[acc.length - 1].endDay + 1;
    const end = start + Math.max(1, step.days) - 1;
    acc.push({
      ...step,
      startDay: start,
      endDay: end,
      rangeText: start === end ? `${dayPrefix}${start}` : `${dayPrefix}${start}–${dayPrefix}${end}`,
      styleClass: SEGMENT_STYLES[step.step_key] ?? "bg-[#172536]",
    });
    return acc;
  }, []);

  return (
    <div className="space-y-3 [container-type:inline-size]">
      {/* Top summary strip */}
      <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[var(--color-ink-muted)] tabular-nums">
        <span>
          {dayPrefix}1 → {dayPrefix}
          {totalDays}
        </span>
        <span>{dayUnit(totalDays)}</span>
      </div>

      {/* Proportional Segmented Ribbon — zero text inside or under segments */}
      <div
        data-testid="timeline-ribbon"
        aria-hidden="true"
        className="flex h-3 w-full items-stretch gap-[2px] rounded-full bg-[var(--color-bg)] p-[1px]"
      >
        {enriched.map((step) => {
          const isActive = activeKey === step.step_key;
          const isDimmed = activeKey !== null && !isActive;
          return (
            <div
              key={step.step_key}
              data-step={step.step_key}
              data-active={isActive ? "true" : undefined}
              data-dimmed={isDimmed ? "true" : undefined}
              style={{ flexGrow: Math.max(1, step.days), flexBasis: 0 }}
              className={`min-w-[8px] rounded-[3px] transition-opacity duration-150 ${step.styleClass} ${
                isDimmed ? "opacity-40" : "opacity-100"
              }`}
            />
          );
        })}
      </div>

      {/* Decoupled Milestone Ledger: 1-line rows in narrow/compact containers, equal-width grid when wide */}
      <ul
        className={
          compact
            ? "divide-y divide-[var(--color-border)]"
            : "divide-y divide-[var(--color-border)] @[560px]:grid @[560px]:grid-cols-5 @[560px]:gap-3 @[560px]:divide-y-0"
        }
      >
        {enriched.map((step) => {
          const label = isId ? step.label_id : step.label_en;
          const isActive = activeKey === step.step_key;
          return (
            <li
              key={step.step_key}
              tabIndex={0}
              onMouseEnter={() => setActiveKey(step.step_key)}
              onMouseLeave={() => setActiveKey(null)}
              onFocus={() => setActiveKey(step.step_key)}
              onBlur={() => setActiveKey(null)}
              className={`group flex min-h-[40px] items-center justify-between gap-2 py-2 px-1.5 rounded-[6px] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ink)] ${
                compact
                  ? ""
                  : "@[560px]:flex-col @[560px]:items-start @[560px]:justify-between @[560px]:rounded-[10px] @[560px]:border @[560px]:border-[var(--color-border)] @[560px]:bg-[var(--color-bg)] @[560px]:p-3"
              } ${isActive ? "bg-[var(--color-bg-warm)]" : ""}`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span
                  aria-hidden="true"
                  className={`h-2.5 w-2.5 shrink-0 rounded-[2px] ${step.styleClass}`}
                />
                <span className="text-xs sm:text-sm font-semibold text-[var(--color-ink)] leading-snug">
                  {label}
                </span>
                {step.addedDays > 0 && (
                  <span className="shrink-0 rounded bg-[var(--color-bg-warm)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--color-ink)]">
                    +{step.addedDays}
                  </span>
                )}
              </span>

              <span className="shrink-0 text-right text-xs font-medium text-[var(--color-ink-muted)] tabular-nums">
                <span className="mr-1.5 opacity-75">{step.rangeText}</span>
                <span>· {dayUnit(step.days)}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
