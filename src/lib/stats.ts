import type { Client, TimeEntry } from '@/types';
import { calcRevenue } from '@/lib/currency';
import { startOfDay, startOfMonth, startOfWeek } from '@/lib/time';
import type { WeekStart } from '@/types';

export function entryDuration(entry: TimeEntry, now = Date.now()): number {
  const end = entry.endTime ?? now;
  return Math.max(0, end - entry.startTime);
}

export interface PeriodStats {
  workedMs: number;
  billableMs: number;
  revenue: number;
}

export function statsForRange(
  entries: TimeEntry[],
  clients: Client[],
  start: number,
  end: number,
  now = Date.now(),
): PeriodStats {
  const clientById = new Map(clients.map((c) => [c.id, c]));
  let workedMs = 0;
  let billableMs = 0;
  let revenue = 0;

  for (const entry of entries) {
    if (entry.startTime >= end || (entry.endTime ?? now) < start) continue;
    const overlapStart = Math.max(entry.startTime, start);
    const overlapEnd = Math.min(entry.endTime ?? now, end);
    const duration = Math.max(0, overlapEnd - overlapStart);
    workedMs += duration;
    if (entry.billable) {
      billableMs += duration;
      const client = clientById.get(entry.clientId);
      if (client) revenue += calcRevenue(duration, client.hourlyRate);
    }
  }

  return { workedMs, billableMs, revenue };
}

export interface DashboardStats {
  today: PeriodStats;
  week: PeriodStats;
  month: PeriodStats;
}

export function computeDashboardStats(
  entries: TimeEntry[],
  clients: Client[],
  weekStartsOn: WeekStart,
  now = Date.now(),
): DashboardStats {
  return {
    today: statsForRange(entries, clients, startOfDay(now), now + 1, now),
    week: statsForRange(entries, clients, startOfWeek(now, weekStartsOn), now + 1, now),
    month: statsForRange(entries, clients, startOfMonth(now), now + 1, now),
  };
}
