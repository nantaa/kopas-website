import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

describe("Supabase RLS & CI SQL guardrails", () => {
  it("enables RLS on every table and restricts quotes/events/rate_limits from anon", () => {
    const sql = fs.readFileSync(
      path.resolve("supabase/migrations/202611270001_initial_schema.sql"),
      "utf-8"
    );

    const tables = [
      "admin_profiles",
      "categories",
      "packages",
      "addons",
      "package_addons",
      "timeline_steps",
      "finder_questions",
      "finder_options",
      "finder_weights",
      "quotes",
      "events",
      "rate_limits",
    ];

    for (const table of tables) {
      expect(sql).toContain(`alter table public.${table} enable row level security;`);
    }

    expect(sql).toContain("revoke all on function public.check_rate_limit");
    expect(sql).toContain("perform public.assert_admin()");
  });

  it("integrity query file checks base_days equals sum(timeline_steps.days)", () => {
    const integrity = fs.readFileSync(path.resolve("supabase/checks/integrity.sql"), "utf-8");
    expect(integrity).toContain("having p.base_days <> coalesce(sum(t.days), 0)");
  });
});

