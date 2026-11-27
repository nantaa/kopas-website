import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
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
  const daysText = isId
    ? `${pkg.base_days} hari kerja`
    : pkg.base_days === 1
      ? "1 working day"
      : `${pkg.base_days} working days`;

  return (
    <Link
      href={`/${locale}/packages/${pkg.slug}`}
      style={{ "--card-idx": cardIndex } as CSSProperties}
      className="kps-card-reveal group flex flex-col overflow-hidden rounded-[16px] border border-[var(--color-border-strong)] bg-[var(--color-bg)] hover:border-[var(--color-blue)]"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[var(--color-border)] bg-[var(--color-bg-warm)]">
        <Image
          src={pkg.image_path}
          alt={alt}
          width={1200}
          height={900}
          priority={priorityImage}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="h-full w-full object-cover"
        />
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4 p-5">
        <div className="space-y-2">
          <h3 className="font-display text-xl font-bold text-[var(--color-ink)] group-hover:text-[var(--color-blue-link)]">
            {name}
          </h3>
          <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">{summary}</p>
        </div>

        <div className="flex items-baseline justify-between gap-3 border-t border-[var(--color-border)] pt-3">
          <p className="font-display text-2xl font-bold text-[var(--color-ink)] tabular-nums">
            {formatIDR(pkg.base_price)}
            {pkg.is_monthly && (
              <span className="ml-1 font-sans text-xs font-medium text-[var(--color-ink-muted)]">
                /{perMonthLabel}
              </span>
            )}
          </p>
          <span className="text-sm font-semibold text-[var(--color-ink-muted)] tabular-nums">
            {daysText}
          </span>
        </div>
      </div>
    </Link>
  );
}

