import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Archive, ArchiveRestore } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { createProject, updateProject, deleteProject } from '@/lib/db';
import type { Project } from '@/types';
import { CLIENT_COLORS } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { ColorPicker, ColorDot } from '@/app/components/ColorPicker';

type FormState = { name: string; clientId: string; color: string; billable: boolean };

const emptyForm = (defaultClientId = ''): FormState => ({
  name: '',
  clientId: defaultClientId,
  color: CLIENT_COLORS[1],
  billable: true,
});

export function ProjectsPage({ search }: { search: string }) {
  const { clients, projects, tasks } = useAppStore();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [showArchived, setShowArchived] = useState(false);

  const clientById = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects
      .filter((p) => (showArchived ? true : !p.archived))
      .filter((p) => {
        if (!q) return true;
        const clientName = clientById.get(p.clientId)?.name ?? '';
        return p.name.toLowerCase().includes(q) || clientName.toLowerCase().includes(q);
      });
  }, [projects, search, showArchived, clientById]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm(clients[0]?.id ?? ''));
    setDialogOpen(true);
  }

  function openEdit(project: Project) {
    setEditing(project);
    setForm({ name: project.name, clientId: project.clientId, color: project.color, billable: project.billable });
    setDialogOpen(true);
  }

  async function handleSave() {
    if (!form.name.trim() || !form.clientId) return;
    const payload = { name: form.name.trim(), clientId: form.clientId, color: form.color, billable: form.billable };
    if (editing) await updateProject(editing.id, payload);
    else await createProject(payload);
    setDialogOpen(false);
  }

  async function handleDelete(project: Project) {
    const usedByTask = tasks.some((t) => t.projectId === project.id);
    if (usedByTask && !confirm(`${project.name} has tasks attached. Delete anyway?`)) return;
    if (!usedByTask && !confirm(`Delete ${project.name}?`)) return;
    await deleteProject(project.id);
  }

  if (clients.length === 0) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Add a client first to create projects.</p>;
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
          <Plus className="h-4 w-4" /> Add project
        </Button>
      </div>

      {filtered.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">No projects yet.</p>}

      <div className="grid grid-cols-2 gap-3">
        {filtered.map((project) => (
          <Card key={project.id} className={project.archived ? 'opacity-60' : undefined}>
            <CardContent className="flex items-start justify-between gap-3 p-4">
              <div className="flex items-start gap-3 min-w-0">
                <ColorDot color={project.color} className="mt-1.5 h-3 w-3" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">{project.name}</span>
                    {!project.billable && <Badge variant="secondary">Non-billable</Badge>}
                    {project.archived && <Badge variant="secondary">Archived</Badge>}
                  </div>
                  <div className="text-sm text-muted-foreground">{clientById.get(project.clientId)?.name ?? 'Unknown client'}</div>
                </div>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button variant="ghost" size="icon" onClick={() => openEdit(project)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => updateProject(project.id, { archived: !project.archived })}
                >
                  {project.archived ? <ArchiveRestore className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                </Button>
                <Button variant="ghost" size="icon" onClick={() => handleDelete(project)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit project' : 'Add project'}</DialogTitle>
          </DialogHeader>

          <div className="flex flex-col gap-3">
            <div>
              <Label>Name</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
            </div>
            <div>
              <Label>Client</Label>
              <Select value={form.clientId} onValueChange={(v) => setForm({ ...form, clientId: v })}>
                <SelectTrigger>
                  <SelectValue />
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
              <Label>Color</Label>
              <div className="mt-1.5">
                <ColorPicker value={form.color} onChange={(color) => setForm({ ...form, color })} />
              </div>
            </div>
            <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
              <Label className="cursor-pointer" htmlFor="billable-switch">
                Billable
              </Label>
              <Switch
                id="billable-switch"
                checked={form.billable}
                onCheckedChange={(v) => setForm({ ...form, billable: v })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSave} disabled={!form.name.trim() || !form.clientId}>
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
