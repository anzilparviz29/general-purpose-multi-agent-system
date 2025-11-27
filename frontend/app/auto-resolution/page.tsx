"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type HistoryEntry = {
  date: string;
  auto_resolution: number;
  auto_assign: number;
};

type SummaryStats = {
  auto_resolution: number;
  auto_assign: number;
  auto_resolution_pct: number;
  auto_assign_pct: number;
};

type StatsPayload = {
  success: boolean;
  history: HistoryEntry[];
  summary: SummaryStats;
  last_new_ticket_at?: string;
  last_updated_ticket_at?: string;
};

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE?.replace(/\/$/, "") || "/api/orchestrator";

const formatDateLabel = (iso: string) => {
  const safeIso = iso.includes("T") ? iso : `${iso}T00:00:00Z`;
  const dateValue = new Date(safeIso);
  return dateValue.toLocaleDateString(undefined, { month: "short", day: "2-digit" });
};

export default function AutoResolutionDashboard() {
  const [stats, setStats] = useState<StatsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [historyDays, setHistoryDays] = useState(14);

  const fetchStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE}/auto-resolution-stats?days=${historyDays}`, {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`);
      }
      const payload = (await response.json()) as StatsPayload;
      setStats(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load stats");
    } finally {
      setLoading(false);
    }
  }, [historyDays]);

  useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  const summary = stats?.summary;
  const historyRaw = useMemo(() => stats?.history ?? [], [stats]);
  const hasData = historyRaw.some(
    (d) => (d.auto_resolution || 0) + (d.auto_assign || 0) > 0
  );

  const fallbackDate = useMemo(() => {
    const raw =
      stats?.last_new_ticket_at ||
      stats?.last_updated_ticket_at ||
      new Date().toISOString();
    const safeIso = raw.includes("T") ? raw : `${raw}T00:00:00Z`;
    return safeIso.slice(0, 10);
  }, [stats?.last_new_ticket_at, stats?.last_updated_ticket_at]);

  const chartData = useMemo(() => {
    if (hasData) {
      return historyRaw;
    }
    if (summary) {
      // When no dated buckets come back from the API, surface at least one bar using today's date.
      return [
        {
          date: fallbackDate,
          auto_resolution: summary.auto_resolution ?? 0,
          auto_assign: summary.auto_assign ?? 0,
        },
      ];
    }
    return [];
  }, [hasData, historyRaw, summary, fallbackDate]);

  const maxValue = Math.max(
    1,
    ...chartData.map((day) => (day.auto_resolution || 0) + (day.auto_assign || 0))
  );
  const resolutionPct = summary?.auto_resolution_pct ?? 0;
  const assignPct = summary?.auto_assign_pct ?? 0;

  const pieBackground = useMemo(() => {
    const resolutionStop = Math.max(0, Math.min(100, resolutionPct));
    return `conic-gradient(var(--auto-resolution) 0 ${resolutionStop}%, var(--auto-assign) ${resolutionStop}% 100%)`;
  }, [resolutionPct]);

  return (
    <div className="auto-page-shell auto-dashboard-page">
      <div className="auto-page-content">
          <div className="auto-topbar">
            <div className="auto-topbar-brand">
              <span className="auto-brand-mark">ACME</span>
              <span className="auto-brand-text">Automation Pulse</span>
            </div>
            <div className="auto-topbar-actions">
              <label className="auto-topbar-input">
                <span>History (days)</span>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={historyDays}
                  onChange={(e) => setHistoryDays(Math.max(1, Math.min(180, Number(e.target.value) || 1)))}
                />
              </label>
              <button type="button" className="auto-topbar-btn">Custom Rules</button>
              <button type="button" className="auto-topbar-btn">Stats</button>
              <button type="button" className="auto-topbar-btn" onClick={() => fetchStats()} disabled={loading}>
                Refresh Stats
              </button>
            <button type="button" className="auto-topbar-btn">Logout</button>
          </div>
        </div>
        <header className="auto-dashboard-header">
          <div className="auto-header-meta">
            <div>
              <span>Last New Ticket Fetched On</span>
              <strong>{stats?.last_new_ticket_at ?? "—"}</strong>
            </div>
            <div>
              <span>Last Updated Ticket Fetched On</span>
              <strong>{stats?.last_updated_ticket_at ?? "—"}</strong>
            </div>
          </div>
        </header>

        <main className="auto-dashboard-content">
          {error && (
            <div className="prompt-error" role="alert">
              {error}
            </div>
          )}
        {!error && loading && (
          <p className="prompt-loading">Fetching the latest incident rollup…</p>
        )}

          <section className="auto-dashboard-cards">
            <div className="auto-info-card">
              <span>Auto Resolution (MySQL)</span>
              <strong>{summary?.auto_resolution ?? 0} tickets</strong>
              <small>{resolutionPct.toFixed(1)}% of recent incidents</small>
            </div>
            <div className="auto-info-card">
              <span>Auto Assign (Other)</span>
              <strong>{summary?.auto_assign ?? 0} tickets</strong>
              <small>{assignPct.toFixed(1)}% of recent incidents</small>
            </div>
          </section>

          <section className="auto-charts-grid">
            <div className="auto-history-chart">
              <div className="auto-history-header">
                <div>
                  <h3>Historical Trend</h3>
                  <p>Daily ticket breakouts over the last {historyDays} days (UTC).</p>
                </div>
                <div className="auto-history-controls" aria-label="History range">
                  <label htmlFor="historyDays">History (days)</label>
                  <input
                    id="historyDays"
                    type="number"
                    min={1}
                    max={180}
                    value={historyDays}
                    onChange={(e) =>
                      setHistoryDays(Math.max(1, Math.min(180, Number(e.target.value) || 1)))
                    }
                  />
                </div>
              </div>
              <div className="auto-history-bars">
                {chartData.map((day) => {
                  const key = day.date;
                  const resolutionHeight = (day.auto_resolution / maxValue) * 100;
                  const assignHeight = (day.auto_assign / maxValue) * 100;
                  return (
                    <div className="auto-history-bar" key={key}>
                      <div className="auto-history-bar-stack">
                        <div
                          className="auto-history-segment resolution"
                          style={{ height: `${resolutionHeight}%` }}
                          title={`Auto Resolution: ${day.auto_resolution}`}
                        />
                        <div
                          className="auto-history-segment assign"
                          style={{ height: `${assignHeight}%` }}
                          title={`Auto Assign: ${day.auto_assign}`}
                        />
                      </div>
                      <span>{formatDateLabel(day.date)}</span>
                    </div>
                  );
                })}
              </div>
              <div className="auto-legend">
                <span>
                  <i style={{ background: "var(--auto-resolution)" }} /> Auto Resolution
                </span>
                <span>
                  <i style={{ background: "var(--auto-assign)" }} /> Auto Assign
                </span>
              </div>
            </div>
            <div className="auto-summary-chart">
              <h3>Summary</h3>
              <p>Auto Resolution triggers when the ServiceNow description references MySQL instructions.</p>
              <div className="auto-pie" style={{ background: pieBackground }} aria-hidden="true" />
              <div className="auto-summary-stats">
                <div>
                  <strong>{resolutionPct.toFixed(1)}%</strong>
                  Auto Resolution share
                </div>
                <div>
                  <strong>{assignPct.toFixed(1)}%</strong>
                  Auto Assign share
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>
      <footer className="auto-footer">
        <div className="auto-footer-links">
          <a href="#">Privacy</a>
          <a href="#">Terms</a>
          <a href="#">Security</a>
          <a href="#">FAQ</a>
          <a href="#">Create Support Request</a>
          <a href="#">Cookie Preferences</a>
        </div>
        <div className="auto-footer-meta">
          <span>copyright © 2024 ACME Inc. All rights reserved</span>
          <img
            src="/images/kyndryl-bridge.svg"
            alt="kyndryl bridge"
            className="auto-footer-logo"
          />
        </div>
      </footer>
    </div>
  );
}
