"use client";

import { useLocale, useTimeZone, useTranslations } from "next-intl";
import { calendarDay, dayKey, type CalendarDay } from "@/core/domain/calendar-day";
import { daysUntil } from "@/core/domain/calendar-event";
import type { Locale } from "@/core/domain/user-settings";
import { formatCalendarDate } from "@/lib/format-date";
import { DEFAULT_TIME_ZONE } from "@/lib/time-zone";

/** "hoy", "ayer", "hace 9 días", "en 12 días"… y la fecha cuando queda lejos. */
export function useRelativeDay(today: CalendarDay) {
  const t = useTranslations("Probespiel");
  const locale = useLocale() as Locale;
  const timeZone = useTimeZone() ?? DEFAULT_TIME_ZONE;
  function ofDay(date: string): string {
    const days = daysUntil(date, today);
    if (days === 0) return t("today");
    if (days === -1) return t("yesterday");
    if (days === 1) return t("tomorrow");
    if (days < 0 && days >= -30) return t("daysAgo", { count: -days });
    if (days > 0 && days <= 60) return t("inDays", { count: days });
    return formatCalendarDate(date, locale);
  }
  return {
    ofDay,
    ofInstant: (instant: Date) => ofDay(dayKey(calendarDay(instant, timeZone))),
  };
}
