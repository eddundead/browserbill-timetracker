import { useMemo, useState } from 'react';
import { Play, Pause as PauseIcon, Square, ExternalLink, Clock } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/lib/useTheme';
import { useNow } from '@/lib/useNow';
import { pause, resume, stop } from '@/lib/tracking';
import { computeDashboardStats } from '@/lib/stats';
import { formatDurationShort } from '@/lib/time';
import { formatMoney } from '@/lib/currency';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex-1 rounded-md bg-secondary px-3 py-2">
      <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-base font-semibold">{value}</div>
    </div>
  );
}

export function Popup() {
  useTheme();
  const now = useNow(1000);
  const [busy, setBusy] = useState(false);

  const { clients, projects, tasks, timeEntries, settings, session, hydrated } = useAppStore();

  const client = clients.find((c) => c.id === session.clientId);
  const project = projects.find((p) => p.id === session.projectId);
  const task = tasks.find((t) => t.id === session.taskId);

  const stats = useMemo(
    () => computeDashboardStats(timeEntries, clients, settings.weekStartsOn, now),
    [timeEntries, clients, settings.weekStartsOn, now],
  );

  const liveMs = session.isTracking && session.startTime ? now - session.startTime : 0;
  const currency = client?.currency ?? settings.defaultCurrency;

  const isPausedWithContext = session.isPaused && session.clientId;
  const isIdle = session.isIdle;

  async function handlePrimary() {
    setBusy(true);
    try {
      if (session.isTracking) await pause();
      else await resume();
    } finally {
      setBusy(false);
    }
  }

  async function handleStop() {
    setBusy(true);
    try {
      await stop();
    } finally {
      setBusy(false);
    }
  }

  function openDashboard() {
    chrome.runtime.openOptionsPage();
  }

  if (!hydrated) {
    return <div className="p-4 text-sm text-muted-foreground">Loading…</div>;
  }

  return (
    <div className="flex flex-col gap-3 p-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Clock className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold">BrowserBill</span>
        </div>
        <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={openDashboard}>
          Dashboard
          <ExternalLink className="h-3 w-3" />
        </Button>
      </div>

      <Card className="p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            {session.isTracking ? (
              <>
                <div className="truncate text-sm font-semibold">{client?.name ?? 'Untitled client'}</div>
                <div className="truncate text-xs text-muted-foreground">
                  {project?.name ?? 'Untitled project'}
                  {task ? ` · ${task.name}` : ''}
                </div>
                {session.hostname && (
                  <div className="mt-1 truncate text-[11px] text-muted-foreground">{session.hostname}</div>
                )}
              </>
            ) : isPausedWithContext ? (
              <>
                <div className="truncate text-sm font-semibold text-muted-foreground">
                  Paused · {client?.name}
                </div>
                <div className="truncate text-xs text-muted-foreground">{project?.name}</div>
              </>
            ) : (
              <div className="text-sm text-muted-foreground">
                {isIdle ? 'Idle — waiting for activity' : 'Not tracking'}
              </div>
            )}
          </div>
          <div
            className={`h-2.5 w-2.5 shrink-0 rounded-full mt-1 ${
              session.isTracking ? 'bg-success animate-pulse' : 'bg-muted-foreground/40'
            }`}
          />
        </div>

        <div className="mt-3 text-2xl font-semibold tabular-nums">{formatDurationShort(liveMs)}</div>

        {!session.isTracking && !isIdle && !client && (
          <p className="mt-1 text-[11px] text-muted-foreground">
            Visit a site matching a Browser Rule to start tracking automatically.
          </p>
        )}

        <div className="mt-3 flex gap-2">
          <Button className="flex-1" size="sm" disabled={busy} onClick={handlePrimary}>
            {session.isTracking ? (
              <>
                <PauseIcon /> Pause
              </>
            ) : (
              <>
                <Play /> Resume
              </>
            )}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={busy || (!session.isTracking && !isPausedWithContext)}
            onClick={handleStop}
          >
            <Square /> Stop
          </Button>
        </div>
      </Card>

      <div className="flex gap-2">
        <StatTile label="Today" value={formatDurationShort(stats.today.workedMs)} />
        <StatTile label="Revenue" value={formatMoney(stats.today.revenue, currency)} />
      </div>
    </div>
  );
}
