"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import { recommendPackage } from "@/lib/finder";
import { formatIDR } from "@/lib/pricing";
import type { FinderQuestionRecord, FullPackageRecord } from "@/lib/fallback-catalog";
import { useConsent } from "@/components/analytics/ConsentProvider";

interface FinderStepperProps {
  locale: "id" | "en";
  questions: FinderQuestionRecord[];
  packages: FullPackageRecord[];
}

export default function FinderStepper({ locale, questions, packages }: FinderStepperProps) {
  const t = useTranslations("finder");
  const isId = locale === "id";
  const { track } = useConsent();

  const sortedQuestions = [...questions].sort((a, b) => a.sort_order - b.sort_order).slice(0, 3);
  const [stepIndex, setStepIndex] = useState(0);
  const [chosenOptionIds, setChosenOptionIds] = useState<string[]>([]);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const startedSentRef = useRef(false);

  const isComplete = stepIndex >= sortedQuestions.length;

  useEffect(() => {
    if (!startedSentRef.current) {
      startedSentRef.current = true;
      track({
        name: "finder_started",
        props: {},
        path: `/${locale}/finder`,
        locale,
      });
    }
  }, [locale, track]);

  const recommendation = (() => {
    if (!isComplete || packages.length === 0) return null;
    const weights: Record<string, number> = {};
    let budgetMax: number | null = null;
    let daysMax: number | null = null;

    sortedQuestions.forEach((q, idx) => {
      const optId = chosenOptionIds[idx];
      const opt = q.options.find((o) => o.id === optId);
      if (!opt) return;
      for (const [pkgId, pts] of Object.entries(opt.weights)) {
        weights[pkgId] = (weights[pkgId] ?? 0) + pts;
      }
      if (opt.budget_max !== null) budgetMax = opt.budget_max;
      if (opt.days_max !== null) daysMax = opt.days_max;
    });

    return recommendPackage(packages, weights, { budgetMax, daysMax });
  })();

  useEffect(() => {
    if (isComplete && recommendation) {
      resultHeadingRef.current?.focus();
      track({
        name: "finder_completed",
        props: { result: recommendation.primary.slug },
        path: `/${locale}/finder`,
        locale,
      });
    }
  }, [isComplete, recommendation, locale, track]);

  const handlePickOption = (optionId: string) => {
    const nextAnswers = [...chosenOptionIds];
    nextAnswers[stepIndex] = optionId;
    setChosenOptionIds(nextAnswers);
    setStepIndex(stepIndex + 1);
  };

  const handleBack = () => {
    if (stepIndex === 0) return;
    setStepIndex(stepIndex - 1);
  };

  if (sortedQuestions.length === 0) return null;

  if (isComplete && recommendation) {
    const primaryPkg = packages.find((p) => p.id === recommendation.primary.id) ?? packages[0];
    const altPkg = recommendation.alternative
      ? packages.find((p) => p.id === recommendation.alternative?.id) ?? null
      : null;

    const chosenChips = sortedQuestions
      .map((q, idx) => {
        const opt = q.options.find((o) => o.id === chosenOptionIds[idx]);
        return opt ? (isId ? opt.label_id : opt.label_en) : null;
      })
      .filter((x): x is string => Boolean(x));

    const daysLabel = (n: number) => (isId ? `${n} hari` : n === 1 ? "1 day" : `${n} days`);

    return (
      <div className="space-y-6 rounded-[16px] border-2 border-[var(--color-ink)] bg-[var(--color-bg-warm)] p-6 sm:p-8">
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-ink-muted)]">
            {t("bestMatch")}
          </p>
          <h2
            ref={resultHeadingRef}
            tabIndex={-1}
            className="font-display text-3xl font-bold text-[var(--color-ink)] outline-none"
          >
            {isId ? primaryPkg.name_id : primaryPkg.name_en}
          </h2>
          <p className="font-display text-xl font-bold text-[var(--color-ink)] tabular-nums">
            {formatIDR(primaryPkg.base_price)} · {daysLabel(primaryPkg.base_days)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2" aria-label={t("answersLabel")}>
          {chosenChips.map((chip) => (
            <span
              key={chip}
              className="rounded-full border border-[var(--color-ink)] bg-[var(--color-bg)] px-3 py-1 text-xs font-semibold text-[var(--color-ink)]"
            >
              {chip}
            </span>
          ))}
        </div>

        {recommendation.needsCustomQuote && (
          <p className="rounded-[10px] border border-[var(--color-terracotta)] bg-[var(--color-bg)] px-4 py-3 text-sm font-semibold text-[var(--color-terracotta)]">
            {t("customFallback")}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-4 pt-2">
          <Link href={`/${locale}/quote?pkg=${primaryPkg.slug}`} className="btn-primary text-sm">
            {t("startQuote")}
          </Link>
          <Link
            href={`/${locale}/packages`}
            className="min-h-[44px] inline-flex items-center text-sm font-semibold text-[var(--color-blue-warm)] hover:underline"
          >
            {t("seeOther")}
          </Link>
          <button
            type="button"
            onClick={handleBack}
            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer ml-auto"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t("back")}</span>
          </button>
        </div>

        {altPkg && (
          <div className="border-t border-[var(--color-border)] pt-4 text-sm text-[var(--color-ink-muted)]">
            <span className="font-semibold text-[var(--color-ink)]">{t("alternative")}: </span>
            <Link
              href={`/${locale}/packages/${altPkg.slug}`}
              className="font-semibold text-[var(--color-blue-warm)] hover:underline"
            >
              {isId ? altPkg.name_id : altPkg.name_en} ({formatIDR(altPkg.base_price)})
            </Link>
          </div>
        )}
      </div>
    );
  }

  const currentQuestion = sortedQuestions[stepIndex];
  const sortedOptions = [...currentQuestion.options].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div className="space-y-6 rounded-[16px] border-2 border-[var(--color-ink)] bg-[var(--color-bg)] p-6 sm:p-8">
      <div className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--color-blue-link)]">
          {t("progress", { n: stepIndex + 1 })}
        </p>
        <h2 className="font-display text-2xl font-bold text-[var(--color-ink)]">
          {isId ? currentQuestion.text_id : currentQuestion.text_en}
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {sortedOptions.map((opt) => {
          const isPicked = chosenOptionIds[stepIndex] === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => handlePickOption(opt.id)}
              className={`min-h-[56px] rounded-[12px] border px-4 py-3 text-left font-semibold transition-colors cursor-pointer ${
                isPicked
                  ? "border-2 border-[var(--color-ink)] bg-[var(--color-bg-warm)] text-[var(--color-ink)]"
                  : "border-[var(--color-border-strong)] bg-[var(--color-bg)] text-[var(--color-ink)] hover:bg-[var(--color-surface)]"
              }`}
            >
              {isId ? opt.label_id : opt.label_en}
            </button>
          );
        })}
      </div>

      {stepIndex > 0 && (
        <div>
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t("back")}</span>
          </button>
        </div>
      )}
    </div>
  );
}

