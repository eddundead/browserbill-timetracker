import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Pencil, Trash2, Scissors, Combine } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { useNow } from '@/lib/useNow';
import { deleteTimeEntry, mergeTimeEntries, splitTimeEntry } from '@/lib/db';
import { entryDuration } from '@/lib/stats';
import { formatClock, formatDurationShort, startOfDay, endOfDay } from '@/lib/time';
import { calcRevenue, formatMoney } from '@/lib/currency';
import type { TimeEntry } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { ColorDot } from '@/app/components/ColorPicker';
import { EntryDialog } from '@/app/components/EntryDialog';

function SplitDialog({
  entry,
  onOpenChange,
}: {
  entry: TimeEntry | null;
  onOpenChange: (open: boolean) => void;
}) {
  const [time, setTime] = useState('');

  if (!entry) return null;
  const d = new Date(entry.startTime);
  const defaultTime = time || `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

  async function handleSplit() {
    const [h, m] = defaultTime.split(':').map(Number);
    const splitAt = new Date(entry!.startTime);
    splitAt.setHours(h, m, 0, 0);
    await splitTimeEntry(entry!.id, splitAt.getTime());
    onOpenChange(false);
  }

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Split entry</DialogTitle>
          <DialogDescription>Choose the time to split this entry into two.</DialogDescription>
        </DialogHeader>
        <div>
          <Label>Split at</Label>
          <Input type="time" value={defaultTime} onChange={(e) => setTime(e.target.value)} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSplit}>Split</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function TimelinePage({ search }: { search: string }) {
  const now = useNow(1000);
  const { clients, projects, tasks, timeEntries } = useAppStore();
  const [dayOffset, setDayOffset] = useState(0);
  const [entryDialogOpen, setEntryDialogOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TimeEntry | null>(null);
  const [splittingEntry, setSplittingEntry] = useState<TimeEntry | null>(null);

  const dayTimestamp = now + dayOffset * 86_400_000;
  const dayStart = startOfDay(dayTimestamp);
  const dayEnd = endOfDay(dayTimestamp);

  const clientById = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);
  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const taskById = useMemo(() => new Map(tasks.map((t) => [t.id, t])), [tasks]);

  const dayEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return timeEntries
      .filter((e) => e.startTime >= dayStart && e.startTime <= dayEnd)
      .filter((e) => {
        if (!q) return true;
        const client = clientById.get(e.clientId)?.name ?? '';
        const project = projectById.get(e.projectId)?.name ?? '';
        const task = e.taskId ? taskById.get(e.taskId)?.name ?? '' : '';
        const notes = e.notes ?? '';
        return [client, project, task, notes].some((v) => v.toLowerCase().includes(q));
      })
      .sort((a, b) => a.startTime - b.startTime);
  }, [timeEntries, dayStart, dayEnd, search, clientById, projectById, taskById]);

  const dayLabel = new Date(dayTimestamp).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const dayTotal = dayEntries.reduce((sum, e) => sum + entryDuration(e, now), 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => setDayOffset((d) => d - 1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="w-44 text-center text-sm font-medium">{dayOffset === 0 ? 'Today' : dayLabel}</div>
          <Button variant="ghost" size="icon" onClick={() => setDayOffset((d) => d + 1)} disabled={dayOffset >= 0}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          {dayOffset !== 0 && (
            <Button variant="link" size="sm" onClick={() => setDayOffset(0)}>
              Jump to today
            </Button>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground">{formatDurationShort(dayTotal)} total</span>
          <Button
            size="sm"
            onClick={() => {
              setEditingEntry(null);
              setEntryDialogOpen(true);
            }}
          >
            <Plus className="h-4 w-4" /> Add entry
          </Button>
        </div>
      </div>

      {dayEntries.length === 0 && (
        <p className="py-10 text-center text-sm text-muted-foreground">No entries for this day.</p>
      )}

      <div className="flex flex-col gap-2">
        {dayEntries.map((entry, i) => {
          const client = clientById.get(entry.clientId);
          const project = projectById.get(entry.projectId);
          const task = entry.taskId ? taskById.get(entry.taskId) : undefined;
          const duration = entryDuration(entry, now);
          const revenue = entry.billable && client ? calcRevenue(duration, client.hourlyRate) : 0;
          const next = dayEntries[i + 1];
          const canMerge = Boolean(next && entry.endTime !== null && next.endTime !== null);

          return (
            <Card key={entry.id}>
              <CardContent className="flex items-center gap-3 p-3">
                <div className="w-16 shrink-0 text-xs text-muted-foreground">
                  {formatClock(entry.startTime, '24')}
                  {entry.endTime && <div>{formatClock(entry.endTime, '24')}</div>}
                </div>
                <ColorDot color={client?.color ?? '#5f6368'} className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 truncate text-sm font-medium">
                    {client?.name} <span className="text-muted-foreground">·</span> {project?.name}
                    {task && <span className="text-muted-foreground">· {task.name}</span>}
                    {entry.source === 'manual' && <Badge variant="outline">Manual</Badge>}
                    {!entry.billable && <Badge variant="secondary">Non-billable</Badge>}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {entry.hostname ?? entry.notes ?? '—'}
                  </div>
                </div>
                <div className="shrink-0 text-right text-sm">
                  <div className="font-medium tabular-nums">{formatDurationShort(duration)}</div>
                  {entry.billable && <div className="text-xs text-muted-foreground">{formatMoney(revenue, client?.currency ?? 'USD')}</div>}
                </div>
                <div className="flex shrink-0 gap-1">
                  {entry.endTime !== null && (
                    <Button variant="ghost" size="icon" onClick={() => setSplittingEntry(entry)} title="Split">
                      <Scissors className="h-4 w-4" />
                    </Button>
                  )}
                  {canMerge && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => mergeTimeEntries(entry.id, next!.id)}
                      title="Merge with next"
                    >
                      <Combine className="h-4 w-4" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => {
                      setEditingEntry(entry);
                      setEntryDialogOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => confirm('Delete this entry?') && deleteTimeEntry(entry.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <EntryDialog
        open={entryDialogOpen}
        onOpenChange={setEntryDialogOpen}
        entry={editingEntry}
        defaultTimestamp={dayTimestamp}
      />
      {splittingEntry && <SplitDialog entry={splittingEntry} onOpenChange={() => setSplittingEntry(null)} />}
    </div>
  );
}
