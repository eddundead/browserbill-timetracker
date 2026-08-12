import type { Client, Project, Task, Rule, TimeEntry } from '@/types';
import { getKey, setKey, updateKey } from '@/lib/storage';

export function makeId(): string {
  return crypto.randomUUID();
}

// ---------- Clients ----------

export async function listClients(): Promise<Client[]> {
  return getKey('clients');
}

export async function createClient(input: Omit<Client, 'id' | 'createdAt' | 'archived'>): Promise<Client> {
  const client: Client = { ...input, id: makeId(), archived: false, createdAt: Date.now() };
  await updateKey('clients', (clients) => [...clients, client]);
  return client;
}

export async function updateClient(id: string, patch: Partial<Client>): Promise<void> {
  await updateKey('clients', (clients) => clients.map((c) => (c.id === id ? { ...c, ...patch } : c)));
}

export async function deleteClient(id: string): Promise<void> {
  await updateKey('clients', (clients) => clients.filter((c) => c.id !== id));
}

// ---------- Projects ----------

export async function listProjects(): Promise<Project[]> {
  return getKey('projects');
}

export async function createProject(input: Omit<Project, 'id' | 'createdAt' | 'archived'>): Promise<Project> {
  const project: Project = { ...input, id: makeId(), archived: false, createdAt: Date.now() };
  await updateKey('projects', (projects) => [...projects, project]);
  return project;
}

export async function updateProject(id: string, patch: Partial<Project>): Promise<void> {
  await updateKey('projects', (projects) => projects.map((p) => (p.id === id ? { ...p, ...patch } : p)));
}

export async function deleteProject(id: string): Promise<void> {
  await updateKey('projects', (projects) => projects.filter((p) => p.id !== id));
}

// ---------- Tasks ----------

export async function listTasks(): Promise<Task[]> {
  return getKey('tasks');
}

export async function createTask(input: Omit<Task, 'id' | 'createdAt' | 'archived'>): Promise<Task> {
  const task: Task = { ...input, id: makeId(), archived: false, createdAt: Date.now() };
  await updateKey('tasks', (tasks) => [...tasks, task]);
  return task;
}

export async function updateTask(id: string, patch: Partial<Task>): Promise<void> {
  await updateKey('tasks', (tasks) => tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)));
}

export async function deleteTask(id: string): Promise<void> {
  await updateKey('tasks', (tasks) => tasks.filter((t) => t.id !== id));
}

// ---------- Rules ----------

export async function listRules(): Promise<Rule[]> {
  return getKey('rules');
}

export async function createRule(input: Omit<Rule, 'id' | 'createdAt'>): Promise<Rule> {
  const rule: Rule = { ...input, id: makeId(), createdAt: Date.now() };
  await updateKey('rules', (rules) => [...rules, rule]);
  return rule;
}

export async function updateRule(id: string, patch: Partial<Rule>): Promise<void> {
  await updateKey('rules', (rules) => rules.map((r) => (r.id === id ? { ...r, ...patch } : r)));
}

export async function deleteRule(id: string): Promise<void> {
  await updateKey('rules', (rules) => rules.filter((r) => r.id !== id));
}

// ---------- Time Entries ----------

export async function listTimeEntries(): Promise<TimeEntry[]> {
  return getKey('timeEntries');
}

export async function createTimeEntry(
  input: Omit<TimeEntry, 'id' | 'createdAt' | 'updatedAt'>,
): Promise<TimeEntry> {
  const now = Date.now();
  const entry: TimeEntry = { ...input, id: makeId(), createdAt: now, updatedAt: now };
  await updateKey('timeEntries', (entries) => [...entries, entry]);
  return entry;
}

export async function updateTimeEntry(id: string, patch: Partial<TimeEntry>): Promise<void> {
  await updateKey('timeEntries', (entries) =>
    entries.map((e) => (e.id === id ? { ...e, ...patch, updatedAt: Date.now() } : e)),
  );
}

export async function deleteTimeEntry(id: string): Promise<void> {
  await updateKey('timeEntries', (entries) => entries.filter((e) => e.id !== id));
}

export async function replaceTimeEntries(entries: TimeEntry[]): Promise<void> {
  await setKey('timeEntries', entries);
}

/** Split one closed entry into two, at `splitAt` (epoch ms), returning both halves. */
export async function splitTimeEntry(id: string, splitAt: number): Promise<void> {
  const entries = await listTimeEntries();
  const entry = entries.find((e) => e.id === id);
  if (!entry || entry.endTime === null) return;
  if (splitAt <= entry.startTime || splitAt >= entry.endTime) return;

  const first: TimeEntry = { ...entry, endTime: splitAt, updatedAt: Date.now() };
  const second: TimeEntry = {
    ...entry,
    id: makeId(),
    startTime: splitAt,
    endTime: entry.endTime,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
  await replaceTimeEntries(entries.flatMap((e) => (e.id === id ? [first, second] : [e])));
}

/** Merge two entries of the same entry set into one spanning both, dropping the second. */
export async function mergeTimeEntries(firstId: string, secondId: string): Promise<void> {
  const entries = await listTimeEntries();
  const a = entries.find((e) => e.id === firstId);
  const b = entries.find((e) => e.id === secondId);
  if (!a || !b || a.endTime === null || b.endTime === null) return;

  const start = Math.min(a.startTime, b.startTime);
  const end = Math.max(a.endTime, b.endTime);
  const merged: TimeEntry = { ...a, startTime: start, endTime: end, updatedAt: Date.now() };
  await replaceTimeEntries(entries.filter((e) => e.id !== secondId).map((e) => (e.id === firstId ? merged : e)));
}
