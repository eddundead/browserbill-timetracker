import { useMemo } from 'react';
import { ArrowRight, Inbox } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { useNow } from '@/lib/useNow';
import { computeDashboardStats, entryDuration } from '@/lib/stats';
import { formatDurationShort, formatDateLabel, formatClock } from '@/lib/time';
import { formatMoney } from '@/lib/currency';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { Page } from '@/app/pages/types';

function StatCard({ label, hours, sub }: { label: string; hours: string; sub: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold tabular-nums">{hours}</div>
        <div className="mt-1 text-sm text-muted-foreground">{sub}</div>
      </CardContent>
    </Card>
  );
}

export function DashboardPage({ onNavigate }: { onNavigate: (page: Page) => void }) {
  const now = useNow(5000);
  const { clients, projects, tasks, timeEntries, settings } = useAppStore();

  const stats = useMemo(
    () => computeDashboardStats(timeEntries, clients, settings.weekStartsOn, now),
    [timeEntries, clients, settings.weekStartsOn, now],
  );

  const currency = settings.defaultCurrency;

  const recent = useMemo(
    () =>
      [...timeEntries]
        .sort((a, b) => b.startTime - a.startTime)
        .slice(0, 8)
        .map((entry) => ({
          entry,
          client: clients.find((c) => c.id === entry.clientId),
          project: projects.find((p) => p.id === entry.projectId),
          task: tasks.find((t) => t.id === entry.taskId),
        })),
    [timeEntries, clients, projects, tasks],
  );

  if (clients.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
        <Inbox className="h-10 w-10 text-muted-foreground" />
        <h2 className="text-base font-semibold">Set up BrowserBill in two steps</h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          Add a client and project, then create a Browser Rule so BrowserBill knows which sites to bill
          automatically.
        </p>
        <div className="flex gap-2">
          <Button onClick={() => onNavigate('clients')}>
            Add a client <ArrowRight className="h-4 w-4" />
          </Button>
          <Button variant="outline" onClick={() => onNavigate('rules')}>
            Set up rules
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-3 gap-4">
        <StatCard
          label="Today"
          hours={formatDurationShort(stats.today.workedMs)}
          sub={`${formatDurationShort(stats.today.billableMs)} billable · ${formatMoney(stats.today.revenue, currency)}`}
        />
        <StatCard
          label="This Week"
          hours={formatDurationShort(stats.week.workedMs)}
          sub={formatMoney(stats.week.revenue, currency)}
        />
        <StatCard
          label="This Month"
          hours={formatDurationShort(stats.month.workedMs)}
          sub={formatMoney(stats.month.revenue, currency)}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent entries</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-1">
          {recent.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No entries yet.</p>}
          {recent.map(({ entry, client, project, task }) => (
            <div key={entry.id} className="flex items-center justify-between gap-3 rounded-md px-2 py-2 hover:bg-secondary/50">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: client?.color ?? '#5f6368' }}
                />
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">
                    {client?.name ?? 'Unknown'} <span className="text-muted-foreground">·</span> {project?.name ?? 'Unknown'}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {task?.name ?? '—'} · {formatDateLabel(entry.startTime)} {formatClock(entry.startTime, settings.timeFormat)}
                  </div>
                </div>
              </div>
              <div className="shrink-0 text-sm font-medium tabular-nums">
                {formatDurationShort(entryDuration(entry, now))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
