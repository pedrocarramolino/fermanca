"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useLocale, useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { secondsToHoursDecimal } from "@/core/domain/duration";
import { INTL_TAG } from "@/lib/format-date";
import type { Locale } from "@/core/domain/user-settings";
import type { TimeBucket } from "@/core/domain/session-statistics";

export function MonthlyTrendChart({ buckets }: { buckets: TimeBucket[] }) {
  const t = useTranslations("Statistics");
  const locale = useLocale() as Locale;
  // Cada barra es un día/semana/mes calculado en UTC (ver session-statistics.ts):
  // se rotula en UTC para que sea ese mismo día en el servidor y en el móvil.
  const monthLabel = new Intl.DateTimeFormat(INTL_TAG[locale], { month: "short", timeZone: "UTC" });
  const data = buckets.map((bucket) => ({
    label: monthLabel.format(bucket.bucketStart),
    hours: secondsToHoursDecimal(bucket.seconds),
  }));

  return (
    <Card className="rounded-3xl">
      <CardHeader>
        <CardTitle as="h2" className="text-base">
          {t("monthlyChartTitle")}
        </CardTitle>
      </CardHeader>
      <CardContent className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="fm-monthly-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.4} />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
              interval="preserveStartEnd"
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
              width={28}
              allowDecimals={false}
            />
            <Tooltip
              cursor={{ stroke: "var(--border)" }}
              contentStyle={{
                background: "var(--popover)",
                color: "var(--popover-foreground)",
                border: "1px solid var(--border)",
                borderRadius: 14,
                fontSize: 13,
              }}
              formatter={(value) => [`${value} h`, t("tooltipPracticed")]}
            />
            <Area
              type="monotone"
              dataKey="hours"
              stroke="var(--primary)"
              strokeWidth={3}
              strokeLinecap="round"
              fill="url(#fm-monthly-fill)"
              animationDuration={1100}
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
