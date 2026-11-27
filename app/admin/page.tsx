import { requireAdminUser } from "@/lib/admin-auth";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import FunnelDashboard, { type FunnelDashboardData } from "@/components/admin/FunnelDashboard";

export const dynamic = "force-dynamic";

const STAGES = [
  { stage: "page_view", label: "Visit" },
  { stage: "package_view", label: "Package view" },
  { stage: "quote_started", label: "Quote started" },
  { stage: "quote_saved", label: "Quote saved" },
  { stage: "whatsapp_click", label: "WhatsApp click" },
];

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  await requireAdminUser();
  const sp = await searchParams;
  const rawDays = Number(sp.days || 30);
  const days: 7 | 30 | 90 = rawDays === 7 ? 7 : rawDays === 90 ? 90 : 30;

  const toDate = new Date();
  const fromDate = new Date(toDate.getTime() - days * 86400 * 1000);
  const p_from = fromDate.toISOString();
  const p_to = toDate.toISOString();

  const data: FunnelDashboardData = {
    days,
    kpis: { sessions: 0, quotesSaved: 0, whatsappClicks: 0, conversionPct: 0, finderLiftPct: null },
    funnel: STAGES.map((s) => ({ ...s, sessions: 0, dropoffPct: null })),
    daily: [],
    topPackages: [],
    topAddons: [],
    languageSplit: [],
    finderResults: [],
  };

  try {
    const admin = createAdminSupabaseClient();
    const [
      { data: funnelRows },
      { data: dailyRows },
      { data: pkgRows },
      { data: addonRows },
      { data: langRows },
      { data: finderRows },
      { data: finderSessionRows },
      { data: quoteSavedSessionRows },
    ] = await Promise.all([
      admin.rpc("funnel_counts", { p_from, p_to }),
      admin.rpc("daily_sessions", { p_from, p_to }),
      admin.rpc("top_packages", { p_from, p_to, p_limit: 5 }),
      admin.rpc("top_addons", { p_from, p_to, p_limit: 5 }),
      admin.rpc("language_split", { p_from, p_to }),
      admin.rpc("finder_results", { p_from, p_to }),
      admin
        .from("events")
        .select("session_id")
        .eq("name", "finder_completed")
        .gte("created_at", p_from)
        .lt("created_at", p_to),
      admin
        .from("events")
        .select("session_id")
        .eq("name", "quote_saved")
        .gte("created_at", p_from)
        .lt("created_at", p_to),
    ]);

    const stageCount = new Map<string, number>(
      ((funnelRows || []) as { stage: string; sessions: number }[]).map((r) => [
        r.stage,
        Number(r.sessions),
      ])
    );

    data.funnel = STAGES.map((s, idx) => {
      const count = stageCount.get(s.stage) ?? 0;
      const prev = idx > 0 ? stageCount.get(STAGES[idx - 1].stage) ?? 0 : 0;
      const dropoffPct = idx > 0 && prev > 0 ? Math.round((count / prev) * 100) : null;
      return { stage: s.stage, label: s.label, sessions: count, dropoffPct };
    });

    const visits = stageCount.get("page_view") ?? 0;
    const saved = stageCount.get("quote_saved") ?? 0;
    const wa = stageCount.get("whatsapp_click") ?? 0;

    const finderSessions = new Set((finderSessionRows || []).map((r) => String(r.session_id)));
    const savedSessions = new Set((quoteSavedSessionRows || []).map((r) => String(r.session_id)));
    const finderSavedCount = [...finderSessions].filter((s) => savedSessions.has(s)).length;

    let finderLiftPct: number | null = null;
    if (visits > 0 && saved > 0 && finderSessions.size > 0) {
      const allRate = saved / visits;
      const finderRate = finderSavedCount / finderSessions.size;
      if (allRate > 0) finderLiftPct = Number((finderRate / allRate).toFixed(2));
    }

    data.kpis = {
      sessions: visits,
      quotesSaved: saved,
      whatsappClicks: wa,
      conversionPct: visits > 0 ? Number(((wa / visits) * 100).toFixed(1)) : 0,
      finderLiftPct,
    };

    const dailyMap = new Map<string, number>(
      ((dailyRows || []) as { visit_day: string; sessions: number }[]).map((d) => [
        d.visit_day,
        Number(d.sessions),
      ])
    );
    const filledDaily: { visit_day: string; sessions: number }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const dt = new Date(toDate.getTime() - i * 86400 * 1000);
      const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(dt);
      filledDaily.push({ visit_day: dayKey, sessions: dailyMap.get(dayKey) ?? 0 });
    }
    data.daily = filledDaily;
    data.topPackages = (pkgRows || []) as FunnelDashboardData["topPackages"];
    data.topAddons = (addonRows || []) as FunnelDashboardData["topAddons"];
    data.languageSplit = (langRows || []) as FunnelDashboardData["languageSplit"];
    data.finderResults = (finderRows || []) as FunnelDashboardData["finderResults"];
  } catch {
    // Render empty state gracefully when database is unreachable
  }

  return <FunnelDashboard data={data} />;
}

