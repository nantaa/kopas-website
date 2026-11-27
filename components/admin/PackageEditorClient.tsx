"use client";

import { useState } from "react";
import { Check, AlertTriangle } from "lucide-react";
import { formatIDR } from "@/lib/pricing";
import { savePackageAction } from "@/app/admin/actions";

interface StepRow {
  step_key: "brief" | "design" | "build" | "review" | "launch" | "onboarding";
  label_id: string;
  label_en: string;
  days: number;
  sort_order: number;
}

interface PackageRow {
  id: string;
  slug: string;
  category_id: string | null;
  name_id: string;
  name_en: string;
  summary_id: string;
  summary_en: string;
  deliverables_id: string[];
  deliverables_en: string[];
  base_price: number;
  base_days: number;
  is_monthly: boolean;
  rush_allowed: boolean;
  is_active: boolean;
  sort_order: number;
  steps: StepRow[];
}

export default function PackageEditorClient({
  categories,
  initialPackages,
}: {
  categories: { id: string; slug: string; name_en: string }[];
  initialPackages: PackageRow[];
}) {
  const first = initialPackages[0];
  const [slug, setSlug] = useState(first?.slug ?? "");
  const [categoryId, setCategoryId] = useState(first?.category_id ?? categories[0]?.id ?? "");
  const [nameId, setNameId] = useState(first?.name_id ?? "");
  const [nameEn, setNameEn] = useState(first?.name_en ?? "");
  const [summaryId, setSummaryId] = useState(first?.summary_id ?? "");
  const [summaryEn, setSummaryEn] = useState(first?.summary_en ?? "");
  const [basePrice, setBasePrice] = useState<number>(first?.base_price ?? 1500000);
  const [baseDays, setBaseDays] = useState<number>(first?.base_days ?? 5);
  const [steps, setSteps] = useState<StepRow[]>(
    first?.steps?.length
      ? first.steps
      : [
          { step_key: "brief", label_id: "Brief", label_en: "Brief", days: 1, sort_order: 1 },
          { step_key: "build", label_id: "Build", label_en: "Build", days: 4, sort_order: 2 },
        ]
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const stepsTotal = steps.reduce((acc, s) => acc + Number(s.days || 0), 0);
  const stepsMatch = stepsTotal === Number(baseDays);

  const loadPkg = (p: PackageRow) => {
    setSlug(p.slug);
    setCategoryId(p.category_id ?? categories[0]?.id ?? "");
    setNameId(p.name_id);
    setNameEn(p.name_en);
    setSummaryId(p.summary_id);
    setSummaryEn(p.summary_en);
    setBasePrice(p.base_price);
    setBaseDays(p.base_days);
    setSteps(p.steps);
    setFeedback(null);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stepsMatch) return;
    setSaving(true);
    setFeedback(null);
    const res = await savePackageAction({
      slug,
      category_id: categoryId,
      name_id: nameId,
      name_en: nameEn,
      summary_id: summaryId,
      summary_en: summaryEn,
      deliverables_id: ["Sesuai cakupan paket"],
      deliverables_en: ["As defined in package scope"],
      base_price: Number(basePrice),
      base_days: Number(baseDays),
      is_monthly: slug === "maintenance",
      rush_allowed: slug !== "maintenance",
      is_active: true,
      sort_order: 1,
      steps,
    });
    setSaving(false);
    setFeedback(res.ok ? "Saved" : res.error || "Could not save package");
  };

  return (
    <form
      onSubmit={handleSave}
      className="rounded-[16px] border-2 border-[var(--color-ink)] bg-[var(--color-bg)] p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        {initialPackages.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => loadPkg(p)}
            className="min-h-[36px] rounded-[8px] border border-[var(--color-border-strong)] px-3 text-xs font-semibold cursor-pointer hover:bg-[var(--color-surface)]"
          >
            {p.name_en}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pkg-slug" className="block text-xs font-semibold mb-1">
            Slug
          </label>
          <input
            id="pkg-slug"
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            required
            className="w-full rounded-[8px] border px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="pkg-cat" className="block text-xs font-semibold mb-1">
            Category
          </label>
          <select
            id="pkg-cat"
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full rounded-[8px] border px-3 py-2 text-sm"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name_en}
              </option>
            ))}
          </select>
        </div>

        {/* Bilingual fields side by side */}
        <div>
          <label htmlFor="pkg-name-id" className="block text-xs font-semibold mb-1">
            Name (ID)
          </label>
          <input
            id="pkg-name-id"
            type="text"
            value={nameId}
            onChange={(e) => setNameId(e.target.value)}
            required
            className="w-full rounded-[8px] border px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="pkg-name-en" className="block text-xs font-semibold mb-1">
            Name (EN)
          </label>
          <input
            id="pkg-name-en"
            type="text"
            value={nameEn}
            onChange={(e) => setNameEn(e.target.value)}
            required
            className="w-full rounded-[8px] border px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="pkg-sum-id" className="block text-xs font-semibold mb-1">
            Summary (ID)
          </label>
          <input
            id="pkg-sum-id"
            type="text"
            value={summaryId}
            onChange={(e) => setSummaryId(e.target.value)}
            required
            className="w-full rounded-[8px] border px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="pkg-sum-en" className="block text-xs font-semibold mb-1">
            Summary (EN)
          </label>
          <input
            id="pkg-sum-en"
            type="text"
            value={summaryEn}
            onChange={(e) => setSummaryEn(e.target.value)}
            required
            className="w-full rounded-[8px] border px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="pkg-price" className="block text-xs font-semibold mb-1">
            Base price (IDR) — <span className="tabular-nums">{formatIDR(basePrice || 0)}</span>
          </label>
          <input
            id="pkg-price"
            type="number"
            inputMode="numeric"
            value={basePrice}
            onChange={(e) => setBasePrice(Number(e.target.value))}
            required
            className="w-full rounded-[8px] border px-3 py-2 text-sm tabular-nums"
          />
        </div>
        <div>
          <label htmlFor="pkg-days" className="block text-xs font-semibold mb-1">
            Base days
          </label>
          <input
            id="pkg-days"
            type="number"
            inputMode="numeric"
            min={1}
            value={baseDays}
            onChange={(e) => setBaseDays(Number(e.target.value))}
            required
            className="w-full rounded-[8px] border px-3 py-2 text-sm tabular-nums"
          />
        </div>
      </div>

      {/* Live step-sum validator */}
      <div className="space-y-3 border-t border-[var(--color-border)] pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold">Timeline steps</h3>
          <p
            className={`inline-flex items-center gap-1.5 text-xs font-bold ${
              stepsMatch ? "text-[var(--color-success)]" : "text-[var(--color-terracotta)]"
            }`}
          >
            {stepsMatch ? <Check className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
            <span>
              Steps total {stepsTotal} days. Base days {baseDays}.
            </span>
          </p>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {steps.map((s, idx) => (
            <div key={s.step_key} className="flex items-center gap-2 rounded-[8px] border p-2.5 text-xs">
              <span className="font-bold w-24">{s.step_key}</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                value={s.days}
                aria-label={`${s.step_key} days`}
                onChange={(e) => {
                  const next = [...steps];
                  next[idx] = { ...s, days: Number(e.target.value) };
                  setSteps(next);
                }}
                className="w-20 rounded border px-2 py-1 text-sm tabular-nums"
              />
              <span>days</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button type="submit" disabled={!stepsMatch || saving} className="btn-primary text-sm">
          {saving ? "Saving…" : "Save"}
        </button>
        {feedback && <span className="text-sm font-semibold">{feedback}</span>}
      </div>
    </form>
  );
}

