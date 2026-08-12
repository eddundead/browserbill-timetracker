import { getAll, setKey } from '@/lib/storage';
import type { StoreShape } from '@/types';
import { entryDuration } from '@/lib/stats';
import { calcRevenue } from '@/lib/currency';

function download(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function timestamp(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function exportBackupJson(): Promise<void> {
  const all = await getAll();
  download(`browserbill-backup-${timestamp()}.json`, JSON.stringify(all, null, 2), 'application/json');
}

export async function exportEntriesJson(): Promise<void> {
  const { timeEntries } = await getAll();
  download(`browserbill-entries-${timestamp()}.json`, JSON.stringify(timeEntries, null, 2), 'application/json');
}

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export async function exportEntriesCsv(): Promise<void> {
  const { timeEntries, clients, projects, tasks } = await getAll();
  const clientById = new Map(clients.map((c) => [c.id, c]));
  const projectById = new Map(projects.map((p) => [p.id, p]));
  const taskById = new Map(tasks.map((t) => [t.id, t]));

  const header = ['Date', 'Start', 'End', 'Duration (h)', 'Client', 'Project', 'Task', 'Billable', 'Revenue', 'Currency', 'Notes'];
  const rows = timeEntries
    .sort((a, b) => a.startTime - b.startTime)
    .map((e) => {
      const client = clientById.get(e.clientId);
      const durationH = entryDuration(e) / 3_600_000;
      const revenue = e.billable && client ? calcRevenue(entryDuration(e), client.hourlyRate) : 0;
      return [
        new Date(e.startTime).toLocaleDateString(),
        new Date(e.startTime).toLocaleTimeString(),
        e.endTime ? new Date(e.endTime).toLocaleTimeString() : '',
        durationH.toFixed(2),
        client?.name ?? '',
        projectById.get(e.projectId)?.name ?? '',
        e.taskId ? taskById.get(e.taskId)?.name ?? '' : '',
        e.billable ? 'Yes' : 'No',
        revenue.toFixed(2),
        client?.currency ?? '',
        e.notes ?? '',
      ]
        .map((v) => csvEscape(String(v)))
        .join(',');
    });

  download(`browserbill-entries-${timestamp()}.csv`, [header.join(','), ...rows].join('\n'), 'text/csv');
}

export async function importBackupJson(file: File): Promise<void> {
  const text = await file.text();
  const data = JSON.parse(text) as Partial<StoreShape>;

  const keys: (keyof StoreShape)[] = ['clients', 'projects', 'tasks', 'rules', 'timeEntries', 'settings', 'session'];
  for (const key of keys) {
    if (data[key] !== undefined) {
      await setKey(key, data[key] as never);
    }
  }
}
