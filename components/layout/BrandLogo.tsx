import Image from "next/image";

interface BrandLogoProps {
  logoSrc: string | null;
  brandName: string;
}

export default function BrandLogo({ logoSrc, brandName }: BrandLogoProps) {
  return (
    <span className="kps-logo-wrap inline-flex items-center gap-2 font-display font-bold text-sm sm:text-lg tracking-tight text-[var(--color-ink)] whitespace-nowrap">
      {logoSrc ? (
        <Image
          src={logoSrc}
          alt={brandName}
          width={120}
          height={40}
          className="kps-logo-mark h-8 sm:h-9 w-auto object-contain shrink-0"
          priority
        />
      ) : (
        <>
          <span
            aria-hidden="true"
            className="kps-logo-mark inline-flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-[8px] border border-[var(--color-border)] bg-[#F5F6F7]"
          >
            <svg width="20" height="20" viewBox="0 0 64 64" fill="none">
              <path d="M12 12H48L12 48V12Z" fill="#172536" />
              <path d="M52 16V52H16L52 16Z" fill="#BD3E22" />
            </svg>
          </span>
          <span>
            {brandName === "Kode Pagi Studio" ? (
              <>
                Kode Pagi<span className="hidden min-[400px]:inline"> Studio</span>
              </>
            ) : (
              brandName
            )}
          </span>
        </>
      )}
    </span>
  );
}
