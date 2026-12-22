import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDurationShort } from "@/core/domain/duration";
import type { CategoryStat } from "@/core/domain/session-statistics";

/** Barras hechas con CSS, no con Recharts: el nombre va encima de su barra,
 * entero, y no en un eje de ancho fijo que cortaba los largos. */
export function CategoryBreakdownChart({ stats }: { stats: CategoryStat[] }) {
  const t = useTranslations("Statistics");
  const max = Math.max(1, ...stats.map((stat) => stat.seconds));
  const total = Math.max(
    1,
    stats.reduce((sum, stat) => sum + stat.seconds, 0),
  );

  return (
    <Card className="rounded-3xl">
      <CardHeader>
        <CardTitle as="h2" className="text-base">
          {t("categoryChartTitle")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {stats.length === 0 ? (
          <p className="text-muted-foreground py-6 text-center text-sm">{t("categoryEmpty")}</p>
        ) : (
          <ul className="flex flex-col gap-3.5">
            {stats.map((stat, index) => (
              <li
                key={stat.categoryId}
                className="fm-stagger flex flex-col gap-1.5"
                style={{ "--i": index } as React.CSSProperties}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 text-sm font-bold break-words">{stat.name}</span>
                  <span className="text-muted-foreground shrink-0 text-xs font-semibold tabular-nums">
                    {formatDurationShort(stat.seconds)} · {Math.round((stat.seconds / total) * 100)}
                    %
                  </span>
                </div>
                <div className="bg-foreground/7 h-2.5 overflow-hidden rounded-full">
                  <div
                    className="fm-grow-x h-full min-w-2.5 rounded-full"
                    style={{
                      width: `${(stat.seconds / max) * 100}%`,
                      backgroundColor: stat.color,
                      animationDelay: `${200 + index * 70}ms`,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
