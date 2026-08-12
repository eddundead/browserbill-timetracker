import { useEffect, useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { createTimeEntry, updateTimeEntry, deleteTimeEntry } from '@/lib/db';
import type { TimeEntry } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';

function toDateInput(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function toTimeInput(ts: number): string {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
function combine(date: string, time: string): number {
  return new Date(`${date}T${time}:00`).getTime();
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry?: TimeEntry | null;
  defaultTimestamp?: number;
}

export function EntryDialog({ open, onOpenChange, entry, defaultTimestamp }: Props) {
  const { clients, projects, tasks } = useAppStore();

  const [clientId, setClientId] = useState('');
  const [projectId, setProjectId] = useState('');
  const [taskId, setTaskId] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [billable, setBillable] = useState(true);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    const now = defaultTimestamp ?? Date.now();
    if (entry) {
      setClientId(entry.clientId);
      setProjectId(entry.projectId);
      setTaskId(entry.taskId ?? '');
      setDate(toDateInput(entry.startTime));
      setStartTime(toTimeInput(entry.startTime));
      setEndTime(toTimeInput(entry.endTime ?? now));
      setBillable(entry.billable);
      setNotes(entry.notes ?? '');
    } else {
      const oneHourAgo = now - 3_600_000;
      setClientId(clients[0]?.id ?? '');
      setProjectId('');
      setTaskId('');
      setDate(toDateInput(now));
      setStartTime(toTimeInput(oneHourAgo));
      setEndTime(toTimeInput(now));
      setBillable(true);
      setNotes('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, entry, defaultTimestamp]);

  const projectsForClient = projects.filter((p) => p.clientId === clientId);
  const tasksForProject = tasks.filter((t) => t.projectId === projectId);

  async function handleSave() {
    const start = combine(date, startTime);
    const end = combine(date, endTime);
    if (!clientId || !projectId || end <= start) return;

    const payload = {
      clientId,
      projectId,
      taskId: taskId || undefined,
      startTime: start,
      endTime: end,
      billable,
      notes: notes.trim() || undefined,
      source: 'manual' as const,
    };

    if (entry) await updateTimeEntry(entry.id, payload);
    else await createTimeEntry(payload);
    onOpenChange(false);
  }

  async function handleDelete() {
    if (!entry) return;
    if (!confirm('Delete this entry?')) return;
    await deleteTimeEntry(entry.id);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{entry ? 'Edit entry' : 'Add manual entry'}</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          <div>
            <Label>Client</Label>
            <Select value={clientId} onValueChange={(v) => { setClientId(v); setProjectId(''); setTaskId(''); }}>
              <SelectTrigger>
                <SelectValue placeholder="Select client" />
              </SelectTrigger>
              <SelectContent>
                {clients.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Project</Label>
            <Select value={projectId} onValueChange={(v) => { setProjectId(v); setTaskId(''); }} disabled={!clientId}>
              <SelectTrigger>
                <SelectValue placeholder="Select project" />
              </SelectTrigger>
              <SelectContent>
                {projectsForClient.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Task (optional)</Label>
            <Select value={taskId || '__none'} onValueChange={(v) => setTaskId(v === '__none' ? '' : v)} disabled={!projectId}>
              <SelectTrigger>
                <SelectValue placeholder="No task" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none">No task</SelectItem>
                {tasksForProject.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Start</Label>
              <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </div>
            <div>
              <Label>End</Label>
              <Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </div>
          </div>
          <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
            <Label htmlFor="entry-billable" className="cursor-pointer">
              Billable
            </Label>
            <Switch id="entry-billable" checked={billable} onCheckedChange={setBillable} />
          </div>
          <div>
            <Label>Notes</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>

        <DialogFooter className="sm:justify-between">
          {entry ? (
            <Button variant="outline" className="text-destructive" onClick={handleDelete}>
              Delete
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!clientId || !projectId}>
              Save
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
