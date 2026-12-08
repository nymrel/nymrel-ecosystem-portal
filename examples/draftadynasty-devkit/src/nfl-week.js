import { clockTime } from "./clock.js";

const DAY = 24 * 60 * 60 * 1000;
const WEEK = 7 * DAY;

function seasonOpen(season) {
  const september = Date.UTC(season, 8, 1);
  const daysToMonday = (8 - new Date(september).getUTCDay()) % 7;
  return september + (daysToMonday + 1) * DAY + 8 * 60 * 60 * 1000;
}

// The modern regular season uses eighteen weekly periods. January weeks belong
// to the season that opened the preceding September.
function calendarPeriod(now) {
  const year = new Date(now).getUTCFullYear();
  const season = now < seasonOpen(year) ? year - 1 : year;
  const elapsed = Math.floor((now - seasonOpen(season)) / WEEK);
  if (elapsed < 18) return { season, phase: "regular", week: elapsed + 1 };
  if (elapsed < 23) return { season, phase: "postseason", week: null };
  if (now >= Date.UTC(season + 1, 7, 1)) return { season: season + 1, phase: "preseason", week: null };
  return { season, phase: "offseason", week: null };
}

export function resolveNflPeriod(asOf = Date.now(), provider) {
  const now = clockTime(asOf);
  const calendar = calendarPeriod(now);
  const fallback = { ...calendar, source: "calendar" };
  if (calendar.phase !== "regular" || typeof provider?.season_type !== "string"
      || !provider.season_type.trim().toLowerCase().startsWith("reg")) return fallback;
  const season = provider.season;
  const week = provider.week ?? provider.leg;
  if (season !== calendar.season && season !== String(calendar.season)) return fallback;
  if (!Number.isInteger(week) || week < 1 || week > 18 || Math.abs(week - calendar.week) > 1) return fallback;
  if (week !== calendar.week) {
    const boundary = seasonOpen(calendar.season) + (Math.max(week, calendar.week) - 1) * WEEK;
    if (Math.abs(now - boundary) > DAY) return fallback;
  }
  return { ...calendar, week, source: "provider" };
}
