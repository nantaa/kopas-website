import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import {
  FALLBACK_ADDONS,
  FALLBACK_CATEGORIES,
  FALLBACK_FINDER_QUESTIONS,
  FALLBACK_PACKAGES,
  type CategoryRecord,
  type FinderQuestionRecord,
  type FullAddonRecord,
  type FullPackageRecord,
} from "./fallback-catalog";
import type { StepKey } from "./timeline";

export interface CatalogBundle {
  categories: CategoryRecord[];
  packages: FullPackageRecord[];
  addons: FullAddonRecord[];
  finderQuestions: FinderQuestionRecord[];
  source: "supabase" | "fallback";
}

/** Repairs common double-decoded UTF-8 punctuation from SQL imports (e.g. "â€“" -> "–"). */
export function sanitizeCatalogText(value: string): string {
  return value
    .replaceAll("â€“", "–")
    .replaceAll("â€”", "—")
    .replaceAll("â€˜", "‘")
    .replaceAll("â€™", "’")
    .replaceAll("â€œ", "“")
    .replaceAll("â€\u009d", "”");
}

function getAnonClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

async function fetchCatalogUncached(): Promise<CatalogBundle> {
  const supabase = getAnonClient();
  if (!supabase) {
    return {
      categories: FALLBACK_CATEGORIES,
      packages: FALLBACK_PACKAGES,
      addons: FALLBACK_ADDONS,
      finderQuestions: FALLBACK_FINDER_QUESTIONS,
      source: "fallback",
    };
  }

  try {
    const [
      { data: categoriesData, error: catErr },
      { data: packagesData, error: pkgErr },
      { data: addonsData, error: addErr },
      { data: linksData, error: linkErr },
      { data: stepsData, error: stepErr },
      { data: questionsData, error: qErr },
      { data: optionsData, error: oErr },
      { data: weightsData, error: wErr },
    ] = await Promise.all([
      supabase.from("categories").select("id, slug, name_id, name_en, sort_order").order("sort_order"),
      supabase
        .from("packages")
        .select("*")
        .eq("is_active", true)
        .order("sort_order"),
      supabase.from("addons").select("*").eq("is_active", true),
      supabase.from("package_addons").select("package_id, addon_id"),
      supabase.from("timeline_steps").select("*").order("sort_order"),
      supabase.from("finder_questions").select("*").order("sort_order"),
      supabase.from("finder_options").select("*").order("sort_order"),
      supabase.from("finder_weights").select("*"),
    ]);

    if (
      catErr ||
      pkgErr ||
      addErr ||
      linkErr ||
      stepErr ||
      qErr ||
      oErr ||
      wErr ||
      !packagesData?.length
    ) {
      return {
        categories: FALLBACK_CATEGORIES,
        packages: FALLBACK_PACKAGES,
        addons: FALLBACK_ADDONS,
        finderQuestions: FALLBACK_FINDER_QUESTIONS,
        source: "fallback",
      };
    }

    const catById = new Map((categoriesData || []).map((c) => [c.id as string, c.slug as string]));
    const addonSlugById = new Map((addonsData || []).map((a) => [a.id as string, a.slug as string]));

    const packages: FullPackageRecord[] = packagesData.map((p) => {
      const steps = (stepsData || [])
        .filter((s) => s.package_id === p.id)
        .map((s) => ({
          step_key: s.step_key as StepKey,
          label_id: sanitizeCatalogText(String(s.label_id)),
          label_en: sanitizeCatalogText(String(s.label_en)),
          days: Number(s.days),
          sort_order: Number(s.sort_order),
        }));

      const allowedAddonSlugs = (linksData || [])
        .filter((l) => l.package_id === p.id)
        .map((l) => addonSlugById.get(String(l.addon_id)))
        .filter((slug): slug is string => Boolean(slug));

      return {
        id: String(p.id),
        slug: String(p.slug),
        category_slug: catById.get(String(p.category_id)) ?? "web",
        name_id: sanitizeCatalogText(String(p.name_id)),
        name_en: sanitizeCatalogText(String(p.name_en)),
        summary_id: sanitizeCatalogText(String(p.summary_id)),
        summary_en: sanitizeCatalogText(String(p.summary_en)),
        deliverables_id: Array.isArray(p.deliverables_id)
          ? p.deliverables_id.map((d: unknown) => sanitizeCatalogText(String(d)))
          : [],
        deliverables_en: Array.isArray(p.deliverables_en)
          ? p.deliverables_en.map((d: unknown) => sanitizeCatalogText(String(d)))
          : [],
        base_price: Number(p.base_price),
        base_days: Number(p.base_days),
        is_monthly: Boolean(p.is_monthly),
        rush_allowed: Boolean(p.rush_allowed),
        image_path: p.image_path ? String(p.image_path) : `/images/packages/${p.slug}.webp`,
        image_alt_id: p.image_alt_id
          ? sanitizeCatalogText(String(p.image_alt_id))
          : sanitizeCatalogText(String(p.name_id)),
        image_alt_en: p.image_alt_en
          ? sanitizeCatalogText(String(p.image_alt_en))
          : sanitizeCatalogText(String(p.name_en)),
        sort_order: Number(p.sort_order ?? 0),
        steps,
        allowedAddonSlugs,
      };
    });

    const addons: FullAddonRecord[] = (addonsData || []).map((a) => ({
      id: String(a.id),
      slug: String(a.slug),
      name_id: sanitizeCatalogText(String(a.name_id)),
      name_en: sanitizeCatalogText(String(a.name_en)),
      description_id: sanitizeCatalogText(String(a.description_id ?? "")),
      description_en: sanitizeCatalogText(String(a.description_en ?? "")),
      price: Number(a.price),
      extra_days: Number(a.extra_days ?? 0),
      target_step_key: String(a.target_step_key ?? "build"),
    }));

    const finderQuestions: FinderQuestionRecord[] = (questionsData || []).map((q) => {
      const qOpts = (optionsData || []).filter((o) => o.question_id === q.id);
      return {
        id: String(q.id),
        sort_order: Number(q.sort_order),
        text_id: sanitizeCatalogText(String(q.text_id)),
        text_en: sanitizeCatalogText(String(q.text_en)),
        options: qOpts.map((o) => {
          const wRows = (weightsData || []).filter((w) => w.option_id === o.id);
          const weights: Record<string, number> = {};
          for (const w of wRows) {
            weights[String(w.package_id)] = Number(w.points);
          }
          return {
            id: String(o.id),
            label_id: sanitizeCatalogText(String(o.label_id)),
            label_en: sanitizeCatalogText(String(o.label_en)),
            sort_order: Number(o.sort_order),
            budget_max: o.budget_max === null ? null : Number(o.budget_max),
            days_max: o.days_max === null ? null : Number(o.days_max),
            weights,
          };
        }),
      };
    });

    return {
      categories: (categoriesData || []).map((c) => ({
        id: String(c.id),
        slug: String(c.slug),
        name_id: String(c.name_id),
        name_en: String(c.name_en),
        sort_order: Number(c.sort_order),
      })),
      packages,
      addons,
      finderQuestions,
      source: "supabase",
    };
  } catch {
    return {
      categories: FALLBACK_CATEGORIES,
      packages: FALLBACK_PACKAGES,
      addons: FALLBACK_ADDONS,
      finderQuestions: FALLBACK_FINDER_QUESTIONS,
      source: "fallback",
    };
  }
}

export const getCatalog = unstable_cache(fetchCatalogUncached, ["kodepagistudio-catalog"], {
  tags: ["catalog"],
  revalidate: 300,
});

