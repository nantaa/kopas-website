"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface FunnelDashboardData {
  days: 7 | 30 | 90;
  kpis: {
    sessions: number;
    quotesSaved: number;
    whatsappClicks: number;
    conversionPct: number;
    finderLiftPct: number | null;
  };
  funnel: { stage: string; label: string; sessions: number; dropoffPct: number | null }[];
  daily: { visit_day: string; sessions: number }[];
  topPackages: { package_slug: string; sessions: number }[];
  topAddons: { addon_slug: string; addon_name_en: string; quote_count: number }[];
  languageSplit: { locale: string; sessions: number }[];
  finderResults: { package_slug: string; completions: number }[];
}

export default function FunnelDashboard({ data }: { data: FunnelDashboardData }) {
  const isEmpty = data.kpis.sessions === 0 && data.kpis.quotesSaved === 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold text-[var(--color-ink)]">Funnel dashboard</h1>
        <nav aria-label="Date range" className="flex items-center gap-2">
          {([7, 30, 90] as const).map((d) => (
            <a
              key={d}
              href={`/admin?days=${d}`}
              aria-current={data.days === d ? "page" : undefined}
              className={`min-h-[40px] inline-flex items-center rounded-[8px] border px-3.5 text-sm font-semibold ${
                data.days === d
                  ? "border-[var(--color-ink)] bg-[var(--color-cta)] text-[var(--color-ink)]"
                  : "border-[var(--color-border-strong)] bg-[var(--color-bg)] text-[var(--color-ink)]"
              }`}
            >
              {d} days
            </a>
          ))}
        </nav>
      </div>

      {isEmpty && (
        <p className="rounded-[12px] border border-[var(--color-border-strong)] bg-[var(--color-bg-warm)] p-4 text-sm font-medium text-[var(--color-ink)]">
          No data yet. Accept consent on the site, browse a few pages, and refresh.
        </p>
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        <div className="rounded-[12px] border border-[var(--color-border-strong)] bg-[var(--color-bg)] p-4">
          <p className="text-xs font-semibold text-[var(--color-ink-muted)]">Sessions</p>
          <p className="font-display text-3xl font-bold text-[var(--color-ink)] tabular-nums">
            {data.kpis.sessions}
          </p>
        </div>
        <div className="rounded-[12px] border border-[var(--color-border-strong)] bg-[var(--color-bg)] p-4">
          <p className="text-xs font-semibold text-[var(--color-ink-muted)]">Quotes saved</p>
          <p className="font-display text-3xl font-bold text-[var(--color-ink)] tabular-nums">
            {data.kpis.quotesSaved}
          </p>
        </div>
        <div className="rounded-[12px] border border-[var(--color-border-strong)] bg-[var(--color-bg)] p-4">
          <p className="text-xs font-semibold text-[var(--color-ink-muted)]">WhatsApp clicks</p>
          <p className="font-display text-3xl font-bold text-[var(--color-ink)] tabular-nums">
            {data.kpis.whatsappClicks}
          </p>
        </div>
        <div className="rounded-[12px] border border-[var(--color-border-strong)] bg-[var(--color-bg)] p-4">
          <p className="text-xs font-semibold text-[var(--color-ink-muted)]">Conversion</p>
          <p className="font-display text-3xl font-bold text-[var(--color-ink)] tabular-nums">
            {data.kpis.conversionPct}%
          </p>
        </div>
        <div className="rounded-[12px] border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-4">
          <p className="text-xs font-semibold text-[var(--color-ink-muted)]">Finder lift</p>
          <p className="font-display text-3xl font-bold text-[var(--color-ink)] tabular-nums">
            {data.kpis.finderLiftPct === null ? "—" : `${data.kpis.finderLiftPct}×`}
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-[14px] border border-[var(--color-border-strong)] bg-[var(--color-bg)] p-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-[var(--color-ink)]">Funnel stages</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.funnel} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" />
                <YAxis type="category" dataKey="label" width={110} />
                <Tooltip />
                <Bar dataKey="sessions" fill="#3F78D4" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {/* Accessible table summary */}
          <table className="w-full text-left text-xs border-t border-[var(--color-border)] pt-2">
            <caption className="sr-only">Funnel stage session counts</caption>
            <thead>
              <tr className="border-b border-[var(--color-border)]">
                <th scope="col" className="py-1.5 font-semibold">Stage</th>
                <th scope="col" className="py-1.5 font-semibold text-right">Sessions</th>
              </tr>
            </thead>
            <tbody>
              {data.funnel.map((row) => (
                <tr key={row.stage} className="border-b border-[var(--color-border)]/50">
                  <td className="py-1">{row.label}</td>
                  <td className="py-1 text-right tabular-nums">{row.sessions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="rounded-[14px] border border-[var(--color-border-strong)] bg-[var(--color-bg)] p-5 space-y-4">
          <h2 className="font-display text-lg font-bold text-[var(--color-ink)]">
            Sessions per day (WIB)
          </h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.daily}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="visit_day" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="sessions"
                  stroke="#172536"
                  strokeWidth={2}
                  dot={{ fill: "#FD9653" }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-[14px] border border-[var(--color-border-strong)] bg-[var(--color-bg)] p-5 space-y-3">
          <h2 className="font-display text-lg font-bold text-[var(--color-ink)]">Top packages</h2>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.topPackages} layout="vertical" margin={{ left: 20 }}>
                <XAxis type="number" allowDecimals={false} />
                <YAxis type="category" dataKey="package_slug" width={120} />
                <Tooltip />
                <Bar dataKey="sessions" fill="#FD9653" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-[14px] border border-[var(--color-border-strong)] bg-[var(--color-bg)] p-5 space-y-3">
          <h2 className="font-display text-lg font-bold text-[var(--color-ink)]">
            Top chosen add-ons &amp; splits
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
            <div>
              <h3 className="font-bold text-[var(--color-ink)] mb-2">Top add-ons (quotes)</h3>
              <ul className="space-y-1">
                {data.topAddons.length === 0 ? (
                  <li className="text-[var(--color-ink-muted)]">No add-ons recorded</li>
                ) : (
                  data.topAddons.map((a) => (
                    <li key={a.addon_slug} className="flex justify-between">
                      <span>{a.addon_name_en}</span>
                      <span className="font-bold tabular-nums">{a.quote_count}</span>
                    </li>
                  ))
                )}
              </ul>
            </div>
            <div>
              <h3 className="font-bold text-[var(--color-ink)] mb-2">Language split &amp; Finder</h3>
              <ul className="space-y-1 mb-3">
                {data.languageSplit.map((l) => (
                  <li key={l.locale} className="flex justify-between">
                    <span>{l.locale.toUpperCase()}</span>
                    <span className="font-bold tabular-nums">{l.sessions}</span>
                  </li>
                ))}
              </ul>
              <ul className="space-y-1 border-t border-[var(--color-border)] pt-2">
                {data.finderResults.map((f) => (
                  <li key={f.package_slug} className="flex justify-between">
                    <span>{f.package_slug}</span>
                    <span className="font-bold tabular-nums">{f.completions}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </div>

      <div className="space-y-1 text-xs text-[var(--color-ink-muted)]">
        <p>Stages count sessions. The order of events is not checked.</p>
        <p>
          Visitors who declined consent are not counted. Their quotes appear in the Quotes list
          only.
        </p>
      </div>
    </div>
  );
}

