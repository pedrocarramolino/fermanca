"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useLocale, useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDurationShort, secondsToHoursDecimal } from "@/core/domain/duration";
import { INTL_TAG } from "@/lib/format-date";
import type { Locale } from "@/core/domain/user-settings";
import type { TimeBucket } from "@/core/domain/session-statistics";

export function WeeklyChart({ buckets }: { buckets: TimeBucket[] }) {
  const t = useTranslations("Statistics");
  const locale = useLocale() as Locale;
  // Cada barra es un día/semana/mes calculado en UTC (ver session-statistics.ts):
  // se rotula en UTC para que sea ese mismo día en el servidor y en el móvil.
  const weekdayMonth = new Intl.DateTimeFormat(INTL_TAG[locale], {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
  const data = buckets.map((bucket) => ({
    label: weekdayMonth.format(bucket.bucketStart),
    hours: secondsToHoursDecimal(bucket.seconds),
  }));

  const thisWeek = buckets[buckets.length - 1]?.seconds ?? 0;
  const lastWeek = buckets[buckets.length - 2]?.seconds ?? 0;

  return (
    <Card className="rounded-3xl">
      <CardHeader>
        <CardTitle as="h2" className="text-base">
          {t("weeklyChartTitle")}
        </CardTitle>
        <p className="text-muted-foreground text-xs font-semibold">
          {t("weekComparison", {
            current: formatDurationShort(thisWeek),
            previous: formatDurationShort(lastWeek),
          })}
        </p>
      </CardHeader>
      <CardContent className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
            barCategoryGap={4}
          >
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
              cursor={{ fill: "var(--muted)" }}
              contentStyle={{
                background: "var(--popover)",
                color: "var(--popover-foreground)",
                border: "1px solid var(--border)",
                borderRadius: 14,
                fontSize: 13,
              }}
              formatter={(value) => [`${value} h`, t("tooltipPracticed")]}
            />
            {/* La semana en curso, a todo color; las demás, más suaves. */}
            <Bar dataKey="hours" radius={[7, 7, 3, 3]} maxBarSize={26} animationDuration={900}>
              {data.map((entry, index) => (
                <Cell
                  key={entry.label}
                  fill="var(--primary)"
                  fillOpacity={index === data.length - 1 ? 1 : 0.45}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
