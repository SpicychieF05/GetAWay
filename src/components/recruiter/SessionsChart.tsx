"use client";

import { useState, useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

type RangeKey = "day" | "week" | "month" | "year";

interface ChartPoint {
  label: string;
  sessions: number;
}

interface SessionsChartProps {
  rooms: Array<{ createdAt: number }>;
}

/* ── Helpers ────────────────────────────────────────────────────────── */

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function formatHour(d: Date): string {
  return d.toLocaleTimeString("en-US", { hour: "numeric", hour12: true });
}

function formatDay(d: Date): string {
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

function formatWeek(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatMonth(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

/**
 * Builds an array of chart points by bucketing room creation timestamps
 * into time slots based on the selected range.
 */
function buildChartData(rooms: Array<{ createdAt: number }>, range: RangeKey): ChartPoint[] {
  const now = new Date();
  const buckets: Map<string, number> = new Map();

  /* Pre-fill all bucket keys so the chart has a continuous timeline
     even when some slots have 0 sessions. */

  if (range === "day") {
    // 24 hourly slots for today
    const base = startOfDay(now);
    for (let h = 0; h < 24; h++) {
      const slot = new Date(base);
      slot.setHours(h);
      buckets.set(formatHour(slot), 0);
    }
    rooms.forEach(({ createdAt }) => {
      const d = new Date(createdAt);
      if (d >= base) {
        const key = formatHour(d);
        buckets.set(key, (buckets.get(key) ?? 0) + 1);
      }
    });
  } else if (range === "week") {
    // Last 7 days
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = formatDay(d);
      buckets.set(key, 0);
    }
    const cutoff = startOfDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6));
    rooms.forEach(({ createdAt }) => {
      const d = new Date(createdAt);
      if (d >= cutoff) {
        const key = formatDay(d);
        buckets.set(key, (buckets.get(key) ?? 0) + 1);
      }
    });
  } else if (range === "month") {
    // Last 30 days (bucketed weekly)
    for (let i = 4; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i * 7);
      const key = formatWeek(d);
      buckets.set(key, 0);
    }
    const cutoff = new Date(now);
    cutoff.setDate(cutoff.getDate() - 30);
    rooms.forEach(({ createdAt }) => {
      const d = new Date(createdAt);
      if (d >= cutoff) {
        // Find the nearest week bucket
        const weekIdx = Math.min(4, Math.floor((now.getTime() - d.getTime()) / (7 * 86_400_000)));
        const bucketDate = new Date(now);
        bucketDate.setDate(bucketDate.getDate() - weekIdx * 7);
        const key = formatWeek(bucketDate);
        buckets.set(key, (buckets.get(key) ?? 0) + 1);
      }
    });
  } else {
    // Year — last 12 months
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = formatMonth(d);
      buckets.set(key, 0);
    }
    const cutoff = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    rooms.forEach(({ createdAt }) => {
      const d = new Date(createdAt);
      if (d >= cutoff) {
        const key = formatMonth(new Date(d.getFullYear(), d.getMonth(), 1));
        buckets.set(key, (buckets.get(key) ?? 0) + 1);
      }
    });
  }

  return Array.from(buckets.entries()).map(([label, sessions]) => ({
    label,
    sessions,
  }));
}

/* ── Range labels ──────────────────────────────────────────────────── */

const RANGES: { key: RangeKey; label: string; description: string }[] = [
  { key: "day", label: "Day", description: "Hourly breakdown for today" },
  { key: "week", label: "Week", description: "Last 7 days" },
  { key: "month", label: "Month", description: "Last 30 days (weekly)" },
  { key: "year", label: "Year", description: "Last 12 months" },
];

/* ── Component ─────────────────────────────────────────────────────── */

export function SessionsChart({ rooms }: SessionsChartProps) {
  const [range, setRange] = useState<RangeKey>("week");

  const data = useMemo(() => buildChartData(rooms, range), [rooms, range]);
  const activeRange = RANGES.find((r) => r.key === range)!;

  const total = data.reduce((sum, point) => sum + point.sessions, 0);
  const interval = { day: "hour", week: "day", month: "week", year: "month" }[range];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground">{activeRange.description}</p>
        <div
          className="flex gap-1 rounded-xl border bg-background p-1"
          role="group"
          aria-label="Time range"
        >
          {RANGES.map((r) => (
            <button
              key={r.key}
              aria-pressed={range === r.key}
              onClick={() => setRange(r.key)}
              className="h-8 rounded-lg px-3 text-[13px] text-muted-foreground hover:text-foreground aria-pressed:bg-secondary aria-pressed:text-foreground"
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
      {total ? (
        <div className="h-64 w-full min-w-0 sm:h-80">
          <ResponsiveContainer
            width="100%"
            height="100%"
            initialDimension={{ width: 640, height: 320 }}
          >
            <AreaChart data={data} margin={{ top: 12, right: 16, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="volume" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.24} />
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--border)" vertical={false} strokeDasharray="4 4" />
              <XAxis
                dataKey="label"
                stroke="var(--muted-foreground)"
                fontSize={12}
                tickMargin={8}
                tickLine={false}
                axisLine={false}
                minTickGap={24}
                interval="preserveStartEnd"
              />
              <YAxis
                width={32}
                stroke="var(--muted-foreground)"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  borderColor: "var(--border)",
                  borderRadius: 8,
                }}
                itemStyle={{ color: "var(--primary)" }}
                cursor={{ stroke: "var(--muted-foreground)" }}
              />
              <Area
                type="monotone"
                dataKey="sessions"
                name="Sessions"
                stroke="var(--primary)"
                strokeWidth={2}
                dot={{ r: 3, fill: "var(--card)" }}
                fill="url(#volume)"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div role="status" className="grid min-h-48 place-content-center border-y text-center">
          <p className="font-medium">No interviews in this period</p>
          <p className="description">Try another range or create an interview room</p>
        </div>
      )}
      <dl className="grid grid-cols-3 gap-4">
        <div>
          <dt className="text-xs text-muted-foreground">Sessions</dt>
          <dd className="mt-2 text-xl">{total}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Peak per {interval}</dt>
          <dd className="mt-2 text-xl">{Math.max(0, ...data.map((d) => d.sessions))}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Avg. per {interval}</dt>
          <dd className="mt-2 text-xl">{(total / (data.length || 1)).toFixed(1)}</dd>
        </div>
      </dl>
    </div>
  );
}
