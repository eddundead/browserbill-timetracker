import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Archive, ArchiveRestore } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { createTask, updateTask, deleteTask } from '@/lib/db';
import type { Task } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ColorDot } from '@/app/components/ColorPicker';

type FormState = { name: string; projectId: string };

export function TasksPage({ search }: { search: string }) {
  const { projects, tasks, clients } = useAppStore();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [form, setForm] = useState<FormState>({ name: '', projectId: '' });
  const [showArchived, setShowArchived] = useState(false);

  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);
  const clientById = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks
      .filter((t) => (showArchived ? true : !t.archived))
      .filter((t) => {
        if (!q) return true;
        const projectName = projectById.get(t.projectId)?.name ?? '';
        return t.name.toLowerCase().includes(q) || projectName.toLowerCase().includes(q);
      });
  }, [tasks, search, showArchived, projectById]);

  function openCreate() {
    setEditing(null);
    setForm({ name: '', projectId: projects[0]?.id ?? '' });
    setDialogOpen(true);
  }

  function openEdit(task: Task) {
    setEditing(task);
    setForm({ name: task.name, projectId: task.projectId });
    setDialogOpen(true);
  }

  async function handleSave() {
    if (!form.name.trim() || !form.projectId) return;
    if (editing) await updateTask(editing.id, { name: form.name.trim(), projectId: form.projectId });
    else await createTask({ name: form.name.trim(), projectId: form.projectId });
    setDialogOpen(false);
  }

  async function handleDelete(task: Task) {
    if (!confirm(`Delete ${task.name}?`)) return;
    await deleteTask(task.id);
  }

  if (projects.length === 0) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Add a project first to create tasks.</p>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <button
          onClick={() => setShowArchived((v) => !v)}
          className="text-sm text-muted-foreground underline-offset-2 hover:underline"
        >
          {showArchived ? 'Hide archived' : 'Show archived'}
        </button>
        <Button onClick={openCreate} size="sm">
          <Plus className="h-4 w-4" /> Add task
        </Button>
      </div>

      {filtered.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">No tasks yet.</p>}

      <div className="grid grid-cols-2 gap-3">
        {filtered.map((task) => {
          const project = projectById.get(task.projectId);
          const client = project ? clientById.get(project.clientId) : undefined;
          return (
            <Card key={task.id} className={task.archived ? 'opacity-60' : undefined}>
              <CardContent className="flex items-start justify-between gap-3 p-4">
                <div className="flex items-start gap-3 min-w-0">
                  {client && <ColorDot color={client.color} className="mt-1.5 h-3 w-3" />}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-medium">{task.name}</span>
                      {task.archived && <Badge variant="secondary">Archived</Badge>}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {project?.name ?? 'Unknown project'}
                      {client ? ` · ${client.name}` : ''}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button variant="ghost" size="icon" onClick={() => openEdit(task)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => updateTask(task.id, { archived: !task.archived })}>
                    {task.archived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(task)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit task' : 'Add task'}</DialogTitle>
          </DialogHeader>

          <div className="flex flex-col gap-3">
            <div>
              <Label>Name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
            </div>
            <div>
              <Label>Project</Label>
              <Select value={form.projectId} onValueChange={(v) => setForm({ ...form, projectId: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!form.name.trim() || !form.projectId}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
