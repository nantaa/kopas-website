export interface FinderPackageCandidate {
  id: string;
  slug: string;
  name_id: string;
  name_en: string;
  base_price: number;
  base_days: number;
}

export interface FinderConstraint {
  budgetMax: number | null;
  daysMax: number | null;
}

export interface FinderScoredPackage {
  pkg: FinderPackageCandidate;
  score: number;
}

export interface FinderRecommendation {
  primary: FinderPackageCandidate;
  alternative: FinderPackageCandidate | null;
  needsCustomQuote: boolean;
  ranked: FinderScoredPackage[];
}

export function recommendPackage(
  candidates: FinderPackageCandidate[],
  weightsByPackageId: Record<string, number>,
  constraints: FinderConstraint
): FinderRecommendation {
  if (candidates.length === 0) {
    throw new Error("At least one package candidate is required");
  }

  const scored: FinderScoredPackage[] = candidates.map((pkg) => {
    let score = weightsByPackageId[pkg.id] ?? 0;
    if (constraints.budgetMax !== null && pkg.base_price > constraints.budgetMax) {
      score -= 3;
    }
    if (constraints.daysMax !== null && pkg.base_days > constraints.daysMax) {
      score -= 2;
    }
    return { pkg, score };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.pkg.base_price !== b.pkg.base_price) return a.pkg.base_price - b.pkg.base_price;
    return a.pkg.base_days - b.pkg.base_days;
  });

  const bestScore = scored[0].score;
  if (bestScore < 0) {
    const cheapest = [...candidates].sort((a, b) => a.base_price - b.base_price)[0];
    const alt = scored.find((s) => s.pkg.id !== cheapest.id)?.pkg ?? null;
    return {
      primary: cheapest,
      alternative: alt,
      needsCustomQuote: true,
      ranked: scored,
    };
  }

  return {
    primary: scored[0].pkg,
    alternative: scored[1]?.pkg ?? null,
    needsCustomQuote: false,
    ranked: scored,
  };
}

