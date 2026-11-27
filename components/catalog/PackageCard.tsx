import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatIDR } from "@/lib/pricing";
import type { FullPackageRecord } from "@/lib/fallback-catalog";

interface PackageCardProps {
  pkg: FullPackageRecord;
  locale: "id" | "en";
  perMonthLabel: string;
  priorityImage?: boolean;
  cardIndex?: number;
}

export default function PackageCard({
  pkg,
  locale,
  perMonthLabel,
  priorityImage = false,
  cardIndex = 0,
}: PackageCardProps) {
  const isId = locale === "id";
  const name = isId ? pkg.name_id : pkg.name_en;
  const summary = isId ? pkg.summary_id : pkg.summary_en;
  const alt = isId ? pkg.image_alt_id : pkg.image_alt_en;
  const previewDeliverables = (isId ? pkg.deliverables_id : pkg.deliverables_en).slice(0, 2);
  const daysText = isId
    ? `${pkg.base_days} hari kerja`
    : pkg.base_days === 1
      ? "1 working day"
      : `${pkg.base_days} working days`;

  const paceBadge = pkg.is_monthly
    ? isId
      ? "Bulanan"
      : "Monthly"
    : pkg.rush_allowed
      ? isId
        ? "Bisa kilat"
        : "Rush option"
      : isId
        ? "Harga tetap"
        : "Fixed scope";

  return (
    <Link
      href={`/${locale}/packages/${pkg.slug}`}
      style={{ "--card-idx": cardIndex } as CSSProperties}
      className="kps-card-reveal group flex flex-col overflow-hidden rounded-[16px] border border-[var(--color-border-strong)] bg-[var(--color-bg)] transition-colors hover:border-[var(--color-ink)]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--color-bg-warm)]">
        <Image
          src={pkg.image_path}
          alt={alt}
          width={1200}
          height={900}
          priority={priorityImage}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-[var(--color-ink)]/15 bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[var(--color-ink)] shadow-xs backdrop-blur-xs">
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${
              pkg.is_monthly
                ? "bg-[var(--color-blue-link)]"
                : pkg.rush_allowed
                  ? "bg-[var(--color-cta)]"
                  : "bg-[var(--color-ink)]"
            }`}
          />
          {paceBadge}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
        <div className="space-y-3">
          <div className="space-y-1.5">
            <h3 className="font-display text-xl font-bold text-[var(--color-ink)] transition-colors group-hover:text-[var(--color-blue-link)]">
              {name}
            </h3>
            <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">{summary}</p>
          </div>

          {previewDeliverables.length > 0 && (
            <ul className="flex flex-wrap gap-1.5 pt-0.5" aria-label={isId ? "Cakupan utama" : "Key deliverables"}>
              {previewDeliverables.map((item) => (
                <li
                  key={item}
                  className="max-w-full truncate rounded-[7px] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--color-ink)]"
                >
                  {item}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Inset tonal pricing tray instead of simple gray divider line */}
        <div
          data-testid="package-card-tray"
          className="flex items-center justify-between gap-3 rounded-[11px] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 transition-colors group-hover:bg-[var(--color-bg-warm)]/60"
        >
          <div className="min-w-0">
            <p className="font-display text-xl sm:text-2xl font-bold text-[var(--color-ink)] tabular-nums leading-tight">
              {formatIDR(pkg.base_price)}
              {pkg.is_monthly && (
                <span className="ml-1 font-sans text-xs font-medium text-[var(--color-ink-muted)]">
                  /{perMonthLabel}
                </span>
              )}
            </p>
            <p className="text-xs font-semibold text-[var(--color-ink-muted)] tabular-nums">
              {daysText}
            </p>
          </div>

          <span
            aria-hidden="true"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-white text-[var(--color-ink)] transition-colors group-hover:border-[var(--color-ink)] group-hover:bg-[var(--color-ink)] group-hover:text-white"
          >
            <ArrowRight className="h-4 w-4" strokeWidth={2} />
          </span>
        </div>
      </div>
    </Link>
  );
}
