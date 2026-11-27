export type SectionTransitionVariant =
  | "step-warm-to-paper"
  | "step-paper-to-surface"
  | "step-surface-to-paper";

const VARIANT_COLORS: Record<SectionTransitionVariant, { top: string; bottom: string; notch: string }> = {
  "step-warm-to-paper": {
    top: "#FDE8D3",
    bottom: "#FFFDFB",
    notch: "#FD9653",
  },
  "step-paper-to-surface": {
    top: "#FFFDFB",
    bottom: "#F5F6F7",
    notch: "#172536",
  },
  "step-surface-to-paper": {
    top: "#F5F6F7",
    bottom: "#FFFDFB",
    notch: "#BD3E22",
  },
};

/**
 * Architectural stepped paper transition between two section surface planes.
 * Replaces flat 1px horizontal rules with a chamfered studio notch seam.
 */
export default function SectionTransition({ variant }: { variant: SectionTransitionVariant }) {
  const { top, bottom, notch } = VARIANT_COLORS[variant];

  return (
    <div
      data-testid={`section-transition-${variant}`}
      aria-hidden="true"
      className="relative w-full overflow-hidden leading-none select-none"
      style={{ backgroundColor: top }}
    >
      <svg
        viewBox="0 0 1440 36"
        preserveAspectRatio="none"
        className="block h-6 w-full sm:h-9"
      >
        <path
          d="M0,36 L0,16 L520,16 L544,4 L896,4 L920,16 L1440,16 L1440,36 Z"
          fill={bottom}
        />
        <rect x="688" y="8" width="64" height="3" rx="1.5" fill={notch} opacity="0.85" />
      </svg>
    </div>
  );
}

