// Демо часовник на „Дневник“.
// Демо данните (уроци, срокове, урок „на живо“) са подредени около една дата. За да изглежда
// прототипът еднакво при всяко отваряне, портът ползва тази дата като „днес“. В продукция
// portalToday() трябва да върне todayLocal() (или датата от сървъра).

export const DEMO_TODAY = "2026-12-22";

/** „Днес“ за дневника (YYYY-MM-DD). */
export function portalToday(): string {
  return DEMO_TODAY;
}

/** „Сега“ за дневника — демо датата с текущия час (за .ics, „следващо занятие“ и т.н.). */
export function portalNow(): Date {
  const real = new Date();
  const [y, m, d] = DEMO_TODAY.split("-").map(Number);
  return new Date(y!, m! - 1, d!, real.getHours(), real.getMinutes(), real.getSeconds());
}
