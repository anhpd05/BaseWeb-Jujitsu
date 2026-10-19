/**
 * "Now" for business rules (registration windows, countdowns, ages). The design data is frozen at the
 * morning of competition day 1, so the clock is fixed to match it. Replace with the server time when the API exists.
 */
export const NOW = "2026-11-15T09:30";

/** Whole days from `from` until `to` (rounded up). */
export const daysUntil = (to: string, from = NOW) => Math.ceil((new Date(to).getTime() - new Date(from).getTime()) / 864e5);
